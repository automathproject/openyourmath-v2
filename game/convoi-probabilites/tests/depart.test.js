import test from "node:test";
import assert from "node:assert/strict";
import refs from "../exercices/references.json" with { type: "json" };
import { random } from "../../commun/engine/index.js";
import mission, { depasse, parametres, phi, simuler } from "../engine/missions/depart.js";

const etape = Object.fromEntries(mission.etapes.map((e) => [e.id, e]));

test("Somme de deux attentes · la formule suit la simulation", () => {
  assert.deepEqual(refs.depart.data, parametres);
  const r = random("somme");
  const n = 200000;
  const s = Array.from({ length: n }, () => -10 * Math.log(1 - r()) - 10 * Math.log(1 - r()));
  for (const t of [5, 20, 40])
    assert(Math.abs(s.filter((x) => x > t).length / n - depasse(t)) < 0.005, t);
});
test("Durée annoncée · 5 % de retards, table et simulation", () => {
  for (const [z, p] of [[1.282, 0.9], [1.645, 0.95], [1.96, 0.975], [-1.645, 0.05], [0, 0.5]])
    assert(Math.abs(phi(z) - p) < 2e-4, z);
  const { durees, annonce } = simuler("controle", 100000);
  assert(Math.abs(annonce - 78.225) < 1e-9);
  assert(Math.abs(durees.filter((x) => x > annonce).length / 100000 - 0.05) < 0.003);
});
test("Réponses · arrondis acceptés, erreurs reconnues", () => {
  const p = etape["depart-retard"], a = etape["depart-annonce"];
  for (const x of [0.41, 0.406]) assert(p.corriger({}, x));
  for (const x of [0.37, 0.59, 0.27, 0.5]) assert(!p.corriger({}, x));
  assert.match(p.commenter({}, 0.37), /exponentielle de moyenne/);
  assert.match(p.commenter({}, 0.27), /par parties/);
  for (const x of [78.2, 78.3, 78.225]) assert(a.corriger({}, x));
  for (const x of [78, 79, 79.8, 81.5]) assert(!a.corriger({}, x));
  assert.match(a.commenter({}, 81.5), /\$7\$ minutes/);
  assert.match(a.commenter({}, 111.1), /variance/);
  assert.match(a.commenter({}, 75), /Trop court.*15,9 %/);
  assert.match(a.commenter({}, 80), /Trop long.*2,3 %/);
  assert.match(a.commenter({}, 10), /presque certain/);
});
