// La séance de classe : missions ouvertes par l’enseignant et suivi des réponses.
// Une partie solo n’a pas de liste d’ouverture : tout y est ouvert.
import { must } from "../../commun/engine/index.js";
import missions from "./missions/index.js";
import debats from "./debats.js";
import { METHODE, PISTE, recus } from "./indices.js";
import { tempsRealiste } from "./rythme.js";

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
  if (q.action === "bonus") {
    must(typeof q.actif === "boolean");
    if (q.actif === bonusActif(s)) return;
    s.sansBonus = !q.actif;
    return audit("Bonus de rapidité", q.actif ? "Désactivé" : "Activé", q.actif ? "Activé" : "Désactivé");
  }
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
  : etape.fin.delta > 0 && etape.essais.at(-1).juste ? String(etape.essais.length)
  : "0";
const somme = (etapes, p) => etapes.reduce((n, e) => n + (p.etapes[e.id]?.fin?.delta ?? 0), 0);

export const suivi = (p) =>
  Object.fromEntries(
    missions
      .filter((m) => suivies(m).some((e) => p.etapes[e.id] || recus(p, e)))
      .map((m) => {
        const d = debatDe(m);
        return [m.id, {
          codes: m.etapes.map((e) => code(p.etapes[e.id])).join(""),
          points: somme(m.etapes, p),
          temps: temps(p, m.etapes),
          bonus: p.bonus?.[m.id]?.delta,
          appels: suivies(m).reduce((n, e) => n + recus(p, e), 0) || undefined,
          ...(d && { debat: code(p.etapes[d.id]), debatPoints: somme([d], p) }),
        }];
      }),
  );

// Temps passé, en secondes, par question. Le chronomètre part quand l’élève ouvre
// la mission, puis repart à chaque réponse. Au-delà d’un quart d’heure sans
// réponse, on suppose une pause : cet intervalle n’est pas compté.
const PAUSE = 15 * 60;
export function chronometrer(p, m, now, question) {
  const avant = p.chrono;
  const ecart = avant?.mission === m.id ? (now - avant.at) / 1000 : Infinity;
  const suivi = ecart >= 0 && ecart <= PAUSE;
  if (question && suivi) {
    const temps = (p.temps ??= {});
    temps[question.id] = Math.round((temps[question.id] ?? 0) + ecart);
  }
  // Rouvrir la même mission ne remet pas le chronomètre à zéro.
  if (question || !suivi) p.chrono = { mission: m.id, at: now };
}

// Bonus de rapidité (D42) : par mission, jamais par étape, et seulement si les
// réponses sont justes du premier coup. Le temps court de l’ouverture de la mission à
// sa dernière réponse, pauses comprises : attendre ne fait pas paraître rapide.
// La durée vient des corrigés : voir rythme.js.
export const bonusActif = (s) => !s.sansBonus;
export function regleBonus(m) {
  return {
    minutes: tempsRealiste(m),
    justes: Math.ceil(0.75 * m.etapes.length),
    points: Math.round(m.etapes.reduce((n, e) => n + e.points, 0) / 10),
  };
}
// Une mission entamée avant cette règle n’a pas d’heure de départ, donc pas de bonus.
export function partir(p, m, now) {
  if (!m.etapes.some((e) => p.etapes[e.id])) (p.departs ??= {})[m.id] ??= now;
}
// La méthode de l’adjudante coûte le bonus, jamais les points de la mission.
const aide = (p, m) => m.etapes.some((e) => recus(p, e) === METHODE && !p.offertes?.[e.id]);
// Le bonus se perd aussi par des erreurs : on n’annonce pas un coût qui n’existe plus.
export function bonusEnJeu(s, p, m) {
  const codes = m.etapes.map((e) => code(p.etapes[e.id]));
  const ouvrable = p.departs?.[m.id] !== undefined || codes.every((c) => c === ".");
  const manquees = codes.filter((c) => c !== "1" && c !== ".").length;
  return bonusActif(s) && ouvrable && !aide(p, m) && m.etapes.length - manquees >= regleBonus(m).justes;
}
export function crediter(s, p, m, now) {
  const depart = p.departs?.[m.id];
  if (!bonusActif(s) || depart === undefined || p.bonus?.[m.id] || aide(p, m) || !finie(p, m)) return;
  const { minutes, justes, points } = regleBonus(m);
  const reussies = m.etapes.filter((e) => code(p.etapes[e.id]) === "1").length;
  if (now - depart <= minutes * 60000 && reussies >= justes)
    (p.bonus ??= {})[m.id] = { at: now, delta: points };
}
const temps = (p, etapes) => {
  const t = etapes.map((e) => p.temps?.[e.id]).filter((x) => x !== undefined);
  return t.length ? t.reduce((a, b) => a + b, 0) : undefined;
};
function mediane(valeurs) {
  const v = valeurs.filter((x) => x !== undefined).sort((a, b) => a - b);
  return v.length ? (v[(v.length - 1) >> 1] + v[v.length >> 1]) / 2 : undefined;
}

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
    // Un emplacement a une meilleure place ; un pari, non.
    place: (!!e.gain && e.attendu !== undefined) || undefined,
    solution: e.solution,
    premier: compte[1],
    second: compte[2],
    manquee: compte[0],
    enCours: compte["~"],
    // Combien d’élèves ont appelé : la piste, puis la méthode.
    pistes: s.players.filter((p) => recus(p, e) >= PISTE).length || undefined,
    methodes: s.players.filter((p) => recus(p, e) >= METHODE).length || undefined,
    temps: mediane(s.players.filter((p) => p.etapes[e.id]?.fin).map((p) => temps(p, [e]))),
    erreurs: [...erreurs].map(([texte, n]) => ({ texte, n })).sort((a, b) => b.n - a.n).slice(0, 3),
  };
}
const finie = (p, m) => m.etapes.every((e) => p.etapes[e.id]?.fin);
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
    commencee: s.players.filter((p) => m.etapes.some((e) => p.etapes[e.id] || recus(p, e))).length,
    finie: s.players.filter((p) => finie(p, m)).length,
    temps: mediane(s.players.filter((p) => finie(p, m)).map((p) => temps(p, m.etapes))),
  }));
