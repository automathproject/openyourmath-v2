import test from "node:test";
import assert from "node:assert/strict";
import refs from "../exercices/references.json" with { type: "json" };
import mission, { borne, bosses, parametres, simuler } from "../engine/missions/pont.js";

const etape = Object.fromEntries(mission.etapes.map((e) => [e.id, e]));
const nombre = etape["pont-nombre"];

test("Tchebychev garantit 5 % à partir de 320 mesures", () => {
  assert.deepEqual(refs.pont.data, parametres);
  assert.equal(nombre.attendu, 320);
  assert(borne(320) <= 0.05 && borne(319) > 0.05);
  assert.equal(borne(16), 1);
  for (const n of [320, 321]) assert(nombre.corriger({}, n));
  for (const n of [319, 322, 320.5, 160, 16]) assert(!nombre.corriger({}, n));
  for (const n of [0, -5, Infinity, "320"]) assert.throws(() => nombre.corriger({}, n));
  assert.match(nombre.commenter({}, 200), /Trop peu.*8 %/);
  assert.match(nombre.commenter({}, 5), /ne garantit rien/);
  assert.match(nombre.commenter({}, 500), /en trop/);
  assert.match(nombre.commenter({}, 12.5), /entier/);
});
test("Le risque simulé respecte la borne et la rend pessimiste", () => {
  const { risques } = simuler("controle", 4000);
  assert.deepEqual(risques.map(([n]) => n), Array.from({ length: 40 }, (_, k) => 10 * (k + 1)));
  const risque = Object.fromEntries(risques);
  for (const [n, r] of risques) assert(r <= borne(n), n + " · " + r);
  // Valeurs exactes pour un bruit gaussien : 2(1 − Φ(√n / 4)).
  assert(Math.abs(risque[10] - 0.429) < 0.03);
  assert(Math.abs(risque[60] - 0.0528) < 0.015);
  assert(risque[320] < 0.002);
});
test("Bosses glissantes · un écho par balayage pour toute position", () => {
  for (const u of [0, 0.2, 1 / 3, 0.5, 0.37, 0.75, 0.999999]) {
    const tours = bosses(u, 60);
    let debut = 0;
    for (let k = 1; k <= 60; k++) {
      assert.equal(tours.slice(debut, debut + k).filter(Boolean).length, 1, u + " · " + k);
      debut += k;
    }
    assert([13, 14].includes(tours.slice(0, 100).filter(Boolean).length));
  }
});
test("Troisième écho · probabilité 1/n, mais jamais de retour", () => {
  const presents = (r, n) => Array.from({ length: n }, (_, k) => k + 1).filter((k) => r < 1 / k);
  assert.deepEqual(presents(0.3, 1000), [1, 2, 3]);
  for (const r of [0.01, 0.2, 0.9]) assert(Math.max(...presents(r, 5000)) <= 1 / r);
});
