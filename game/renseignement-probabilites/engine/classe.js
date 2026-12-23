// La séance de classe : missions ouvertes par l’enseignant et suivi des réponses.
// Une partie solo n’a pas de liste d’ouverture : tout y est ouvert.
import { must } from "../../commun/engine/index.js";
import missions from "./missions/index.js";
import debats from "./debats.js";

// Partie du polycopié à avoir vue avant d’ouvrir chaque mission.
export const cours = {
  balises: "2.II.2 Loi exponentielle",
  barrage: "2.I.6 Espérance et 2.II.2 Loi exponentielle",
  faisceau: "2.II.5, variante de la loi de Cauchy",
  cible: "2.III.7 Indépendance",
  depart: "2.III.10 Fonction caractéristique",
  simulateur: "3.III Simulation de lois",
  pont: "3.I.3 Types de convergence",
  menteur: "3.I.6 Loi des grands nombres",
  appareil: "3.I.5 Théorème central limite",
  materiel: "3.I.4 et 3.I.5 Approximations",
  croissant: "3.II Monte Carlo",
};
const debatDe = (m) => debats.find((d) => d.mission === m.id);
// Les questions suivies d’une mission : ses étapes, puis son désaccord.
const suivies = (m) => [...m.etapes, debatDe(m)].filter(Boolean);

export const accessible = (s, m) =>
  s.status === "live" && (s.solo || (s.ouvertes ?? []).includes(m.id));

export function ouvrir(s, q, joueur, audit) {
  must(q.action === "mission" && typeof q.ouvrir === "boolean");
  const m = missions.find((m) => m.id === q.i);
  must(m, "Mission inconnue.");
  const avant = (s.ouvertes ??= []).includes(m.id);
  // Un double clic ou un second poste ne doit pas annuler la commande.
  if (avant === q.ouvrir) return;
  s.ouvertes = q.ouvrir ? [...s.ouvertes, m.id] : s.ouvertes.filter((id) => id !== m.id);
  const mot = (x) => (x ? "Ouverte" : "Fermée");
  audit(`Mission ${m.numero}`, mot(avant), mot(q.ouvrir));
}

// Un caractère par question : 1 ou 2, réussie à cet essai ; 0, manquée ;
// « ~ », un essai manqué, l’autre à venir ; « . », pas de réponse.
const code = (etape) =>
  !etape?.essais.length ? "."
  : !etape.fin ? "~"
  : etape.fin.delta > 0 ? String(etape.essais.length)
  : "0";
const somme = (etapes, p) => etapes.reduce((n, e) => n + (p.etapes[e.id]?.fin?.delta ?? 0), 0);

export const suivi = (p) =>
  Object.fromEntries(
    missions
      .filter((m) => suivies(m).some((e) => p.etapes[e.id]))
      .map((m) => {
        const d = debatDe(m);
        return [m.id, {
          codes: m.etapes.map((e) => code(p.etapes[e.id])).join(""),
          points: somme(m.etapes, p),
          ...(d && { debat: code(p.etapes[d.id]), debatPoints: somme([d], p) }),
        }];
      }),
  );

// Ce qui a posé problème : réussites par essai et erreurs les plus fréquentes.
function bilanQuestion(s, e) {
  const compte = { 1: 0, 2: 0, 0: 0, "~": 0, ".": 0 };
  const erreurs = new Map();
  for (const p of s.players) {
    const etape = p.etapes[e.id];
    compte[code(etape)]++;
    for (const { x, juste } of etape?.essais ?? []) {
      if (juste) continue;
      const texte = e.ecrire(etape.data, x);
      erreurs.set(texte, (erreurs.get(texte) ?? 0) + 1);
    }
  }
  return {
    question: e.mission ? `Désaccord · ${e.titre}. Qui a raison ?` : e.question,
    pari: !!e.gain,
    solution: e.solution,
    premier: compte[1],
    second: compte[2],
    manquee: compte[0],
    enCours: compte["~"],
    erreurs: [...erreurs].map(([texte, n]) => ({ texte, n })).sort((a, b) => b.n - a.n).slice(0, 3),
  };
}
export const tableau = (s) =>
  missions.map((m) => ({
    id: m.id,
    numero: m.numero,
    titre: m.titre,
    resume: m.resume,
    cours: cours[m.id],
    apres: m.apres ?? [],
    ouverte: (s.ouvertes ?? []).includes(m.id),
    maximum: m.etapes.reduce((n, e) => n + e.points, 0),
    questions: suivies(m).map((e) => bilanQuestion(s, e)),
    commencee: s.players.filter((p) => m.etapes.some((e) => p.etapes[e.id])).length,
    finie: s.players.filter((p) => m.etapes.every((e) => p.etapes[e.id]?.fin)).length,
  }));
