import {
  createGame,
  must,
  random,
  rank,
  setDraft,
  totalScore,
} from "../../commun/engine/index.js";
import missions from "./missions/index.js";
import debats from "./debats.js";
import { fiches } from "./fiches.js";
import { appeler, radio } from "./indices.js";
import { rejouer } from "./nuit.js";
import { regles } from "./defi.js";
import { choisir, personnage } from "../../commun/engine/personnage.js";
import { accessible, bonusActif, bonusEnJeu, chronometrer, crediter, ouvrir, partir, regleBonus, suivi, tableau } from "./classe.js";

// Barème validé (D18) : tous les points au premier essai, la moitié au
// second, puis la réponse est donnée et la partie continue. Un pari n’a qu’un
// essai et fixe lui-même son gain, parfois négatif.
export const essais = 2;
const permis = (e) => e.essais ?? essais;
// Un énoncé ou une explication peut dépendre du tirage du joueur.
const texte = (t, ...tirage) => (typeof t === "function" ? t(...tirage) : t);
const gain = (etape, n) => (n === 1 ? etape.points : etape.points / 2);
const somme = (etapes) => etapes.reduce((s, e) => s + e.points, 0);
const toutes = [...missions.flatMap((m) => m.etapes), ...debats];

// Les missions en jeu : toutes, sauf dans un défi, où son organisateur choisit.
const enJeu = (s) => missions.filter((m) => s.challenge?.content.includes(m.id) ?? true);
// Un tirage commun vaut pour tous les joueurs d’un défi : la chance ne départage personne.
const commun = (p, e) => !!e.commun && !!p.tirage;

// Une étape jamais tentée n’est pas enregistrée : son tirage se déduit de la
// graine du joueur. Une partie ancienne accueille ainsi les missions ajoutées.
const etat = (p, e) =>
  p.etapes[e.id] ?? {
    data: {
      ...e.tirer(random((commun(p, e) ? p.tirage : p.graine) + "/" + e.id)),
      ...(e.mesures && { prises: p.mesures?.[e.id] ?? 0 }),
    },
    essais: [],
  };
const courante = (p, m) => m.etapes.find((e) => !etat(p, e).fin);
// Un désaccord s’ouvre quand sa mission est finie : il en utilise les résultats.
const debatOuvert = (p, d) =>
  !courante(p, missions.find((m) => m.id === d.mission));
const ouverte = (s, p, id) => {
  const d = debats.find((d) => d.id === id);
  const m = missions.find((m) => m.id === d?.mission || m.etapes.some((e) => e.id === id));
  if (!m || !accessible(s, m)) return;
  if (d) return debatOuvert(p, d) && !etat(p, d).fin ? d : undefined;
  const e = courante(p, m);
  return e?.id === id ? e : undefined;
};
// Une étape finie est toujours enregistrée : inutile de recalculer un tirage.
const gains = (p, etapes) =>
  etapes.map((e) => p.etapes[e.id]?.fin).filter(Boolean);
// Sans plancher : la perte d’un pari compte même si la partie commence par lui.
const total = (gains) => totalScore(gains, 0, -Infinity);
const points = (_, p) =>
  total([...gains(p, toutes), ...Object.values(p.bonus ?? {}), ...(p.adjustments ?? [])]);
