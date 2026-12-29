import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import {
  random,
  integerBetween,
  pick,
  shuffled,
  drawUntil,
} from "../../commun/engine/random.js";
import { cases } from "../engine/cases/index.js";

test("La suite historique est stable et chaque source possède son propre état", () => {
  const a = random("école/α"),
    b = random("école/α");
  for (const word of [
    2512871982, 477767245, 2876300939, 162771228, 2707279390, 3920776181,
  ]) {
    assert.equal(a() * 2 ** 32, word);
    assert.equal(b() * 2 ** 32, word);
  }
});

test("Bornes incluses, choix et mélange sans modification de l’original", () => {
  const values = [0, 1 - 2 ** -32, 0.9, 0, 0.5];
  const r = () => values.shift();
  assert.equal(integerBetween(r, -3, 5), -3);
  assert.equal(integerBetween(r, -3, 5), 5);
  assert.throws(() => integerBetween(r, 2, 1), RangeError);
  assert.throws(() => integerBetween(r, 0.5, 2), RangeError);
  assert.throws(() => integerBetween(r, 0, 2 ** 32), RangeError);
  assert.throws(() => pick(r, []), RangeError);
  const items = Object.freeze(["a", "b", "c"]);
  assert.equal(pick(r, items), "c");
  assert.deepEqual(shuffled(r, items), ["c", "b", "a"]);
  assert.deepEqual(values, []);
  let calls = 0;
  assert.equal(
    pick(() => {
      calls++;
      return 0;
    }, ["seul"]),
    "seul",
  );
  assert.equal(calls, 1);
});

test("Le tirage sous contrainte s’arrête au premier succès ou à la limite", () => {
  let n = 0;
  const draw = () => ++n;
  assert.equal(
    drawUntil(draw, (x) => x >= 2, { maxAttempts: 2 }),
    2,
  );
  assert.throws(
    () =>
      drawUntil(draw, () => false, {
        maxAttempts: 3,
        message: "Aucune solution",
      }),
    /Aucune solution/,
  );
  assert.throws(
    () => drawUntil(draw, () => true, { maxAttempts: 0 }),
    RangeError,
  );
  assert.equal(n, 5);
});

// Empreintes des données privées AVANT extraction des fonctions communes.
// Le seuil automatique et les deux seuils imposés couvrent aussi les rejets.
// Vérifier tout écart sur les données et les références TeX avant de les changer.
const expected = {
  losses: "d88268dc6fc18b40a63dc8d870d19bdcb6fc1a2ab710ea22b5b7b7080bc4fdb4",
  batch: "3802a96ca42a5cad951177ce1b09eab2961d867c45831e26225526f546edf2a3",
  radar: "143462760f55c26381effdf894cbfc131e0afb5947b0d4a84b89987b11a72db5",
};
for (const [i, activity] of cases.entries()) {
  if (!activity) continue;
  test(activity.id + " · 300 tirages conformes aux données historiques", () => {
    const hash = createHash("sha256");
    for (let k = 0; k < 100; k++) {
      const seed = k % 2 === 0 ? "archive/" + k + "/" + i : "série-" + k;
      for (const alpha of [undefined, 0.05, 0.01]) {
        // held (dossier 1) a été ajouté sans toucher aux tirages : hors empreinte.
        const { held, ...data } = activity.generate({ seed, alpha });
        hash.update(JSON.stringify(data) + "\n");
      }
    }
    assert.equal(hash.digest("hex"), expected[activity.id]);
  });
}
