// src/lib/iaContributions.js
// Champ \ia{} des sources d'exercices (format validé dans exobase#4) :
//   \ia{Claude Opus 5.5 (Anthropic) ; correction ; 2026-12-05}
// modèle et version, rôle, date ; répétable. Une IA n'est pas un auteur :
// elle n'entre ni dans \auteur{} ni dans authors.json et ne change pas la
// licence. Module partagé par scripts/parse-latex.js et le site.

/**
 * Lit la valeur d'un champ \ia{}.
 * @param {string} raw — texte entre les accolades
 * @returns {{ model: string, role: string, date: string } | null}
 */
export function parseIaContribution(raw) {
  const parts = String(raw ?? '')
    .split(';')
    .map((s) => s.trim());
  const [model = '', role = '', date = ''] = parts;
  if (!model) return null;
  return { model, role, date };
}

/** Lit la colonne ai_contributions (JSON) de la base ; [] si vide ou invalide. */
export function parseIaContributionsJson(json) {
  if (!json) return [];
  try {
    const list = JSON.parse(json);
    return Array.isArray(list) ? list.filter((c) => c && c.model) : [];
  } catch {
    return [];
  }
}

/** Date ISO (AAAA-MM-JJ) en français (« 5 décembre 2026 ») ; sinon telle quelle. */
function formatDate(date) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(date || '').trim());
  if (!m) return String(date || '').trim();
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

/**
 * Modèle, puis rôle et date, pour une ligne « IA » de métadonnées :
 * « Claude Opus 5.5 (Anthropic) — correction, 12 décembre 2026 ».
 * @param {{ model: string, role?: string, date?: string }} c
 */
export function formatIaDetail(c) {
  const tail = [String(c?.role || '').trim(), formatDate(c?.date)].filter(Boolean).join(', ');
  return tail ? `${c.model} — ${tail}` : String(c?.model || '');
}

/**
 * Libellé d'affichage : « Correction par IA : Claude Opus 5.5 (Anthropic), 12 décembre 2026 ».
 * @param {{ model: string, role?: string, date?: string }} c
 */
export function formatIaContribution(c) {
  const role = String(c?.role || '').trim();
  const head = role ? `${role.charAt(0).toUpperCase()}${role.slice(1)} par IA` : 'Contribution d’IA';
  const date = formatDate(c?.date);
  return `${head} : ${c.model}${date ? `, ${date}` : ''}`;
}
