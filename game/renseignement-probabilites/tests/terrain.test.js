// Ce que disent les réactions des lieux doit rester vrai quelle que soit la partie.
import test from "node:test";
import assert from "node:assert/strict";
import missions from "../engine/missions/index.js";
import { terrain } from "../public/terrain.js";

const bilan = (id, graine) => missions.find((m) => m.id === id).simuler(graine);
const GRAINES = Array.from({ length: 40 }, (_, k) => "terrain-" + k);
const moyenne = (l) => l.reduce((s, x) => s + x, 0) / l.length;

test("chaque mission a son texte, sans valeur manquante", () => {
  assert.deepEqual(Object.keys(terrain).sort(), missions.map((m) => m.id).sort());
  for (const m of missions) {
    const t = terrain[m.id](m.simuler("texte"));
    assert(t.length > 80 && t.length < 480, m.id + " : " + t.length);
    assert(!/NaN|undefined|Infinity/.test(t), t);
  }
});

test("balises : l’heure de la première alerte ne dit pas qui l’a donnée", () => {
  const nuits = GRAINES.flatMap((g) => bilan("balises", g).nuits);
  for (const [de, a] of [[0, 3], [3, 6], [6, 12], [12, 99]]) {
    const l = nuits.filter((n) => Math.min(...n) >= de && Math.min(...n) < a);
    const p = l.filter(([x, y]) => x < y).length / l.length;
    assert(Math.abs(p - 0.6) < 4 * Math.sqrt(0.24 / l.length), `${de}-${a} : ${p}`);
  }
  const b = bilan("balises", "x");
  assert.equal(b.nuits.length, b.premieres.length);
  assert.equal(b.nuits.filter(([x, y]) => x < y).length, b.deA);
});

test("faisceau : la moitié des angles touche la route à moins de 1 km", () => {
  const impacts = Array.from({ length: 18 }, (_, k) => Math.tan(((5 * k + 2.5) * Math.PI) / 180));
  assert.equal(impacts.filter((x) => x < 1).length, 9);
});

test("cible : à X proche de 0,8, les grandes valeurs de Y disparaissent", () => {
  for (const g of GRAINES.slice(0, 10)) {
    const { demi, releve } = bilan("cible", g), choisis = demi.filter(([x]) => Math.abs(x - releve) < 0.1);
    assert(choisis.length > 10);
    assert(Math.max(...choisis.map(([, y]) => y)) < 0.72);
    assert(Math.max(...demi.map(([, y]) => y)) > 0.9);
  }
});

test("simulateur : un quart des points à moins de 500 m, la moitié avec la formule du sergent", () => {
  const part = (cle) => moyenne(GRAINES.map((g) => moyenne(bilan("simulateur", g)[cle].map((p) => Number(Math.hypot(...p) <= 0.5)))));
  assert(Math.abs(part("juste") - 0.25) < 0.015);
  assert(Math.abs(part("sergent") - 0.5) < 0.015);
});

test("pont : une case touchée par étage, à chaque étage", () => {
  for (let n = 1; n <= 10; n++) assert.equal(Array.from({ length: n }, (_, j) => j).filter((j) => Math.floor(0.37 * n) === j).length, 1);
});

test("appareil et matériel : les murs séparent ce que dit le texte", () => {
  const { regulier, rares, series } = bilan("appareil", "x");
  for (const { classes, risque } of [regulier, rares]) {
    const dehors = classes.reduce((s, n, k) => s + (k < 5 || k >= 15 ? n : 0), 0);
    assert(Math.abs(dehors / series - risque) < 0.01);
  }
  assert(rares.risque > 0.05);
  const m = bilan("materiel", "x"), reste = m.caisses.reduce((s, p, i) => s + (i + m.debut > m.stock ? p : 0), 0);
  assert(reste <= 0.05 && reste + m.caisses[m.stock - m.debut] > 0.05);
});

test("croissant : la proportion finit entre les deux barres", () => {
  for (const g of GRAINES.slice(0, 12)) {
    const { releves, aire } = bilan("croissant", g);
    assert(Math.abs(releves.at(-1)[1] - aire) < 0.01, g);
  }
});
