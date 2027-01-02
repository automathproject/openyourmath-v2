// Les questions à choix exportées en qcm pour la banque d’openyourmath.
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { aChoix, meta, outDir, passagesPerdus, qcmTex } from "../tools/exporter-qcm.js";

test("Chaque question à choix a son qcm, à jour", () => {
  assert.deepEqual(aChoix.map((e) => e.id).sort(), Object.keys(meta).sort());
  assert.deepEqual(readdirSync(outDir).sort(), Object.values(meta).map((m) => m.uuid + ".tex").sort());
  for (const e of aChoix) {
    assert.deepEqual(passagesPerdus(e), [], e.id);
    assert.equal(readFileSync(join(outDir, meta[e.id].uuid + ".tex"), "utf8"), qcmTex(e), e.id + " : relancer node tools/exporter-qcm.js");
  }
});
test("Un qcm a une seule bonne réponse, à une place qui varie, et un commentaire par erreur", () => {
  const places = aChoix.map((e) => {
    const reponses = qcmTex(e).match(/^ {2}\\(good|bad)\{.*$/gm);
    assert.equal(reponses.length, e.propositions.length, e.id);
    assert.equal(reponses.filter((r) => r.startsWith("  \\good")).length, 1, e.id);
    for (const r of reponses) assert.equal(r.includes("\\feedback{"), r.startsWith("  \\bad"), r);
    return reponses.findIndex((r) => r.startsWith("  \\good"));
  });
  for (const place of [0, 1, 2, 3]) assert.ok(places.filter((p) => p === place).length >= 3, "place " + place);
});
