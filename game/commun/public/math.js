// Texte mêlé de formules : « $…$ » dans une phrase, le reste est échappé.
// Les espaces devant « ? ! : ; » » deviennent insécables. KaTeX est servi par le jeu, sans CDN. Charger aussi kit/katex/katex.min.css.
import "./katex/katex.min.js";
import { esc } from "./forms.js";
const { katex } = globalThis;

// Une formule courte reste sur la même ligne que la ponctuation qui la suit.
export const math = (text) => {
  const parts = String(text ?? "").split("$");
  let html = "";
  for (let i = 0; i < parts.length; i++) {
    if (i % 2 === 0) {
      html += esc(parts[i].replace(/ (?=[?!:;»])/g, "\u00a0").replace(/« /g, "«\u00a0"));
      continue;
    }
    const formule = katex.renderToString(parts[i], { throwOnError: false });
    const fin = parts[i].length < 25 && parts[i + 1]?.match(/^ ?[?!:;».,]+/)?.[0];
    if (fin) parts[i + 1] = parts[i + 1].slice(fin.length);
    html += fin
      ? `<span style="white-space:nowrap">${formule}${esc(fin.replace(" ", "\u00a0"))}</span>`
      : formule;
  }
  return html;
};
