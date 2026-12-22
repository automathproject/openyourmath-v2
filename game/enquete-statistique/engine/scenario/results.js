import { ids } from "../cases/index.js";
import { totalScore } from "../../../commun/engine/platform/scores.js";
import { defaults, gradeFor, duration } from "./rules.js";
// Les séances créées avant l’ajout d’une règle prennent sa valeur par défaut.
export const rulesOf = (s) => ({ ...defaults, ...s.rules });
const examResults = (p) =>
  ids.flatMap(
    (i) => p.cases[i].exam?.map((x) => x.result).filter(Boolean) || [],
  );
export function points(s, p) {
  const events = ids
    .map((i) => p.cases[i].result)
    .filter(Boolean)
    .concat(examResults(p), p.adjustments || []);
  return totalScore(events, p.adjust || 0);
}
export function summary(s, p, now) {
  const score = points(s, p),
    results = ids.map((i) => p.cases[i].result).filter(Boolean);
  const attempts = examResults(p);
  const time = duration(s, p, results, attempts, now, ids.length);
  return {
    id: p.id,
    name: p.name,
    score,
    grade: gradeFor(score, rulesOf(s)),
    errors: results.filter((e) => !e.correct).length,
    done: results.length,
    examDone: attempts.length,
    examPoints: attempts.reduce((sum, r) => sum + r.delta, 0),
    current: p.current,
    time,
  };
}

export function complete(s, p) {
  return (
    ids.every((i) => p.cases[i].result) &&
    examResults(p).length === (s.questions?.length ?? 0)
  );
}
