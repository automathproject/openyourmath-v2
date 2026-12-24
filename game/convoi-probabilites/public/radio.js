// La radio : le sergent donne une piste, l’adjudante une méthode. Le central remplace
// celui des deux qui défend déjà un avis dans la question. Les textes arrivent du
// serveur au moment de l’appel ; certaines pistes ont un dessin à manipuler.
import { esc } from "./kit/forms.js";
import { parler } from "./portrait.js";
import { INDICES, indice } from "./indices.js";

// L’icône et la couleur sont les mêmes sur le bouton et dans le volet : on sait d’où vient
// le texte, et qu’il ne fait pas partie de l’énoncé.
const ONDES = `<svg class="ondes" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 15.5a5 5 0 0 1 0-7M15.5 8.5a5 5 0 0 1 0 7M5.5 18.5a9.2 9.2 0 0 1 0-13M18.5 5.5a9.2 9.2 0 0 1 0 13"/><circle cx="12" cy="12" r="2"/></svg>`;
const nom = (qui) => qui[0].toLowerCase() + qui.slice(1);

// Avec la méthode, le dessin se replie si la place manque : voir ajuster() dans ecran.js.
const dessin = (repli) => (repli ? `<details class="repli" open><summary>Revoir le dessin</summary><div class="visuel"></div></details>` : `<div class="visuel"></div>`);

export const boutonRadio = ({ recus, suite }) =>
  `<button type="button" class="radio" data-radio>${ONDES}${recus.length ? "Relire la piste" : `Appeler ${esc(nom(suite.qui))}`}</button>`;

export function afficherRadio(hote, e, { appeler, fermer }) {
  const { recus = [], suite } = e?.radio ?? {};
  if (!recus.length) return void hote.replaceChildren();
  hote.innerHTML = `<h2 tabindex="-1">${ONDES}<span>Appel radio</span><b>${recus[1] ? "Indices" : "Indice"}</b></h2>${parler(recus[0])}${INDICES[e.id] ? dessin(!!recus[1]) : ""}${recus[1] ? parler(recus[1]) : ""}
<p class="pied">${suite ? `<button type="button" class="radio" id="methode">${ONDES}Appeler ${esc(nom(suite.qui))}</button>` : ""}<button type="button" id="raccrocher">Revenir à la question</button>${suite ? `<small>${esc(suite.qui)} donne une méthode.${suite.cout ? " Cet appel fait perdre le bonus de rapidité, pas de points." : ""}</small>` : ""}</p>`;
  if (INDICES[e.id]) indice(hote.querySelector(".visuel"), e.id);
  if (suite) hote.querySelector("#methode").onclick = () => appeler(suite.niveau);
  hote.querySelector("#raccrocher").onclick = fermer;
}
