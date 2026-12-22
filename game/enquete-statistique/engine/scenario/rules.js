import { elapsed } from "../../../commun/engine/platform/timing.js";
export const grades = [
  "Sous-lieutenant",
  "Lieutenant",
  "Capitaine",
  "Commandant",
  "Lieutenant-colonel",
  "Colonel",
];
export const defaults = {
  base1: 40,
  base2: 40,
  base3: 40,
  bonus1: 40,
  bonus2: 20,
  bonus3: 40,
  fine1: 30,
  fine2: 30,
  fine3: 30,
  truth: 30,
  cond1: 10,
  cond2: 10,
  cond3: 10,
  budget: 8,
  cost: 4,
  retry: 5,
  reveal: 10,
  g1: 55,
  g2: 110,
  g3: 165,
  g4: 220,
  g5: 275,
};

export function gradeFor(score, rules) {
  return grades[
    grades.slice(1).filter((_, j) => score >= rules["g" + (j + 1)]).length
  ];
}

export function duration(session, player, results, attempts, now, count) {
  const complete =
    results.length === count &&
    attempts.length === (session.questions?.length ?? 0);
  const end = complete
    ? Math.max(...results.concat(attempts).map((r) => r.at))
    : (session.closed ?? now);
  return elapsed(session, player, end);
}

// L'activité ne connaît que la taille de l'échantillon qu'on lui présente.
export function observation(activity, bought) {
  if (activity.id !== "batch") return;
  const { first, step } = activity.params.sizes;
  return first + bought * step;
}

export function purchase(activity, record, player, rules, n) {
  if (
    activity.id !== "batch" ||
    record.result ||
    record.retry ||
    n !== observation(activity, player.bought) ||
    n + activity.params.sizes.step > activity.params.sizes.max ||
    rules.budget - player.spent < rules.cost
  )
    throw Error("Achat impossible.");
  player.bought++;
  player.spent += rules.cost;
}

// Les indicateurs pédagogiques sont traduits ici dans le format des
// verdicts enregistrés, y compris les décisions justes sur un lot défectueux.
const policies = {
  losses: (c) => ({
    correct: c.tests && c.conclusion,
    base: c.tests,
    bonus: c.factor,
    penalty: !c.conclusion,
  }),
  batch: (c) => ({
    correct: c.decision,
    base: c.decision,
    bonus: c.power,
    truth: c.matchesQuality,
  }),
  radar: (c) => ({
    correct: c.decision,
    base: c.decision,
    bonus: c.decision && c.location,
    penalty: c.unjustifiedReport,
  }),
};
export function scoreVerdict(
  id,
  criteria,
  { i, rules: r, spent, failed, retry, revealed },
) {
  const {
    correct,
    base,
    bonus,
    truth = null,
    penalty,
  } = policies[id](criteria);
  const breakdown = {
    "Calculs et tests": !failed.length && base ? r["base" + i] : 0,
    [id === "batch" ? "Taille de l’échantillon" : "Enquête"]: bonus
      ? r["bonus" + i]
      : 0,
  };
  if (id === "batch") {
    breakdown["Qualité réelle du lot"] = truth ? r.truth : -r["fine" + i];
    breakdown["Réserve restante"] = r.budget - spent;
  }
  // Question subsidiaire facultative : points si la sélection est exacte.
  if (criteria.conditions !== undefined)
    breakdown["Conditions du test"] = criteria.conditions ? r["cond" + i] : 0;
  if (penalty) breakdown["Fausse accusation"] = -r["fine" + i];
  if (retry) breakdown["Reprise"] = -r.retry;
  if (revealed) breakdown["Méthode révélée"] = -r.reveal;
  const delta = Object.values(breakdown).reduce((a, b) => a + b, 0);
  return { delta, breakdown, correct, truth, bonus };
}
