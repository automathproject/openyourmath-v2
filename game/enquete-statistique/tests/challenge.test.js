import test from "node:test";
import assert from "node:assert/strict";
import { play, scenario } from "../engine/game.js";
import { ids, title } from "../public/story.js";
import { cases } from "../engine/cases/index.js";

test("L’interface et le moteur proposent les mêmes dossiers", () => {
  assert.deepEqual(scenario.challenge.contents, ids.map((id) => ({ id, title: title[id] })));
});

test("Joué chacun à son heure, un défi ne se départage pas au temps", () => {
  const create = (open) => play(undefined, { action: "createChallenge", title: "Semaine", minutes: 10080, content: [2], name: "Zoé", open }, 1e12).state;
  const together = create(false), free = create(true);
  assert.deepEqual([together.timing, free.timing, free.open], ["session", "none", [2]]);
  const { response } = play(free, { action: "join", name: "Lou" }, 1e12 + 86400000);
  assert.deepEqual([response.current ?? 2, response.board.map((p) => p.time)], [2, [0, 0]]);
});

test("Bilan : noms de test essayés, valeurs avant reprise, choix, conditions et examen", () => {
  let now = 1e12;
  let { state, response } = play(undefined, { action: "createChallenge", title: "Bilan", minutes: 60, content: [1, 2, 3], name: "Orga", plays: false, open: true }, now);
  const host = response.token;
  const run = (token, action, more) => {
    const r = play(structuredClone(state), { action, token, ...more }, (now += 4000));
    if (r.write) state = r.state;
    return r.response;
  };
  const lou = run(undefined, "join", { name: "Lou" }).token;
  const p = () => state.players[1];
  assert.equal(run(lou, "method", { i: 1, method: "Student" }).cases[0].method.tried, undefined);
  run(lou, "method", { i: 1, method: "khi deux d’indépendance" });
  const { numbers, choices } = cases[1].solve(p().cases[1].data);
  const conditions = ["independent"];
  run(lou, "verdict", { i: 1, answers: { ...numbers, ...choices, final: "accuse", x: 1, df: 7, conditions } });
  run(lou, "verdict", { i: 1, answers: { ...numbers, ...choices, df: 7 } });
  const exam = p().cases[1].exam[0];
  run(lou, "exam", { i: 1, id: exam.id, choice: exam.correct });
  const partial = run(host, "report");
  assert.equal(partial.questions.find((q) => q.id === "1/method").later, 1);
  assert.doesNotMatch(JSON.stringify(partial), /Student|Accuser/);
  run(host, "finish");
  const report = run(host, "report"), of = report.answers[p().id];
  assert.deepEqual(of["1/method"].tries.map((t) => [t.text, t.ok]), [["Student", false], ["khi deux d’indépendance", true]]);
  assert.deepEqual([of["1/x"].mark, of["1/x"].tries[0], of["1/df"].mark, of["1/df2"].mark], ["later", { text: "1", ok: false }, "missed", "first"]);
  assert.deepEqual([of["1/final"].tries[0].text, of["1/final"].solution], ["Accuser la deuxième compagnie", "Ne pas retenir l’accusation"]);
  assert.equal(of["1/conditions"].mark, "missed");
  assert.equal(of["1/" + exam.id].mark, "first");
  // Le dossier 3 n’a pas été traité : ni sa méthode ni son examen ne sortent.
  assert.doesNotMatch(JSON.stringify(report), /adéquation"/);
  assert.equal(report.questions.filter((q) => q.id.startsWith("3/")).every((q) => q.solution === undefined), true);
});

test("Défi : dossiers choisis ouverts au départ, méthode offerte sans pénalité", () => {
  let now = 1e12;
  let { state, response } = play(undefined, { action: "createChallenge", title: "Finale", minutes: 30, content: [1, 3], name: "Zoé" }, now);
  const zoe = response.token;
  const run = (token, action, more) => {
    const r = play(structuredClone(state), { action, token, ...more }, (now += 4000));
    if (r.write) state = r.state;
    return r.response;
  };
  const lou = run(undefined, "join", { name: "Lou" }).token;
  const to = state.players[1].id;
  assert.deepEqual(run(zoe, "launch").open, [1, 3]);
  assert.throws(() => run(lou, "visit", { i: 2 }), /fermé/);
  assert.deepEqual(run(zoe, "helpable", { to }).options, []);
  assert.equal(run(zoe, "method", { i: 1, method: "khi deux indépendance" }).cases[0].method.solved, true);
  assert.deepEqual(run(zoe, "helpable", { to }).options, [{ i: 1, label: "Dossier 1 · le test à utiliser" }]);
  run(zoe, "offer", { to, i: 1 });
  const view = run(lou, "state");
  assert.equal(view.cases[0].method.name, undefined);
  const { method } = run(lou, "openGift", { gift: view.challenge.me.inbox[0].id }).cases[0];
  assert(method.solved && method.offered && !method.revealed && method.name);
  // Une méthode reçue ne se redistribue pas.
  assert.deepEqual(scenario.challenge.givable(state, state.players[1]), []);
});
