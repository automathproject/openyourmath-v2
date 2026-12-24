// Le volet des mille nuits : un carré par nuit, le compte en cours, ce qu’il faut retenir.
import { compter } from "./scene/nuits.js";

const nombre = (n) => n.toLocaleString("fr-FR");
const COLONNES = 50, CASE = 12;
export const volet = (total) => `<div id="nuits" hidden><h2>La nuit, ${nombre(total)} fois</h2>
<p id="nuits-compte" aria-hidden="true"></p><canvas id="nuits-grille" width="${COLONNES * CASE}" height="${Math.ceil(total / COLONNES) * CASE}" role="img" aria-label="Un carré par nuit : vert sans incident, rouge avec au moins un incident"></canvas>
<p id="nuits-dit" role="status"></p>
<p class="commandes"><button type="button" data-nuits="bout">Aller au bout</button><button type="button" data-nuits="encore">Rejouer</button><button type="button" data-nuits="poste">Retour au poste</button></p></div>`;

const enumerer = (l) => (l.length > 1 ? l.slice(0, -1).join(", ") + " et " + l.at(-1) : l[0]);
// Le commentaire d’une nuit suivie de près, une fois finie.
export function direNuit({ lignes, journal }, n) {
  const incidents = lignes.filter((_, i) => (journal[n] >> i) & 1).map((l) => l.incident.toLowerCase());
  return incidents.length
    ? `Nuit ${n + 1} : ${enumerer(incidents)}.`
    : `Nuit ${n + 1} : aucun incident.${n ? "" : " Une seule nuit ne dit pas si vos décisions étaient bonnes."}`;
}
export function direBilan({ lignes, journal, total }) {
  const { sans, parLieu } = compter(journal, total, lignes.length);
  const touchees = total - sans, incidents = parLieu.reduce((s, n) => s + n, 0);
  const pire = Math.max(...parLieu);
  if (!touchees) return `Aucun incident en ${nombre(total)} nuits.`;
  if (lignes.length === 1) return `Une seule décision compte ici : ${nombre(touchees)} nuits sur ${nombre(total)} ont un incident.`;
  return `Chaque colonne compte les incidents d’un lieu. La plus haute en a ${nombre(pire)}, mais ${nombre(touchees)} nuits en ont au moins un : les risques s’accumulent.${incidents > touchees ? ` Le total des colonnes, ${nombre(incidents)}, est plus grand encore, car certaines nuits ont plusieurs incidents.` : ""}`;
}

// etat : { vues, nuit, fini } envoyé par la scène à chaque changement.
export function afficherNuits(racine, data, { vues, nuit, fini }) {
  const { sans } = compter(data.journal, vues, data.lignes.length);
  racine.querySelector("#nuits-compte").innerHTML = `<b>${nombre(sans)}</b> ${sans > 1 ? "nuits" : "nuit"} sans incident sur <b>${nombre(vues)}</b>`;
  const c = racine.querySelector("#nuits-grille").getContext("2d");
  for (let n = 0; n < data.total; n++) {
    c.fillStyle = n >= vues ? "#22324c" : data.journal[n] ? "#ff7a5c" : "#7fd6a4";
    c.fillRect((n % COLONNES) * CASE + 1, Math.floor(n / COLONNES) * CASE + 1, CASE - 2, CASE - 2);
  }
  const dit = fini ? direBilan(data) : nuit === undefined ? "Les nuits suivantes défilent." : vues > nuit ? direNuit(data, nuit) : `Nuit ${nuit + 1} : le convoi prend la route.`;
  const zone = racine.querySelector("#nuits-dit");
  if (zone.textContent !== dit) zone.textContent = dit;
  racine.querySelector("[data-nuits=bout]").hidden = !!fini;
  racine.querySelector("[data-nuits=encore]").hidden = !fini || matchMedia("(prefers-reduced-motion:reduce)").matches;
}
