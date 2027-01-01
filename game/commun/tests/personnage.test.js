// Les personnages : mêmes listes au moteur et à l’écran, et chaque choix se dessine.
import test from "node:test";
import assert from "node:assert/strict";
import { tailles, tirage } from "../engine/personnage.js";
import { camion, changer, CHOIX, grade, lire, portrait, rang, tete, valide } from "../public/personnage.js";

const nombre = Object.keys(tailles).length;

test("Le moteur et les dessins ont les mêmes listes, dans le même ordre", () => {
  assert.deepEqual(Object.entries(CHOIX).map(([c, { choix }]) => [c, choix.length]), Object.entries(tailles));
});

test("Chaque choix se dessine, seul et avec les autres", () => {
  const codes = Object.keys(CHOIX).flatMap((c) => CHOIX[c].choix.map((_, k) => changer("0".repeat(nombre), c, k)));
  for (let k = 0; k < 300; k++) codes.push(tirage("joueur" + k));
  for (const c of codes) {
    assert(valide(c), c);
    for (const dessin of [portrait(c), tete(c), camion(c)]) {
      assert.match(dessin, /^<svg.*<\/svg>$/s);
      assert.doesNotMatch(dessin, /undefined|NaN|\[object/, c);
    }
  }
  const c = changer("0".repeat(nombre), "grade", 13);
  assert.equal(grade(c).abrege, "CDT");
  assert.equal(rang(c, "grade"), 13);
});

test("Le tirage de départ est stable, varié, et donne un aspirant", () => {
  const codes = Array.from({ length: 200 }, (_, k) => tirage("id" + k));
  assert.equal(tirage("id3"), codes[3]);
  assert(new Set(codes).size > 195);
  assert(codes.every((c) => lire(c).grade === "aspirant"));
  for (const c of Object.keys(CHOIX)) if (c !== "grade") assert.equal(new Set(codes.map((x) => rang(x, c))).size, tailles[c], c);
});
