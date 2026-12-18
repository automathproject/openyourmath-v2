import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cases, ids, generate } from "../engine/cases/index.js";

const engine = join(import.meta.dirname, "..", "engine");

test("Chaque dossier décrit son contenu mathématique avec la même interface", () => {
  for (const i of ids) {
    const d = cases[i];
    for (const f of ["generate", "solve", "visible", "assess"])
      assert.equal(typeof d[f], "function", i + " · " + f);
    assert(d.bonusLabel && d.params, i + " · paramètres");
    assert(d.method.name && d.method.hint && d.method.next, i + " · méthode");
    assert.equal(typeof d.method.matches, "function", i + " · reconnaissance");
    const data = generate("contrat/" + i);
    const sol = d.solve(data, d.sampleSize?.(0));
    for (const [k, v] of Object.entries(sol.choices))
      assert(d.choices[k]?.includes(v), i + " · choix attendu " + k);
    const flags = d.assess(sol.choices, sol);
    assert(flags.correct && flags.goodTest && flags.bonus, i + " · corrigé");
    assert.equal(flags.falseAccusation, false, i);
  }
});

test("L’interface ne reçoit aucun paramètre secret", () => {
  // La part de lots défectueux, la moyenne des lots conformes et la part de
  // journées anormales révéleraient la vérité cachée.
  const secrets = ["defectiveShare", "compliant", "anomalyChance"];
  for (const i of ids) {
    const shown = cases[i].publicParams || {};
    for (const key of secrets) assert(!(key in shown), i + " · " + key);
  }
});

test("Le barème ne connaît ni les lois ni les tests statistiques", () => {
  const game = readFileSync(join(engine, "game.js"), "utf8");
  assert.doesNotMatch(game, /stats\/|chiP|student|independent|goodnessOfFit/);
  for (const file of ["distributions.js", "tests.js"])
    assert.doesNotMatch(
      readFileSync(join(engine, "stats", file), "utf8"),
      /cases\/|dossier|compagnie|radar|alerte/i,
      file,
    );
});
