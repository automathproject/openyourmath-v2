import test from "node:test";
import assert from "node:assert/strict";
import refs from "../exercices/references.json" with { type: "json" };
import mission, { couple, marginaleX, marginaleY, parametres, simuler } from "../engine/missions/cible.js";

const etape = Object.fromEntries(mission.etapes.map((e) => [e.id, e]));
const proche = (a, b, tol) => assert(Math.abs(a - b) <= tol, `${a} et ${b}`);
const integrer = (f, a, b, n = 20000) => {
  let s = 0;
  for (let k = 0; k < n; k++) s += f(a + ((k + 0.5) * (b - a)) / n);
  return (s * (b - a)) / n;
};

test("Les marginales intègrent la densité du couple et leur intégrale vaut 1", () => {
  assert.deepEqual(refs.cible.data, parametres);
  for (const x of [-0.9, 0, 0.3, 0.8]) proche(integrer((y) => couple(x, y), -1, 1), marginaleX(x), 1e-4);
  for (const y of [-0.5, 0.1, 0.3, 0.8]) proche(integrer((x) => couple(x, y), -1, 1), marginaleY(y), 1e-4);
  proche(integrer(marginaleX, -1, 1), 1, 1e-5);
  proche(integrer(marginaleY, 0, 1), 1, 1e-5);
  // Intégrales et espérance citées dans les commentaires.
  const r = (y) => Math.sqrt(1 - y * y);
  proche(integrer((y) => (2 / Math.PI) * r(y), 0, 1), 0.5, 1e-5);
  proche(integrer((y) => 2 * r(y), 0, 1), Math.PI / 2, 1e-5);
  proche(integrer((y) => y * marginaleY(y), 0, 1), 4 / (3 * Math.PI), 1e-5);
});
test("Hors de la zone, le produit des marginales reste positif", () => {
  assert.equal(couple(0.8, 0.8), 0);
  proche(marginaleX(0.8) * marginaleY(0.8), 0.292, 5e-4);
  for (const [x, y] of [[0.75, 0.75], [-0.9, 0.5]]) assert(couple(x, y) === 0 && marginaleX(x) * marginaleY(y) > 0);
  assert.equal(marginaleX(0.2) * marginaleY(-0.2), 0);
});
test("Les nuages sont uniformes, décorrélés, et liés dans le demi-disque seulement", () => {
  const n = 100000, { carre, demi } = simuler("controle", n);
  for (const points of [carre, demi]) {
    assert.equal(points.length, n);
    const m = (f) => points.reduce((s, p) => s + f(p), 0) / n;
    proche(m(([x, y]) => x * y) - m(([x]) => x) * m(([, y]) => y), 0, 0.005);
  }
  assert(demi.every(([x, y]) => y >= 0 && x * x + y * y <= 1.003));
  proche(demi.filter(([, y]) => y < 0.5).length / n, integrer(marginaleY, 0, 0.5), 0.006);
  proche(demi.filter(([x]) => Math.abs(x) < 0.5).length / n, integrer(marginaleX, -0.5, 0.5), 0.006);
  const loin = (points) => {
    const bande = points.filter(([x]) => Math.abs(x - 0.8) < 0.01);
    return bande.filter(([, y]) => y > 0.63).length / bande.length;
  };
  assert.equal(loin(demi), 0);
  proche(loin(carre), 0.185, 0.05);
});
test("2/π est accepté en calcul comme au centième", () => {
  for (const x of [2 / Math.PI, 0.64, 0.637]) assert(etape["demi-densite"].corriger({}, x));
  for (const x of [0.6, 0.62, 0.65]) assert(!etape["demi-densite"].corriger({}, x));
});
