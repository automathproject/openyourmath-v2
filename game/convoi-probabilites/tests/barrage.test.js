import test from "node:test";
import assert from "node:assert/strict";
import refs from "../exercices/references.json" with { type: "json" };
import mission, { marge, parametres, repartition, simuler } from "../engine/missions/barrage.js";

const etape = Object.fromEntries(mission.etapes.map((e) => [e.id, e]));

test("Les valeurs sont celles de l’exercice", () => {
  assert.deepEqual(refs.barrage.data, parametres);
});

test("F est une fonction de répartition et la simulation la retrouve", () => {
  assert.equal(repartition(-1e-9), 0);
  assert.equal(repartition(0), 0.4);
  for (let t = 0; t < 100; t++) assert(repartition(t + 1) > repartition(t));
  assert(repartition(400) > 1 - 1e-12);
  assert(Math.abs(repartition(marge) - 0.95) < 1e-12);
  assert(repartition(24.8) < 0.95 && repartition(24.9) > 0.95);
  const n = 200000, x = simuler("controle", n);
  assert(Math.abs(x.filter((t) => t === 0).length / n - 0.4) < 0.005);
  assert(Math.abs(x.reduce((a, b) => a + b, 0) / n - 6) < 0.08);
  assert(Math.abs(x.filter((t) => t > marge).length / n - 0.05) < 0.003);
});

test("L’espérance est l’aire au-dessus de F, et les valeurs citées sont exactes", () => {
  const integrer = (f, n = 200000, fin = 400) => {
    let s = 0;
    for (let k = 0; k < n; k++) s += f(((k + 0.5) * fin) / n);
    return (s * fin) / n;
  };
  assert(Math.abs(integrer((t) => 1 - repartition(t)) - etape.moyenne.attendu) < 1e-5);
  assert(Math.abs(integrer((t) => t * (1 - repartition(t))) - 60) < 1e-3);
  assert.match(etape["formule-esperance"].propositions[3].erreur, /\$60\$/);
});

test("La marge accepte le dixième et commente les autres valeurs", () => {
  assert.match(etape.marge.commenter({}, 10), /Trop court.*22,1 %/);
  assert.match(etape.marge.commenter({}, 40), /Trop long.*1,1 %/);
  for (const x of [24.8, 24.85, 24.9]) assert(etape.marge.corriger({}, x));
  for (const x of [24.7, 25]) assert(!etape.marge.corriger({}, x));
});
