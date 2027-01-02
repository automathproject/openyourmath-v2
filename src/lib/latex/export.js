// src/lib/latex/export.js
// Utilitaires pour la génération de code LaTeX à partir d'exercices

// Le préambule des documents exportés est dérivé du registre unique des
// macros du site (src/lib/macros.js) : une macro ajoutée là devient
// disponible à l'affichage KaTeX comme à l'export .tex, sans recopie.
import { latexMacroDefinitions as MACRO_DEFS } from '$lib/macros.js';
import { NOTEBOOK_BASE_URL, NOTEBOOK_LINK_LABEL } from '$lib/notebooks.js';
import { ANIMATION_PUBLIC_BASE_URL } from '$lib/animations.js';
import { formatIaContribution } from '$lib/iaContributions.js';

/**
 * Extrait le contenu textuel/LaTeX brut d'un bloc de contenu.
 * Priorité : latex > text > html (strippé)
 * @param {Object} block
 * @returns {string}
 */
export function blockToLatex(block) {
  if (!block) return '';
  if (block.latex) return block.latex.trim();
  if (block.text) return block.text.trim();
  if (block.html) {
    return block.html
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/p>\s*<p[^>]*>/gi, '\n\n')
      .replace(/<p[^>]*>/gi, '')
      .replace(/<\/p>/gi, '')
      .replace(/<[^>]+>/g, '')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#039;/g, "'")
      .replace(/&nbsp;/g, ' ')
      .trim();
  }
  return '';
}

/**
 * Échappe les caractères spéciaux LaTeX dans une chaîne de texte brut
 * (titres, noms d'auteurs, etc. — pas pour du contenu mathématique).
 * @param {string} str
 * @returns {string}
 */
