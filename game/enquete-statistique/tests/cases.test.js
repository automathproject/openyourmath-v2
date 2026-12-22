import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { cases, ids } from "../engine/cases/index.js";

const engine = join(import.meta.dirname, "..", "engine");
const commun = join(import.meta.dirname, "..", "..", "commun", "engine");

test("Chaque dossier décrit son contenu mathématique avec la même interface", () => {
  for (const i of ids) {
    const d = cases[i];
    for (const f of ["generate", "solve", "visible", "assess"])
      assert.equal(typeof d[f], "function", i + " · " + f);
    assert(d.id && d.params, i + " · paramètres");
    assert(d.method.name && d.method.hint && d.method.next, i + " · méthode");
    assert.equal(typeof d.method.matches, "function", i + " · reconnaissance");
    assert(d.params.alphas.length && d.params.alphas.every((a) => a > 0 && a < 1), i + " · seuils");
    const data = d.generate({ seed: "contrat" });
    assert(d.params.alphas.includes(data.alpha), i + " · seuil tiré");
    assert.equal(d.publicParams(data).alpha, data.alpha, i + " · seuil public");
    // Un dossier enregistré avant que le seuil varie garde 5 %.
    const { alpha, ...legacy } = data;
    assert.equal(d.publicParams(legacy).alpha, 0.05, i + " · ancien dossier");
    const sol = d.solve(data, d.params.sizes?.first);
    assert.deepEqual(
      Object.keys(d.fields).sort(),
      Object.keys(sol.numbers).sort(),
      i + " · types des champs",
    );
    for (const [k, v] of Object.entries(sol.numbers)) {
      assert(d.fields[k].valid(v) && d.fields[k].correct(v, v), i + " · " + k);
    }
    for (const [k, v] of Object.entries(sol.choices))
      assert(d.choices[k]?.includes(v), i + " · choix attendu " + k);
    const report = d.evaluate(data, d.params.sizes?.first, { ...sol.numbers, ...sol.choices });
    assert.deepEqual(report.failed, []);
    assert.deepEqual(report.criteria, d.assess(sol.choices, sol));
  }
});

test("L’interface ne reçoit aucun paramètre secret", () => {
  // La part de lots défectueux, la moyenne des lots conformes et la part de
  // journées anormales révéleraient la vérité cachée.
  const secrets = ["defectiveShare", "compliant", "anomalyChance"];
  for (const i of ids) {
    const shown = cases[i].publicParams(cases[i].generate({ seed: "secret" }));
    for (const key of secrets) assert(!(key in shown), i + " · " + key);
  }
});

test("La mécanique de jeu ne suppose aucun domaine mathématique", () => {
  // Barème, méthode, types de réponses et tirage servent à tout domaine.
  for (const file of [
    ...["game.js", "method.js", "exam.js"].map((name) => join(engine, name)),
    ...["answers.js", "random.js"].map((name) => join(commun, name)),
    ...readdirSync(join(commun, "random")).map((name) => join(commun, "random", name)),
  ])
    assert.doesNotMatch(
      readFileSync(file, "utf8"),
      /maths\/|chiP|student|independent|goodnessOfFit|khi|chi2|pearson|p-valeur|alpha|0\.05/i,
      file,
    );
});

test("Les mathématiques ne connaissent pas le jeu", () => {
  const dir = join(engine, "maths", "statistique");
  for (const file of [
    ...readdirSync(dir).map((name) => join(dir, name)),
    ...readdirSync(join(commun, "maths")).map((name) => join(commun, "maths", name)),
  ])
    assert.doesNotMatch(
      readFileSync(file, "utf8"),
      /cases\/|dossier|compagnie|radar|alerte|colonelle|points|barème/i,
      file,
    );
});

test("Seul le dossier 2 garde un seuil fixe, car sa note dépend de la puissance", () => {
  assert.deepEqual(cases[1].params.alphas, [0.05, 0.01]);
  assert.deepEqual(cases[2].params.alphas, [0.05]);
  assert.deepEqual(cases[3].params.alphas, [0.05, 0.01]);
  for (let j = 0; j < 200; j++)
    assert.equal(cases[2].generate({ seed: "fixe/" + j }).alpha, 0.05);
});
