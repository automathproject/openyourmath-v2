import test from "node:test";
import assert from "node:assert/strict";
import refs from "../exercices/references.json" with { type: "json" };
import mission, { parametres, quantile, repartition, simuler } from "../engine/missions/faisceau.js";

const etape = Object.fromEntries(mission.etapes.map((e) => [e.id, e]));
const f = (x) => 2 / (Math.PI * (1 + x * x));
const integrale = (g, a, b, n = 20000) => {
  const h = (b - a) / n;
  let s = 0;
  for (let k = 0; k < n; k++) s += g(a + (k + 0.5) * h);
  return s * h;
};

test("Répartition, densité et quantile concordent", () => {
  assert.deepEqual(refs.faisceau.data, parametres);
  for (const x of [0.3, 1, 4, 20]) assert(Math.abs(integrale(f, 0, x) - repartition(x)) < 1e-6);
  assert.equal(repartition(-1), 0);
  assert(Math.abs(repartition(quantile(0.9)) - 0.9) < 1e-12);
  assert(Math.abs(quantile(0.9) - 6.3138) < 1e-3);
});
test("L’espérance tronquée croît sans limite", () => {
  for (const a of [1, 10, 100])
    assert(Math.abs(integrale((x) => x * f(x), 0, a, 200000) - Math.log(1 + a * a) / Math.PI) < 1e-4);
});
test("Longueur à surveiller · arrondi accepté, erreurs reconnues", () => {
  const e = etape["faisceau-longueur"];
  for (const x of [6.3, 6.31, 6.3138]) assert(e.corriger({}, x));
  for (const x of [6, 6.4, 3.08, 1.8, 0]) assert(!e.corriger({}, x));
  assert.match(e.commenter({}, 3.08), /Cauchy/);
  assert.match(e.commenter({}, 0.0247), /degrés/);
  assert.match(e.commenter({}, 1.41), /angle/);
  assert.match(e.commenter({}, 1.26), /facteur/);
  assert.match(e.commenter({}, 2), /70 %/);
  assert.match(e.commenter({}, 12), /Trop long/);
  assert.match(etape["faisceau-proche"].commenter({}, 0.785), /radians/);
});
test("Les impacts simulés suivent la loi", () => {
  const { impacts } = simuler("controle", 40000);
  assert(impacts.every((x) => Number.isFinite(x) && x >= 0));
  for (const x of [0.5, 1, 6.3138])
    assert(Math.abs(impacts.filter((v) => v <= x).length / 40000 - repartition(x)) < 0.01);
});
