// La parole des personnages : bouche, regard et mots dans l’ordre du texte.
import test from "node:test";
import assert from "node:assert/strict";
import { FORMES, forme, partition, REGARDS } from "../public/parole.js";

test("La bouche suit les lettres, accents compris", () => {
  assert.deepEqual(["à", "É", "û", "m", "7", "«"].map(forme), [FORMES.ouverte, FORMES.etiree, FORMES.ronde, FORMES.fermee, FORMES.entrouverte, undefined]);
});
test("Une réplique dit tous ses mots dans l’ordre, puis ferme la bouche", () => {
  const mots = "Combien de tirages, et pourquoi ?".split(" "), { suite, duree } = partition(mots);
  assert.deepEqual(suite.filter((e) => e.mot !== undefined).map((e) => e.mot), mots.map((_, k) => k));
  assert(suite.every((e, k) => !k || e.t >= suite[k - 1].t));
  assert.equal(suite.at(-1).forme, FORMES.fermee);
  assert(suite.some((e) => e.regard === REGARDS.leve), "une question lève les sourcils");
  assert(partition(mots, 1.2).duree < duree);
});
