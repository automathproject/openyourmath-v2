// src/lib/ia/summarize.js
// Génération de résumés structurés d'exercices mathématiques via LLM.
// Produit un JSON { summary, concepts, methods, objects } utilisé
// pour l'indexation sémantique (embedding + FTS5).

import { chat, withRetry } from './albert.js';

/**
 * Prompt système-style intégré au user message.
 * Conçu pour maximiser la canonicalisation du vocabulaire mathématique français.
 */
const SUMMARY_PROMPT = `Tu es un expert en mathématiques qui indexe une base d'exercices pour un moteur de recherche sémantique destiné à des enseignants et étudiants francophones.

Ton rôle : produire une description CANONIQUE et STANDARDISÉE de l'exercice qui permettra de le retrouver par concept, méthode ou technique, indépendamment de la formulation précise de l'énoncé.

Réponds UNIQUEMENT avec un objet JSON, sans texte avant ni après, sans backticks, sans commentaire :

{
  "summary": "2 à 3 phrases décrivant ce que l'exercice DEMANDE : son objet mathématique central et brièvement son contexte concret si présent. Ne décris pas la méthode de résolution dans le summary.",
  "concepts": ["concept1", "concept2", ...],
  "methods": ["méthode1", "méthode2", ...],
  "objects": ["objet1", "objet2", ...]
}

RÈGLES IMPÉRATIVES :

1. "concepts" = notions théoriques mobilisées. 3 à 8 items.
   Exemples : "théorème central limite", "intervalle de confiance", "convergence en loi", "continuité uniforme", "sous-espace vectoriel", "diagonalisation", "intégrale impropre".
   INTERDIT : abréviations ("TCL"), formulations personnelles, anglais.

2. "methods" = techniques de calcul ou de preuve concrètement appliquées. 2 à 5 items.
   Exemples : "standardisation", "approximation gaussienne", "intégration par parties", "changement de variable", "récurrence", "calcul de polynôme caractéristique".

3. "objects" = objets mathématiques manipulés dans l'énoncé. 2 à 5 items.
   Exemples : "somme de variables iid", "proportion", "matrice 3x3", "suite récurrente", "fonction de deux variables".

4. UTILISATION DU CORRIGÉ : le corrigé, s'il est fourni, révèle les outils théoriques effectivement mobilisés (théorèmes nommés, techniques de calcul appliquées). Utilise-le en priorité pour identifier "concepts" et "methods" avec précision. En revanche, le "summary" décrit ce que l'exercice DEMANDE, pas comment on le résout.

5. Explicite les concepts IMPLICITES : si le corrigé applique un théorème sans le nommer, le nommer dans "concepts". Si une méthode standard est utilisée sans être désignée, la lister dans "methods".

6. Ignore le contexte narratif dans concepts/methods/objects. Pas de "avion", "passagers", "urne", "boule rouge". Garde uniquement ce vocabulaire dans le "summary" en une seule mention brève.

7. N'invente JAMAIS un concept absent du contenu fourni. Dans le doute, ne le liste pas.

8. Concepts/methods/objects utilisent le français mathématique standard (académique), pas de paraphrase populaire.

9. N'utilise PAS de notation LaTeX brute (ex: \int, \lim, \frac{}, \sum...) dans les champs "concepts", "methods", "objects". Décris en prose : "suite numérique" plutôt que "suite (u_n)". Dans le "summary", le LaTeX est toléré s'il apporte une précision essentielle mais privilégie la prose.

EXERCICE À ANALYSER :

{{metadata}}

CONTENU :
{{content}}`;

/**
 * Construit le bloc metadata pour injection dans le prompt.
 */
function buildMetadata(exercise) {
  const lines = [];
  if (exercise.title) lines.push(`Titre : ${exercise.title}`);
  if (exercise.level) lines.push(`Niveau : ${exercise.level}`);
  if (exercise.module) lines.push(`Module : ${exercise.module}`);
  if (exercise.chapter) lines.push(`Chapitre : ${exercise.chapter}`);
  if (exercise.subchapter) lines.push(`Sous-chapitre : ${exercise.subchapter}`);
  if (exercise.theme) lines.push(`Thème : ${exercise.theme}`);
  return lines.join('\n');
}

/**
 * Extrait le contenu textuel d'un exercice depuis son content_json (déjà parsé).
 * Inclut énoncé, questions, indications ET corrigés.
 * Les corrigés sont précieux car ils révèlent les théorèmes/méthodes effectivement
 * mobilisés, souvent implicites dans l'énoncé.
 *
 * @param {Array} contentArray - Tableau de blocs issu de exercise.content
 * @returns {string}
 */
// Budget total de caractères envoyés au LLM.
// Les modèles locaux produisent des réponses dégradées au-delà.
const MAX_TOTAL_CONTENT_CHARS = 8000;
// Limite par bloc corrigé individuel (les calculs détaillés n'apportent rien à l'indexation).
const MAX_REPONSE_CHARS = 3000;

