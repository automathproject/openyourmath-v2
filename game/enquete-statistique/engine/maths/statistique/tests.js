// Tests statistiques usuels, sans référence au jeu.
import { chiP } from "../../../../commun/engine/maths/distributions.js";

export const sum = (a) => a.reduce((s, v) => s + v, 0);
export const mean = (a) => sum(a) / a.length;

// Khi deux d'indépendance sur un tableau à r lignes et deux colonnes.
export function independent(rows) {
  const totals = rows.map(sum),
    n = sum(totals),
    p = sum(rows.map((r) => r[0])) / n;
  const expected = totals.map((v) => [p * v, (1 - p) * v]);
  const x = sum(
    rows.map((r, i) =>
      sum(r.map((v, j) => (v - expected[i][j]) ** 2 / expected[i][j])),
    ),
  );
  return {
    x,
    df: rows.length - 1,
    p: chiP(x, rows.length - 1),
    min: Math.min(...expected.flat()),
  };
}

// Khi deux d'adéquation à des effectifs attendus fixés à l'avance.
// peak désigne la classe dont la contribution est la plus forte.
export function goodnessOfFit(counts, expected) {
  const terms = counts.map((n, k) => (n - expected[k]) ** 2 / expected[k]),
    x = sum(terms),
    df = counts.length - 1;
  return { x, df, p: chiP(x, df), peak: terms.indexOf(Math.max(...terms)) };
}

// Statistique de Student pour comparer une moyenne à une valeur de référence.
export function oneSampleT(sample, mu0) {
  const n = sample.length,
    m = mean(sample),
    se = Math.sqrt(sum(sample.map((x) => (x - m) ** 2)) / (n - 1) / n);
  return { m, se, t: (m - mu0) / se };
}
