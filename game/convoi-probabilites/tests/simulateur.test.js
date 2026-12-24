import test from "node:test";
import assert from "node:assert/strict";
import refs from "../exercices/references.json" with { type: "json" };
import mission, { parametres, tirages } from "../engine/missions/simulateur.js";
import { play } from "../engine/game.js";

const etape = Object.fromEntries(mission.etapes.map((e) => [e.id, e]));
const n = 20000;
// Plus grand écart entre la répartition simulée et la loi voulue.
const ecart = (valeurs, F) =>
  Math.max(...Array.from({ length: 101 }, (_, k) => k / 5 - 0.1).map((t) => Math.abs(valeurs.filter((x) => x <= t).length / n - F(t))));
const lois = {
  "simulateur-attente": (t) => (t < 0 ? 0 : 1 - 0.6 * Math.exp(-t / 10)),
  "simulateur-impact": (x) => (x < 0 ? 0 : (2 / Math.PI) * Math.atan(x)),
  "simulateur-rayon": (r) => Math.min(1, Math.max(0, r)) ** 2,
};
for (const [id, F] of Object.entries(lois))
  test(id + " · seule la bonne formule a la bonne loi", () => {
    for (const [k, p] of etape[id].propositions.entries()) {
      const v = tirages(p.tirage, n, id).map((x) => (Array.isArray(x) ? Math.hypot(...x) : x));
      const e = ecart(v, F);
      assert(k ? e > 0.1 : e < 0.015, p.texte + " " + e);
    }
  });
test("La cible est uniforme : une moitié de chaque côté, un quart au centre", () => {
  assert.deepEqual(refs.simulateur.data, parametres);
  const p = tirages(etape["simulateur-rayon"].propositions[0].tirage, n, "cible");
  assert(p.every(([x, y]) => y >= 0 && Math.hypot(x, y) <= 1));
  assert(Math.abs(p.filter(([x]) => x > 0).length / n - 0.5) < 0.012);
  // Bande basse y ≤ 1/2 : aire (√3/4 + π/6) sur π/2.
  assert(Math.abs(p.filter(([, y]) => y <= 0.5).length / n - (Math.sqrt(3) / 4 + Math.PI / 6) / (Math.PI / 2)) < 0.012);
});
test("Aperçu · la formule essayée, puis la bonne une fois l’étape finie", () => {
  let { state, response: v } = play(null, { action: "solo" });
  const token = v.token;
  const dossier = () => v.missions.find((m) => m.id === "simulateur");
  const repondre = (texte) => {
    const c = dossier().courante;
    ({ state, response: v } = play(state, { action: "answer", token, i: c.id, essai: c.essai, x: c.options.indexOf(texte) }));
  };
  const [bonne, negative, tardive] = etape["simulateur-attente"].propositions;
  assert.equal(dossier().courante.retour, undefined);
  repondre(negative.texte);
  assert(dossier().courante.retour.apercu.valeurs[0] < 0);
  assert(!JSON.stringify(v).includes('"temoin"'), "la bonne formule reste cachée");
  repondre(tardive.texte);
  const finie = dossier().finies[0];
  assert.equal(finie.points, 0);
  assert.equal(finie.solution, bonne.texte);
  assert(!finie.rate.valeurs.some((x) => x > 0 && x < 5));
  assert(finie.temoin.valeurs.some((x) => x > 0 && x < 5));
});
test("Rapport d’aires · erreurs reconnues", () => {
  const e = etape["simulateur-proche"];
  assert(e.corriger({}, 0.25));
  assert.match(e.commenter({}, 0.5), /aires/);
  assert.match(e.commenter({}, 0.39), /diviser/);
});
