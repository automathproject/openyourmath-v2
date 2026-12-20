import { test } from "node:test";
import assert from "node:assert/strict";
import { play } from "../engine/game.js";
import { solve } from "../engine/cases/index.js";
import { pools as groupQuestions } from "../engine/exam.js";
import { examPlan } from "../engine/scenario/exams.js";
const pools = (questions) => groupQuestions(questions, examPlan);
import bank from "../engine/activities/qcm.json" with { type: "json" };

function setup(solo = true) {
  const { state: s, response } = play(
    null,
    { action: solo ? "solo" : "create" },
    1000,
  );
  let now = 1000;
  const send = (action, params = {}, token = response.token) =>
    play(s, { action, token, ...params }, (now += 4000)).response;
  function verdict(i, p = s.players[0]) {
    const sol = solve(i, p.cases[i].data, 20);
    if (p.cases[i].method && !p.cases[i].method.solved)
      send(
        "method",
        {
          i,
          method: [null, "χ² d’indépendance", "Student", "khi deux adéquation"][
            i
          ],
        },
        p.token,
      );
    return send(
      "verdict",
      { i, answers: { ...sol.numbers, ...sol.choices } },
      p.token,
    );
  }
  return { s, send, verdict };
}
test("Banque modifiable, 5 groupes par dossier et correction de chaque variante", () => {
  const groups = pools(bank);
  assert.equal(groups.length, 15);
  assert.throws(() => pools([...bank, bank[0]]));
  assert.throws(() =>
    pools(bank.filter((q) => q.dossier !== 3 || q.groupe !== 1)),
  );
  assert.throws(() => pools([{ ...bank[0], reponse: "Z" }, ...bank.slice(1)]));
  for (const q of bank) {
    const { s, send, verdict } = setup(false);
    const i = q.dossier;
    s.questions[(i - 1) * 5 + q.groupe - 1] = q;
    const { token } = send("join", { name: "Alice" });
    send("start");
    if (i !== 1) send("toggle", { i });
    let exam = verdict(i).cases[i - 1].exam;
    for (let j = 1; j <= q.groupe; j++) {
      const item = exam.next;
      const choice =
        j === q.groupe ? item.options.indexOf(q.choix[q.reponse]) : 0;
      exam = send("exam", { i, id: item.id, choice }, token).cases[i - 1].exam;
    }
    const last = exam.history.at(-1);
    assert.equal(last.id, q.id);
    assert.equal(last.delta, 5);
    assert.equal(last.explanation, q.explication);
  }
});
test("15 réponses, 75 points, aucun corrigé anticipé, rechargement et chronomètre", () => {
  const { s, send, verdict } = setup();
  const initial = send("state");
  assert.deepEqual(
    [1, 2, 3, 4, 5].map((i) => initial.rules["g" + i]),
    [55, 110, 165, 220, 275],
  );
  assert(!initial.cases[0].exam);
  assert.throws(() => send("exam", { i: 1, id: "Q1", choice: 0 }));
  let total = 0,
    res;
  for (let i = 1; i <= 3; i++) {
    res = verdict(i);
    total += res.cases[i - 1].result.delta;
    for (let j = 0; j < 5; j++) {
      const exam = res.cases[i - 1].exam;
      const { id, options } = exam.next;
      assert.deepEqual(Object.keys(exam.next).sort(), [
        "id",
        "options",
        "question",
      ]);
      const key = bank.find((q) => q.id === id);
      assert(!JSON.stringify(res).includes(key.explication));
      const restored = play(structuredClone(s), {
        action: "state",
        token: s.players[0].token,
      }).response;
      assert.deepEqual(restored.cases[i - 1].exam, exam);
      const args = { i, id, choice: options.indexOf(key.choix[key.reponse]) };
      assert.throws(() => send("exam", { ...args, id: "autre" }));
      for (const choice of [null, 4, -1, 1.1, "2"])
        assert.throws(() => send("exam", { ...args, choice }));
      res = send("exam", args);
      assert.throws(() => send("exam", args));
      total += 5;
      assert.equal(res.me.score, total);
      assert.equal(res.cases[i - 1].exam.history.at(-1).delta, 5);
    }
    assert.equal(res.cases[i - 1].exam.next, null);
  }
  assert.equal(res.me.examDone, 15);
  assert.equal(res.me.examPoints, 75);
  assert.equal(send("state").me.time, res.me.time);
  assert.equal(res.board[0].score, total);
});
test("Classe, mauvaise réponse définitive, tableau, fermeture et annulation du verdict", () => {
  const { s, send, verdict } = setup(false);
  const user = send("join", { name: "Ada" }),
    other = send("join", { name: "Camille" });
  send("start");
  const c = verdict(1).cases[0];
  const item = c.exam.next;
  const key = bank.find((q) => q.id === item.id);
  const wrong = (item.options.indexOf(key.choix[key.reponse]) + 1) % 4;
  const params = { i: 1, id: item.id, choice: wrong };
  const first = send("exam", params, user.token);
  assert.equal(first.me.score, c.result.delta);
  assert.equal(first.cases[0].exam.history[0].delta, 0);
  assert.equal(first.cases[0].exam.history[0].correct, key.choix[key.reponse]);
  assert.equal(send("state").players[0].cases[0].exam.history.length, 1);
  assert(
    !JSON.stringify(send("state", {}, other.token)).includes(key.explication),
  );
  assert.equal(verdict(1, s.players[1]).cases[0].exam.next.id, item.id);
  assert.throws(() => send("exam", params, user.token));
  const second = {
    i: 1,
    id: first.cases[0].exam.next.id,
    choice: s.players[0].cases[1].exam[1].correct,
  };
  send("toggle", { i: 1 });
  assert.throws(() => send("exam", second, user.token));
  send("toggle", { i: 1 });
  send("exam", second, user.token);
  send("undo", { i: 1, id: user.me.id });
  assert.equal(send("state", {}, user.token).me.score, 5);
  assert.equal(verdict(1).cases[0].exam.history.length, 2);
  assert.throws(() => send("exam", second, user.token));
  send("score", { id: user.me.id, score: 274, note: "Vérification" });
  assert.equal(send("state", {}, user.token).me.grade, "Lieutenant-colonel");
  const third = s.players[0].cases[1].exam[2];
  assert.equal(
    send("exam", { i: 1, id: third.id, choice: third.correct }, user.token).me
      .grade,
    "Colonel",
  );
  send("close");
  const fourth = s.players[0].cases[1].exam[3];
  assert.throws(() =>
    send("exam", { i: 1, id: fourth.id, choice: fourth.correct }, user.token),
  );
  assert.equal(send("state", {}, user.token).cases[0].exam.next, null);
});
test("Les parties antérieures gardent leurs seuils et leur parcours", () => {
  const { s, send, verdict } = setup();
  delete s.questions;
  for (const c of Object.values(s.players[0].cases)) {
    delete c.exam;
    delete c.method;
  }
  for (let i = 1; i <= 5; i++) s.rules["g" + i] = 40 * i;
  assert.equal(verdict(1).me.grade, "Capitaine");
  assert.equal(send("state").examTotal, 0);
  assert.equal(send("state").cases[0].exam, undefined);
  assert.throws(() => send("exam", { i: 1, id: "Q1", choice: 1 }));
});
test("Énigmes, écritures équivalentes, indices et accès au verdict", () => {
  const variants = [
    [],
    [
      "Khi-deux d’indépendance",
      "χ² d'indépendance",
      "Test d’indépendance du chi carré",
      "test du khi2 de Pearson d'independance",
    ],
    [
      "Student",
      "test de Student à un échantillon, unilatéral à droite",
      "test t",
      "t de Student",
      "test t unilatéral",
    ],
    [
      "Test du χ² d'adéquation",
      "khi 2 d’ajustement à une loi uniforme",
      "test de conformité du chi-deux",
      "chi² adequation",
    ],
  ];
  for (const i of [1, 2, 3])
    for (const method of variants[i]) {
      const { s, send } = setup();
      if (i !== 1) s.open.push(i);
      const sol = solve(i, s.players[0].cases[i].data, 20);
      const propose = (method) =>
        send("method", { i, method }).cases[i - 1].method;
      const submit = () =>
        send("verdict", { i, answers: { ...sol.numbers, ...sol.choices } });
      assert.throws(submit, /méthode/);
      assert.throws(() => propose(" "));
      for (const bad of [
        "chi2",
        variants[(i % 3) + 1][0],
        "Student bilatéral",
        "Student pour deux échantillons",
      ]) {
        const r = propose(bad);
        assert(!r.solved && r.hint && !r.name);
      }
      assert.throws(submit, /méthode/);
      const r = propose(method);
      assert(r.solved && !r.name, method);
      assert.equal(r.attempts, 5);
      assert.equal(send("state").me.score, 0);
      assert.throws(() => propose(method));
      assert(submit().cases[i - 1].method.name);
    }
});

