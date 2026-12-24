import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { meta, outDir, qcmTex } from "../tools/exporter-qcm.js";
import { random } from "../../commun/engine/index.js";
import debats from "../engine/debats.js";
import missions from "../engine/missions/index.js";
import { phi } from "../engine/missions/depart.js";
import { tirages } from "../engine/missions/simulateur.js";
import { play } from "../engine/game.js";

const N = 200000;
const moyenne = (v) => v.reduce((a, b) => a + b, 0) / v.length;
const variance = (v) => moyenne(v.map((x) => x * x)) - moyenne(v) ** 2;
const proche = (a, b, e) => assert(Math.abs(a - b) < e, a + " au lieu de " + b);
const r = random("debats");
const expo = (m) => -m * Math.log(1 - r());
const normale = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const liste = (f, n = N) => Array.from({ length: n }, f);

test("Aucune voix n’a raison plus souvent qu’une autre", () => {
  const compte = {};
  for (const d of debats) {
    assert(missions.some((m) => m.id === d.mission));
    assert.equal(d.avis.length, 3);
    assert(d.propositions.slice(1).every((p) => p.erreur) && !d.propositions[0].erreur, d.id);
    // Un commentaire ne désigne jamais celui qui a raison.
    assert(!d.propositions.some((p) => /sergent|adjudante|lieutenant/i.test(p.erreur ?? "")), d.id);
    compte[d.solution] = (compte[d.solution] ?? 0) + 1;
  }
  assert.deepEqual(Object.values(compte), [2, 2, 2, 2]);
  assert.equal(new Set(debats.map((d) => d.mission)).size, debats.length);
});
test("Balise et barrage · moyennes conditionnelles de 10 minutes", () => {
  proche(moyenne(liste(() => expo(10)).filter((x) => x > 20)) - 20, 10, 0.3);
  proche(moyenne(liste(() => (r() < 0.4 ? 0 : expo(10))).filter((x) => x > 0)), 10, 0.15);
});
test("Demi-disque · les variances s’ajoutent malgré la dépendance", () => {
  const p = tirages((u, v) => [Math.sqrt(u) * Math.cos(Math.PI * v), Math.sqrt(u) * Math.sin(Math.PI * v)], N, "disque");
  proche(variance(p.map(([x, y]) => x + y)), variance(p.map(([x]) => x)) + variance(p.map(([, y]) => y)), 0.004);
});
test("Pluie · écart type entre 5 et 7 pour une covariance positive", () => {
  for (const c of [0.3, 0.9]) {
    const s = Math.sqrt(variance(liste(() => {
      const z = normale();
      return 3 * z + 4 * (c * z + Math.sqrt(1 - c * c) * normale());
    })));
    proche(s, Math.sqrt(25 + 24 * c), 0.05);
    assert(s > 5 && s < 7);
  }
});
test("Borne de 16 % · 1,2 % pour un bruit normal, près de 15 % pour des pics", () => {
  proche(2 * (1 - phi(0.5 / 0.2)), 0.012, 0.001);
  const p = 4 / 50 ** 2; // pics de ±50 m : variance 4
  const erreurs = liste(() => {
    let s = 0;
    for (let i = 0; i < 100; i++) if (r() < p) s += r() < 0.5 ? 50 : -50;
    return Math.abs(s / 100) >= 0.5;
  }, 20000);
  const risque = moyenne(erreurs.map(Number));
  assert(risque > 0.13 && risque <= 0.16, String(risque));
});
test("Médiane des impacts · elle se rapproche de d", () => {
  const v = liste(() => 3 * Math.tan((Math.PI / 2) * r())).sort((a, b) => a - b);
  proche(v[N / 2], 3, 0.05);
});
test("Moyennes de 100 attentes · proches d’une cloche centrée en 6", () => {
  const m = liste(() => moyenne(liste(() => (r() < 0.4 ? 0 : expo(10)), 100)), 4000);
  // V(T) = 0,6 × 200 − 36 = 84, donc un écart type de √0,84.
  proche(moyenne(m), 6, 0.06);
  proche(moyenne(m.map((x) => Number(Math.abs(x - 6) < Math.sqrt(0.84)))), 0.683, 0.03);
});
test("Volume · 18 000 points suffisent en dimension 3", () => {
  const rates = liste(() => {
    let k = 0;
    for (let i = 0; i < 18000; i++) if (r() < 0.5 && r() < 0.5 && r() < 0.4) k++;
    return Math.abs(k / 18000 - 0.1) >= 0.01;
  }, 100).filter(Boolean);
  assert(rates.length <= 5);
});
test("Moteur · fermé avant la fin de la mission, puis deux essais et des points à part", () => {
  let { state, response: v } = play(null, { action: "solo" });
  const token = v.token;
  const agir = (i, essai, x) => ({ state, response: v } = play(state, { action: "answer", token, i, essai, x }));
  const m = missions.find((x) => x.id === "balises");
  const d = debats.find((x) => x.mission === "balises");
  const voir = () => v.missions.find((x) => x.id === "balises");
  assert.throws(() => agir(d.id, 1, 2), /fermée/);
  for (const e of m.etapes) {
    assert(!JSON.stringify(v).includes(d.titre), "désaccord annoncé trop tôt");
    const c = voir().courante;
    agir(e.id, 1, e.attendu ?? c.options.indexOf(e.propositions[0].texte));
  }
  const c = voir().bilan.desaccord.courante;
  assert.deepEqual(c.options, ["Le sergent", "L’adjudante", "Le lieutenant", "Aucun des trois"]);
  assert(!JSON.stringify(v).includes("sans mémoire"), "explication révélée");
  assert.equal(v.me.score, 80);
  agir(d.id, 1, 0);
  assert.match(voir().bilan.desaccord.courante.retour.texte, /rattraper un retard/);
  agir(d.id, 2, 2);
  assert.equal(voir().bilan.desaccord.finie.points, 5);
  assert.equal(voir().score, 80, "le score de la mission ne bouge pas");
  assert.equal(v.me.score, 85);
  assert.throws(() => agir(d.id, 1, 1), /fermée/);
});
test("Les qcm TeX sont à jour avec les désaccords du jeu", () => {
  assert.deepEqual(readdirSync(outDir).sort(), debats.map((d) => meta[d.id].uuid + ".tex").sort());
  for (const d of debats)
    assert.equal(readFileSync(join(outDir, meta[d.id].uuid + ".tex"), "utf8"), qcmTex(d), d.id + " : relancer node tools/exporter-qcm.js");
});
