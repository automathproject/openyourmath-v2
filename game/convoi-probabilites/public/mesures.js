// Le volet « Essayer » de la mission 9 : reconnaître la sorte de son appareil en mesurant
// une cible connue, avant de parier. Le serveur tient la règle et les mesures.
import { esc } from "./kit/forms.js";

const dec = (x) => x.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const DEMI = 6; // mètres montrés de part et d’autre de la vraie distance
const points = (n) => `${n} point${n > 1 ? "s" : ""}`;

// La bande claire s’étend à un écart type annoncé, 2 m, de chaque côté.
function axe({ valeurs: v, distance: d }) {
  const X = (x) => 160 + (Math.max(-DEMI, Math.min(DEMI, x - d)) * 140) / DEMI;
  const loin = v.filter((x) => Math.abs(x - d) > DEMI);
  return `<svg viewBox="0 0 320 42" role="img" aria-label="Vraie distance : ${d} m. ${v.length ? `Mesures, en mètres : ${v.map(dec).join(" ; ")}.` : "Aucune mesure."}">
<rect x="${X(d - 2)}" y="3" width="${X(d + 2) - X(d - 2)}" height="24" class="bande"/><path d="M20 15H300" class="ligne"/><path d="M160 1V29" class="centre"/>${v.map((x, k) => `<circle cx="${X(x).toFixed(1)}" cy="15" r="5" class="${k === v.length - 1 ? "dernier" : ""}"/>`).join("")}
<text x="160" y="40" text-anchor="middle">vraie distance ${d} m</text><text x="${X(d - 2) - 14}" y="40" text-anchor="end">−2 m</text><text x="${X(d + 2) + 14}" y="40">+2 m</text></svg>${loin.length ? `<p class="loin">Hors du dessin : ${loin.map(dec).join(" ; ")} m</p>` : ""}`;
}
// Ce qu’il faut reconnaître : l’allure des mesures pour chaque sorte d’appareil.
function modele(nom, points, loin) {
  return `<figure><svg viewBox="0 0 150 22" aria-hidden="true"><path d="M4 11H146" class="ligne"/><path d="M62 2V20" class="centre"/>${points.map((x) => `<circle cx="${62 + x}" cy="11" r="4"/>`).join("")}${loin ? `<circle cx="140" cy="11" r="4" class="rate"/>` : ""}</svg><figcaption>${nom}</figcaption></figure>`;
}
const MODELES = `<div class="modeles">${modele("<b>Sorte 1</b> · un peu faux à chaque fois", [-44, -27, -14, 6, 19, 33, 49])}${modele("<b>Sorte 2</b> · juste, sauf rares erreurs énormes", [-9, -5, -2, 1, 4, 7, 10], true)}</div>`;
// La consigne suit l’avancée : toujours un seul geste à faire.
function consigne({ valeurs: { length: n }, distance, reste }) {
  if (!n) return `Mesurez une cible placée à ${distance} m exactement\u00a0: de combien l’appareil se trompe-t-il\u00a0?`;
  if (!reste) return "Vous avez pris toutes les mesures d’essai. À vous de choisir.";
  if (n === 1) return "Un seul point dit peu de chose. Mesurez encore, ou tentez votre chance.";
  return "À quelle sorte vos points ressemblent-ils\u00a0? Si vous hésitez, mesurez encore. Sinon, choisissez.";
}

export function afficherMesures(hote, s, { mesurer, fermer }) {
  if (!s) return void hote.replaceChildren();
  const n = s.valeurs.length;
  hote.dataset.rang = s.rang;
  hote.innerHTML = `<h2 tabindex="-1">Quelle sorte d’appareil avez-vous ?</h2>${MODELES}<p class="consigne" role="status">${esc(consigne(s))}</p>
<div class="releve">${axe(s)}</div>
<p>${n ? `<b>${n} mesure${n > 1 ? "s" : ""}</b> · ${n > 1 ? "écart type" : "erreur"} <b>${dec(s.ecart)} m</b> · ${points(n * s.prix)} à déduire` : "Aucune mesure pour l’instant."}</p>
<p class="gestes"><button type="button" class="primary" data-mesurer ${s.reste ? "" : "disabled"}>Mesurer (${points(s.prix)})</button><button type="button" class="etroit" data-choisir>Choisir 320 ou 64</button></p>`;
  hote.querySelector("[data-mesurer]").onclick = () => mesurer(s.rang);
  hote.querySelector("[data-choisir]").onclick = fermer;
}