const summary = (s, p) => ({
  id: p.id,
  name: p.name,
  avatar: personnage(p),
  score: points(s, p),
  done: gains(p, toutes).length,
  errors: toutes.reduce(
    (n, e) => n + (p.etapes[e.id]?.essais.filter((x) => !x.juste).length ?? 0),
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
    // La bonne formule simulée et, si l’étape est perdue, la dernière essayée.
    temoin: e.temoin?.(data, essais.at(-1).x),
    rate: essais.at(-1).juste ? undefined : e.apercu?.(data, essais.at(-1).x),
  };
}
// Le joueur ne reçoit de l’étape en cours que l’énoncé, ses propositions et le
// commentaire de son dernier essai. Rien des étapes suivantes.
function etapeOuverte(mission, e, { data, essais: faits }, appels, partage) {
  const dernier = faits.at(-1);
  return {
    id: e.id,
    rang: mission.etapes.indexOf(e) + 1,
    contexte: texte(e.contexte, data),
    question: e.question,
    ...(partage && { partage }),
    ...e.publier(data),
    replique: mission.repliques[e.id],
    radio: appels,
    essai: faits.length + 1,
    essais: permis(e),
    enJeu: gain(e, faits.length + 1),
    ...(dernier && {
      retour: {
        x: dernier.x,
        texte: e.commenter(data, dernier.x),
        apercu: e.apercu?.(data, dernier.x),
      },
    }),
  };
}

function desaccord(p, m, ferme) {
  const d = debats.find((d) => d.mission === m.id);
  if (!d) return;
  const e = etat(p, d);
  if (ferme && !e.fin) return;
  return {
    titre: d.titre,
    avis: d.avis,
    ...(e.fin
      ? { finie: etapeFinie(d, e) }
      : { courante: etapeOuverte({ etapes: [d], repliques: {} }, d, e, radio(p, d)) }),
  };
}

const commencee = (p, m) => m.etapes.some((e) => p.etapes[e.id]);
function dossier(s, p, m) {
  const ferme = !accessible(s, m);
  // D’une mission pas encore ouverte, l’élève ne connaît que le titre.
  if (ferme && !commencee(p, m))
    return { id: m.id, numero: m.numero, titre: m.titre, apres: [], total: m.etapes.length, finies: [], ferme, hors: !enJeu(s).includes(m) || undefined };
  const e = courante(p, m);
  const score = total(gains(p, m.etapes));
  // Le bilan juge les réponses, pas le prix des mesures d’essai.
  const essais = m.etapes.reduce((n, x) => n + (x.mesures?.cout(etat(p, x).data) ?? 0), 0);
  const niveau = m.bilans.findIndex((b) => score + essais >= b.seuil);
  return {
    id: m.id,
    ferme: ferme || undefined,
    numero: m.numero,
    // Missions conseillées avant celle-ci : un conseil, jamais un verrou.
    apres: m.apres ?? [],
    titre: m.titre,
    resume: m.resume,
    situation: m.situation,
    modele: m.modele,
    ouverture: m.repliques.ouverture,
    score,
    maximum: somme(m.etapes),
    // La règle s’annonce avant de commencer ; ensuite, seul un bonus gagné se montre.
    ...(e && !commencee(p, m) && bonusActif(s) && { regleBonus: regleBonus(m) }),
    bonus: p.bonus?.[m.id]?.delta,
    total: m.etapes.length,
    finies: m.etapes
      .filter((x) => etat(p, x).fin)
      .map((x) => etapeFinie(x, etat(p, x))),
    ...(e
      ? !ferme && { courante: etapeOuverte(m, e, etat(p, e), radio(p, e, { parle: m.repliques[e.id]?.qui, bonusEnJeu: bonusEnJeu(s, p, m) }), commun(p, e) && e.commun) }
      : {
          bilan: {
            texte: m.bilans[niveau].texte,
            // Sur la carte du convoi : 0, étape bien passée ; sinon, une trace.
            niveau,
            trace: niveau ? m.trace : undefined,
            piece: m.piece,
            fiche: fiches[m.id],
            desaccord: desaccord(p, m, ferme),
            // Le barrage garde la graine des premières parties.
            ...m.simuler(
              p.graine + (m.id === "barrage" ? "" : "/" + m.id) + "/simulation",
            ),
          },
        }),
  };
}

export const epilogue = {
  qui: "La colonelle",
  texte: "Vous m’avez donné des nombres. Ce sont vos hypothèses qui ont fait passer le convoi.",
};

export const scenario = {
  format: {
    gameId: "convoi-probabilites",
    schemaVersion: 1,
    scenarioVersion: 1,
  },
  soloName: "De quart",
  setup(s) {
    s.timing = "none";
    if (s.solo) return;
    // Un défi attend le signal de départ, puis ouvre toutes les missions choisies.
    if (s.challenge) {
      s.ouvertes = [...s.challenge.content];
      s.tirage = crypto.randomUUID();
      return;
    }
    // Une classe joue au fil du cours : pas de départ commun, on rejoint quand
    // on veut. Aucune mission n’est ouverte tant que l’enseignant ne le décide.
    s.status = "live";
    s.ouvertes = [];
  },
  initialize(s, p) {
    p.graine = [s.code, p.id, crypto.randomUUID()].join("/");
    p.etapes = {};
    if (s.tirage) p.tirage = s.tirage;
  },
  points,
  complete: (_, p) => toutes.every((e) => etat(p, e).fin),
  onAction: ouvrir,
  setAvatar: (_, p, q) => choisir(p, q.avatar),
  challenge: regles({ accessible, courante, summary }),
  draftFields(s, p, i) {
    if (ouverte(s, p, i)) return ["x"];
  },
  act(s, p, q, now) {
    if (q.action === "chrono") {
      const m = missions.find((m) => m.id === q.i);
      must(m && accessible(s, m), "Cette mission est fermée.");
      partir(p, m, now);
      return chronometrer(p, m, now);
    }
    const e = ["answer", "appel", "mesurer"].includes(q.action) && ouverte(s, p, q.i);
    must(e, "Cette étape est fermée.");
    if (q.action === "appel") return appeler(p, e, q.niveau);
    if (q.action === "mesurer") {
      must(e.mesures, "Rien à mesurer à cette étape.");
      (p.mesures ??= {})[e.id] = e.mesures.prendre(etat(p, e).data, q.rang);
      return;
    }
    const etape = (p.etapes[e.id] ??= etat(p, e));
    // Un double envoi du même essai ne doit pas consommer le suivant.
    must(q.essai === etape.essais.length + 1, "Réponse déjà enregistrée.");
    const juste = e.corriger(etape.data, q.x);
    must(
      !etape.essais.some((a) => a.x === q.x),
      "Vous avez déjà proposé cette réponse.",
    );
    etape.essais.push({ x: q.x, juste });
    chronometrer(p, missions.find((m) => m.id === e.mission || m.etapes.includes(e)), now, e);
    const n = etape.essais.length;
    if (juste || n === permis(e))
      etape.fin = {
        at: now,
        delta: e.gain ? e.gain(etape.data, q.x) : juste ? gain(e, n) : 0,
      };
    const m = missions.find((m) => m.etapes.includes(e));
    if (etape.fin && m) crediter(s, p, m, now);
    setDraft(p, e.id, {});
  },
  view(s, who) {
    const teacher = who === s;
    const base = {
      code: s.code,
      solo: s.solo,
      teacher,
      status: s.status,
      route: toutes.map((e) => e.id),
    };
    if (teacher) {
      const board = rank(s.players.map((p) => ({ ...summary(s, p), suivi: suivi(p) })));
      return { ...base, board, players: board, log: s.log, bonusActif: bonusActif(s), missions: tableau(s) };
    }
    const me = summary(s, who);
    const visibles = s.challenge ? enJeu(s) : missions.filter((m) => accessible(s, m) || commencee(who, m));
    // En classe, la nuit se joue à la clôture, avec les seules décisions prises.
    const fini = enJeu(s).every((m) => !courante(who, m)) ||
      (s.status === "closed" && visibles.length > 0);
    return {
      ...base,
      // Un élève ne reçoit ni le nom ni le score des autres.
      board: [me],
      me,
      progress: who.progress,
      maximum: somme([...visibles.flatMap((m) => m.etapes), ...debats.filter((d) => visibles.some((m) => m.id === d.mission))]),
      missions: missions.map((m) => dossier(s, who, m)),
      ...(fini && {
        epilogue: { ...epilogue, nuit: rejouer(who.etapes, who.graine + "/nuit") },
      }),
    };
  },
};
export const play = createGame(scenario);