test("Les copies anciennes et compactes cohabitent sans modifier les choix ni les points", () => {
  const { s, send, verdict } = setup(false);
  const old = send("join", { name: "Ancien" });
  const c = s.players[0].cases[1];
  // Reconstituer la forme enregistrée avant la mutualisation des textes.
  c.exam = c.exam.map(({ id, order, correct }) => {
    const q = s.questions.find((x) => x.id === id);
    return {
      id,
      question: q.question,
      options: order.map((k) => q.choix[k]),
      correct,
      explanation: q.explication,
    };
  });
  const newcomer = send("join", { name: "Nouveau" });
  const compact = s.players[1].cases[1].exam[0];
  assert(!("options" in compact || "explanation" in compact));
  send("start");
  const oldNext = verdict(1).cases[0].exam.next;
  assert.deepEqual(oldNext.options, c.exam[0].options);
  const newNext = verdict(1, s.players[1]).cases[0].exam.next;
  assert.equal(newNext.id, oldNext.id);
  assert.deepEqual(newNext.options.toSorted(), oldNext.options.toSorted());
  for (const [pupil, i] of [
    [old, 0],
    [newcomer, 1],
  ]) {
    const item = s.players[i].cases[1].exam[0];
    const result = send(
      "exam",
      { i: 1, id: item.id, choice: item.correct },
      pupil.token,
    );
    assert.equal(result.me.examPoints, 5);
    assert.equal(
      result.cases[0].exam.history[0].explanation,
      c.exam[0].explanation,
    );
  }
  const reloaded = JSON.parse(JSON.stringify(s));
  assert.deepEqual(
    play(reloaded, { action: "state", token: newcomer.token }).response.cases[0]
      .exam,
    send("state", {}, newcomer.token).cases[0].exam,
  );
});
