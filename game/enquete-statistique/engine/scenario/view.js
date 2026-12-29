import { cases, ids } from "../cases/index.js";
import { examView } from "../exam.js";
import { methodView } from "../method.js";
import { rank } from "../../../commun/engine/platform/scores.js";
import { size, activeRetry } from "./observation.js";
import { examPoints } from "./exams.js";
import { rulesOf, summary } from "./results.js";
const solution = (i, c, p) => cases[i].solve(c.data, size(i, p));
function visible(s, p, i, teacher) {
  const c = p.cases[i],
    d = c.data;
  /** @type {Record<string,any> & {sheet:import("../../../commun/engine/activities/contracts.js").PublicSheet}} */
  const info = cases[i].describe(d, size(i, p));
  if (c.result || teacher)
    Object.assign(info, { answer: solution(i, c, p), result: c.result });
  if (c.result && cases[i].explain)
    info.explanation = cases[i].explain(info.answer, c.result, info.params);
  // Le débriefing ne montre que les tailles réellement acquises, après validation.
  if (cases[i].steps && c.result) info.steps = cases[i].steps(d, size(i, p));
  // Les données des graphiques du rapport, pour le seul joueur qui a conclu.
  const debrief = c.result && !teacher && cases[i].debrief?.(d, size(i, p));
  if (debrief) info.debrief = debrief;
  if (c.exam && (c.result || teacher || c.exam.some((x) => x.result)))
    info.exam = examView(
      c.exam,
      !teacher && !!c.result && s.status === "live" && s.open.includes(i),
      s.questions,
    );
  if (c.method) info.method = methodView(c, i, teacher);
  if (teacher) info.seed = c.seed;
  return { ...info, retry: activeRetry(c, i) };
}
export function view(s, who, now) {
  const teacher = who === s,
    summaries = s.players.map((p) => summary(s, p, now)),
    board = rank([...summaries]);
  const out = {
    code: s.code,
    timing: s.timing ?? "session",
    status: s.status,
    open: s.open,
    current: s.current,
    solo: s.solo,
    rules: rulesOf(s),
    examTotal: s.questions?.length || 0,
    examPointsPerQuestion: examPoints,
    route: ids,
    board,
    teacher,
  };
  if (teacher) {
    const players = s.players.map((p, index) => ({
      ...summaries[index],
      cases: ids.map((i) => visible(s, p, i, true)),
    }));
    return { ...out, players, log: s.log };
  }
  return {
    ...out,
    ...(who.progress ? { progress: who.progress } : {}),
    me: summaries[s.players.indexOf(who)],
    remaining: s.rules.budget - who.spent,
    cases: ids.map((i) =>
      s.open.includes(i) || who.cases[i].result || s.status === "closed"
        ? visible(s, who, i, false)
        : null,
    ),
  };
}
