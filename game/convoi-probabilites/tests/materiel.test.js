import test from "node:test";
import assert from "node:assert/strict";
import refs from "../exercices/references.json" with { type: "json" };
import mission, { binomiale, cumul, parametres } from "../engine/missions/materiel.js";

const etape = Object.fromEntries(mission.etapes.map((e) => [e.id, e]));
const { balises, caisses } = parametres;

test("Loi binomiale exacte · somme, espérance et variance", () => {
  assert.deepEqual(refs.materiel.data, parametres);
  for (const loi of [balises, caisses]) {
    const v = binomiale(loi);
    const m = v.reduce((s, x, k) => s + k * x, 0);
    assert(Math.abs(v.reduce((a, b) => a + b, 0) - 1) < 1e-9);
    assert(Math.abs(m - loi.n * loi.p) < 1e-9);
    assert(Math.abs(v.reduce((s, x, k) => s + (k - m) ** 2 * x, 0) - loi.n * loi.p * (1 - loi.p)) < 1e-8);
  }
});
test("Les approximations sont bonnes et le critère du cours départage les deux lois", () => {
  assert(balises.n >= 30 && balises.p <= 0.1, "Poisson convient aux balises");
  assert(caisses.p > 0.1, "Poisson ne convient pas aux caisses");
  assert(Math.abs(cumul(balises, 0) - etape["materiel-aucune"].attendu) < 1e-3);
  assert(Math.abs(cumul(caisses, 50) - etape["materiel-stock"].attendu) < 1e-3);
});
test("55 caisses est le vrai minimum, calcul exact compris", () => {
  assert.equal(etape["materiel-decision"].attendu, 55);
  assert(cumul(caisses, 54) < 0.95 && cumul(caisses, 55) >= 0.95);
});
test("Réponses · table et valeurs exactes acceptées, erreurs reconnues", () => {
  const a = etape["materiel-aucune"], s = etape["materiel-stock"], d = etape["materiel-decision"];
  for (const x of [0.13, 0.135, 0.14, 0.996 ** 500]) assert(a.corriger({}, x), String(x));
  for (const x of [0.82, 0.821, 0.8203]) assert(s.corriger({}, x), String(x));
  assert(!s.corriger({}, 0.797) && !s.corriger({}, 0.56));
  assert.match(s.commenter({}, 0.797), /continuité/);
  assert.match(s.commenter({}, 0.56), /variance/);
  assert.match(s.commenter({}, 0.179), /contraire/);
  assert.match(d.commenter({}, 50), /Trop peu.*82,1 %/);
  assert.match(d.commenter({}, 60), /en trop/);
  assert.match(d.commenter({}, 100), /presque toujours/);
  assert.match(d.commenter({}, 300), /225/);
  assert.match(d.commenter({}, 54.4), /entier/);
});
