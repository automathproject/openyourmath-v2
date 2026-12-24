// La parole de la colonelle : bouche, regard et mots dans l’ordre du texte.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, statSync } from "node:fs";
import missions from "../engine/missions/index.js";
import { FORMES, forme, partition, REGARDS } from "../public/parole.js";

const dire = (texte) => partition(`« ${texte} »`.split(" "));

test("la bouche suit les lettres, accents compris", () => {
  assert.equal(forme("à"), FORMES.ouverte);
  assert.equal(forme("É"), FORMES.etiree);
  assert.equal(forme("û"), FORMES.ronde);
  assert.equal(forme("m"), FORMES.fermee);
  assert.equal(forme("7"), FORMES.entrouverte);
  assert.equal(forme("«"), undefined);
});

test("chaque réplique dit tous ses mots, dans l’ordre, puis ferme la bouche", () => {
  const repliques = missions.flatMap((m) => [...Object.values(m.repliques), ...m.bilans.map((texte) => ({ qui: "La colonelle", ...texte }))]);
  assert(repliques.length > 50);
  for (const { texte } of repliques) {
    const { suite, duree } = dire(texte);
    const mots = suite.filter((e) => e.mot !== undefined).map((e) => e.mot);
    assert.deepEqual(mots, mots.map((_, k) => k));
    assert.equal(mots.length, `« ${texte} »`.split(" ").length);
    assert(suite.every((e, k) => !k || e.t >= suite[k - 1].t));
    assert.equal(suite.at(-1).forme, FORMES.fermee);
    assert(duree > 1500 && duree < 22000, duree + " : " + texte);
  }
});

test("un personnage pressé parle plus vite", () => {
  const mots = ["On", "part", "maintenant."];
  assert(partition(mots, 1.18).duree < partition(mots).duree);
});

test("les sourcils se lèvent à la fin d’une question seulement", () => {
  assert(dire("Votre marge ?").suite.some((e) => e.regard === REGARDS.leve));
  assert(!dire("Votre marge tient.").suite.some((e) => e.regard === REGARDS.leve));
});

test("chaque personnage a son portrait, léger", () => {
  for (const nom of ["colonelle", "sergent", "adjudante"]) {
    const f = new URL(`../public/portraits/${nom}.webp`, import.meta.url);
    assert(existsSync(f) && statSync(f).size < 90000, nom);
  }
});
