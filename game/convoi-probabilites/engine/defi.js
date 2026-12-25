// Ce que le défi à durée limitée demande au jeu. L’indication offerte est la méthode
// de l’adjudante : aucun texte libre, et jamais la réponse.
import missions from "./missions/index.js";
import debats from "./debats.js";
import { offrable, offrir } from "./indices.js";

const choisies = (s) => missions.filter((m) => s.challenge.content.includes(m.id));

/** @returns {import("../../commun/engine/contracts.js").ChallengeRules} */
export const regles = ({ accessible, courante, summary }) => ({
  contents: missions.map((m) => ({ id: m.id, title: `${m.numero}. ${m.titre}` })),
  // Les seuls messages que les joueurs peuvent s’envoyer dans ce jeu.
  reactions: {
    bravo: "Bravo !",
    courage: "Courage !",
    merci: "Merci !",
    presque: "On y est presque !",
    rattrape: "Je vous rattrape !",
  },
  summary,
  // Les étapes des missions choisies, avec leurs désaccords.
  total: (s) => choisies(s).reduce((n, m) => n + m.etapes.length + debats.filter((d) => d.mission === m.id).length, 0),
  finished: (s, p) => choisies(s).filter((m) => !courante(p, m)).map((m) => m.id),
  // On n’explique que ce qu’on a réussi soi-même, sans avoir reçu la méthode.
  givable: (s, p) =>
    choisies(s).flatMap((m) => m.etapes)
      .filter((e) => p.etapes[e.id]?.fin && p.etapes[e.id].essais.at(-1).juste && offrable(p, e))
      .map((e) => e.id),
  receivable: (s, p) =>
    choisies(s).flatMap((m) => {
      const e = accessible(s, m) && courante(p, m);
      return e && offrable(p, e)
        ? [{ i: e.id, label: `Mission ${m.numero} · étape ${m.etapes.indexOf(e) + 1}` }]
        : [];
    }),
  report: (s) =>
    choisies(s).flatMap((m) =>
      [...m.etapes, ...debats.filter((d) => d.mission === m.id)].map((e) => ({
        id: e.id,
        group: `${m.numero}. ${m.titre}`,
        // Une mission est finie sans son désaccord, posé à part.
        ...(e.mission && { optional: true }),
        title: e.mission ? `Désaccord · ${e.titre}. Qui a raison ?` : e.question,
        ...(e.gain && e.attendu === undefined && { note: "Un pari : la réussite dépend aussi du hasard." }),
        answer(p) {
          const { data, essais = [], fin } = p.etapes[e.id] ?? {};
          if (!essais.length) return;
          return {
            mark: !fin ? "pending" : !essais.at(-1).juste ? "missed" : essais.length === 1 ? "first" : "later",
            tries: essais.map(({ x, juste }) => ({ text: e.ecrire(data, x), ok: juste })),
            solution: e.solution,
          };
        },
      })),
    ),
  receive: (_, p, i) => offrir(p, missions.flatMap((m) => m.etapes).find((e) => e.id === i)),
});
