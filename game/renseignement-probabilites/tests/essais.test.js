import test from "node:test";
import assert from "node:assert/strict";
import { random } from "../../commun/engine/index.js";
import { parametres as barrage, repartition as F } from "../engine/missions/barrage.js";
import { repartition as G } from "../engine/missions/faisceau.js";
import { couple } from "../engine/missions/cible.js";
import { EXPERIENCES, bornes, classes, segment } from "../public/essais.js";

const jamais = () => false, toujours = () => true;
function tirer(id, n) {
  const x = EXPERIENCES[id], e = x.creer(), alea = random("essais");
  while (e.valeurs.length < n) x.boutons(e, jamais).find((b) => / 200$/.test(b.nom)).faire(e, alea);
  return e.valeurs;
}
test("les expériences suivent les lois de l’énoncé", () => {
  const v = tirer("barrage", 2000), w = tirer("faisceau", 2000);
  assert.equal(v.length, 2000);
  assert(Math.abs(v.filter((t) => t === 0).length / 2000 - barrage.libre) < 0.04);
  for (const t of [5, 15, 25]) assert(Math.abs(v.filter((x) => x <= t).length / 2000 - F(t)) < 0.04);
  for (const x of [0.5, 1, 4]) assert(Math.abs(w.filter((d) => d <= x).length / 2000 - G(x)) < 0.04);
});
test("aucun résumé chiffré avant que la question soit traitée", () => {
  for (const id of ["barrage", "faisceau"]) {
    const e = { ...EXPERIENCES[id].creer(), valeurs: tirer(id, 200) };
    assert.doesNotMatch(EXPERIENCES[id].texte(e, jamais), /moyenne|95 %|[Nn]euf/);
    assert.match(EXPERIENCES[id].texte(e, toujours), /moyenne observée/);
  }
  const c = EXPERIENCES.cible;
  assert.deepEqual(c.zones(jamais), ["carre"]);
  assert.doesNotMatch(c.texte({ zone: "demi", fixe: "x", coupe: 0.8 }, jamais), /0,6/);
  assert.match(c.texte({ zone: "demi", fixe: "x", coupe: 0.8 }, toujours), /entre 0 et 0,6 km/);
});
test("la coupe suit le bord du demi-disque", () => {
  for (const fixe of ["x", "y"]) {
    const e = { zone: "demi", fixe }, [min, max] = bornes(e);
    for (let coupe = min; coupe <= max; coupe += 0.05) {
      const [a, b] = segment({ ...e, coupe });
      const f = (v) => (fixe === "x" ? couple(coupe, v) : couple(v, coupe));
      assert(b - a > 0.3 && f(a + 1e-9) > 0 && f(b - 1e-9) > 0 && f(b + 1e-6) === 0 && f(a - 1e-6) === 0);
    }
  }
  assert.deepEqual(segment({ zone: "carre", fixe: "x", coupe: 0.8 }), [-1, 1]);
  assert.deepEqual(classes([0, 4.9, 5, 60], 5, 2), { c: [2, 1], dela: 1 });
});
test("le code envoyé au navigateur ne contient pas les réponses", async () => {
  const { readFile } = await import("node:fs/promises");
  const source = await readFile(new URL("../public/essais.js", import.meta.url), "utf8");
  assert.doesNotMatch(source, /24[.,]8|0\.45 \* Math\.PI|6[.,]3\b/);
});
