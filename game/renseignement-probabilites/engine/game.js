import {
  createGame,
  must,
  random,
  rank,
  setDraft,
  totalScore,
} from "../../commun/engine/index.js";
import missions from "./missions/index.js";

// Barème validé (D18) : tous les points au premier essai, la moitié au
// second, puis la réponse est donnée et la partie continue. Un pari n’a qu’un
// essai et fixe lui-même son gain, parfois négatif.
export const essais = 2;
const permis = (e) => e.essais ?? essais;
// Un énoncé ou une explication peut dépendre du tirage du joueur.
const texte = (t, ...tirage) => (typeof t === "function" ? t(...tirage) : t);
const gain = (etape, n) => (n === 1 ? etape.points : etape.points / 2);
const somme = (etapes) => etapes.reduce((s, e) => s + e.points, 0);
const toutes = missions.flatMap((m) => m.etapes);

// Une étape jamais tentée n’est pas enregistrée : son tirage se déduit de la
// graine du joueur. Une partie ancienne accueille ainsi les missions ajoutées.
const etat = (p, e) =>
  p.etapes[e.id] ?? {
    data: e.tirer(random(p.graine + "/" + e.id)),
    essais: [],
  };
const courante = (p, m) => m.etapes.find((e) => !etat(p, e).fin);
const ouverte = (p, id) => {
  const m = missions.find((m) => m.etapes.some((e) => e.id === id));
  const e = m && courante(p, m);
  return e?.id === id ? e : undefined;
};
const gains = (p, etapes) =>
  etapes.map((e) => etat(p, e).fin).filter(Boolean);
// Sans plancher : la perte d’un pari compte même si la partie commence par lui.
const total = (gains) => totalScore(gains, 0, -Infinity);
const points = (_, p) =>
  total([...gains(p, toutes), ...(p.adjustments ?? [])]);
const summary = (s, p) => ({
  id: p.id,
  name: p.name,
  score: points(s, p),
  done: gains(p, toutes).length,
  errors: toutes.reduce(
    (n, e) => n + etat(p, e).essais.filter((x) => !x.juste).length,
    0,
  ),
  time: 0,
});

function etapeFinie(e, { data, essais, fin }) {
  return {
    id: e.id,
    contexte: texte(e.contexte, data),
    question: e.question,
    pari: !!e.gain,
    reponses: essais.map(({ x, juste }) => ({ texte: e.ecrire(data, x), juste })),
    solution: e.solution,
    explication: texte(e.explication, data, essais.at(-1).x),
    points: fin.delta,
    maximum: e.points,
  };
}
// Le joueur ne reçoit de l’étape en cours que l’énoncé, ses propositions et le
// commentaire de son dernier essai. Rien des étapes suivantes.
function etapeOuverte(mission, e, { data, essais: faits }) {
  const dernier = faits.at(-1);
  return {
    id: e.id,
    rang: mission.etapes.indexOf(e) + 1,
    contexte: texte(e.contexte, data),
    question: e.question,
    ...e.publier(data),
    replique: mission.repliques[e.id],
    essai: faits.length + 1,
    essais: permis(e),
    enJeu: gain(e, faits.length + 1),
    ...(dernier && {
      retour: { x: dernier.x, texte: e.commenter(data, dernier.x) },
    }),
  };
}

function dossier(p, m) {
  const e = courante(p, m);
  const score = total(gains(p, m.etapes));
  return {
    id: m.id,
    numero: m.numero,
    titre: m.titre,
    resume: m.resume,
    situation: m.situation,
    modele: m.modele,
    ouverture: m.repliques.ouverture,
    score,
    maximum: somme(m.etapes),
    total: m.etapes.length,
    finies: m.etapes
      .filter((x) => etat(p, x).fin)
      .map((x) => etapeFinie(x, etat(p, x))),
    ...(e
      ? { courante: etapeOuverte(m, e, etat(p, e)) }
      : {
          bilan: {
            texte: m.bilans.find((b) => score >= b.seuil).texte,
            piece: m.piece,
            // Le barrage garde la graine des premières parties.
            ...m.simuler(
              p.graine + (m.id === "barrage" ? "" : "/" + m.id) + "/simulation",
            ),
          },
        }),
  };
}

export const scenario = {
  format: {
    gameId: "renseignement-probabilites",
    schemaVersion: 1,
    scenarioVersion: 1,
  },
  soloName: "Officier de quart",
  setup(s) {
    s.timing = "none";
  },
  initialize(s, p) {
    p.graine = [s.code, p.id, crypto.randomUUID()].join("/");
    p.etapes = {};
  },
  points,
  complete: (_, p) => missions.every((m) => !courante(p, m)),
  draftFields(_, p, i) {
    if (ouverte(p, i)) return ["x"];
  },
  act(_, p, q, now) {
    const e = q.action === "answer" && ouverte(p, q.i);
    must(e, "Cette étape est fermée.");
    const etape = (p.etapes[e.id] ??= etat(p, e));
    // Un double envoi du même essai ne doit pas consommer le suivant.
    must(q.essai === etape.essais.length + 1, "Réponse déjà enregistrée.");
    const juste = e.corriger(etape.data, q.x);
    must(
      !etape.essais.some((a) => a.x === q.x),
      "Vous avez déjà proposé cette réponse.",
    );
    etape.essais.push({ x: q.x, juste });
    const n = etape.essais.length;
    if (juste || n === permis(e))
      etape.fin = {
        at: now,
        delta: e.gain ? e.gain(etape.data, q.x) : juste ? gain(e, n) : 0,
      };
    setDraft(p, e.id, {});
  },
  view(s, who) {
    const teacher = who === s;
    const board = rank(s.players.map((p) => summary(s, p)));
    const base = {
      code: s.code,
      solo: s.solo,
      teacher,
      status: s.status,
      route: toutes.map((e) => e.id),
      board,
    };
    if (teacher) return { ...base, players: board, log: s.log };
    const vue = {
      ...base,
      me: summary(s, who),
      progress: who.progress,
      maximum: somme(toutes),
    };
    if (s.status === "waiting") return vue;
    return { ...vue, missions: missions.map((m) => dossier(who, m)) };
  },
};
export const play = createGame(scenario);
