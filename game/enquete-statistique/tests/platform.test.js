import { investigationSteps } from "../public/game/progress.js";
import test from "node:test";
import assert from "node:assert/strict";
import { createSession } from "../../commun/engine/platform/sessions.js";
import { addPlayer, join } from "../../commun/engine/platform/players.js";
import { administer } from "../../commun/engine/platform/administration.js";
import { totalScore, rank } from "../../commun/engine/platform/scores.js";
import { rankingTable } from "../../commun/public/platform/dashboard.js";
import { sessionRows } from "../../commun/public/platform/export.js";
import { syncProgress } from "../../commun/public/platform/progress.js";
import { play } from "../engine/game.js";
import { openStore } from "../../commun/engine/platform/sqlite.js";
import { execute } from "../engine/service.js";

test("Un parcours sans dossiers, grades ni QCM utilise les mêmes séances et outils enseignants", () => {
  const s = createSession(false);
  const initialize = (_, p) => {
    p.steps = [];
  };
  const a = addPlayer(s, "<A>", 10, initialize);
  const b = join(s, { name: "B" }, 20, initialize);
  const points = (_, p) => totalScore([...p.steps, ...(p.adjustments ?? [])]);
  administer(s, { action: "start" }, 30, { points });
  assert.equal(b.started, 30);
  a.steps.push({ at: 50, delta: 2 }, { at: 40, delta: -5 });
  assert.equal(points(s, a), 2);
  administer(
    s,
    { id: b.id, action: "score", note: "Épreuve orale", score: 3 },
    60,
    { points },
  );
  const board = rank(
    s.players.map((p) => ({ name: p.name, score: points(s, p), errors: 0 })),
  );
  const data = { ...s, board, timing: "none" };
  assert.equal(board[0].name, "B");
  const html = rankingTable(data, [
    ["Participant", (p) => p.name],
    ["Points", (p) => p.score],
  ]);
  assert(html.includes("&lt;A&gt;"));
  assert.deepEqual(sessionRows(data)[1], ["Rang", "Nom", "Points", "Erreurs"]);
  assert.equal(s.log[1].note, "Épreuve orale");
});
test("Ancien solo avec cache local, reprise sur un nouveau poste sans nouveau tirage", async (t) => {
  const store = openStore(":memory:");
  t.after(() => store.close());
  const { state: s, response: auth } = play(null, { action: "solo" });
  const p = s.players[0];
  delete s.timing;
  delete p.lastPulse;
  play(s, {
    action: "method",
    token: auth.token,
    i: 1,
    method: "khi deux indépendance",
  });
  const initial = JSON.stringify(s.players[0].cases);
  store.save(s.code, JSON.stringify(s), undefined, Date.now() + 86400000);
  const call = (q) => execute(store, q);
  const data = await call({ action: "state", code: s.code, token: auth.token });
  const cache = new Map([
    [p.token + ".1", { x: "7,23", ancienChamp: "retiré" }],
    [p.token + ".clues.1", ["sergeant"]],
  ]);
  const sync = syncProgress({
    steps: investigationSteps,
    auth,
    data,
    read: (k) => cache.get(k) ?? null,
    save: (k, v) => cache.set(k, v),
    forget: (k) => cache.delete(k),
    call,
    notify: assert.fail,
  });
  await sync.flush();
  const { secret } = await call({
    action: "playerCode",
    code: s.code,
    token: p.token,
  });
  const back = await call({ action: "resumePlayer", secret });
  assert.equal(back.me.id, p.id);
  assert.deepEqual(back.progress.drafts[1].values, { x: "7,23" });
  assert.deepEqual(back.progress.clues[1], ["sergeant"]);
  assert.equal(
    JSON.stringify(JSON.parse(store.get(s.code).state).players[0].cases),
    initial,
  );
  assert.equal(back.timing, "session");
});
test("Étapes libres, lieu indépendant, brouillon et carnet sans dossiers", async () => {
  const auth = { code: "ABC234", token: "test" };
  const cache = new Map(),
    commands = [];
  const data = { status: "live", route: ["equation-01", "mission-finale"] };
  const config = {
    auth,
    data,
    read: (k) => cache.get(k) ?? null,
    save: (k, v) => cache.set(k, v),
    forget: (k) => cache.delete(k),
    notify: assert.fail,
    call: async (q) => {
      commands.push(q);
      return q.action === "collect"
        ? { ids: q.ids }
        : { version: q.version + 1, values: q.values };
    },
  };
  const original = syncProgress(config);
  original.draft("equation-01", { x: "4" });
  await original.flush();
  assert.equal(commands[0].i, "equation-01");
  const withPlace = syncProgress({
    ...config,
    steps: () => [
      { id: "laboratoire", collect: true },
      { id: "mission-finale", editable: true },
    ],
  });
  withPlace.discover("laboratoire", ["balance"]);
  withPlace.draft("mission-finale", { x: "5" });
  await withPlace.flush();
  assert.deepEqual(
    commands.map((q) => q.i),
    ["equation-01", "laboratoire", "mission-finale"],
  );
  assert.deepEqual(cache.get("test.clues.laboratoire"), ["balance"]);
  withPlace.update({ ...data, status: "closed" });
  withPlace.draft("mission-finale", { x: "6" });
  await withPlace.flush();
  assert.equal(commands.length, 3);
});
