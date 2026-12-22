import test from "node:test";
import assert from "node:assert/strict";
import { play } from "../engine/game.js";
import { execute } from "../engine/service.js";
import { openStore } from "../../commun/engine/platform/sqlite.js";
const version = {
  gameId: "enquete-statistique",
  schemaVersion: 1,
  scenarioVersion: 1,
};
function setup(t, action) {
  const store = openStore(":memory:");
  t.after(() => store.close());
  const { state, response } = play(null, { action });
  for (const [key, value] of Object.entries(version)) {
    assert.equal(state[key], value);
    delete state[key];
  }
  const { code, token } = response;
  return {
    state,
    store,
    send: (action, params = {}) =>
      execute(store, { code, token, action, ...params }),
  };
}
for (const mode of ["solo", "create"])
  test(
    "Lecture ancienne sans réécriture, versionnement au premier enregistrement · " +
      mode,
    async (t) => {
      const { state: s, store, send } = setup(t, mode);
      const raw = JSON.stringify(s);
      store.save(s.code, raw, undefined, null);
      await send("state");
      assert.equal(store.get(s.code).state, raw);
      const access = await send(s.solo ? "playerCode" : "teacherCode");
      if (!s.solo) await send("start");
      const row = JSON.parse(store.get(s.code).state);
      for (const [key, v] of Object.entries(version)) assert.equal(row[key], v);
      assert.deepEqual(
        row.players.map((p) => p.cases),
        s.players.map((p) => p.cases),
      );
      const result = await send(
        s.solo ? "resumePlayer" : "resumeTeacher",
        access,
      );
      assert.equal(result.code, s.code);
      assert.equal(result.teacher, !s.solo);
    },
  );
test("Refuser une sauvegarde étrangère, incomplète ou future avant tout accès ou écriture", async (t) => {
  const { state: s, store, send } = setup(t, "solo");
  for (const bad of [
    { ...version, schemaVersion: 9 },
    { ...version, scenarioVersion: 7 },
    { ...version, gameId: "autre" },
    { schemaVersion: 1 },
    { open: null },
  ]) {
    const raw = JSON.stringify({ ...s, ...bad });
    store.save(s.code, raw, store.get(s.code)?.revision, null);
    for (const action of [
      "state",
      "playerCode",
      "logoutPlayer",
      "method",
      "resumePlayer",
    ])
      await assert.rejects(
        send(action, { i: 1, secret: s.code + "AAAAAAAAAAAA" }),
        /incompatible/,
      );
    assert.equal(store.get(s.code).state, raw);
  }
});
test("Un identifiant d’étape textuel conserve sa version sans modifier les clés historiques", async () => {
  const { setDraft, collect } = await import("../../commun/engine/platform/progress.js");
  const p = {};
  setDraft(p, 1, { x: "2" });
  setDraft(p, "equation-01", { x: "3" });
  collect(p, "laboratoire", ["balance"]);
  assert.equal(p.progress.drafts[1].values.x, "2");
  assert.equal(p.progress.drafts["equation-01"].values.x, "3");
  assert.deepEqual(p.progress.clues.laboratoire, ["balance"]);
  for (const key of ["constructor", "__proto__", "1", "", NaN])
    assert.throws(() => setDraft(p, key, {}), /invalide/);
});
