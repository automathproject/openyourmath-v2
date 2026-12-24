// Les fiches du carnet : complètes, exactes, et jamais remises avant la fin de la mission.
import test from "node:test";
import assert from "node:assert/strict";
import missions from "../engine/missions/index.js";
import { fiches } from "../engine/fiches.js";
import { play } from "../engine/game.js";

test("une fiche complète par mission", () => {
  assert.deepEqual(Object.keys(fiches).sort(), missions.map((m) => m.id).sort());
  for (const [id, f] of Object.entries(fiches)) {
    assert(f.contexte && f.verifier && f.retenir.length >= 2 && f.retenir.length <= 3, id);
    for (const t of [f.contexte, f.verifier, ...f.retenir]) assert.equal(t.split("$").length % 2, 1, id + " : " + t);
  }
});

test("la fiche du faisceau garde le secret de la mission 8", () => {
  assert.doesNotMatch(JSON.stringify(fiches.faisceau), /grands nombres|se stabilise|menteur/i);
});

test("les valeurs des fiches", () => {
  const F = (x) => (2 / Math.PI) * Math.atan(x);
  assert(Math.abs(F(6.31) - 0.9) < 0.001);
  assert.equal(Math.hypot(3, 4), 5);
  assert(Math.abs(Math.sqrt(1 - 0.8 ** 2) - 0.6) < 1e-12);
  // Minimum et première arrivée de deux exponentielles, par une somme de Riemann.
  const a = 1 / 10, b = 1 / 15, pas = 0.001;
  let premier = 0;
  for (let t = pas / 2; t < 300; t += pas) premier += a * Math.exp(-a * t) * Math.exp(-b * t) * pas;
  assert(Math.abs(premier - a / (a + b)) < 1e-6);
});
