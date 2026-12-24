import test from "node:test";
import assert from "node:assert/strict";
import refs from "../exercices/references.json" with { type: "json" };
import mission, { halte, meilleure, note, parametres, risque, quantile, repartition, simuler } from "../engine/missions/faisceau.js";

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
test("Halte · un vrai compromis, une seule meilleure place, choix juste à un point près", () => {
  const e = etape["faisceau-halte"], places = Array.from({ length: 17 }, (_, k) => k / 2);
  assert.equal(meilleure, 3);
  assert.deepEqual(places.map((g) => e.gain({}, g)), [2, -11, -2, 5, 8, 10, 10, 10, 10, 9, 9, 8, 7, 6, 5, 4, 3]);
  assert.deepEqual(places.filter((g) => e.corriger({}, g)), [2.5, 3, 3.5, 4, 4.5, 5]);
  for (const x of [-0.5, 8.5, 3.2, NaN, "3"]) assert.throws(() => e.corriger({}, x), /500 m en 500 m/);
  // Le risque est bien l’intégrale de la densité, nulle à l’ouest de O.
  for (const g of [0, 0.5, 3, 8]) assert(Math.abs(integrale(f, Math.max(0, g - halte.portee), g + halte.portee) - risque(g)) < 1e-6);
  for (let g = 0; g <= 8; g += 0.01) assert(note(g) < 10.2);
});
test("Halte · l’explication refait le calcul du joueur, et les éclairs suivent la loi", () => {
  const e = etape["faisceau-halte"];
  assert.match(e.explication({}, 3), /F\(3\{,\}5\)-F\(2\{,\}5\).*0\{,\}823-0\{,\}758.*bon compromis/);
  assert.match(e.explication({}, 0), /colline arrête tout.*trop près/);
  assert.match(e.explication({}, 8), /trop loin/);
  let vus = 0;
  for (let k = 0; k < 100; k++) {
    const { impacts, portee } = e.temoin({ serie: "s" + k }, 1);
    vus += impacts.filter((x) => Math.abs(x - 1) <= portee).length / 20000;
  }
  assert(Math.abs(vus - risque(1)) < 0.015);
});
test("Les impacts simulés suivent la loi", () => {
  const { impacts } = simuler("controle", 40000);
  assert(impacts.every((x) => Number.isFinite(x) && x >= 0));
  for (const x of [0.5, 1, 6.3138])
    assert(Math.abs(impacts.filter((v) => v <= x).length / 40000 - repartition(x)) < 0.01);
});
