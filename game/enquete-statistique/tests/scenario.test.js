import test from "node:test";
import assert from "node:assert/strict";
import refs from "../exercices/references.json" with { type: "json" };
import { cases } from "../engine/cases/index.js";
import {
  defaults,
  duration,
  gradeFor,
  scoreVerdict,
} from "../engine/scenario/rules.js";
import { pools, makeExam, drawExam } from "../engine/exam.js";
import bank from "../engine/activities/qcm.json" with { type: "json" };

test("Deux dossiers, groupes de tailles différentes et grades indépendants du parcours", () => {
  const plan = [
    [3, [1, 2]],
    [1, [4]],
  ];
  const questions = bank.filter((q) =>
    plan.some(([i, groups]) => i === q.dossier && groups.includes(q.groupe)),
  );
  const drawn = drawExam(pools(questions, plan));
  assert.deepEqual(
    drawn.map((q) => q.dossier),
    [3, 3, 1],
  );
  assert.equal(makeExam(drawn, 1).length, 1);
  assert.equal(makeExam(drawn, 3).length, 2);
  assert.equal(gradeFor(275, defaults), "Colonel");
  const session = { questions: drawn };
  const results = [{ at: 200 }, { at: 250 }];
  const attempts = [{ at: 210 }, { at: 230 }, { at: 300 }];
  assert.equal(
    duration(session, { started: 100 }, results, attempts, 500, 2),
    200,
  );
  assert.equal(
    duration(session, { started: 100 }, results, attempts.slice(1), 500, 2),
    400,
  );
});

test("Modifier le prix d’une mesure ne change ni l’évaluation ni la décision", () => {
  const batch = cases[2];
  const data = batch.generate({
    seed: refs.batch.seeds[0],
    alpha: refs.batch.alpha,
  });
  const input = {
    lo: 11.656,
    hi: 13.707,
    t: 1.117,
    p: 0.137,
    final: "accept",
    why: "power",
  };
  const report = batch.evaluate(data, 30, input);
  assert.deepEqual(report.criteria, {
    decision: true,
    power: true,
    matchesQuality: false,
  });
  for (const cost of [4, 7]) {
    const reward = scoreVerdict(batch.id, report.criteria, {
      i: 2,
      rules: { ...defaults, cost },
      spent: cost,
      failed: report.failed,
    });
    assert.deepEqual(reward.breakdown, {
      "Calculs et tests": 40,
      "Taille de l’échantillon": 20,
      "Qualité réelle du lot": -30,
      "Réserve restante": 8 - cost,
    });
    assert.equal(reward.delta, 38 - cost);
    assert.deepEqual(batch.evaluate(data, 30, input), report);
  }
});

test("Deux tests justes ne suffisent pas à justifier une accusation", () => {
  const d = cases[1],
    data = d.generate({ seed: refs.losses.seeds[0], alpha: 0.05 });
  const sol = d.solve(data);
  const report = d.evaluate(data, undefined, {
    ...sol.numbers,
    ...sol.choices,
    final: "accuse",
  });
  const score = scoreVerdict(d.id, report.criteria, {
    i: 1,
    rules: defaults,
    failed: [],
  });
  assert.equal(score.correct, false);
  assert.deepEqual(score.breakdown, {
    "Calculs et tests": 40,
    Enquête: 40,
    "Fausse accusation": -30,
  });
});

test("La question subsidiaire rapporte des points si la sélection est exacte, sans pénalité sinon", () => {
  for (const i of [1, 2, 3]) {
    const d = cases[i],
      key = d.id === "losses" ? "losses" : d.id === "batch" ? "batch" : "radar",
      data = d.generate({ seed: refs[key]?.seeds?.[0] ?? "scenario/" + i, alpha: 0.05 });
    const sol = d.solve(data, d.id === "batch" ? 20 : undefined);
    const options = Object.keys(d.describe(data, d.id === "batch" ? 20 : undefined).sheet.conditions.options);
    // La fiche publique ne révèle pas les bonnes réponses.
    assert(!("correct" in d.describe(data, d.id === "batch" ? 20 : undefined).sheet.conditions));
    assert.equal(sol.conditions.length, 2);
    const base = { ...sol.numbers, ...sol.choices };
    const score = (conditions) =>
      scoreVerdict(d.id, d.evaluate(data, d.id === "batch" ? 20 : undefined, { ...base, conditions }).criteria, {
        i,
        rules: defaults,
        failed: [],
        spent: 0,
      }).breakdown["Conditions du test"];
    assert.equal(score([...sol.conditions].reverse()), defaults["cond" + i]);
    assert.equal(score(options), 0);
    assert.equal(score(sol.conditions.slice(0, 1)), 0);
    assert.equal(score([]), undefined);
    assert.equal(score(undefined), undefined);
    assert.throws(() => d.evaluate(data, d.id === "batch" ? 20 : undefined, { ...base, conditions: ["inconnue"] }));
  }
});
