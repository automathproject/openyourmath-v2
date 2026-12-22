import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { equation } from "../engine/equation.js";
import { play } from "../engine/game.js";
import { executeSession } from "../../../commun/engine/index.js";
import { openStore } from "../../../commun/engine/server.js";
import references from "../exercices/references.json" with { type: "json" };
const i = equation.id;

test("Les données, la solution et la vérification par substitution concordent avec le TeX", () => {
  const ref = references[i];
  const tex = readFileSync(
    new URL("../exercices/dossiers/" + ref.uuid + ".tex", import.meta.url),
    "utf8",
  );
  assert.ok(tex.includes("\\uuid{" + ref.uuid + "}"));
  const [question] = ref.questions;
  assert.ok(
    tex.split("\\question{")[1].split("}")[0].includes(question.anchor),
  );
  assert.deepEqual(question.fields, Object.keys(equation.fields));
  const [, a, b, c] = tex.match(/\$(\d+)x\+(\d+)=(\d+)\$/).map(Number);
  const x = Number(tex.match(/\$x=(\d+)\$/)[1]);
  assert.equal(a * x + b, c);
  assert.ok(tex.includes(`$${a}\\times ${x}+${b}=${c}$`));
  assert.deepEqual(ref.data, { a, b, c });
  assert.deepEqual(ref.numbers, { x });
  const data = equation.generate(ref.data);
  const { sheet } = equation.describe(data);
  assert.equal(sheet.instruction, `${a}x + ${b} = ${c}`);
  const verify = (x) => equation.evaluate(data, undefined, { x });
  assert.deepEqual(verify(x).failed, []);
  assert.deepEqual(verify(x - 1).failed, ["x"]);
  for (const invalid of [-1, 0.5, null, "4", Infinity])
    assert.throws(() => verify(invalid));
});
function setup(t) {
  const store = openStore(":memory:");
  t.after(() => store.close());
  return (action, params = {}) =>
    executeSession(store, { action, ...params }, play);
}
test("Solo · confidentialité, plusieurs erreurs, plancher, reprise, envois tardifs", async (t) => {
  const send = setup(t);
  const { code, token, problem, me } = await send("solo");
  assert.deepEqual(Object.keys(problem).sort(), [
    "a",
    "b",
    "c",
    "params",
    "sheet",
  ]);
  const auth = { code, token, i };
  const answer = (x) => send("answer", { ...auth, values: { x }, score: 999 });
  await assert.rejects(answer(-1));
  assert.equal((await send("state", auth)).me.errors, 0);
  await assert.rejects(
    send("saveDraft", { ...auth, version: 0, values: { other: "1" } }),
  );
  const values = { x: "3" };
  await send("saveDraft", { ...auth, version: 0, values });
  const key = await send("playerCode", auth);
  const other = await send("resumePlayer", key);
  assert.equal(other.me.id, me.id);
  assert.deepEqual(other.progress.drafts[i].values, values);
  for (const x of [3, 5, 6, 2, 7]) {
    const result = await answer(x);
    assert.equal(result.feedback.tilt, Math.sign(x - 4));
    assert.equal(result.me.score, 0);
  }
  const done = await answer(4);
  assert.equal(done.me.score, 2);
  assert.deepEqual(done.progress.drafts[i].values, {});
  await assert.rejects(answer(4));
  await assert.rejects(send("saveDraft", { ...auth, version: 2, values }));
  assert.deepEqual((await send("resumePlayer", key)).me, done.me);
});
test("Classe · commandes et vues par rôle, classement, clôture et relecture", async (t) => {
  const send = setup(t);
  const { code, token } = await send("create");
  const teacher = { code, token };
  const join = (name) => send("join", { code, name });
  const a = await join("Lou"),
    b = await join("Sam");
  assert.equal(a.problem, undefined);
  const p = { code, token: a.token, i, values: { x: 4 } };
  await assert.rejects(send("answer", p));
  await assert.rejects(send("start", p));
  await send("start", teacher);
  await assert.rejects(send("answer", { ...p, i: 1 }));
  await send("answer", { ...p, values: { x: 3 } });
  await Promise.all([
    send("answer", p),
    send("answer", { ...p, token: b.token }),
  ]);
  const report = await send("close", teacher);
  assert.deepEqual(
    report.players.map((p) => [p.name, p.score]),
    [
      ["Sam", 10],
      ["Lou", 8],
    ],
  );
  assert.equal(report.me, undefined);
  assert.ok(
    report.players.every(
      (p) => !("token" in p || "progress" in p || "data" in p),
    ),
  );
  const view = await send("state", p);
  assert.equal(view.status, "closed");
  assert.equal(view.log, undefined);
  assert.equal(view.players, undefined);
  await assert.rejects(send("answer", p), /terminée/);
});
