// Règles du laboratoire : ateliers indépendants, étapes ouvertes une à une dans chacun,
// essais, points et vues.
import { createGame, must, random, rank, setDraft, shuffled, totalScore } from "../../../commun/engine/index.js";
import { choisir, personnage } from "../../../commun/engine/personnage.js";
import { indications } from "./indications.js";
import { atelierDe, ateliers, etape, etapes } from "./etapes.js";

const route = etapes.map((e) => e.id);
// Sans les défis, facultatifs : ce qu’il faut finir.
const requises = etapes.filter((e) => !e.defi).map((e) => e.id);
const terminees = (p, liste) => liste.every((id) => suiviDe(p, id).result);
const GARDES = 20;
// Étape retirée après la version 2026.12.31-1 : ses points restent acquis dans les parties commencées.
const RETIREES = ["repartition"];
// Une partie commencée avant l’ajout d’un atelier n’en contient pas les étapes : elles sont vierges.
const suiviDe = (p, id) => p.etapes[id] ?? { errors: 0, essais: [] };
const tirerOrdre = (e, r) => shuffled(r, [...e.propositions.keys()]);
// Ordre des propositions : fixe d’une lecture à l’autre, même s’il n’a pas été enregistré.
const ordreDe = (p, e) => (e.type === "choix" ? (p.ordres[e.id] ?? tirerOrdre(e, random(`${p.id}.${e.id}`))) : undefined);
const courante = (p, atelier) => atelier.etapes.find((e) => !suiviDe(p, e.id).result)?.id;
const ouverte = (p, id) => route.includes(id) && courante(p, atelierDe(id)) === id;
const points = (_, p) =>
  totalScore([...(p.adjustments ?? []), ...[...route, ...RETIREES].flatMap((id) => suiviDe(p, id).result ?? [])]);
const summary = (p) => ({
  id: p.id,
  name: p.name,
  ...(p.classe && { classe: p.classe }),
  score: points(null, p),
  done: requises.filter((id) => suiviDe(p, id).result).length,
  errors: route.reduce((n, id) => n + suiviDe(p, id).errors, 0),
  time: 0,
});

// La première indication ouverte coûte 10 % des points de la question ; les suivantes, rien.
// Dans un défi, elles vont jusqu’à la méthode complète : 2 points chacune. Réussir rapporte toujours 1 point.
const cout = (e, vues) => (e.defi ? 2 * vues : vues && e.bareme(0) / 10);
const enJeu = (e, { errors, indications: vues = 0 }) => Math.max(e.defi ? 1 : 0, e.bareme(errors) - cout(e, vues));

// Une étape à venir n’a que son titre. La correction n’est jointe qu’une fois l’étape finie.
function publier(p, e) {
  const { errors, essais, result, indications: vues = 0 } = suiviDe(p, e.id);
  const base = { id: e.id, titre: e.titre, type: e.type, ...(e.defi && { defi: true }) };
  if (!result && !ouverte(p, e.id)) return { ...base, etat: "fermee" };
  return {
    ...base,
    etat: result ? "finie" : "ouverte",
    question: e.question,
    ...(e.code && { code: e.code }),
    ...(e.type === "choix"
      ? { options: ordreDe(p, e).map((k) => e.propositions[k].texte) }
      : { variable: e.variable, membre: e.membre, saisie: e.saisie }),
    errors,
    indicationsVues: vues,
    refus: essais.at(-1),
    ...(!result && { indications: indications[e.id].slice(0, vues), indicationsRestantes: indications[e.id].length - vues, coutIndication: enJeu(e, { errors, indications: vues }) - enJeu(e, { errors, indications: vues + 1 }) }),
    enJeu: enJeu(e, { errors, indications: vues }),
    correctionPossible: !result && errors >= (e.correctionApres ?? Infinity),
    ...(result && { points: result.delta, reponse: result.texte, correction: e.correction }),
  };
}
const sommaire = (a) => ({
  id: a.id,
  titre: a.titre,
  etapes: a.etapes.map(({ id, titre, type, defi }) => ({ id, titre, type, ...(defi && { defi }) })),
});
const suivi = (p) => ({
  ...summary(p),
  avatar: personnage(p),
  etapes: route.map((id) => {
    const { errors, essais, result, indications: vues = 0 } = suiviDe(p, id);
    return {
      id,
      errors,
      indications: vues,
      etat: result ? (result.delta ? "reussie" : "corrigee") : ouverte(p, id) ? "ouverte" : "fermee",
      dernier: result?.texte ?? essais.at(-1)?.texte,
    };
  }),
});
// Les réponses refusées les plus fréquentes, pour la discussion en classe.
function refus(joueurs) {
  const compte = new Map();
  for (const p of joueurs)
    for (const id of route)
      for (const { texte, message } of suiviDe(p, id).essais) {
        const cle = id + "\n" + (message ?? texte);
        const vu = compte.get(cle) ?? { id, texte, message, joueurs: new Set() };
        vu.joueurs.add(p.id);
        compte.set(cle, vu);
      }
  return [...compte.values()]
    .map(({ joueurs, ...r }) => ({ ...r, n: joueurs.size }))
    .sort((a, b) => b.n - a.n);
}

