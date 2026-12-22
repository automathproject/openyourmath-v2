import { test } from "node:test";
import assert from "node:assert/strict";
import { execute } from "../engine/service.js";
import { openStore } from "../../commun/engine/platform/sqlite.js";
import { play } from "../engine/game.js";

function setup(t) {
  const store = openStore(":memory:");
  t.after(() => store.close());
  const send = (action, key = {}, params = {}) =>
    execute(store, { code: key.code, token: key.token, action, ...params });
  return { send, store };
}
test("Deux postes sans compte, secret privé, déconnexion et renouvellement", async (t) => {
  const { send, store } = setup(t);
  const solo = await send("solo");
  const { secret } = await send("playerCode", solo);
  assert.match(secret, /^[A-Z2-9]{6}(-[A-Z2-9]{4}){3}$/);
  assert(!store.get(solo.code).state.includes(secret));
  const b = await send(
    "resumePlayer",
    {},
    { secret: secret.toLowerCase().replaceAll("-", " ") },
  );
  assert.equal(solo.me.id, b.me.id);
  assert.notEqual(solo.token, b.token);
  assert.deepEqual(solo.cases, b.cases);
  await send("logoutPlayer", b);
  await assert.rejects(send("state", b));
  await assert.rejects(send("state", { code: solo.code, token: null }));
  const c = await send("resumePlayer", {}, { secret });
  const other = await send("renewPlayerCode", c);
  assert.notEqual(other.secret, secret);
  await assert.rejects(send("resumePlayer", {}, { secret }));
  await assert.rejects(send("state", solo));
  assert.equal((await send("state", c)).me.id, solo.me.id);
});
test("Aucune reprise par pseudonyme, même après une absence, dépannage enseignant et clôture", async (t) => {
  const { send, store } = setup(t);
  const admin = await send("create");
  const pupil = await send("join", admin, { name: "Élève" });
  const id = pupil.me.id;
  const snapshot = JSON.parse(store.get(admin.code).state);
  assert.throws(
    () =>
      play(
        snapshot,
        { action: "join", name: " élève " },
        Date.now() + 86400000,
      ),
    /pseudonyme/,
  );
  const first = await send("playerCode", pupil);
  await assert.rejects(send("resetPlayerCode", pupil, { id }));
  await assert.rejects(send("playerCode", admin));
  await send("start", admin);
  await send("score", admin, { id, score: 57, note: "Vérifié" });
  const fresh = await send("resetPlayerCode", admin, { id });
  await assert.rejects(send("resumePlayer", {}, first));
  await assert.rejects(send("state", pupil));
  const next = await send("resumePlayer", {}, fresh);
  assert.equal(next.me.score, 57);
  assert.equal(next.me.id, id);
  assert.equal((await send("join", next, { name: "Élève" })).token, next.token);
  const closed = await send("close", admin);
  assert(!JSON.stringify(closed).includes(fresh.secret));
  assert(!JSON.stringify(closed).includes("recoveryKey"));
  assert.equal((await send("resumePlayer", {}, fresh)).status, "closed");
  await assert.rejects(send("resetPlayerCode", admin, { id }));
  await assert.rejects(send("visit", next, { i: 1 }));
});
test("Essais limités sans prolonger la conservation ni interrompre un joueur connecté", async (t) => {
  const { send, store } = setup(t);
  const solo = await send("solo");
  const access = await send("playerCode", solo);
  const before = store.get(solo.code);
  const wrong =
    access.secret.slice(0, -1) + (access.secret.endsWith("A") ? "B" : "A");
  for (let i = 0; i < 10; i++)
    await assert.rejects(send("resumePlayer", {}, { secret: wrong }));
  await assert.rejects(send("resumePlayer", {}, access), /minute/);
  assert.equal(store.get(solo.code).expires, before.expires);
  assert.equal((await send("state", solo)).me.id, solo.me.id);
  const row = store.get(solo.code);
  store.save(solo.code, row.state, row.revision, 1);
  await assert.rejects(send("resumePlayer", {}, access), /expirée/);
});
test("Brouillons privés, carnets fusionnés, conflits et invalidation après achat", async (t) => {
  const { send } = setup(t);
  const admin = await send("create");
  const a = await send("join", admin, { name: "Test" });
  const b = await send("resumePlayer", {}, await send("playerCode", a));
  await send("start", admin);
  await send("toggle", admin, { i: 2 });
  await Promise.all([
    send("collect", a, { i: 2, ids: ["gauge"] }),
    send("collect", b, { i: 2, ids: ["lot"] }),
  ]);
  const q = { i: 2, values: { lo: "7,23" }, version: 0 };
  await send("saveDraft", a, q);
  assert.equal(
    (await send("saveDraft", b, { ...q, values: {} })).conflict,
    true,
  );
  const progress = (await send("state", b)).progress;
  assert.deepEqual(progress.clues[2].sort(), ["gauge", "lot"]);
  assert.deepEqual(progress.drafts[2].values, q.values);
  await assert.rejects(send("saveDraft", a, { ...q, values: { score: "90" } }));
  await assert.rejects(send("saveDraft", admin, q));
  assert(!JSON.stringify(await send("state", admin)).includes('"drafts"'));
  assert(!(await send("join", admin, { name: "Autre" })).progress);
  const bought = await send("buy", b, { i: 2, n: 20 });
  assert.deepEqual(bought.progress.drafts[2].values, q.values);
  assert((await send("saveDraft", a, { ...q, version: 1 })).conflict);
  await send("close", admin);
  await assert.rejects(send("collect", b, { i: 2, ids: ["lot"] }));
});
test("Temps actif borné en solo et temps historique intact", () => {
  const { state: s, response: a } = play(null, { action: "solo" }, 1000);
  const send = (action, at) => play(s, { action, token: a.token }, at).response;
  send("pause", 6000);
  send("pulse", 86400000);
  send("pulse", 86415000);
  assert.equal(send("state", 86415000).me.time, 20000);
  send("pulse", 2 * 86400000);
  assert.equal(send("state", 2 * 86400000).me.time, 20000);
  delete s.timing;
  assert.equal(send("state", 2 * 86400000).me.time, 2 * 86400000 - 1000);
});
test("Classe sans chronomètre, choix figé au démarrage", async (t) => {
  const { send } = setup(t);
  const teacher = await send("create");
  const player = await send("join", teacher, { name: "Test" });
  const settings = { rules: teacher.rules, timing: "none" };
  await send("rules", teacher, settings);
  await send("start", teacher);
  await assert.rejects(
    send("rules", teacher, { ...settings, timing: "session" }),
  );
  const state = await send("state", player);
  assert.equal(state.timing, "none");
  assert.equal(state.me.time, 0);
});
