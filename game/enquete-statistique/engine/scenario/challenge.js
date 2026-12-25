// Ce que le défi demande au scénario. L’indication offerte est le nom de la
// méthode d’un dossier, celle que la colonelle révèle contre des points.
import { cases, ids } from "../cases/index.js";
import { offer } from "../method.js";
import { size } from "./observation.js";
import { summary } from "./results.js";

// Mêmes titres que public/story.js : un test compare les deux.
const titles = ["Les pertes de matériel", "Dumont Armement", "Les alertes radar"];
const found = (c) => c.method?.solved && !c.method.revealed && !c.method.offered;

const number = (x) => x.toLocaleString("fr-FR", { maximumFractionDigits: 3, useGrouping: false });
// Les questions d’un dossier : le nom du test, chaque ligne de la fiche, les
// conditions facultatives, puis l’examen.
function questions(s, i) {
  const dossier = cases[i], group = titles[i - 1];
  const { labels, options, conditions, methodPrompt } = dossier.describe(s.players[0].cases[i].data, size(i, s.players[0])).sheet;
  const solution = (p) => dossier.solve(p.cases[i].data, size(i, p));
  const once = (text, ok, solution) => ({ mark: ok ? "first" : "missed", tries: [{ text, ok }], solution });
  const list = (keys) => keys.map((k) => conditions.options[k]).join(" ; ");
  const row = (id, title, answer) => ({ id: i + "/" + id, group, title, answer });
  return [
    row("method", methodPrompt, ({ cases: { [i]: { method: m } } }) => {
      if (!m || (!m.attempts && !m.solved)) return;
      const own = m.solved && !m.revealed && !m.offered;
      return {
        mark: m.offered ? "given" : m.revealed ? "missed" : !m.solved ? "pending" : m.attempts === 1 ? "first" : "later",
        tries: (m.tried ?? []).map((text, k, all) => ({ text, ok: own && k === all.length - 1 })),
        solution: dossier.method.name,
      };
    }),
    ...Object.keys(dossier.fields).map((k) => row(k, labels[k], (p) => {
      const { result, retry } = p.cases[i];
      if (!result) return retry && {
        mark: "pending",
        tries: [{ text: number(retry.numbers[k]), ok: !retry.failed.includes(k) }],
      };
      const again = result.before?.failed.includes(k), ok = !result.failed.includes(k);
      return {
        mark: !ok ? "missed" : again ? "later" : "first",
        tries: [
          ...(again ? [{ text: number(result.before.numbers[k]), ok: false }] : []),
          { text: number(result.numbers[k]), ok },
        ],
        solution: number(solution(p).numbers[k]),
      };
    })),
    ...Object.keys(options).map((k) => row(k, labels[k], (p) => {
      const { result } = p.cases[i];
      if (!result) return;
      const expected = solution(p).choices[k], chosen = result.choices[k];
      return once(options[k][chosen], chosen === expected, options[k][expected]);
    })),
    { optional: true, ...row("conditions", "Conditions du test, question facultative", (p) => {
      const picked = p.cases[i].result?.conditions;
      if (!picked) return;
      const expected = dossier.conditions.correct;
      return once(list(picked), picked.length === expected.length && expected.every((k) => picked.includes(k)), list(expected));
    }) },
    ...s.questions.filter((q) => q.dossier === i).map((q) => row(q.id, "Examen · " + q.question, (p) => {
      const item = p.cases[i].exam.find((x) => x.id === q.id);
      if (!item?.result) return;
      const { choice } = item.result;
      return once(q.choix[item.order[choice]], choice === item.correct, q.choix[q.reponse]);
    })),
  ];
}

/** @type {import("../../../commun/engine/contracts.js").ChallengeRules} */
export const challenge = {
  contents: ids.map((id, k) => ({ id, title: titles[k] })),
  // Les seuls messages que les joueurs peuvent s’envoyer dans ce jeu.
  reactions: {
    bravo: "Bravo !",
    courage: "Courage !",
    merci: "Merci !",
    presque: "On y est presque !",
    rattrape: "Je vous rattrape !",
  },
  summary,
  total: (s) => s.challenge.content.length,
  finished: (_, p) => ids.filter((i) => p.cases[i].result),
  givable: (_, p) => ids.filter((i) => found(p.cases[i])),
  receivable: (s, p) =>
    ids
      .filter((i) => {
        const { method, result } = p.cases[i];
        return s.open.includes(i) && method && !method.solved && !result;
      })
      .map((i) => ({ i, label: `Dossier ${i} · le test à utiliser` })),
  receive: (_, p, i) => offer(p.cases[i]),
  report: (s) => s.challenge.content.flatMap((i) => questions(s, i)),
};
