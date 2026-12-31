// Code Python coloré, sur fond noir : charger aussi kit/code.css. Sans dépendance ni accès à la page :
// le module sert aux jeux, au site et à Node. Le code n’est jamais exécuté, tout est échappé.
import { esc } from "./forms.js";

const MOTS = "and as assert async await break case class continue def del elif else except finally for from global if import in is lambda match nonlocal not or pass raise return try while with yield";
const CONSTANTES = "True False None self";
const ensemble = (mots) => new Set(mots.split(" "));
const mots = ensemble(MOTS), constantes = ensemble(CONSTANTES);

// Dans l’ordre : commentaire, chaîne (triple d’abord), nombre, nom.
const JETONS = new RegExp(
  [
    /(?<commentaire>#[^\n]*)/,
    /(?<chaine>\b(?:[rbfu]|[bf]r|r[bf])?(?:"""[^]*?(?:"""|$)|'''[^]*?(?:'''|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|"""[^]*?(?:"""|$)|'''[^]*?(?:'''|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)/i,
    /(?<nombre>(?<![\p{L}\d_])(?:0[xob][\da-f_]+|(?:\d[\d_]*\.?[\d_]*|\.\d[\d_]*)(?:e[+-]?\d+)?j?))/iu,
    /(?<nom>[\p{L}_][\p{L}\d_]*)/u,
  ].map((r) => r.source).join("|"),
  "giu",
);
const genre = (nom, suite) =>
  mots.has(nom) ? "mot" : constantes.has(nom) ? "constante" : /^\s*\(/.test(suite) ? "fonction" : "";

export function colorerPython(texte) {
  const source = String(texte ?? "");
  let html = "", debut = 0;
  for (const m of source.matchAll(JETONS)) {
    const { commentaire, chaine, nombre } = m.groups;
    const fin = m.index + m[0].length;
    const classe = commentaire !== undefined ? "commentaire" : chaine !== undefined ? "chaine" : nombre !== undefined ? "nombre" : genre(m[0], source.slice(fin, fin + 20));
    html += esc(source.slice(debut, m.index)) + (classe ? `<span class="py-${classe}">${esc(m[0])}</span>` : esc(m[0]));
    debut = fin;
  }
  return html + esc(source.slice(debut));
}

// Un programme : il défile dans son cadre s’il est plus large que l’écran.
export const blocPython = (texte) =>
  `<pre class="python" tabindex="0" aria-label="Code Python"><code>${colorerPython(texte)}</code></pre>`;

// Une phrase où `…` entoure du code. Une phrase faite d’un seul code devient une ligne sur fond noir ;
// un nom cité dans le texte garde un fond clair. rendre : affichage du reste, par exemple math().
export function texteEtCode(texte, rendre = esc) {
  const source = String(texte ?? "");
  const seul = /^`([^`]+)`$/.exec(source);
  if (seul) return `<code class="python">${colorerPython(seul[1])}</code>`;
  return source
    .split(/`([^`]+)`/)
    .map((x, k) => (k % 2 ? `<code class="python-cite">${esc(x)}</code>` : rendre(x)))
    .join("");
}
