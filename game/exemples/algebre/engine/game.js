import { createGame, must, rank, setDraft, totalScore } from "../../../commun/engine/index.js";
import references from "../exercices/references.json" with { type: "json" };
import { equation, feedback } from "./equation.js";
/** @typedef {import("../../../commun/engine/index.js").Player & {data:{a:number,b:number,c:number},errors:number,last?:number,result?:{at:number,delta:number},adjustments?:{at:number,delta:number}[]}} Participant */
const id = equation.id;
const complete = (_, p) => Boolean(p.result);
const points = (_, p) =>
  totalScore([...(p.adjustments ?? []), ...(p.result ? [p.result] : [])]);
const summary = (p) => ({
  id: p.id,
  name: p.name,
  score: points(null, p),
  done: Number(!!p.result),
  errors: p.errors,
  time: 0,
});
export const scenario = {
  format: { gameId: "exemple-algebre", schemaVersion: 1, scenarioVersion: 1 },
  soloName: "Solo",
  setup(s) {
    s.timing = "none";
  },
  /** @param {Participant} p */
  initialize(_, p) {
    p.data = equation.generate(references[id].data);
    p.errors = 0;
  },
  points,
  complete,
  draftFields(_, p, i) {
    if (i === id && !p.result) return ["x"];
  },
  /** @param {Participant} p */
  act(_, p, q, now) {
    must(q.action === "answer" && q.i === id && !p.result);
    const evaluation = equation.evaluate(p.data, undefined, q.values);
    p.last = evaluation.numbers.x;
    if (evaluation.failed.length) p.errors++;
    else {
      p.result = { at: now, delta: Math.max(2, 10 - 2 * p.errors) };
      setDraft(p, id, {});
    }
  },
  view(s, who) {
    const teacher = who === s;
    const board = rank(s.players.map(summary));
    const base = {
      code: s.code,
      solo: s.solo,
      teacher,
      status: s.status,
      route: [id],
      board,
    };
    if (teacher) return { ...base, players: board, log: s.log };
    return {
      ...base,
      me: summary(who),
      progress: who.progress,
      ...(s.status === "waiting"
        ? {}
        : { problem: equation.describe(who.data) }),
      ...(who.last === undefined
        ? {}
        : { feedback: feedback(who.data, who.last) }),
    };
  },
};
export const play = createGame(scenario);
