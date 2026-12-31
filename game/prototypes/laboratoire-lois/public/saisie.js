// Champ de réponse : MathLive, réglé par champ.js du site. S’il ne se charge pas, un champ de
// texte le remplace, et le moteur lit aussi « 3*sqrt(n)/2 ».
import { creerChamp } from "./vendor/champ.js";

let mathlive;
const charger = () =>
  (mathlive ??= import("./vendor/mathlive.min.js").catch((err) => {
    mathlive = undefined;
    throw err;
  }));

export const fermerClavier = () => window.mathVirtualKeyboard?.hide();

// Rend { valeur, detruire, texte } ; rien si la page a changé pendant le chargement.
export async function monterChamp(hote, options) {
  let MathfieldElement;
  try {
    ({ MathfieldElement } = await charger());
  } catch {
    if (hote.isConnected) return champTexte(hote, options);
    return;
  }
  if (hote.isConnected) return creerChamp(hote, { MathfieldElement, ...options });
}

function champTexte(hote, { libelle, valeur = "", surSaisie, surValidation }) {
  const champ = Object.assign(document.createElement("input"), { type: "text", value: valeur, autocomplete: "off", autocapitalize: "off", spellcheck: false });
  champ.setAttribute("aria-label", libelle);
  champ.oninput = () => surSaisie(champ.value);
  champ.onkeydown = (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    surValidation();
  };
  hote.replaceChildren(champ);
  return { texte: true, get valeur() { return champ.value; }, detruire: () => champ.remove() };
}
