// Texte mêlé de formules : « $…$ » dans une phrase, le reste est échappé.
// Les espaces devant « ? ! : ; » » deviennent insécables. KaTeX est servi par le jeu, sans CDN. Charger aussi kit/katex/katex.min.css.
import "./katex/katex.min.js";
import { esc } from "./forms.js";
const { katex } = globalThis;

// Un bloc passe entier à la ligne suivante ; il ne se coupe que s’il est plus large qu’elle.
const bloc = (html) => `<span style="display:inline-block;max-width:100%;white-space:normal">${html}</span>`;

// KaTeX permet une coupure après chaque signe, même entre parenthèses. On réunit ses morceaux :
// d’abord les parenthèses, puis les membres, pour couper de préférence après « = » ou « ≤ ».
export const souder = (html) => {
  const debut = '<span class="katex-html" aria-hidden="true">';
  const i = html.indexOf(debut) + debut.length;
  const fin = html.length - "</span></span>".length;
  const bases = html.slice(i, fin).split(/(?=<span class="katex-base">)/);
  if (i < debut.length || bases.length < 2) return html;
  const membres = [];
  let membre = [], groupe = [], profondeur = 0;
  const fermer = () => {
    if (groupe.length) membre.push(groupe.length > 1 ? bloc(groupe.join("")) : groupe[0]);
    groupe = [];
  };
  const finir = () => {
    fermer();
    if (membre.length) membres.push(membre.length > 1 ? bloc(membre.join("")) : membre[0]);
    membre = [];
  };
  for (const b of bases) {
    groupe.push(b);
    for (const c of b.replace(/<[^>]*>/g, "")) profondeur += "({".includes(c) ? 1 : ")}".includes(c) ? -1 : 0;
    if (profondeur > 0) continue;
    profondeur = 0;
    fermer();
    if (/<span class="mrel">[^<]*<\/span>(<span class="mspace"[^>]*><\/span>)?<\/span>$/.test(b)) finir();
  }
  finir();
  return html.slice(0, i) + membres.join("") + html.slice(fin);
};

// Une formule reste avec la ponctuation qui la suit, et un nombre avec son unité.
export const math = (text) => {
  const parts = String(text ?? "").split("$");
  let html = "";
  for (let i = 0; i < parts.length; i++) {
    if (i % 2 === 0) {
      html += esc(parts[i].replace(/ (?=[?!:;»])/g, "\u00a0").replace(/« /g, "«\u00a0"));
      continue;
    }
    const formule = souder(katex.renderToString(parts[i], { throwOnError: false }));
    const nombre = /^[\d{},\\ ]+$/.test(parts[i]);
    const suite = parts[i + 1]?.match(nombre ? /^((?: ?[?!:;».,)]+)+| (?!(?:à|et|ou|car|si) )[\p{L}%]+[.,)]*)/u : /^(?: ?[?!:;».,)]+)+/u)?.[0] ?? "";
    if (suite) parts[i + 1] = parts[i + 1].slice(suite.length);
    html += bloc(formule + esc(suite.replaceAll(" ", "\u00a0")));
  }
  return html;
};