export const scenario = {
  format: { gameId: "laboratoire-lois", schemaVersion: 1, scenarioVersion: 2 },
  soloName: "Solo",
  classes: true,
  setup(s) {
    s.timing = "none";
  },
  initialize(_, p) {
    p.etapes = Object.fromEntries(route.map((id) => [id, { errors: 0, essais: [] }]));
    p.ordres = Object.fromEntries(etapes.filter((e) => e.type === "choix").map((e) => [e.id, tirerOrdre(e, Math.random)]));
  },
  points,
  complete: (_, p) => terminees(p, requises),
  draftFields(_, p, i) {
    if (ouverte(p, i) && etape(i).type === "formule") return ["x"];
  },
  setAvatar: (_, p, q) => choisir(p, q.avatar),
  act(_, p, q, now) {
    must(["answer", "correction", "indication"].includes(q.action) && ouverte(p, q.i), "Cette étape n’est pas ouverte.");
    const e = etape(q.i), ordre = ordreDe(p, e), suivi = (p.etapes[q.i] ??= suiviDe(p, q.i));
    const finir = (delta, texte) => {
      suivi.result = { at: now, delta, ...(texte !== undefined && { texte }) };
      if (e.type === "formule") setDraft(p, e.id, {});
    };
    if (q.action === "indication") {
      // rang : celle que l’élève demande ; un double clic n’en ouvre pas deux.
      const vues = suivi.indications ?? 0;
      must(q.rang === vues && vues < indications[e.id].length, "Cette indication est déjà ouverte.");
      suivi.indications = vues + 1;
      return;
    }
    if (q.action === "correction") {
      must(suivi.errors >= (e.correctionApres ?? Infinity), "La correction n’est pas encore disponible.");
      return finir(0);
    }
    const x = q.values?.x;
    must(e.type === "choix" || typeof x === "string", "Saisissez une formule.");
    const { juste, message } = e.juger(ordre, x);
    const texte = e.ecrire(ordre, x);
    if (juste) return finir(enJeu(e, suivi), texte);
    must(!suivi.essais.some((r) => r.texte === texte), "Vous avez déjà essayé cette réponse.");
    suivi.errors++;
    suivi.essais = [...suivi.essais, { texte, message }].slice(-GARDES);
    if (suivi.errors >= (e.essais ?? Infinity)) finir(0);
  },
  view(s, who) {
    const teacher = who === s;
    // Le classement, commun à la classe : ni erreurs ni réponses des autres élèves.
    const board = rank(s.players.map(summary)).map(({ id, name, classe, score }) => ({ id, name, ...(classe && { classe }), score, avatar: personnage(s.players.find((p) => p.id === id)) }));
    const base = { code: s.code, solo: s.solo, teacher, status: s.status, route, board };
    if (teacher)
      return { ...base, players: s.players.map(suivi), refus: refus(s.players), ateliers: ateliers.map(sommaire), log: s.log };
    return {
      ...base,
      me: { ...summary(who), avatar: personnage(who) },
      progress: who.progress,
      ...(s.status !== "waiting" && {
        ateliers: ateliers.map((a) => ({
          id: a.id,
          titre: a.titre,
          sur: a.etapes.reduce((n, e) => n + (e.defi ? 0 : e.bareme(0)), 0),
          situation: a.situation,
          // L’habillage : une réplique à l’ouverture, une autre à la fin.
          ouverture: a.ouverture,
          etapes: a.etapes.map((e) => publier(who, e)),
          ...(terminees(who, a.etapes.filter((e) => !e.defi).map((e) => e.id)) && { bilan: a.bilan, cloture: a.cloture }),
        })),
      }),
    };
  },
};
export const play = createGame(scenario);
