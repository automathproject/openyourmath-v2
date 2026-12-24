import test from "node:test";
import assert from "node:assert/strict";
import { play, scenario } from "../engine/game.js";
import { ids, title } from "../public/story.js";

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
