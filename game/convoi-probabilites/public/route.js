// La carte du convoi et le récit de la nuit finale, dans la salle de veille.
import { esc } from "./kit/forms.js";
import { math } from "./kit/math.js";

// Un lacet de deux rangées : six étapes à l’aller, cinq au retour, puis le poste.
// Un défi de quelques missions tient sur une seule rangée.
const place = (k, n) => (n < 6 ? [60 + (440 * k) / n, 62] : k < 6 ? [60 + 88 * k, 62] : [500 - 88 * (k - 6), 158]);
const chemin = (a, b, n) =>
  Array.from({ length: b - a }, (_, i) => a + i + 1).map((k) =>
    k === 6 ? `C556 62 556 158 ${place(6, n).join(" ")}` : `L${place(k, n).join(" ")}`).join("");
const etats = ["bien passée", "passée avec des erreurs", "passée de justesse"];

// Le convoi avance tant que les dossiers sont finis dans l’ordre. Un dossier
// fini plus loin prépare son étape, sans faire sauter celles d’avant.
export function carte(missions, relief) {
  const premier = missions.findIndex((m) => !m.bilan);
  const n = missions.length;
  const ici = premier < 0 ? n : premier;
  const [x, y] = place(ici, n);
  const finies = missions.filter((m) => m.bilan);
  const traces = finies.filter((m) => m.bilan.trace);
  const resume = ici === n
    ? "Le convoi est au poste isolé."
    : `Le convoi attend devant l’étape ${missions[ici].numero}, ${missions[ici].titre}.${missions[ici].ferme ? " Elle n’est pas ouverte." : ""}`;
  const legende = `${resume}${traces.length ? ` Le trajet garde des traces : ${esc(traces.map((m) => m.bilan.trace).join(", "))}.` : ""}`;
  // En 3D, la vallée remplace le dessin ; le texte reste.
  if (relief) return `<p class="conseil">${legende} ${ici === n ? "Ouvrez « Dossiers » pour revoir toute la vallée." : "Touchez un lieu de la vallée ou choisissez un dossier."}</p>${ici === n || !ici ? `<button type="button" id="revoir">Revoir ${ici ? "l’arrivée" : "le départ"}</button>` : ""}`;
  return `<figure class="carte-convoi"><svg class="route" viewBox="0 0 560 ${n < 6 ? 104 : 212}" role="img" aria-label="${esc(`Carte du convoi. ${resume} ${finies.map((m) => `Étape ${m.numero} ${etats[m.bilan.niveau]}.`).join(" ")}`)}">
<path class="piste" d="M${place(0, n).join(" ")}${chemin(0, n, n)}"/>${ici ? `<path class="parcouru" d="M${place(0, n).join(" ")}${chemin(0, ici, n)}"/>` : ""}
${missions.map((m, k) => {
    const [a, b] = place(k, n);
    return `<circle class="etape${m.bilan ? " n" + m.bilan.niveau : ""}" cx="${a}" cy="${b}" r="19"/><text class="${m.bilan ? "sur" : ""}" text-anchor="middle" x="${a}" y="${b + 7}">${m.numero}</text>`;
  }).join("")}
<path class="poste" d="M${place(n, n)[0] - 20} ${place(n, n)[1] + 16}v-22l20 -16l20 16v22z"/>
<g class="camion" transform="translate(${x - 21} ${y - (ici === n ? 56 : 50)})"><path d="M0 2h26v18H0zM28 8h8l6 7v5H28z"/><circle cx="9" cy="22" r="4.5"/><circle cx="33" cy="22" r="4.5"/></g></svg>
<figcaption>${legende}</figcaption></figure>`;
}

const jauge = (nom, n, total, classe) =>
  `<div class="jauge"><span>${nom}</span><b>${n.toLocaleString("fr-FR")}</b><i class="${classe}" style="--part:${(100 * n) / total}%"></i></div>`;
export function nuit({ total, sans, reference, lignes }) {
  const nuits = (n) => (n === 0 ? "aucune nuit" : n === 1 ? "1 nuit" : n.toLocaleString("fr-FR") + " nuits");
  // Deux pages : le résultat de la nuit, puis les décisions qui l’expliquent.
  const resultat = `<h3>La nuit, rejouée ${total.toLocaleString("fr-FR")} fois</h3>
<p>Voici ce que donnent vos premières décisions, avant toute correction. Nuits sans aucun incident :</p>
${jauge("Avec vos décisions", sans, total, "")}${jauge("Avec les bonnes décisions", reference, total, "or")}
${lignes.length < 7 ? "" : `<p>Même avec les bonnes décisions, plus d’une nuit sur cinq connaît un incident. Chaque risque est petit, 5 ou 10 %, mais il faut les éviter tous dans la même nuit.</p>`}
${lignes.length < 2 ? "" : `<p>Ce calcul suppose les incidents indépendants. Si un retard au barrage faisait aussi manquer l’horaire, le résultat changerait.</p>`}`;
  const decisions = `<ul class="decisions">${lignes.map((l) => `<li><b>${esc(l.titre)}</b> <span class="${l.bon ? "juste" : "fausse"}">${esc(l.avis)}</span><br>${math(l.decision)}${l.ramenee ? `, ramené par la colonelle à ${math(l.ramenee)}` : ""}${l.fallait ? `, au lieu de ${math(l.fallait)}` : ""}<br><small>${esc(l.incident)} : ${nuits(l.nuits)}</small></li>`).join("")}</ul>`;
  return { resultat, decisions };
}
