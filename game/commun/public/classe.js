// La classe du joueur, facultative : champ d’inscription, correction ensuite, affichage.
// Charger aussi kit/classe.css. Côté moteur : classes: true dans le scénario, player.classe dans la vue.
import { esc } from "./forms.js";

/** Le champ à placer dans le formulaire d’inscription ; il envoie « classe » avec l’action join. */
export const champClasse = (valeur = "") =>
  `<label>Classe (facultatif)<input name="classe" maxlength="24" autocomplete="off" value="${esc(valeur)}"></label>`;

/** Le nom d’un joueur, suivi de sa classe s’il en a donné une. */
export const avecClasse = ({ name, classe }) => esc(name) + (classe ? ` <small class="classe">${esc(classe)}</small>` : "");

/** À montrer au joueur : sa classe, à ajouter ou à corriger tant que la partie n’est pas close. */
export function maClasse({ classe }, close = false) {
  if (close) return classe ? `<p class="ma-classe">Classe : ${esc(classe)}</p>` : "";
  return `<details class="ma-classe"><summary>${classe ? `Classe : ${esc(classe)}` : "Indiquer ma classe"}</summary><form data-classe>${champClasse(classe)}<button>Enregistrer</button></form></details>`;
}

/** Une fois par page. enregistrer(classe) envoie l’action « classe » et affiche la vue reçue. */
export function brancherClasse(enregistrer) {
  document.addEventListener("submit", async (ev) => {
    if (!ev.target.matches("[data-classe]")) return;
    ev.preventDefault();
    await enregistrer(ev.target.elements.classe.value);
    // Après un refus, la saisie reste ouverte ; la page a pu être redessinée entre-temps.
    const choix = document.querySelector("details.ma-classe");
    if (!choix || choix.querySelector("input").value !== choix.querySelector("input").defaultValue) return;
    choix.open = false;
    choix.firstElementChild.focus({ preventScroll: true });
  });
}
