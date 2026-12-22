import test from "node:test";
import assert from "node:assert/strict";
import refs from "../exercices/references.json" with { type: "json" };
import mission, { dernier, moyenneMin, parametres, premier, simuler } from "../engine/missions/balises.js";

const etape = Object.fromEntries(mission.etapes.map((e) => [e.id, e]));
const e = Math.exp;
const proche = (a, b, tol) => assert(Math.abs(a - b) <= tol, `${a} et ${b}`);
function integrer(f, fin = 600, n = 60000) {
  let s = 0;
  for (let k = 0; k < n; k++) s += f(((k + 0.5) * fin) / n);
  return (s * fin) / n;
}

test("Le minimum et le maximum suivent les lois annoncées", () => {
  assert.deepEqual(refs.balises.data, parametres);
  proche(moyenneMin, 6, 1e-12);
  const n = 200000, { premieres, dernieres, deA } = simuler("controle", n);
  const F = (x, t) => x.filter((v) => v <= t).length / n;
  for (const t of [2, 6, 12, 25, 40]) {
    proche(F(premieres, t), premier(t), 0.005);
    proche(F(dernieres, t), dernier(t), 0.005);
  }
  proche(deA / n, etape.identification.attendu, 0.005);
  proche(integrer((t) => 0.1 * e(-t / 10) * e(-t / 15)), 0.6, 1e-5);
});

// Même ordre que les propositions : la bonne, puis les cinq erreurs.
const densites = [
  (t) => (e(-t / 10) / 10) * (1 - e(-t / 15)) + (e(-t / 15) / 15) * (1 - e(-t / 10)),
  (t) => ((e(-t / 10) / 10) * e(-t / 15)) / 15,
  (t) => e(-t / 10) / 10 + e(-t / 15) / 15,
  (t) => t + 10 * e(-t / 10) + 15 * e(-t / 15) - 6 * e(-t / 6),
  (t) => e(-t / 10) * (1 - e(-t / 15)) + e(-t / 15) * (1 - e(-t / 10)),
  (t) => e(-t / 6) / 6,
];
test("La densité dérive la fonction de répartition et son intégrale vaut 1", () => {
  assert.equal(etape["max-densite"].propositions.length, densites.length);
  const derivee = (F, t) => (F(t + 1e-4) - F(t - 1e-4)) / 2e-4;
  for (const t of [1, 5, 20, 50]) {
    proche(derivee(dernier, t), densites[0](t), 1e-6);
    // L’erreur « intégration » est bien une primitive de la fonction de répartition.
    proche(derivee(densites[3], t), dernier(t), 1e-6);
  }
  // Intégrales citées dans les commentaires.
  for (const [k, valeur] of [[0, 1], [1, 0.04], [2, 2], [4, 13], [5, 1]])
    proche(integrer(densites[k]), valeur, 1e-3);
  assert(integrer(densites[3]) > 1000);
});