export function latexEscapeText(str) {
  if (!str) return '';
  return normalizeLatexTypography(str)
    .replace(/\\/g, '\\textbackslash{}')
    .replace(/\{/g, '\\{').replace(/\}/g, '\\}')
    .replace(/\$/g, '\\$').replace(/%/g, '\\%')
    .replace(/&/g, '\\&').replace(/#/g, '\\#')
    .replace(/_/g, '\\_').replace(/~/g, '\\textasciitilde{}')
    .replace(/\^/g, '\\textasciicircum{}');
}

/**
 * Remplace les apostrophes typographiques qu'insèrent fréquemment les IA ou
 * les traitements de texte par l'apostrophe ASCII, sûre avec tous les moteurs
 * LaTeX ciblés par l'export. Les lettres accentuées restent quant à elles
 * inchangées et sont prises en charge par l'encodage UTF-8 du document.
 *
 * @param {string} value
 * @returns {string}
 */
export function normalizeLatexTypography(value) {
  return String(value || '').replace(/[\u2018\u2019\u02BC]/g, "'");
}

const EMBEDDED_BLOCK_COMMANDS = {
  texte: '',
  question: '',
  indication: 'Indication.',
  hint: 'Indication.',
  reponse: 'Solution.',
  solution: 'Solution.',
  answer: 'Solution.',
};

/** Présentation commune d'un intitulé court avant une indication ou solution. */
function labelledBlockPrefix(label) {
  return `\\par\\smallskip\\noindent{\\small\\textbf{${label}}}\\par\\nobreak\\smallskip\n`;
}

/**
 * Déplie les macros de structure OpenYourMath restées à l'intérieur d'un
 * bloc. Certaines sources anciennes contiennent par exemple une
 * `\\question{...}` dans un `\\texte{...}` ; ces macros ne font pas partie du
 * préambule minimal du document autonome et provoquent une erreur de
 * compilation. La recherche équilibrée des accolades évite de casser les
 * formules qui contiennent elles-mêmes des arguments LaTeX.
 */
function unwrapEmbeddedBlockCommands(source) {
  const command = /\\(texte|question|indication|hint|reponse|solution|answer)\s*\{/g;
  let output = '';
  let cursor = 0;
  let match;

  while ((match = command.exec(source))) {
    const openBrace = command.lastIndex - 1;
    let depth = 0;
    let closingBrace = -1;

    for (let i = openBrace; i < source.length; i++) {
      if (source[i] === '\\') {
        i++;
        continue;
      }
      if (source[i] === '{') depth++;
      if (source[i] === '}') {
        depth--;
        if (depth === 0) {
          closingBrace = i;
          break;
        }
      }
    }

    // Une macro incomplète doit rester visible dans le journal LaTeX plutôt
    // que de supprimer silencieusement une partie du document.
    if (closingBrace === -1) continue;

    output += source.slice(cursor, match.index);
    const inner = unwrapEmbeddedBlockCommands(source.slice(openBrace + 1, closingBrace));
    const label = EMBEDDED_BLOCK_COMMANDS[match[1]];
    output += label ? labelledBlockPrefix(label) + inner : inner;
    cursor = closingBrace + 1;
    command.lastIndex = cursor;
  }

  return output + source.slice(cursor);
}

/**
 * Les blocs de contenu sont indépendants dans un export compilable. Referme
 * donc les listes éventuellement laissées ouvertes par une source historique
 * mal découpée, avant que le bloc suivant ne poursuive l'enumerate principal.
 */
function closeUnbalancedListEnvironments(source) {
  const environment = /\\(begin|end)\{(itemize|enumerate)\}/g;
  const open = [];
  let match;

  while ((match = environment.exec(source))) {
    const [, action, name] = match;
    if (action === 'begin') {
      open.push(name);
    } else {
      const index = open.lastIndexOf(name);
      if (index !== -1) open.splice(index, 1);
    }
  }

  return open.length > 0
    ? `${source}\n${open.reverse().map((name) => `\\end{${name}}`).join('\n')}`
    : source;
}

/**
 * Regroupe les blocs de contenu d'un exercice en groupes question/indications/solutions.
 * Reflète la logique de ExerciseContent.svelte.
 * @param {Object[]} content — tableau de blocs triés par `order`
 * @returns {{ question: Object|null, hints: Object[], solutions: Object[] }[]}
 */
export function groupContentBlocks(content) {
  const sorted = [...content].sort((a, b) => (a.order || 0) - (b.order || 0));
  const groups = [];
  let current = null;

  for (const block of sorted) {
    const type = block.type || 'text';
    if (type === 'question') {
      if (current) groups.push(current);
      current = { question: block, hints: [], solutions: [] };
    } else if (type === 'hint' || type === 'indication') {
      if (current) {
        current.hints.push(block);
      } else {
        groups.push({ question: null, hints: [block], solutions: [] });
      }
    } else if (type === 'reponse' || type === 'solution' || type === 'answer') {
      if (current) {
        current.solutions.push(block);
      } else {
        groups.push({ question: null, hints: [], solutions: [block] });
      }
    } else {
      // Bloc texte standalone
      if (current) groups.push(current);
      current = { question: block, hints: [], solutions: [] };
    }
  }
  if (current) groups.push(current);

  return groups;
}

/** Contenu (blocs) d'un exercice, quel que soit son niveau de chargement. */
function exerciseContent(ex) {
  return ex?.fullExercise?.content || ex?.content || [];
}

/** Concaténation du LaTeX brut de tous les blocs d'un exercice. */
function exerciseRawLatex(ex) {
  return exerciseContent(ex).map((b) => b.latex || '').join('\n');
}

/**
 * Indique si un exercice référence des ressources externes (images, image
 * fixe d'une animation, blocs de code SaveVerbatim, extraits \pythoncode)
 * nécessitant le chargement de son fichier d'artifacts.
 * @param {Object} ex
 * @returns {boolean}
 */
export function exerciseNeedsArtifacts(ex) {
  return /\\(?:BUseVerbatim|includegraphics|pythoncode)\b|\\animation\s*\[/.test(exerciseRawLatex(ex));
}

/**
 * Charge les fichiers d'artifacts (/artifacts/<uuid>.json) des exercices qui
 * en ont besoin (images \includegraphics, blocs de code SaveVerbatim).
 * @param {Object[]} exercises
 * @param {typeof fetch} [fetchFn]
 * @returns {Promise<Record<string, Object>>} map uuid → artifacts
 */
export async function fetchArtifactsMap(exercises, fetchFn = typeof fetch !== 'undefined' ? fetch : null) {
  const map = {};
  if (!fetchFn) return map;

  const targets = (exercises || []).filter((ex) => ex?.uuid && exerciseNeedsArtifacts(ex));
  await Promise.all(
    targets.map(async (ex) => {
      try {
        const res = await fetchFn(`/artifacts/${ex.uuid}.json`);
        if (res.ok) {
          map[ex.uuid] = await res.json();
        }
      } catch {
        // artifacts indisponibles : l'export reste utilisable (chemins d'origine conservés)
      }
    })
  );
  return map;
}

/**
 * Options de génération LaTeX.
 * @typedef {Object} LatexExportOptions
 * @property {boolean} [includeHints=true]      — inclure les indications
 * @property {boolean} [includeSolutions=true]  — inclure les réponses
 * @property {boolean} [solutionsAtEnd=false]   — regrouper les réponses dans une section finale
 * @property {Record<string, Object>} [artifactsMap] — artifacts par uuid (images / code)
 * @property {string}  [origin='']              — origine du site pour les URLs des images
 * @property {string}  [hintLabel='Indication.']
 * @property {string}  [solutionLabel='Solution.']
 * @property {string}  [documentClass='article']
 * @property {string}  [fontSize='12pt']
 * @property {string}  [paperSize='a4paper']
 * @property {string}  [margin='2.5cm']
 * @property {string}  [language='french']
 * @property {'files'|'remote'} [imageMode='files'] — `files` conserve les
 *   \includegraphics vers un dossier images/ local (compilation chez soi) ;
 *   `remote` aplatit les noms et remplace par un encart les formats que le
 *   compilateur en ligne ne sait pas recevoir.
 */

const SEPARATOR = '% ' + '='.repeat(68);

/** Ligne de commentaire sûre (sans retour à la ligne). */
function commentLine(text) {
  return `% ${String(text).replace(/\s+/g, ' ').trim()}`;
}

/**
 * Supprime l'indentation commune héritée du fichier source
 * (la première ligne est déjà trimée par blockToLatex).
 */
function dedentLatex(latex) {
  const lines = latex.split('\n');
  if (lines.length <= 1) return latex;

  let prefix = null;
  for (const line of lines.slice(1)) {
    if (!line.trim()) continue;
    const ws = line.match(/^[ \t]*/)[0];
    if (prefix === null) {
      prefix = ws;
    } else {
      let k = 0;
      while (k < prefix.length && k < ws.length && prefix[k] === ws[k]) k++;
      prefix = prefix.slice(0, k);
    }
    if (!prefix) return latex;
  }
  if (!prefix) return latex;

  return lines
    .map((line, i) => (i === 0 ? line : line.startsWith(prefix) ? line.slice(prefix.length) : line))
    .join('\n');
}

const MATH_TOKEN = /\\\\|\\\$|\$\$|\$|\\\[|\\\]|\\\(|\\\)|\\(begin|end)\{(?:equation|align|gather|multline|flalign|alignat|eqnarray|displaymath|math)\*?\}|(?<!\\)%.*/g;
const MATH_CLOSER = { '$$': '$$', $: '$', '\\[': '\\]', '\\(': '\\)' };

/**
 * Pour chaque ligne, indique si une formule est déjà ouverte à son début :
 * délimiteurs $, $$, \[…\], \(…\), ou environnement d'affichage.
 *
 * @param {string[]} lines
 * @returns {boolean[]}
 */
function mathOpenAtLineStart(lines) {
  let closer = null;
  let envDepth = 0;
  return lines.map((line) => {
    const open = closer !== null || envDepth > 0;
    for (const [token, action] of line.matchAll(MATH_TOKEN)) {
      if (token.startsWith('%') || token === '\\\\' || token === '\\$') continue;
      if (action === 'begin') envDepth++;
      else if (action === 'end') envDepth = Math.max(0, envDepth - 1);
      else if (envDepth > 0) continue;
      else if (closer === null) closer = MATH_CLOSER[token] ?? null;
      else if (token === closer) closer = null;
    }
    return open;
  });
}

/**
 * Corrige des erreurs de transcription fréquentes dans les blocs produits par
 * l'assistant IA avant de construire le document autonome destiné au PDF.
 * La source OpenYourMath d'origine reste inchangée : cette passe ne s'applique
 * qu'à l'export compilable.
 *
 * @param {string} latex
 * @returns {string}
 */
export function normalizeLatexForCompilation(latex) {
  const corrected = closeUnbalancedListEnvironments(
    unwrapEmbeddedBlockCommands(normalizeLatexTypography(latex)),
  )
    // `\\textbf` est une double échappement de l'IA. Deux antislashs suivis
    // directement de `textbf` ne forment pas une commande LaTeX valide.
    .replace(/\\\\(textbf|textit|emph|underline)\b/g, '\\$1');

  const lines = corrected.split('\n');
  const inMath = mathOpenAtLineStart(lines);
  return lines.map((line, index) => {
    const indentation = line.match(/^[ \t]*/)?.[0] || '';
    const content = line.trim();
    // Une commande opérateur isolée est une formule, mais l'IA oublie parfois
    // les délimiteurs. On ne touche pas aux lignes déjà mathématiques, y
    // compris celles d'une formule ouverte plus haut (\[ sur la ligne
    // précédente), ni aux environnements LaTeX.
    if (
      !inMath[index] &&
      /^\\operatorname\b/.test(content) &&
      !content.includes('$') &&
      !content.startsWith('\\[') &&
      !content.startsWith('\\begin{')
    ) {
      return `${indentation}$${content}$`;
    }
    return line;
  }).join('\n');
}

/**
 * Formats d'image que le service de compilation distant sait recevoir.
 *
 * TeXLive.net transporte les fichiers auxiliaires dans des champs texte : les
 * formats binaires (PNG, JPEG, PDF) n'y survivent pas. Le SVG, bien que
 * textuel, en est exclu aussi : `graphicx` ne sait pas le lire (« Unknown
 * graphics extension: .svg ») et le paquet `svg` exige Inkscape, absent du
 * service. L'EPS passe, converti à la volée par `epstopdf`. La liste est
 * exportée pour que le proxy de compilation et la dégradation de l'export
 * décrivent la même contrainte.
 */
export const REMOTE_IMAGE_EXTENSIONS = ['.eps'];

/** Extension en minuscules d'une URL de ressource, point compris. */
export function imageExtension(url) {
  const name = String(url || '').split('/').pop() || '';
  const dot = name.lastIndexOf('.');
  return dot === -1 ? '' : name.slice(dot).toLowerCase();
}

/**
 * Nom plat d'une ressource jointe à une compilation distante. Le service place
 * tous les fichiers dans un même répertoire : le chemin d'origine ne peut pas
 * être conservé, et deux exercices peuvent porter le même nom de figure.
 */
function flatAssetName(url) {
  return String(url || '')
    .replace(/^\/artifacts\/images\//, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '_');
}

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Figure TikZ mise à la place d'un \includegraphics, aux dimensions que
 * celui-ci demandait. Les autres options (angle, trim…) sont sans équivalent
 * simple et ignorées. Sans dimension, un groupe garde les \definecolor de la
 * figure locaux.
 */
function tikzFigure(code, options = '') {
  const dims = {};
  for (const option of String(options).split(',')) {
    const [key, value] = option.split('=').map((part) => part.trim());
    if (key && value) dims[key] = value;
  }
  if (dims.width || dims.height) {
    return `\\resizebox{${dims.width || '!'}}{${dims.height || '!'}}{%\n${code}%\n}`;
  }
  if (dims.scale) return `\\scalebox{${dims.scale}}{%\n${code}%\n}`;
  return `{%\n${code}%\n}`;
}

/**
 * Réécrit les chemins \includegraphics d'un exercice et renvoie la liste des
 * fichiers à fournir avec le document.
 *
 * Une figure dont la construction a retrouvé la source TikZ est remplacée par
 * celle-ci, dans les deux modes : le document reste autonome et la figure
 * vectorielle, quel que soit le format du rendu publié.
 *
 * En mode `remote`, les formats que le compilateur distant ne sait pas
 * transporter voient leur inclusion remplacée par un encart : sans cela, la
 * compilation échouerait sur un fichier introuvable, sans indiquer lequel.
 *
 * L'image fixe d'une animation, \animation[chemin]{nom}{légende}, suit les
 * mêmes règles. Sa source TikZ passe par \animationcadre, dont le premier
 * argument est la figure elle-même ; faute de source et de format transportable,
 * l'animation garde son encadré sans image, que l'adresse et le QR code
 * suffisent à rendre utile.
 *
 * @param {string} latex
 * @param {Object} artifacts
 * @param {'files'|'remote'} imageMode
 */
function rewriteImagePaths(latex, artifacts, imageMode) {
  const images = artifacts?.images || [];
  const required = [];
  const skipped = [];
  const remote = imageMode === 'remote';
  let out = latex;

  for (const img of images) {
    if (!img?.originalPath || !img?.url) continue;

    const still = new RegExp(`\\\\animation\\s*\\[\\s*${escapeRegExp(img.originalPath)}\\s*\\]`, 'g');
    if (still.test(out)) {
      const extension = imageExtension(img.url);
      if (img.tikz) {
        out = out.replace(still, () => `\\animationcadre{${tikzFigure(img.tikz, 'width=0.6\\linewidth')}}`);
      } else if (remote && !REMOTE_IMAGE_EXTENSIONS.includes(extension)) {
        out = out.replace(still, () => '\\animation');
      } else {
        const localPath = remote
          ? flatAssetName(img.url)
          : img.url.replace(/^\/artifacts\/images\//, 'images/');
        out = out.replace(still, () => `\\animation[${localPath}]`);
        if (!required.some((r) => r.localPath === localPath)) required.push({ localPath, url: img.url });
      }
    }

    if (!out.includes(`{${img.originalPath}}`)) continue;

    const inclusion = new RegExp(
      `\\\\includegraphics\\s*(?:\\[([^\\]]*)\\])?\\s*\\{${escapeRegExp(img.originalPath)}\\}`,
      'g',
    );

    if (img.tikz) {
      out = out.replace(inclusion, (_, options) => tikzFigure(img.tikz, options));
      continue;
    }

    const extension = imageExtension(img.url);

    if (remote && !REMOTE_IMAGE_EXTENSIONS.includes(extension)) {
      out = out.replace(inclusion, () => `\\imageEnLigne{${latexEscapeText(img.url)}}`);
      skipped.push({ url: img.url, extension });
      continue;
    }

    const localPath = remote
      ? flatAssetName(img.url)
      : img.url.replace(/^\/artifacts\/images\//, 'images/');
    out = out.split(`{${img.originalPath}}`).join(`{${localPath}}`);
    required.push({ localPath, url: img.url });
  }
  return { latex: out, required, skipped };
}

const PYTHON_CODE_CALL = /\\pythoncode\s*(?:\[[^\]]*\])?\s*\{([^}]+)\}/g;

/** Fichiers appelés par \pythoncode dans un LaTeX. */
function pythonCodeFiles(latex) {
  return new Set([...String(latex || '').matchAll(PYTHON_CODE_CALL)].map((m) => m[1].trim()));
}

/**
 * Blocs à déclarer en SaveVerbatim avant l'exercice : ceux appelés par
 * \BUseVerbatim, et les extraits \pythoncode, que le préambule affiche à leur
 * place avec \BUseVerbatim.
 */
function requiredCodeBlocks(latex, artifacts) {
  const codes = artifacts?.code || [];
  const pythonFiles = pythonCodeFiles(latex);
  return codes.filter((c) => c?.name
    && (latex.includes(`\\BUseVerbatim{${c.name}}`) || pythonFiles.has(c.name)));
}

/**
 * Lignes LaTeX d'un bloc de type code.
 *
 * Pour un extrait \pythoncode, le parseur crée un bloc « \pythoncode{f} » :
 * autrefois pour chacun, aujourd'hui pour ceux écrits entre deux blocs. Un
 * extrait déjà appelé dans le texte d'un autre bloc y est rendu à sa place ;
 * le bloc séparé, un doublon, est omis. Les autres sont rendus par la même
 * commande, plutôt que recopiés tels quels dans un Verbatim.
 *
 * @param {string} latex
 * @param {Set<string>} inlinePython — extraits appelés dans le texte des blocs
 * @param {string} [indent]
 */
function codeBlockLines(latex, inlinePython, indent = '') {
  const call = latex.trim().match(/^\\pythoncode\s*(?:\[[^\]]*\])?\s*\{([^}]+)\}$/);
  if (call) return inlinePython.has(call[1].trim()) ? [] : [`${indent}\\begin{center}${latex.trim()}\\end{center}`];
  return [`${indent}\\begin{Verbatim}`, ...latex.split('\n'), `${indent}\\end{Verbatim}`];
}

/**
 * Environnements de type théorème employés par les sources (exo7, crouzet),
 * déclarés à la demande. Non numérotés : le numéro dépendrait de la
 * composition de la liste, et le site n'en affiche pas.
 */
const THEOREM_ENVIRONMENTS = [
  { name: 'theoreme', label: 'Théorème', style: 'plain' },
  { name: 'methode', label: 'Méthode', style: 'definition' },
  { name: 'attention', label: 'Attention', style: 'definition' },
  { name: 'remarque', label: 'Remarque', style: 'remark' },
  { name: 'definition', label: 'Définition', style: 'definition' },
];

/**
 * Opérateurs que KaTeX connaît nativement (notations française et russe) mais
 * que LaTeX ignore. Le site les affiche donc sans macro du registre : les
 * déclarer ici, dans le seul préambule de l'export, laisse le rendu KaTeX
 * intact. \providecommand évite une double définition si l'un d'eux entre
 * un jour au registre. \th est écarté : LaTeX le réserve à la lettre « þ ».
 */
const KATEX_NATIVE_OPERATORS = ['ch', 'sh', 'tg', 'cotg', 'ctg', 'cth', 'arctg', 'arcctg', 'cosec'];

/**
 * Construit le préambule minimal en fonction du corps du document :
 * seules les macros réellement utilisées et les packages nécessaires
 * sont inclus.
 */
function buildPreamble(body, docTitle, options) {
  const {
    documentClass = 'article',
    fontSize = '12pt',
    paperSize = 'a4paper',
    margin = '2.5cm',
    language = 'french',
  } = options;

  // Macros utilisées dans le corps
  const usedMacros = MACRO_DEFS.filter(({ name }) =>
    new RegExp(`\\\\${name}(?![a-zA-Z])`).test(body)
  ).map(({ def }) => def);

  // Détection de packages sur corps + macros retenues
  const scan = body + '\n' + usedMacros.join('\n');
  const has = (re) => re.test(scan);

  const lines = [`\\documentclass[${paperSize},${fontSize}]{${documentClass}}`];
  // Le site compile avec lualatex, le .tex téléchargé l'est souvent avec
  // pdflatex. L'encodage T1 ne convient qu'au second : LuaLaTeX y lit chaque
  // caractère Unicode comme un numéro de case, si bien que « devient ń, »
  // devient ż, ° devient ř, et que œ, —, … ou € disparaissent sans erreur.
  // Sans fontenc, il garde son encodage Unicode natif (TU).
  lines.push('\\usepackage{iftex}');
  lines.push('\\ifPDFTeX');
  lines.push('  \\usepackage[utf8]{inputenc}');
  lines.push('  \\usepackage[T1]{fontenc}');
  lines.push('\\fi');
  lines.push('\\usepackage{lmodern}');
  lines.push(`\\usepackage[${language}]{babel}`);
  // Guillemets saisis directement : mêmes espaces insécables que \og et \fg,
  // sans les doubler, et sans toucher au texte des blocs de code.
  if (language === 'french') lines.push('\\frenchsetup{og=«, fg=»}');
  lines.push('\\usepackage{amsmath,amssymb}');
  const theorems = THEOREM_ENVIRONMENTS.filter(({ name }) => has(new RegExp(`\\\\begin\\{${name}\\}`)));
  // amsthm fournit aussi \qed et l'environnement proof.
  if (theorems.length > 0 || has(/\\qed\b|\\begin\{proof\}/)) lines.push('\\usepackage{amsthm}');
  if (has(/\\mathscr\b/)) lines.push('\\usepackage{mathrsfs}');
  if (has(/\\llbracket|\\rrbracket|\\llparenthesis/)) lines.push('\\usepackage{stmaryrd}');
  if (has(/\\includegraphics\b|\\animation(?:cadre)?\b/)) lines.push('\\usepackage{graphicx}');
  if (has(/\\begin\{(?:SaveVerbatim|Verbatim|BVerbatim)\}|\\BUseVerbatim\b|\\pythoncode\b/)) {
    lines.push('\\usepackage{fancyvrb}');
  }
  if (has(/\\begin\{tikzpicture\}/)) {
    lines.push('\\usepackage{tikz}');
    lines.push('\\usetikzlibrary{arrows,arrows.meta,calc,positioning,shapes,patterns,decorations.markings,decorations.pathmorphing}');
    if (has(/\\begin\{(?:axis|semilogxaxis|semilogyaxis|loglogaxis|polaraxis)\}|\\addplot\b/)) {
      lines.push('\\usepackage{pgfplots}');
      lines.push('\\pgfplotsset{compat=1.18}');
      // Courbes de niveau calculées par LuaTeX, sans programme externe.
      if (has(/contour lua\b/)) lines.push('\\usepgfplotslibrary{contourlua}');
    }
  } else if (has(/\\textcolor\b|\\definecolor\b|\\color[{[]|\\(?:column|row|cell)color\b/)) {
    lines.push('\\usepackage{xcolor}');
  }
  // Tableaux de variations et de signes (sources crouzet) ; tkz-tab charge
  // TikZ lui-même, un tableau hors tikzpicture compile donc aussi.
  if (has(/\\tkzTab[A-Z]/)) lines.push('\\usepackage{tkz-tab}');
  // Colonnes et cellules colorées de tableau, en « gray!20 » : colortbl
  // s'appuie sur le xcolor chargé ci-dessus, directement ou par TikZ.
  if (has(/\\(?:column|row|cell)color\b/)) lines.push('\\usepackage{colortbl}');
  // Listes à options, « \begin{itemize}[label=\textbullet] ».
  if (has(/\\begin\{(?:itemize|enumerate|description)\}\s*\[/)) lines.push('\\usepackage{enumitem}');
  if (has(/\\systeme\b/)) lines.push('\\usepackage{systeme}');
  // Paquets que le document de test d'Exercices charge pour les sources amscc.
  if (has(/\\euro\b/)) lines.push('\\usepackage{eurosym}');
  if (has(/\\numprint\b/)) lines.push('\\usepackage[autolanguage]{numprint}');
  if (has(/\\begin\{tcolorbox\}/)) lines.push('\\usepackage{tcolorbox}');
  if (has(/\\xymatrix\b/)) {
    // Le pilote PDF de xy exige les primitives de pdfTeX, que luatex85 rend à
    // LuaLaTeX ; l'option dvips compile aussi, mais sans tracer les flèches.
    lines.push('\\usepackage{luatex85}');
    lines.push('\\usepackage[all]{xy}');
  }
  // Résultats encadrés d'exo7 ; pandoc, qui produit le HTML du site, se
  // contente d'en garder le contenu.
  if (has(/\\shadowbox\b/)) lines.push('\\usepackage{fancybox}');
  if (has(/\\begin\{multicols\}/)) lines.push('\\usepackage{multicol}');
  if (has(/\\toprule|\\midrule|\\bottomrule/)) lines.push('\\usepackage{booktabs}');
  if (has(/\\SI\{|\\si\{|\\num\{|\\nombre\b/)) lines.push('\\usepackage{siunitx}');
  // Requis par les abréviations rédactionnelles (\va, \ssi…), qui rétablissent
  // l'espace que LaTeX avale après un nom de macro.
  if (has(/\\xspace\b/)) lines.push('\\usepackage{xspace}');
  lines.push(`\\usepackage[margin=${margin}]{geometry}`);
  if (has(/\\url\{|\\href\{|\\insertnotebook\b|\\animation(?:cadre)?\b/)) lines.push('\\usepackage[hidelinks]{hyperref}');
  if (has(/\\animation(?:cadre)?\b/)) lines.push('\\usepackage{qrcode}');

  if (theorems.length > 0) {
    lines.push('');
    lines.push('% Environnements employés par les exercices de cette liste');
    for (const { name, label, style } of theorems) {
      lines.push(`\\theoremstyle{${style}}`);
      lines.push(`\\newtheorem*{${name}}{${label}}`);
    }
  }

  // Commandes d'Exercices sans objet hors de ses feuilles imprimées : la mise
  // en colonnes selon l'affichage des solutions, le renvoi vers un exercice
  // similaire. Définies vides, comme \similaire l'est déjà là-bas.
  const layout = [
    ['colonnes', 3],
    ['fincolonnes', 3],
    ['similaire', 1],
  ].filter(([name]) => has(new RegExp(`\\\\${name}(?![a-zA-Z])`)));
  if (has(/\\nombre\b/)) {
    lines.push('');
    lines.push('% Nombre groupé par milliers, comme dans le préambule d\'Exercices ;');
    lines.push('% babel-french en définit un autre, qu\'il faut remplacer.');
    lines.push('\\providecommand{\\nombre}{}');
    lines.push('\\renewcommand{\\nombre}[1]{\\num[group-separator={\\,}, output-decimal-marker={,}]{#1}}');
  }

  if (layout.length > 0) {
    lines.push('');
    lines.push('% Commandes de mise en page d\'Exercices, sans objet ici');
    for (const [name, args] of layout) lines.push(`\\newcommand{\\${name}}[${args}]{}`);
  }

  if (has(/\\insertnotebook\b/)) {
    lines.push('');
    lines.push('% Notebooks archivés dans le dépôt Exercices, comme dans son préambule');
    lines.push(`\\newcommand{\\insertnotebook}[1]{\\href{${NOTEBOOK_BASE_URL}#1.ipynb}{${NOTEBOOK_LINK_LABEL}}}`);
  }

  if (has(/\\animation(?:cadre)?\b/)) {
    lines.push('');
    lines.push("% Les animations ne s'ouvrent qu'en ligne : la page en donne l'adresse, son");
    lines.push("% QR code et, s'il y en a une, une image fixe, comme le préambule d'Exercices");
    lines.push('% (_preambules/general.tex). \\animationcadre{figure}{nom}{légende}.');
    lines.push(
      '\\newcommand{\\animationcadre}[3]{\\par\\medskip\\noindent\\fbox{\\parbox{0.94\\linewidth}{' +
        '\\if\\relax\\detokenize{#1}\\relax\\else{\\centering#1\\par}\\medskip\\fi' +
        '\\parbox[c]{\\dimexpr\\linewidth-2.4cm\\relax}{' +
        `\\emph{Animation interactive : #3}\\\\\\url{${ANIMATION_PUBLIC_BASE_URL}#2}}\\hfill` +
        `\\parbox[c]{2cm}{\\qrcode[height=2cm]{${ANIMATION_PUBLIC_BASE_URL}#2}}}}\\par\\medskip}`,
    );
    lines.push(
      '\\newcommand{\\animation}[3][]{\\animationcadre{\\if\\relax\\detokenize{#1}\\relax\\else' +
        '\\includegraphics[width=0.6\\linewidth]{#1}\\fi}{#2}{#3}}',
    );
  }

  if (has(/\\pythoncode\b/)) {
    lines.push('');
    lines.push('% Extraits Python : même présentation que dans Exercices, l\'extrait');
    lines.push('% étant déclaré en SaveVerbatim avant l\'exercice qui l\'appelle.');
    lines.push(
      '\\newcommand{\\pythoncode}[2][]{\\ifcsname FV@SV@#2\\endcsname' +
        '\\fbox{\\BUseVerbatim[fontsize=\\small,#1]{#2}}' +
        '\\else\\fbox{\\ttfamily\\detokenize{#2}}\\fi}',
    );
  }

  if (has(/\\geogebra\b/)) {
    lines.push('');
    lines.push('% Les animations GeoGebra ne sont visibles qu\'en ligne');
    lines.push('\\newcommand{\\geogebra}[1]{\\par\\noindent\\emph{[Animation GeoGebra : \\texttt{#1}]}\\par}');
  }

  const operators = KATEX_NATIVE_OPERATORS.filter((name) => has(new RegExp(`\\\\${name}(?![a-zA-Z])`)));
  if (operators.length > 0) {
    lines.push('');
    lines.push('% Opérateurs connus de KaTeX, absents de LaTeX');
    for (const name of operators) lines.push(`\\providecommand{\\${name}}{\\operatorname{${name}}}`);
  }

  if (has(/\\imageEnLigne\b/)) {
    lines.push('');
    lines.push('% Figures que le compilateur en ligne ne peut pas recevoir :');
    lines.push('% téléchargez le .tex et compilez localement pour les obtenir.');
    lines.push(
      '\\newcommand{\\imageEnLigneBoite}[1]{\\fbox{\\parbox{0.92\\linewidth}' +
        '{\\centering\\small Figure disponible en ligne\\\\\\texttt{#1}}}}',
    );
    // exo7 centre ses figures par « $$\includegraphics{…}$$ » : l'encart doit
    // donc aussi pouvoir prendre place dans une formule, où \par est interdit.
    lines.push(
      '\\newcommand{\\imageEnLigne}[1]{\\ifmmode\\mbox{\\imageEnLigneBoite{#1}}' +
        '\\else\\par\\noindent\\imageEnLigneBoite{#1}\\par\\fi}',
    );
  }

  if (usedMacros.length > 0) {
    lines.push('');
    lines.push('% Macros utilisées par les exercices de cette liste');
    lines.push(...usedMacros);
  }

  lines.push('');
  lines.push(`\\title{${latexEscapeText(docTitle)}}`);
  lines.push('\\date{}');
  lines.push('\\author{}');

  return lines;
}

/**
 * Génère le document LaTeX complet et les ancres de navigation.
 *
 * @param {Object[]} exercises — liste d'objets exercice (format listStore)
 * @param {string}   title     — titre de la liste
 * @param {LatexExportOptions} options
 * @returns {{ source: string, anchors: { uuid: string, title: string, index: number, line: number }[], images: { localPath: string, url: string }[], skippedImages: { url: string, extension: string }[] }}
 *   `images` : fichiers à fournir avec le .tex pour que le document compile
 *   avec ses illustrations.
 *   `skippedImages` : figures remplacées par un encart faute de format
 *   transportable (mode `remote` uniquement).
 *   `line` : numéro de ligne (1-indexé) du début de l'exercice dans `source`.
 */
/**
 * Niveaux de titre LaTeX, du plus englobant au plus fin.
 *
 * Une fiche apporte un ou plusieurs niveaux de sections au-dessus des
 * exercices ; une liste ordinaire n'en apporte aucun, et ses exercices restent
 * alors en `\section*` — l'export d'une liste sans section est identique à ce
 * qu'il était.
 */
const HEADING_COMMANDS = ['\\section*', '\\subsection*', '\\subsubsection*', '\\paragraph*'];

function headingCommand(level) {
  return HEADING_COMMANDS[Math.min(level, HEADING_COMMANDS.length - 1)];
}

/**
 * Chemin de sections d'une entrée de liste.
 *
 * `sectionPath` vient d'une fiche ; `section` seul suffit pour une entrée
 * ajoutée à la main. Les deux sont facultatifs.
 */
function exerciseSectionPath(ex) {
  const path = Array.isArray(ex?.sectionPath) ? ex.sectionPath : (ex?.section ? [ex.section] : []);
  return path.filter((part) => typeof part === 'string' && part.trim()).map((part) => part.trim());
}

export function buildLatexExport(exercises, title, options = {}) {
  const {
    includeHints = true,
    includeSolutions = true,
    solutionsAtEnd = false,
    artifactsMap = {},
    origin = '',
    hintLabel = 'Indication.',
    solutionLabel = 'Solution.',
    imageMode = 'files',
  } = options;

  const docTitle = title || "Liste d'exercices";
  const list = exercises || [];

  // La profondeur de sections de la liste décale d'autant le niveau de titre
  // des exercices : à zéro — une liste ordinaire — rien ne change.
  const sectionPaths = list.map(exerciseSectionPath);
  const sectionDepth = Math.min(
    sectionPaths.reduce((max, path) => Math.max(max, path.length), 0),
    HEADING_COMMANDS.length - 1,
  );
  let previousPath = [];

  const body = [];
  const anchors = [];
  const allImages = [];
  const skippedImages = [];
  // Réponses collectées pour la section finale : { num, title, items: [{label, latex}] }
  const deferredSolutions = [];

  list.forEach((ex, i) => {
    const num = i + 1;
    const artifacts = artifactsMap[ex.uuid];
    const exTitle = ex.title || `Exercice ${num}`;

    if (body.length > 0) body.push('');

    // Titres de sections de la fiche. On n'émet que ce qui change depuis
    // l'exercice précédent, ancêtres compris : deux exercices d'une même
    // section ne réimpriment pas son titre.
    const sectionPath = sectionPaths[i];
    let divergence = 0;
    while (divergence < sectionPath.length
      && divergence < previousPath.length
      && sectionPath[divergence] === previousPath[divergence]) divergence++;
    // Remonter d'un niveau sans rien émettre laisserait l'exercice sous le
    // titre plus fin qui précède : dans ce cas, réimprimer le sien.
    if (divergence === sectionPath.length && previousPath.length > sectionPath.length && sectionPath.length > 0) {
      divergence = sectionPath.length - 1;
    }
    for (let level = divergence; level < sectionPath.length; level++) {
      body.push(SEPARATOR);
      body.push(commentLine(sectionPath.slice(0, level + 1).join(' > ')));
      body.push(SEPARATOR);
      // Un titre de fiche est déjà du LaTeX — « Propriétés de $\Nn$ » — et ne
      // doit donc pas être échappé comme le serait un titre d'exercice.
      body.push(`${headingCommand(level)}{${normalizeLatexTypography(sectionPath[level])}}`);
      body.push('');
    }
    previousPath = sectionPath;

    // En-tête de navigation
    anchors.push({ uuid: ex.uuid, title: exTitle, index: i, line: body.length + 1 });
    body.push(SEPARATOR);
    body.push(commentLine(`Exercice ${num} — ${exTitle}  [${ex.uuid}]`));
    const meta = [ex.chapter, ex.author, ex.level, ex.difficulty ? `difficulté ${ex.difficulty}/5` : '']
      .filter(Boolean).join(' — ');
    if (meta) body.push(commentLine(meta));
    for (const contribution of Array.isArray(ex.ai_contributions) ? ex.ai_contributions : []) {
      if (contribution?.model) body.push(commentLine(formatIaContribution(contribution)));
    }
    body.push(SEPARATOR);

    // Réécriture des images + collecte des fichiers requis
    const rewriteBlock = (latex) => {
      const { latex: rewritten, required, skipped } = rewriteImagePaths(latex, artifacts, imageMode);
      for (const r of required) {
        if (!allImages.some((im) => im.localPath === r.localPath)) allImages.push(r);
      }
      for (const s of skipped) {
        if (!skippedImages.some((im) => im.url === s.url)) skippedImages.push(s);
      }
      return rewritten;
    };

    const rawLatex = exerciseRawLatex(ex);
    const inlinePython = pythonCodeFiles(
      exerciseContent(ex).filter((b) => b?.type !== 'code').map((b) => b.latex || '').join('\n'),
    );

    // Blocs de code SaveVerbatim requis par cet exercice
    const codeBlocks = requiredCodeBlocks(rawLatex, artifacts);
    if (codeBlocks.length > 0) {
      body.push('');
      for (const code of codeBlocks) {
        body.push(commentLine(`Code ${code.language || 'texte'}`));
        body.push(`\\begin{SaveVerbatim}{${code.name}}`);
        body.push(...String(code.content || '').split('\n'));
        body.push('\\end{SaveVerbatim}');
      }
    }

    body.push('');
    body.push(`${headingCommand(sectionDepth)}{Exercice ${num} — ${latexEscapeText(exTitle)}}`);
    body.push('');

    const groups = groupContentBlocks(exerciseContent(ex));
    const isQuestionGroup = (g) => g.question?.type === 'question';
    const questionIndices = groups
      .map((g, gi) => (isQuestionGroup(g) ? gi : -1))
      .filter((gi) => gi >= 0);
    const useEnumerate = questionIndices.length >= 2;
    const lastQuestionIndex = questionIndices.length > 0 ? questionIndices[questionIndices.length - 1] : -1;

    const exSolutions = [];
    let questionNumber = 0;
    let inEnumerate = false;

    const pushBlockLatex = (block, indent = '') => {
      let latex = rewriteBlock(dedentLatex(blockToLatex(block)));
      if (block?.type !== 'code') latex = normalizeLatexForCompilation(latex);
      if (block?.type === 'code') {
        body.push(...codeBlockLines(latex, inlinePython, indent));
      } else {
        body.push(...latex.split('\n').map((l) => (l ? indent + l : l)));
      }
    };

    const pushLabelled = (label, blocks, indent) => {
      body.push('');
      // L'intitulé est un petit paragraphe autonome : il ne se confond pas
      // avec le texte qui suit et reste correct si le bloc débute par une
      // formule affichée, un tableau ou un autre environnement.
      body.push(`${indent}${labelledBlockPrefix(label).trimEnd()}`);
      blocks.forEach((b) => pushBlockLatex(b, indent));
    };

    groups.forEach((group, gi) => {
      const isQuestion = isQuestionGroup(group);

      if (isQuestion) {
        questionNumber++;
        if (useEnumerate && !inEnumerate) {
          body.push('\\begin{enumerate}');
          inEnumerate = true;
        }
        if (useEnumerate) {
          body.push('');
          body.push('  \\item');
        }
      } else if (inEnumerate && gi > lastQuestionIndex) {
        // Plus aucune question à venir : on peut refermer la liste
        body.push('\\end{enumerate}');
        body.push('');
        inEnumerate = false;
      } else if (inEnumerate) {
        // Texte intercalé entre deux questions : reste dans la liste
        // pour préserver la numérotation
        body.push('');
      }

      const indent = inEnumerate ? '  ' : '';

      if (group.question) {
        pushBlockLatex(group.question, indent);
        if (!inEnumerate) body.push('');
      }

      if (includeHints && group.hints.length > 0) {
        pushLabelled(hintLabel, group.hints, indent);
      }

      if (includeSolutions && group.solutions.length > 0) {
        if (solutionsAtEnd) {
          exSolutions.push({
            label: isQuestion && useEnumerate ? `Question ${questionNumber}.` : '',
            blocks: group.solutions,
          });
        } else {
          pushLabelled(solutionLabel, group.solutions, indent);
        }
      }
    });

    if (inEnumerate) {
      body.push('\\end{enumerate}');
    }

    if (exSolutions.length > 0) {
      deferredSolutions.push({ num, title: exTitle, items: exSolutions, rewriteBlock, inlinePython });
    }
  });

  // Section finale des réponses regroupées
  if (includeSolutions && solutionsAtEnd && deferredSolutions.length > 0) {
    body.push('');
    body.push(SEPARATOR);
    body.push(commentLine('Réponses'));
    body.push(SEPARATOR);
    body.push('');
    body.push('\\clearpage');
    body.push('\\section*{Réponses}');

    for (const sol of deferredSolutions) {
      body.push('');
      body.push(`\\subsection*{Exercice ${sol.num} — ${latexEscapeText(sol.title)}}`);
      sol.items.forEach((item, idx) => {
        if (idx > 0 || item.label) body.push('');
        if (item.label) {
          body.push(`\\par\\medskip\\noindent\\textbf{${item.label}}`);
        }
        item.blocks.forEach((b) => {
          let latex = sol.rewriteBlock(dedentLatex(blockToLatex(b)));
          if (b?.type !== 'code') latex = normalizeLatexForCompilation(latex);
          if (b?.type === 'code') {
            body.push(...codeBlockLines(latex, sol.inlinePython));
          } else {
            body.push(...latex.split('\n'));
          }
        });
      });
    }
  }

  const bodyText = body.join('\n');
  const preamble = buildPreamble(bodyText, docTitle, options);

  // En-tête du fichier
  const header = [SEPARATOR];
  header.push(commentLine(docTitle));
  const sectionCount = sectionPaths.filter(
    (path, index) => path.length && path.join(' > ') !== sectionPaths[index - 1]?.join(' > ')).length;
  header.push(commentLine(`Généré par OpenYourMath — ${list.length} exercice${list.length > 1 ? 's' : ''}`
    + (sectionCount ? ` en ${sectionCount} section${sectionCount > 1 ? 's' : ''}` : '')));
  const optsDesc = [
    includeHints ? 'indications incluses' : 'sans indications',
    includeSolutions ? (solutionsAtEnd ? 'réponses regroupées à la fin' : 'réponses incluses') : 'sans réponses',
  ].join(', ');
  header.push(commentLine(optsDesc));
  if (allImages.length > 0) {
    header.push('%');
    header.push(commentLine('Images requises — à placer à côté du fichier .tex :'));
    for (const img of allImages) {
      header.push(commentLine(`${img.localPath}  ←  ${origin}${img.url}`));
    }
  }
  header.push(SEPARATOR);
  header.push('');

  const preambleLines = [...header, ...preamble, '', '\\begin{document}', '\\maketitle', ''];

  const source = [...preambleLines, ...body, '', '\\end{document}', ''].join('\n');

  const offset = preambleLines.length;
  const shiftedAnchors = anchors.map((a) => ({ ...a, line: a.line + offset }));

  return { source, anchors: shiftedAnchors, images: allImages, skippedImages };
}

/**
 * Génère un document LaTeX complet à partir d'une liste d'exercices.
 * (wrapper rétro-compatible autour de buildLatexExport)
 * @param {Object[]} exercises
 * @param {string}   title
 * @param {LatexExportOptions} options
 * @returns {string}
 */
export function generateLatexDocument(exercises, title, options = {}) {
  return buildLatexExport(exercises, title, options).source;
}

/**
 * Nom de fichier d'un export, dérivé de son titre.
 *
 * Point unique de normalisation : l'interface qui affiche le nom du document
 * et le téléchargement qui l'écrit sur le disque doivent s'accorder.
 *
 * @param {string} title       — titre de la liste ou de l'exercice
 * @param {string} [fallback]  — nom utilisé si le titre ne produit rien
 * @returns {string} nom de fichier sans extension
 */
export function latexFileName(title, fallback = 'exercices') {
  const slug = String(title || '')
    // Les ligatures sont des caractères à part entière, sans décomposition
    // canonique : la normalisation ne les atteint pas, il faut les nommer.
    .replace(/œ/g, 'oe').replace(/Œ/g, 'OE')
    .replace(/æ/g, 'ae').replace(/Æ/g, 'AE')
    .replace(/ß/g, 'ss')
    // NFD sépare chaque lettre de son diacritique, qui devient un caractère
    // distinct du bloc U+0300–U+036F et peut donc être retiré seul. Sans cela
    // « Équations » perdait son initiale : le É devenait un « _ », que le
    // nettoyage des bords supprimait ensuite.
    .normalize('NFD')
    .replace(/[\u0300-\u036F]/g, '')
    .replace(/[^a-z0-9\-_]/gi, '_')
    .replace(/_{2,}/g, '_')
    .replace(/^_+|_+$/g, '')
    .toLowerCase();
  return slug || fallback;
}

/**
 * Déclenche le téléchargement d'un fichier .tex dans le navigateur.
 * @param {string} content  — contenu LaTeX
 * @param {string} basename — nom de fichier sans extension
 */
export function downloadTexFile(content, basename = 'exercices') {
  const filename = latexFileName(basename);
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}.tex`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
