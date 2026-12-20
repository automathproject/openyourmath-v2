// Les exercices de exercices/ sont la version à données fixes des énigmes, au
// format des exercices d'openyourmath. Ce test rend leur corrigé vérifiable :
// il relit les données dans les .tex, recalcule chaque résultat SANS le moteur
// du jeu (sommes écrites ici, lois obtenues par intégration numérique de leur
// densité, quantiles par dichotomie), puis exige l'accord de trois sources :
// ce recalcul, le moteur du jeu et les nombres écrits dans les corrigés.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { solve, cases } from "../engine/cases/index.js";
import refs from "../exercices/references.json" with { type: "json" };
import { bank, qcmTex, meta, outDir } from "../tools/exporter-qcm.js";

const dir = join(import.meta.dirname, "..", "exercices", "dossiers");
const tex = (uuid) => readFileSync(join(dir, uuid + ".tex"), "utf8");

const reproduce = (ref, index = 0) =>
  cases[ref.dossier].generate({ seed: ref.seeds[index], alpha: ref.alpha });

const questions = (source) => source.split(/\\item\s*\\question\s*\{/).slice(1);
function response(source, n) {
  const part = questions(source)[n - 1]?.split(/\\reponse\s*\{/)[1];
  assert.ok(part, "Corrigé manquant pour la question " + n);
  return part;
}
// Lecture des cellules d'une ligne, dans la réponse à la question indiquée.
function cells(source, n, key) {
  const matches = response(source, n)
    .split(/\r?\n/)
    .filter((line) => /\\\\\s*$/.test(line))
    .map((line) =>
      line
        .replace(/\\\\\s*$/, "")
        .split("&")
        .map((v) => v.trim().replaceAll("$", "")),
    )
    .filter((row) => row[0] === String(key));
  assert.equal(matches.length, 1, "Q" + n + " · ligne " + key);
  return matches[0];
}

test("Le registre relie chaque question TeX à un usage ou à des champs de la fiche", () => {
  assert.equal(Object.keys(refs).length, cases.length - 1);
  for (const ref of Object.values(refs)) {
    const source = tex(ref.uuid);
    const parts = questions(source);
    assert(
      statement(source).includes(String(ref.alpha * 100) + "\\%"),
      "Seuil de " + ref.uuid,
    );
    for (const seed of ref.seeds)
      assert(source.includes(seed), "Tirage de " + ref.uuid);
    assert.equal(parts.length, ref.questions.length);
    if (ref.sizes) assert.deepEqual(ref.sizes, [20, 30, 40]);
    ref.questions.forEach(({ anchor, fields, role }, i) => {
      assert(
        parts[i].split("\\indication")[0].replace(/\s+/g, " ").includes(anchor),
        ref.uuid + " Q" + (i + 1),
      );
      assert(fields?.length || role);
      response(source, i + 1);
    });
    const d = cases[ref.dossier];
    assert.deepEqual(
      ref.questions.flatMap((q) => q.fields ?? []).sort(),
      [...Object.keys(d.fields), ...Object.keys(d.choices)].sort(),
    );
  }
});

// ---------- Recalcul indépendant ----------
const sum = (a) => a.reduce((s, x) => s + x, 0);
function simpson(f, a, b, n) {
  const h = (b - a) / n;
  let s = f(a) + f(b);
  for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h);
  return (s * h) / 3;
}
function lgamma(x) {
  // Formule de Stirling avec correction, après décalage pour x petit.
  let shift = 0;
  while (x < 10) ((shift -= Math.log(x)), (x += 1));
  return (
    shift +
    (x - 0.5) * Math.log(x) -
    x +
    0.5 * Math.log(2 * Math.PI) +
    1 / (12 * x) -
    1 / (360 * x ** 3) +
    1 / (1260 * x ** 5)
  );
}
const chi2pdf = (x, k) =>
  x <= 0
    ? 0
    : Math.exp(
        (k / 2 - 1) * Math.log(x) -
          x / 2 -
          (k / 2) * Math.log(2) -
          lgamma(k / 2),
      );
const chi2sf = (x, k) => simpson((u) => chi2pdf(u, k), x, x + 400, 20000);
const tpdf = (x, v) =>
  Math.exp(
    lgamma((v + 1) / 2) -
      lgamma(v / 2) -
      0.5 * Math.log(v * Math.PI) -
      ((v + 1) / 2) * Math.log(1 + (x * x) / v),
  );
const tsf = (t, v) => 0.5 - simpson((u) => tpdf(u, v), 0, t, 4000);
// Quantile laissant q à droite, par dichotomie sur une fonction décroissante.
function upper(sf, q, lo, hi) {
  for (let i = 0; i < 60; i++) {
    const m = (lo + hi) / 2;
    sf(m) > q ? (lo = m) : (hi = m);
  }
  return (lo + hi) / 2;
}
const erf = (x) => {
  // Développement en série, précis pour |x| < 6 avec assez de termes.
  let s = 0,
    term = x;
  for (let n = 0; n < 200; n++) {
    s += term / (2 * n + 1);
    term *= (-x * x) / (n + 1);
  }
  return (2 / Math.sqrt(Math.PI)) * s;
};
const Phi = (z) => (z < -6 ? 0 : z > 6 ? 1 : 0.5 * (1 + erf(z / Math.SQRT2)));
function independence(rows) {
  const n = sum(rows.flat()),
    cols = [0, 1].map((j) => sum(rows.map((r) => r[j])));
  const x = sum(
    rows.flatMap((r) =>
      r.map(
        (o, j) => (o - (sum(r) * cols[j]) / n) ** 2 / ((sum(r) * cols[j]) / n),
      ),
    ),
  );
  return { x, df: (rows.length - 1) * (cols.length - 1) };
}
function student(values) {
  const n = values.length,
    m = sum(values) / n,
    ss = sum(values.map((x) => (x - m) ** 2)),
    s = Math.sqrt(ss / (n - 1));
  return {
    n,
    total: sum(values),
    m,
    ss,
    s,
    se: s / Math.sqrt(n),
    t: (m - 12) / (s / Math.sqrt(n)),
  };
}

// ---------- Lecture des .tex ----------
const statement = (source) =>
  source.slice(
    source.indexOf("\\texte{"),
    source.indexOf("\\begin{enumerate}"),
  );
const rows = (text) =>
  [...text.matchAll(/^(.+?) & (\d+) & (\d+) \\\\$/gm)].map((m) => [
    m[1],
    Number(m[2]),
    Number(m[3]),
  ]);
const measures = (text) =>
  [...text.matchAll(/\b\d+,\d\d\b/g)].map((m) =>
    Number(m[0].replace(",", ".")),
  );
// Écriture d'un nombre comme dans les corrigés : 10{,}882.
const fr = (x, d) => x.toFixed(d).replace(".", "{,}");
function written(source, values) {
  for (const [label, x, d] of values)
    assert.ok(
      source.includes(fr(x, d)),
      `${label} : ${fr(x, d)} absent du corrigé`,
    );
}

test("Dossier 1 : données de l'exercice, moteur, recalcul et corrigé concordent", () => {
  const source = tex(refs.losses.uuid),
    table = rows(statement(source)),
    company = table.slice(0, 3).map((r) => r.slice(1)),
    time = table.slice(3).map((r) => r.slice(1));
  const data = reproduce(refs.losses);
  assert.deepEqual(
    { company, time },
    { company: data.company, time: data.time },
  );
  const a = independence(company),
    b = independence(time),
    engine = solve(1, data).numbers;
  assert.ok(
    Math.abs(a.x - engine.x) < 1e-9 && Math.abs(b.x - engine.x2) < 1e-9,
  );
  assert.deepEqual([a.df, b.df], [engine.df, engine.df2]);
  const pa = chi2sf(a.x, 2);
  assert.ok(
    Math.abs(pa - Math.exp(-a.x / 2)) < 1e-9,
    "khi deux à 2 ddl : loi exponentielle",
  );
  assert.ok(
    pa < 0.01 && chi2sf(b.x, 3) < 1e-18,
    "deux rejets, y compris à 1 %",
  );
  assert.deepEqual(cells(source, 3, "Compagnies").slice(1, 4), [
    fr(a.x, 3),
    "2",
    fr(pa, 4),
  ]);
  assert.deepEqual(cells(source, 3, "Créneaux").slice(1, 3), [fr(b.x, 3), "3"]);
  written(response(source, 3), [
    ["khi deux des compagnies", a.x, 3],
    ["khi deux des créneaux", b.x, 3],
    ["p-valeur des compagnies", pa, 4],
    ["critique 2 ddl à 5 %", upper((x) => chi2sf(x, 2), 0.05, 0, 50), 3],
    ["critique 2 ddl à 1 %", upper((x) => chi2sf(x, 2), 0.01, 0, 50), 3],
    ["critique 3 ddl à 5 %", upper((x) => chi2sf(x, 3), 0.05, 0, 50), 3],
    ["critique 3 ddl à 1 %", upper((x) => chi2sf(x, 3), 0.01, 0, 50), 3],
    [
      "contribution des pertes de la compagnie 2",
      (25 - 16.005) ** 2 / 16.005,
      3,
    ],
    ["contribution des pertes de 2 h à 4 h", (31 - 8.25) ** 2 / 8.25, 3],
  ]);
  // Taux de perte de la question 1.
  for (const [, lost, kept] of table)
    assert.ok(
      response(source, 1).includes(fr((100 * lost) / (lost + kept), 3) + "\\%"),
    );
});

test("Dossier 2 : données de l'exercice, moteur, recalcul et corrigé concordent", () => {
  const source = tex(refs.batch.uuid),
    first = measures(statement(source)),
    more = measures(
      source.slice(
        source.indexOf("Mesures complémentaires"),
        source.indexOf(
          "\\indication",
          source.indexOf("Mesures complémentaires"),
        ),
      ),
    ),
    values = [...first, ...more];
  assert.equal(values.length, 40);
  const data = reproduce(refs.batch);
  assert.deepEqual(values, data.values);
  const q975 = upper((t) => tsf(t, 19), 0.025, 0, 10),
    s20 = student(values.slice(0, 20));
  assert.ok(
    Math.abs(q975 - cases[2].params.t975) < 1e-7,
    "quantile d'ordre 0,975 du moteur",
  );
  const lo = s20.m - q975 * s20.se,
    hi = s20.m + q975 * s20.se;
  for (const n of refs.batch.sizes) {
    const s = student(values.slice(0, n)),
      p = tsf(s.t, n - 1),
      crit = upper((t) => tsf(t, n - 1), 0.05, 0, 10),
      engine = solve(2, data, n).numbers;
    for (const [k, v] of Object.entries({ lo, hi, t: s.t, p }))
      assert.ok(
        Math.abs(v - engine[k]) < 1e-6,
        `n = ${n}, ${k} : ${v} contre ${engine[k]}`,
      );
    assert.equal(
      solve(2, data, n).choices.final,
      p < 0.05 ? "reject" : "accept",
    );
    assert.equal(
      p < 0.05,
      s.t > crit,
      "p-valeur et valeur critique décident pareil",
    );
    assert.deepEqual(
      cells(source, 4, n).slice(1),
      [
        fr(s.total, 2),
        fr(s.ss, 3),
        fr(s.m, 3),
        fr(s.s, 3),
        fr(s.se, 3),
        String(n - 1),
        fr(s.t, 3),
        fr(p, 3),
        fr(crit, 3),
        p < 0.05 ? "refuser" : "accepter",
      ],
      "Dumont · n = " + n,
    );
  }
  written(response(source, 2), [
    ["borne basse", lo, 3],
    ["borne haute", hi, 3],
    ["quantile 0,975", q975, 6],
  ]);
  written(response(source, 6), [
    ["moyenne des tirs 21 à 30", sum(values.slice(20, 30)) / 10, 3],
    ["moyenne des tirs 31 à 40", sum(values.slice(30)) / 10, 3],
  ]);
});

test("Dossier 2 : la puissance exacte (Student non centrale) confirme la jauge du jeu", () => {
  const source = tex(refs.batch.uuid),
    { power } = cases[2].params;
  for (const alpha of [0.05, 0.01])
    for (const n of refs.batch.sizes) {
      const v = n - 1,
        c = upper((t) => tsf(t, v), alpha, 0, 10),
        delta = Math.sqrt(n) / 2.5;
      const exact = simpson(
        (w) => chi2pdf(w, v) * (1 - Phi(c * Math.sqrt(w / v) - delta)),
        1e-9,
        v + 40 * Math.sqrt(2 * v) + 40,
        20000,
      );
      assert.equal(
        Math.round(100 * exact),
        power[alpha][n],
        `α = ${alpha}, n = ${n}`,
      );
      const row = cells(source, 5, n);
      assert.equal(row[alpha === 0.05 ? 2 : 4], fr(100 * exact, 1) + "\\%");
      if (alpha === 0.05)
        assert.equal(row[3], fr(100 * (1 - Phi(1.6448536 - delta)), 1) + "\\%");
    }
});

test("Dossier 3 : données de l'exercice, moteur, recalcul et corrigé concordent", () => {
  const source = tex(refs.radar.uuid),
    table = rows(statement(source));
  [
    ["A", 1],
    ["B", 2],
  ].forEach(([name, col]) => {
    const counts = table.map((r) => r[col]),
      data = reproduce(refs.radar, col - 1),
      engine = solve(3, data);
    assert.deepEqual(counts, data.counts);
    const terms = counts.map((o) => (o - 20) ** 2 / 20),
      x = sum(terms),
      p = chi2sf(x, 5);
    assert.ok(
      Math.abs(x - engine.numbers.x) < 1e-9 &&
        Math.abs(p - engine.numbers.p) < 1e-6,
    );
    assert.equal(engine.numbers.df, 5);
    // Même décision aux deux seuils ; signalement = plus forte contribution.
    assert.equal(p < 0.05, p < 0.01);
    assert.equal(
      engine.choices.peak,
      p < 0.05 ? String(terms.indexOf(Math.max(...terms))) : "none",
    );
    assert.deepEqual(cells(source, 3, name).slice(1, 4), [
      fr(x, 3),
      "5",
      fr(p, 3),
    ]);
    terms.forEach((v, k) =>
      assert.equal(cells(source, 3, table[k][0])[2 * col], fr(v, 3)),
    );
  });
  written(response(source, 3), [
    ["critique 5 ddl à 5 %", upper((x) => chi2sf(x, 5), 0.05, 0, 60), 3],
    ["critique 5 ddl à 1 %", upper((x) => chi2sf(x, 5), 0.01, 0, 60), 3],
  ]);
});

test("Les QCM exportés au format openyourmath sont à jour avec la banque du jeu", () => {
  const questions = bank(),
    files = readdirSync(outDir)
      .filter((f) => f.endsWith(".tex"))
      .sort();
  assert.deepEqual(
    files,
    questions.map((q) => meta[q.id].uuid + ".tex").sort(),
    "un fichier par question, sans reste",
  );
  for (const q of questions)
    assert.equal(
      readFileSync(join(outDir, meta[q.id].uuid + ".tex"), "utf8"),
      qcmTex(q),
      `${q.id} : relancer node tools/exporter-qcm.js`,
    );
});

test("Chaque exercice porte un identifiant unique, égal au nom de son fichier", () => {
  const ids = [];
  for (const [d, files] of [
    [dir, readdirSync(dir)],
    [outDir, readdirSync(outDir)],
  ])
    for (const f of files) {
      const uuid = readFileSync(join(d, f), "utf8").match(/\\uuid\{(\w+)\}/)[1];
      assert.equal(uuid + ".tex", f);
      ids.push(uuid);
    }
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(ids.length, 21);
});
