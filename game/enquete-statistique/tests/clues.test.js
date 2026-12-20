import test from "node:test";
import assert from "node:assert/strict";
import { clues, hintFor, holders } from "../public/clues.js";
import { identify } from "../engine/method.js";
import { cases } from "../engine/cases/index.js";

// Ce que le serveur envoie à l’interface pour un dossier ouvert.
const view = (i, data, n) => ({
  ...cases[i].visible(data, n),
  params: cases[i].publicParams(data),
});

test("Chaque découverte d’enquête ouvre une piste sans donner la méthode ni le verdict", () => {
  assert.deepEqual(
    clues.map((place) => Object.keys(place).length),
    [7, 8, 5, 5],
  );
  for (const i of [1, 2, 3]) {
    const data = cases[i].generate({ seed: "scenario/" + i });
    const record = view(i, data, 20);
    for (const clue of Object.values(clues[i])) {
      const hint = hintFor(clue, record);
      assert(clue.topic && hint);
      assert.doesNotMatch(
        [clue.text, clue.topic, hint].join(" "),
        /undefined|NaN|Student|khi deux|χ²|ne pas retenir l’accusation|rien à signaler/i,
      );
    }
  }
});

test("Les pistes utilisent les effectifs du joueur et la taille acquise", () => {
  const d1 = cases[1].generate({ seed: "scenario/1" });
  const expected = hintFor(clues[1].crate, d1);
  assert.match(expected, /33 pertes sur 400/);
  assert.match(expected, /194 pièces/);
  assert.match(expected, /25 pertes observées/);
  for (const n of [20, 30, 40]) {
    const record = { values: Array(n), params: cases[2].publicParams({ alpha: 0.05 }) };
    const display = hintFor(clues[2].display, record);
    assert(display.includes("sur 20 valeurs"));
    assert(display.includes("vos " + n + " mesures"));
    assert(display.includes(n - 1 + " degrés"));
    assert(hintFor(clues[2].gauge, record).includes("avec " + n + " mesures"));
  }
  for (const counts of [
    [25, 18, 16, 16, 28, 17],
    [18, 19, 11, 15, 21, 36],
  ]) {
    const record = { counts, params: cases[3].publicParams({ alpha: 0.05 }) };
    assert(
      hintFor(clues[3].cabin, record).includes(
        counts.slice(0, 5).join(" + "),
      ),
    );
    assert(
      hintFor(clues[3].screen, record).includes("(" + counts[0] + " − E)"),
    );
    assert(
      hintFor(clues[3].sergeant, record).includes(
        String(Math.max(...counts)),
      ),
    );
  }
});

test("La colonelle précise sa piste et réagit aux confusions de méthode", () => {
  for (const i of [1, 2, 3]) {
    const c = { method: { attempts: 0, solved: false } };
    identify(c, i, "autre");
    const first = c.method.hint;
    identify(c, i, "autre");
    assert.notEqual(c.method.hint, first);
    assert.match(c.method.hint, /lexique/);
    identify(c, i, i === 2 ? "Student bilatéral" : "χ²");
    assert.match(c.method.hint, i === 2 ? /10 cm/ : /famille/);
    identify(c, i, ["", "χ² indépendance", "Student", "χ² adéquation"][i]);
    assert(c.method.solved && !c.method.hint);
  }
});

test("Les pistes reprennent le seuil tiré pour le dossier", () => {
  for (const [alpha, percent, decimal] of [
    [0.05, "5 %", "0,05"],
    [0.01, "1 %", "0,01"],
  ]) {
    const d1 = cases[1].generate({ seed: "seuil/1", alpha });
    assert(
      hintFor(clues[1].quarters, view(1, d1)).includes("critique à " + percent),
    );
    const d3 = cases[3].generate({ seed: "seuil/3", alpha });
    assert(hintFor(clues[3].analyst, view(3, d3)).includes("à " + decimal + "."));
  }
});

test("Les relevés du dossier sont remis par des témoins ou objets existants", () => {
  const expected = [[], ["sergeant", "corporal"], ["display"], ["screen"]];
  assert.deepEqual(holders.map((h) => Object.keys(h)), expected);
  for (const i of [1, 2, 3]) {
    const data = cases[i].generate({ seed: "scenario/" + i });
    const tables = cases[i].describe(data, 20).sheet.tables;
    const given = Object.entries(holders[i]).flatMap(([id, held]) => {
      assert(Object.hasOwn(clues[i], id), id);
      assert(held.label && /^(le|la|l’) /.test(held.by), id);
      return held.tables;
    });
    // Chaque tableau de la fiche est remis par un détenteur, une seule fois.
    assert.deepEqual(given.sort(), tables.map((_, j) => j));
  }
});
