import test from "node:test";
import assert from "node:assert/strict";
import refs from "../exercices/references.json" with { type: "json" };
import radar from "../engine/activities/radar.js";
import { activity } from "../../commun/engine/activities/activity.js";
import { integer } from "../../commun/engine/answers.js";
import { fieldsMarkup, readFields, tablesMarkup } from "../../commun/public/forms.js";
import { cases } from "../engine/cases/index.js";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

test("Radar autonome : les deux journaux donnent le verdict du TeX aux deux seuils", () => {
  for (const [index, seed] of refs.radar.seeds.entries()) {
    for (const alpha of [0.05, 0.01]) {
      const data = radar.generate({ seed, alpha });
      const { sheet, counts } = radar.describe(data);
      assert.deepEqual(
        sheet.tables[0].slice(2).map((row) => row[1]),
        counts,
      );
      // Le seuil est donné par la fiche, pas par la consigne (décision D21).
      assert.equal(sheet.threshold, alpha * 100 + " %");
      assert.doesNotMatch(sheet.instruction, /seuil/);
      assert(!("real" in radar.describe(data)));
      const input = index
        ? { x: 18.4, df: 5, p: 0.002, final: "reject", peak: "5" }
        : { x: 6.7, df: 5, p: 0.244, final: "keep", peak: "none" };
      const report = radar.evaluate(data, undefined, input);
      assert.deepEqual(report.failed, []);
      assert(report.criteria.decision && report.criteria.location);
      assert.deepEqual(
        radar.evaluate(data, undefined, { ...input, x: 1 }).failed,
        ["x"],
      );
      assert.throws(() => radar.evaluate(data, undefined, { ...input, p: 2 }));
    }
  }
});

test("Une équation utilise la fiche et le correcteur sans dossier, seuil, méthode ni examen", () => {
  const equation = activity({
    id: "equation",
    generate: ({ root }) => ({ a: 2, b: 3, c: 2 * root + 3 }),
    visible: ({ a, b, c }) => ({ a, b, c }),
    fields: { x: integer() },
    layout: ({ a, b, c }) => ({
      instruction: "Résoudre " + a + "x + " + b + " = " + c,
      labels: { x: "Solution entière" },
      groups: [{ fields: ["x"] }],
    }),
    solve: ({ a, b, c }) => ({ numbers: { x: (c - b) / a }, choices: {} }),
    assess: () => ({}),
  });
  const data = equation.generate({ root: 4 });
  const { sheet } = equation.describe(data);
  assert.equal(sheet.instruction, "Résoudre 2x + 3 = 11");
  assert.match(fieldsMarkup(sheet), /Solution entière<input required name="x"/);
  assert.equal(tablesMarkup(sheet.tables), "");
  const input = readFields({
    elements: [{ name: "x", value: "4", tagName: "INPUT" }],
  });
  assert.deepEqual(equation.evaluate(data, undefined, input).failed, []);
  assert.deepEqual(equation.evaluate(data, undefined, { x: 3 }).failed, ["x"]);
  assert.throws(() => equation.evaluate(data, undefined, { x: null }));
});

test("Chaque fiche expose exactement ses champs, ses libellés et les observations autorisées", () => {
  for (const [id, ref] of Object.entries(refs)) {
    const d = cases[ref.dossier];
    assert.equal(d.id, id);
    for (const seed of ref.seeds)
      for (const n of ref.sizes ?? [undefined]) {
        const data = d.generate({ seed, alpha: ref.alpha });
        const view = d.describe(data, n);
        const { sheet } = view;
        const solution = d.solve(data, n);
        const keys = Object.keys({
          ...solution.numbers,
          ...solution.choices,
        }).sort();
        assert.deepEqual(
          sheet.groups.flatMap((g) => g.fields ?? [g.key]).sort(),
          keys,
        );
        assert.deepEqual(Object.keys(sheet.labels).sort(), keys);
        assert.doesNotMatch(
          JSON.stringify(view),
          /"(seed|answer|mu|real|anomalyChance|defectiveShare|compliant|correct|solution|matches)"\s*:/,
        );
        assert.doesNotMatch(
          fieldsMarkup(sheet) + tablesMarkup(sheet.tables),
          /undefined|NaN/,
        );
        if (id === "batch") {
          assert.equal(view.values.length, n);
          assert.equal(sheet.tables[0].length, n + 2);
          assert.equal(d.describe(data).values.length, 20);
          const changed = {
            ...data,
            mu: 11,
            values: data.values.map((v, k) => (k < n ? v : 12345)),
          };
          assert.deepEqual(d.describe(changed, n), view);
        }
      }
  }
});

test("Les imports pédagogiques ne dépendent ni des séances, ni du scénario, ni du navigateur", () => {
  const root = join(import.meta.dirname, "..", "engine");
  const commun = join(import.meta.dirname, "..", "..", "commun", "engine");
  for (const dir of [
    join(root, "activities"),
    join(root, "maths/statistique"),
    join(commun, "activities"),
    join(commun, "maths"),
  ]) {
    for (const file of readdirSync(dir).filter((x) =>
      x.endsWith(".js"),
    )) {
      const source = readFileSync(join(dir, file), "utf8");
      for (const [, path] of source.matchAll(
        /(?:from\s+|import\s*\(?\s*)["']([^"']+)["']/g,
      )) {
        assert.match(
          path,
          /^(\.\/[\w-]+\.js|\.\.\/maths\/statistique\/[\w-]+\.js|\.\.\/\.\.\/(?:\.\.\/)?\.\.\/commun\/engine\/(?:answers|random|activities\/activity|maths\/[\w-]+)\.js)$/,
          file + " → " + path,
        );
      }
      assert.doesNotMatch(
        source,
        /\b(document|window|localStorage|sessionStorage)\b/,
      );
    }
  }
});
