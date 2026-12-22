import { test } from "node:test";
import assert from "node:assert/strict";
import { random } from "../../commun/engine/random.js";
import { student, chiP } from "../../commun/engine/maths/distributions.js";
import {
  independent,
  goodnessOfFit,
  oneSampleT,
} from "../engine/maths/statistique/tests.js";
import { cases, solve } from "../engine/cases/index.js";
import { measure, params as batch } from "../engine/activities/batch.js";
import { play, rank } from "../engine/game.js";
test("Lois de référence, 2 000 tirages de chaque enquête", () => {
  assert(Math.abs(student(1.729132812, 19) - 0.05) < 1e-8);
  assert(Math.abs(student(-2.09302405, 19) - 0.975) < 1e-8);
  assert(Math.abs(chiP(11.07049769, 5) - 0.05) < 1e-8);
  assert(Math.abs(chiP(7.8147279, 3) - 0.05) < 1e-8);
  let real = 0,
    bad = 0;
  for (let i = 0; i < 2000; i++) {
    const a = cases[1].generate({ seed: i + "/1" }),
      b = cases[2].generate({ seed: i + "/2" }),
      c = cases[3].generate({ seed: i + "/3" });
    assert.deepEqual(a, cases[1].generate({ seed: i + "/1" }));
    const x = independent(a.company),
      y = independent(a.time);
    assert(
      x.p < 0.05 && y.p < 0.001 && y.x > 2 * x.x && Math.min(x.min, y.min) >= 5,
    );
    assert.equal(
      a.company.reduce((t, v) => t + v[0], 0),
      a.time.reduce((t, v) => t + v[0], 0),
    );
    assert.equal(b.values.length, 40);
    bad += b.mu === 13;
    real += c.real;
    const z = goodnessOfFit(c.counts, Array(6).fill(20));
    assert.equal(
      c.counts.reduce((x, y) => x + y),
      120,
    );
    assert(c.real ? z.p < 0.01 : z.p > 0.2 && Math.max(...c.counts) >= 28);
  }
  assert(
    Math.abs(real / 2000 - 0.5) < 0.05 && Math.abs(bad / 2000 - 0.75) < 0.05,
  );
});
test("Monte-Carlo unilatéral, 50 000 lots par taille et par seuil", () => {
  const r = random("puissance");
  // Les puissances du dossier, pour chaque seuil documenté ; 60 mesures à 5 %
  // ne servent qu’au contrôle.
  for (const [alpha, n, target] of [
    ...Object.keys(batch.power).map(Number).flatMap((alpha) =>
      Object.entries(batch.power[alpha]).map(([n, pc]) => [
        alpha,
        Number(n),
        pc / 100,
      ]),
    ),
    [0.05, 60, 0.92],
  ]) {
    let hits = 0;
    for (let i = 0; i < 50000; i++)
      if (
        student(
          oneSampleT(Array.from({ length: n }, () => measure(r, 13)), 12).t,
          n - 1,
        ) < alpha
      )
        hits++;
    console.log(alpha, n, hits / 50000);
    assert(Math.abs(hits / 50000 - target) < 0.015);
  }
});
test("Classe, confidentialité, reprise, intervention, clôture", () => {
  const { state: s, response: admin } = play(null, { action: "create" });
  let t = 100000;
  const send = (a, q = {}, token = admin.token) =>
    play(s, { action: a, token, ...q }, (t += 3100)).response;
  const students = Array.from({ length: 9 }, (_, j) =>
    send("join", { name: "Test" + j }),
  );
  assert.equal(students[8].board.length, 9);
  assert.throws(() => send("join", { name: "Test7" }));
  const token = students[0].token,
    id = students[0].me.id;
  assert.throws(() => send("start", {}, token));
  send("start");
  for (const i of [2, 3]) send("toggle", { i });
  for (const i of [0, 1, 2])
    assert.equal(
      new Set(
        students.map((z) =>
          JSON.stringify(send("state", {}, z.token).cases[i]),
        ),
      ).size,
      students.length,
    );
  assert(
    !/seed|answer|truth":(?:11|13)|"real"|admin|token/.test(
      JSON.stringify(send("state", {}, token)),
    ),
  );
  const a = send("state").players[0].cases[0].answer;
  const values = { ...a.numbers, ...a.choices };
  send("method", { i: 1, method: "χ² d’indépendance" }, token);
  const submit = (answers) => send("verdict", { i: 1, answers }, token);
  assert(submit({ ...values, x: 0 }).cases[0].retry);
  const corrected = submit({ ...values, final: "accuse" });
  assert.equal(corrected.me.score, 75);
  assert.equal(corrected.cases[0].result.choices.final, "clear");
  assert.throws(() => submit(values));
  send("score", { id, score: 61, note: "Vérification" });
  assert.equal(send("state", {}, token).me.score, 61);
  send("undo", { id, i: 1 });
  assert.equal(send("state", {}, token).me.score, 0);
  assert.throws(() => send("buy", { i: 2, n: 30 }, token));
  send("buy", { i: 2, n: 20 }, token);
  const snapshot = JSON.parse(JSON.stringify(s));
  assert.equal(
    play(snapshot, { action: "state", token }, t).response.remaining,
    4,
  );
  send("buy", { i: 2, n: 30 }, token);
  assert.throws(() => send("buy", { i: 2, n: 40 }, token));
  send("close");
  assert.throws(() => submit(values));
  assert.throws(() => send("score", { id, score: 100, note: "Test" }));
});
test("Décision conforme au test, erreur de seconde espèce, plancher, égalités", () => {
  const {
    state: s,
    response: { token },
  } = play(null, { action: "solo" });
  s.open.push(2);
  const p = s.players[0],
    c = p.cases[2];
  c.data = {
    mu: 13,
    values: Array.from({ length: 40 }, (_, i) => (i % 2 ? 10 : 12)),
  };
  const { numbers, choices } = solve(2, c.data, 20);
  play(s, { action: "method", token, i: 2, method: "Test t de Student" });
  const res = play(s, {
    action: "verdict",
    token,
    i: 2,
    answers: { ...numbers, ...choices },
  }).response;
  assert.equal(res.me.score, 38);
  assert.equal(res.cases[1].result.truth, false);
  const board = [
    { score: 20, errors: 1, time: 50 },
    { score: 20, errors: 0, time: 120 },
    { score: 20, errors: 0, time: 80 },
  ];
  assert.equal(rank(board)[0].time, 80);
});
test("Dossier 1 sans p-valeurs, y compris pour les reprises en cours", () => {
  for (const legacy of [false, true]) {
    const {
      state,
      response: { token },
    } = play(null, { action: "solo" });
    const c = state.players[0].cases[1];
    const { numbers, choices } = solve(1, c.data, 20);
    assert.deepEqual(Object.keys(numbers), ["x", "df", "x2", "df2"]);
    play(state, {
      action: "method",
      token,
      i: 1,
      method: "khi deux indépendance",
    });
    if (legacy) {
      c.retry = {
        numbers: { ...numbers, p: 1, p2: 1 },
        choices,
        failed: ["p", "p2"],
      };
      const retry = play(state, { action: "state", token }).response.cases[0]
        .retry;
      assert.deepEqual(retry.failed, []);
      assert.deepEqual(retry.numbers, numbers);
    }
    const result = play(state, {
      action: "verdict",
      token,
      i: 1,
      answers: { ...numbers, ...choices },
    }).response;
    assert.equal(result.me.score, 80);
    assert.equal(result.me.done, 1);
  }
  for (const i of [2, 3])
    assert.ok("p" in solve(i, cases[i].generate({ seed: "test" }), 20).numbers);
});
test("Dossier 2 · série non monotone, confidentialité et réserve après chaque achat", () => {
  for (const [n, score] of [
    [20, 38],
    [30, 34],
    [40, 90],
  ]) {
    const {
      state: s,
      response: { token, rules },
    } = play(null, { action: "solo" });
    assert.deepEqual([rules.budget, rules.cost], [8, 4]);
    s.open.push(2);
    // Série étudiée au seuil de 5 %.
    const lot = cases[2].generate({ seed: "bareme/316/2", alpha: 0.05 });
    s.players[0].cases[2].data = lot;
    const send = (action, args = {}) =>
      play(s, { action, i: 2, token, ...args }).response;
    for (let k = 20; k < n; k += 10) {
      const after = send("buy", { n: k });
      assert.equal(after.remaining, 8 - ((k - 10) / 10) * 4);
      assert.equal(after.cases[1].values.length, k + 10);
      assert(!after.cases[1].steps && !after.cases[1].answer);
    }
    const a = solve(2, lot, n);
    send("method", { method: "Student" });
    const report = send("verdict", { answers: { ...a.numbers, ...a.choices } });
    const { result, steps } = report.cases[1];
    assert.equal(report.me.score, score);
    assert.equal(result.breakdown["Calculs et tests"], 40);
    assert.equal(result.breakdown["Taille de l’échantillon"], 20);
    assert.deepEqual(
      steps.map((v) => v.n),
      [20, 30, 40].filter((k) => k <= n),
    );
    if (n === 40) {
      assert(steps[0].p < steps[1].p && steps[1].p > steps[2].p);
      assert.deepEqual(
        steps.map((v) => v.decision),
        ["accept", "accept", "reject"],
      );
    }
    assert.throws(() => send("buy", { n }));
  }
});
test("Les parties sauvegardées et les réglages de classe conservent leurs coûts", () => {
  const {
    state: s,
    response: { token },
  } = play(null, { action: "solo" });
  s.open.push(2);
  Object.assign(s.rules, { budget: 30, cost: 15 });
  const restored = JSON.parse(JSON.stringify(s));
  const res = play(restored, { action: "buy", i: 2, token, n: 20 }).response;
  assert.equal(res.remaining, 15);
  assert.equal(res.rules.cost, 15);
});
test("Méthode révélée après trois essais, avec pénalité au verdict", () => {
  for (const legacy of [false, true]) {
    const {
      state,
      response: { token },
    } = play(null, { action: "solo" });
    // Une séance créée avant la règle « reveal » prend la valeur par défaut.
    if (legacy) delete state.rules.reveal;
    let t = 0;
    const send = (action, q = {}) =>
      play(state, { action, token, i: 1, ...q }, (t += 3100)).response;
    const name = "Khi deux d’indépendance";
    assert.throws(() => send("reveal"), /3 méthodes/);
    for (const k of [1, 2, 3]) {
      const method = send("method", { method: "moyenne " + k }).cases[0].method;
      assert.equal(!!method.revealable, k === 3);
    }
    assert(!JSON.stringify(send("state")).includes(name));
    const { rules, cases } = send("reveal");
    assert.equal(rules.reveal, 10);
    assert.deepEqual(
      [cases[0].method.solved, cases[0].method.revealed, cases[0].method.name],
      [true, true, name],
    );
    assert.throws(() => send("reveal"));
    assert.throws(() => send("method", { method: "khi deux indépendance" }));
    const { numbers, choices } = solve(1, state.players[0].cases[1].data, 20);
    const result = send("verdict", { answers: { ...numbers, ...choices } });
    assert.equal(result.cases[0].result.breakdown["Méthode révélée"], -10);
    assert.equal(result.me.score, 70);
  }
});
test("Types de réponses : tolérance, entier exact, probabilité", async () => {
  const { number, integer, probability } = await import("../../commun/engine/answers.js");
  const x = number(0.05), df = integer(), p = probability(0.01);
  assert(x.correct(1, 1.05) && !x.correct(1, 1.0501));
  assert(df.valid(2.5) && !df.correct(2, 2.5) && df.correct(3, 3));
  assert(p.valid(0) && p.valid(1) && !p.valid(1.01) && !p.valid(-0.001));
  assert(p.correct(0.04, 0.05) && !p.correct(0.04, 0.0501));
  for (const t of [x, df, p]) assert(!t.valid("0,5") && !t.valid(NaN));
});

test("Chaque dossier se rejoue avec sa graine opaque, même après sauvegarde", () => {
  const { state } = play(null, { action: "solo" });
  const saved = JSON.parse(JSON.stringify(state.players[0].cases));
  for (const [i, { seed, data }] of Object.entries(saved)) {
    assert(!seed.endsWith("/" + i));
    assert.deepEqual(cases[i].generate({ seed }), data);
  }
  // Une ancienne graine reste intacte, même si sa fin évoque un autre dossier.
  const seed = "scenario/1";
  assert.equal(cases[2].generate({ seed }).values.length, 40);
  assert.equal(cases[3].generate({ seed }).counts.length, 6);
});