function buildContent(contentArray) {
  if (!Array.isArray(contentArray)) return '';

  // Classer les blocs par priorité : énoncé > questions > corrigés > indications.
  // Quand le budget est dépassé, les blocs de faible priorité sont écartés en premier.
  const buckets = { enonce: [], question: [], reponse: [], indication: [] };

  for (const block of contentArray) {
    const type = (block?.type || '').toLowerCase();
    const latex = (block?.latex || '').trim();
    if (!latex) continue;

    if (type === 'texte' || type === 'text') {
      buckets.enonce.push(`ÉNONCÉ :\n${latex}`);
    } else if (type === 'question') {
      buckets.question.push(`QUESTION :\n${latex}`);
    } else if (type === 'reponse' || type === 'solution' || type === 'answer') {
      const truncated = latex.length > MAX_REPONSE_CHARS
        ? latex.slice(0, MAX_REPONSE_CHARS) + '\n[...corrigé tronqué]'
        : latex;
      buckets.reponse.push(`CORRIGÉ (révèle les outils mobilisés) :\n${truncated}`);
    } else if (type === 'indication' || type === 'hint') {
      buckets.indication.push(`INDICATION :\n${latex}`);
    }
  }

  const sections = [];
  let budget = MAX_TOTAL_CONTENT_CHARS;

  for (const group of [buckets.enonce, buckets.question, buckets.reponse, buckets.indication]) {
    for (const section of group) {
      if (budget <= 0) break;
      if (section.length > budget) {
        sections.push(section.slice(0, budget) + '\n[...tronqué]');
        budget = 0;
      } else {
        sections.push(section);
        budget -= section.length;
      }
    }
  }

  return sections.join('\n\n');
}

/**
 * Tente de réparer un JSON tronqué par la limite de tokens.
 * Ferme les strings, tableaux et objets ouverts pour obtenir un JSON valide.
 * Retourne null si la réparation échoue ou si l'objet résultant est inutilisable.
 *
 * @param {string} text - JSON potentiellement tronqué, commençant par '{'
 * @returns {object|null}
 */
function repairTruncatedJson(text) {
  const stack = [];
  let inString = false;
  let escape = false;
  let lastSafePos = 0; // dernière position où l'on était hors d'une string

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (escape) { escape = false; continue; }
    if (ch === '\\' && inString) { escape = true; continue; }
    if (ch === '"') {
      inString = !inString;
      if (!inString) lastSafePos = i + 1;
      continue;
    }
    if (inString) continue;
    if (ch === '{' || ch === '[') { stack.push(ch); lastSafePos = i + 1; }
    else if (ch === '}' || ch === ']') { stack.pop(); lastSafePos = i + 1; }
    else if (ch === ',' || ch === ':') { lastSafePos = i + 1; }
  }

  if (stack.length === 0) return null; // pas tronqué ou déjà géré

  // Tronquer après la dernière valeur complète, puis fermer les structures
  let repaired = text.slice(0, lastSafePos).trimEnd().replace(/,\s*$/, '');
  for (let i = stack.length - 1; i >= 0; i--) {
    repaired += stack[i] === '{' ? '}' : ']';
  }

  try {
    return JSON.parse(repaired);
  } catch {
    return null;
  }
}

/**
 * Parse de manière robuste la sortie JSON du LLM.
 * Gère les cas où le LLM ajoute des backticks ou du texte parasite malgré les instructions.
 *
 * @param {string} text - Réponse brute du LLM
 * @returns {object}
 */
function parseSummaryJson(text) {
  const trimmed = text.trim();

  try {
    return JSON.parse(trimmed);
  } catch {
    // Fallback ci-dessous
  }

  const cleaned = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    // Dernier recours
  }

  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start !== -1 && end !== -1 && end > start) {
    const extracted = cleaned.slice(start, end + 1);
    try {
      return JSON.parse(extracted);
    } catch {
      // Peut-être tronqué — on tente une réparation
    }
  }

  // Tentative de réparation d'un JSON tronqué par la limite de tokens.
  // On ferme les structures ouvertes pour obtenir un objet parseable.
  if (start !== -1) {
    const repaired = repairTruncatedJson(cleaned.slice(start));
    if (repaired !== null) return repaired;
  }

  throw new Error(`Impossible de parser la réponse LLM comme JSON :\n${text.slice(0, 300)}`);
}

// Alias de champs que les modèles locaux utilisent parfois à la place des noms attendus.
const SUMMARY_ALIASES  = ['contexte', 'description', 'présentation', 'presentation', 'texte'];
const CONCEPTS_ALIASES = ['concepts_clés', 'concepts_cles', 'notions', 'théorèmes', 'theoremes'];
const METHODS_ALIASES  = ['méthodes', 'methodes', 'techniques', 'approches'];
const OBJECTS_ALIASES  = ['objets_mathématiques', 'objets_mathematiques', 'éléments', 'elements'];

