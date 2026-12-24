// La nuit finale : mille nuits rejouées avec les premières décisions du joueur.
// Une décision trop prudente ne protège pas davantage : la colonelle la ramène à
// la bonne valeur, sinon annoncer une marge énorme suffirait à tout réussir.
import { random } from "../../commun/engine/index.js";
import missions from "./missions/index.js";
import { parametres as appareil, pic } from "./missions/appareil.js";
import { phi } from "./missions/depart.js";
import { binomiale, cumul, parametres as materiel } from "./missions/materiel.js";

const deuxCotes = (z) => 2 * (1 - phi(z));
// Risque d’une erreur d’au moins 0,5 m avec n mesures.
const mesure = (n) => deuxCotes((appareil.epsilon * Math.sqrt(n)) / appareil.sigma);
export function mesurePics(n) {
  const { rarete, fond, epsilon } = appareil;
  const s = fond / Math.sqrt(n);
  return binomiale({ n, p: rarete }, Math.min(n, 30)).reduce((total, p, k) => {
    const centre = pic * (k / n - rarete);
    return total + p * (1 - phi((epsilon - centre) / s) + phi((-epsilon - centre) / s));
  }, 0);
}
const NUITS = 1000;

// risque(x) : probabilité d’un incident pendant une nuit, avec la décision x.
export const decisions = [
  { etape: "marge", incident: "Retard au barrage", risque: (x) => 0.6 * Math.exp(-x / 10) },
  { etape: "faisceau-longueur", incident: "Éclair hors de vue", risque: (x) => 1 - (2 / Math.PI) * Math.atan(x) },
  { etape: "demi-decision", incident: "Véhicule manqué", risque: (x, e) => Math.max(0, 1 - x / e.attendu) },
  { etape: "depart-annonce", incident: "Arrivée en retard", risque: (x) => 1 - phi((x - 70) / 5) },
  { etape: "pont-nombre", incident: "Distance du pont fausse", risque: (x) => (x > 0 ? mesure(x) : 1) },
  { etape: "appareil-choix", incident: "Itinéraire faussé", risque: (x, e, { pics }) => (pics ? mesurePics : mesure)(x === 0 ? 320 : 64) },
  { etape: "materiel-decision", incident: "Caisses manquantes", risque: (x) => (x >= materiel.caisses.n ? 0 : 1 - cumul(materiel.caisses, Math.floor(x))) },
].map((d) => {
  const mission = missions.find((m) => m.etapes.some((e) => e.id === d.etape));
  return { ...d, mission, e: mission.etapes.find((e) => e.id === d.etape) };
});

// etapes : réponses enregistrées du joueur. Une décision jamais prise, faute de
// mission ouverte, ne compte pas. Sans aucune décision, il n’y a pas de nuit.
export function rejouer(etapes, graine) {
  const r = random(graine);
  const prises = decisions.filter(({ e }) => etapes[e.id]?.essais.length);
  if (!prises.length) return;
  const lignes = prises.map(({ e, mission, incident, risque }) => {
    const { data, essais: [{ x, juste }] } = etapes[e.id];
    const pari = !!e.gain;
    const prudent = !pari && !juste && x > e.attendu;
    const avis = pari
      ? x === 0 ? "Choix sûr" : juste ? "Pari tenu" : "Pari perdu"
      : juste ? "Bonne décision" : prudent ? "Trop prudent" : "Insuffisant";
    return {
      numero: mission.numero,
      titre: mission.titre,
      incident,
      decision: e.ecrire(data, x),
      avis,
      bon: pari ? x === 0 || juste : juste,
      ramenee: prudent ? e.solution : undefined,
      fallait: !pari && !juste && !prudent ? e.solution : undefined,
      p: risque(pari ? x : juste || prudent ? e.attendu : Math.max(0, x), e, data),
      // La référence prend le choix garanti à la mission 9.
      p0: risque(pari ? 0 : e.attendu, e, data),
      nuits: 0,
    };
  });
  // Une nuit par nombre : le bit i vaut 1 si la ligne i a connu un incident.
  const journal = [];
  let sans = 0;
  for (let k = 0; k < NUITS; k++) {
    let incidents = 0;
    lignes.forEach((l, i) => {
      if (r() >= l.p) return;
      l.nuits++;
      incidents |= 1 << i;
    });
    journal.push(incidents);
    if (!incidents) sans++;
  }
  const reference = Math.round(NUITS * lignes.reduce((q, l) => q * (1 - l.p0), 1));
  return { total: NUITS, sans, reference, journal, lignes: lignes.map(({ p, p0, ...l }) => l) };
}
