import test from "node:test";
import assert from "node:assert/strict";
import { random } from "../../commun/engine/index.js";
import { decisions, mesurePics, rejouer } from "../engine/nuit.js";
import { bruit } from "../engine/missions/appareil.js";
import missions from "../engine/missions/index.js";

const parfaites = (autres = {}, data = { pics: false }) =>
  Object.fromEntries(decisions.map(({ e }) => {
    const x = autres[e.id] ?? (e.gain ? (e.attendu ?? 0) : e.attendu);
    return [e.id, { data, essais: [{ x, juste: e.gain ? e.gain(data, x) > 0 : e.corriger(data, x) }] }];
  }));
const ligne = (n, titre) => n.lignes.find((l) => l.titre === titre);

test("Les bonnes décisions tiennent les risques promis", () => {
  const promis = { marge: 0.05, "faisceau-longueur": 0.1, "demi-decision": 0, "depart-annonce": 0.05, "pont-nombre": 0.05, "materiel-decision": 0.05 };
  for (const { e, risque } of decisions)
    if (!e.gain) assert(risque(e.attendu, e, {}) <= promis[e.id] + 1e-4, e.id);
  const n = rejouer(parfaites(), "a");
  assert(n.reference > 740 && n.reference < 800, String(n.reference));
  assert(Math.abs(n.sans - n.reference) < 60, n.sans + " " + n.reference);
  assert(n.lignes.every((l) => l.bon && !l.ramenee));
});
test("Une décision trop courte coûte des nuits, une trop prudente n’en gagne pas", () => {
  const bonne = rejouer(parfaites(), "a");
  const courte = rejouer(parfaites({ marge: 5 }), "a");
  assert.equal(ligne(courte, "Le barrage").avis, "Insuffisant");
  assert(ligne(courte, "Le barrage").nuits > 300 && courte.sans < bonne.sans - 150);
  const enorme = rejouer(parfaites({ marge: 500, "materiel-decision": 200, "faisceau-longueur": 1000 }), "a");
  assert.equal(enorme.sans, bonne.sans);
  assert.match(ligne(enorme, "L’état du matériel").ramenee, /55/);
  assert.equal(enorme.lignes.filter((l) => !l.bon).length, 3);
});
test("Pari · le risque des pics rares suit la simulation des mesures", () => {
  const r = random("pics"), n = 6000;
  let hors = 0;
  for (let s = 0; s < n; s++) {
    let t = 0;
    for (let i = 0; i < 64; i++) t += bruit(r, true);
    if (Math.abs(t / 64) >= 0.5) hors++;
  }
  assert(Math.abs(hors / n - mesurePics(64)) < 0.015, hors / n + " " + mesurePics(64));
  const perdu = rejouer(parfaites({ "appareil-choix": 1 }, { pics: true }), "b");
  assert.equal(ligne(perdu, "L’appareil de remplacement").avis, "Pari perdu");
});
test("Une saisie absurde ne casse pas la nuit", () => {
  const n = rejouer(parfaites({ marge: 0, "pont-nombre": 0.8, "materiel-decision": 0, "demi-decision": 0 }), "c");
  assert(n.sans < 60 && n.lignes.every((l) => l.nuits >= 0 && l.nuits <= n.total));
});
test("Chaque mission laisse une trace sur la carte si elle est mal jugée", () => {
  for (const m of missions) assert(m.trace && !/[.$]/.test(m.trace), m.id);
});