/**
 * Normalise les champs avant validation.
 * Gère les alias de noms, les tableaux sérialisés en string CSV,
 * et les summary imbriqués en objet.
 */
function normalizeSummary(obj) {
  if (!obj || typeof obj !== 'object') return obj;

  // Résolution des alias pour summary
  if (!obj.summary) {
    for (const alias of SUMMARY_ALIASES) {
      if (typeof obj[alias] === 'string' && obj[alias].trim().length >= 10) {
        obj.summary = obj[alias];
        break;
      }
    }
  }

  // Si summary est un objet imbriqué, extraire la première valeur string trouvée
  if (obj.summary && typeof obj.summary === 'object') {
    const val = Object.values(obj.summary).find(v => typeof v === 'string' && v.trim().length >= 10);
    obj.summary = val ?? '';
  }

  // Résolution des alias pour les tableaux
  for (const [field, aliases] of [
    ['concepts', CONCEPTS_ALIASES],
    ['methods',  METHODS_ALIASES],
    ['objects',  OBJECTS_ALIASES],
  ]) {
    if (!Array.isArray(obj[field]) && !obj[field]) {
      for (const alias of aliases) {
        if (obj[alias]) { obj[field] = obj[alias]; break; }
      }
    }
    // String CSV → tableau
    if (typeof obj[field] === 'string') {
      obj[field] = obj[field].split(',').map(s => s.trim()).filter(Boolean);
    } else if (!Array.isArray(obj[field])) {
      obj[field] = [];
    }
  }

  return obj;
}

/**
 * Valide la structure du JSON retourné par le LLM.
 */
function validateSummary(obj) {
  if (!obj || typeof obj !== 'object') {
    throw new Error('Résumé invalide : pas un objet');
  }
  if (typeof obj.summary !== 'string' || obj.summary.trim().length < 10) {
    throw new Error(`Résumé invalide : "summary" absent ou trop court`);
  }
  for (const field of ['concepts', 'methods', 'objects']) {
    if (!Array.isArray(obj[field])) {
      throw new Error(`Résumé invalide : "${field}" n'est pas un tableau`);
    }
    if (!obj[field].every(x => typeof x === 'string' && x.trim().length > 0)) {
      throw new Error(`Résumé invalide : "${field}" contient des éléments non-string`);
    }
    // Une liste vide vient d'un modèle qui a ignoré le schéma (ex. « concepts_math »
    // au lieu de « concepts ») : la refuser plutôt que versionner une métadonnée creuse.
    if (obj[field].length === 0) {
      const keys = Object.keys(obj).filter(k => !['summary', 'concepts', 'methods', 'objects'].includes(k));
      throw new Error(`Résumé invalide : "${field}" est vide${keys.length ? ` (clés inattendues : ${keys.join(', ')})` : ''}`);
    }
  }
  return obj;
}

/**
 * Génère un résumé structuré d'un exercice via LLM.
 *
 * @param {object} exercise - Objet exercice avec title, level, module, chapter, content, etc.
 * @param {object} [options]
 * @param {string} [options.model] - Modèle à utiliser (défaut: MODELS.chat)
 * @param {number} [options.maxTokens] - Limite de tokens en sortie (défaut: 800)
 * @returns {Promise<{summary: string, concepts: string[], methods: string[], objects: string[]}>}
 */
export async function summarizeExercise(exercise, { model, maxTokens = 1200, chatFn } = {}) {
  const callChat = chatFn ?? chat;
  const metadata = buildMetadata(exercise);
  const content = buildContent(exercise.content);

  if (!content) {
    throw new Error(`Exercice ${exercise.uuid} : contenu vide, impossible de résumer`);
  }

  const prompt = SUMMARY_PROMPT
    .replace('{{metadata}}', metadata)
    .replace('{{content}}', content);

  const parsed = await withRetry(
    async () => {
      const raw = await callChat(prompt, { model, maxTokens, jsonMode: true, temperature: 0 });
      return validateSummary(normalizeSummary(parseSummaryJson(raw)));
    },
    { maxAttempts: 3, delayMs: 1500 }
  );

  return parsed;
}

/**
 * Construit le texte à embedder à partir d'un résumé structuré.
 * Concatène summary + concepts + methods + objects pour maximiser le signal
 * sémantique dans le vecteur final.
 *
 * @param {{summary: string, concepts: string[], methods: string[], objects: string[]}} summaryObj
 * @returns {string}
 */
export function buildEmbeddingText(summaryObj) {
  const parts = [
    summaryObj.summary,
    `Concepts : ${summaryObj.concepts.join(', ')}`,
    `Méthodes : ${summaryObj.methods.join(', ')}`,
    `Objets : ${summaryObj.objects.join(', ')}`
  ];
  return parts.join('\n');
}