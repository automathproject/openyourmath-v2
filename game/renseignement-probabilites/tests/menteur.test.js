import test from "node:test";
import assert from "node:assert/strict";
import refs from "../exercices/references.json" with { type: "json" };
import { random } from "../../commun/engine/index.js";
import { quantile } from "../engine/missions/faisceau.js";
import mission, { parametres, plafonnee, simuler, unLoin } from "../engine/missions/menteur.js";

const etape = Object.fromEntries(mission.etapes.map((e) => [e.id, e]));

test("Espérance plafonnée · formule, intégrale et simulation concordent", () => {
  assert.deepEqual(refs.menteur.data, parametres);
  // E(min(X, a)) est l’intégrale de la moyenne des quantiles plafonnés.
  for (const a of [1, 10, 100]) {
    const n = 400000;
    let s = 0;
    for (let k = 0; k < n; k++) s += Math.min(quantile((k + 0.5) / n), a);
    assert(Math.abs(s / n - plafonnee(a)) < 1e-3, a);
  }
  assert(Math.abs(plafonnee(10) - 2.1035) < 1e-3);
  assert(plafonnee(1000) > plafonnee(100) && plafonnee(100) > plafonnee(10));
});
test("Au moins un éclair lointain sur cent", () => {
  const r = random("loin");
  let c = 0;
  for (let s = 0; s < 20000; s++) {
    let vu = false;
    for (let k = 0; k < 100; k++) if (quantile(r()) > 100) vu = true;
    c += vu;
  }
  assert(Math.abs(c / 20000 - unLoin) < 0.015);
  assert(Math.abs(unLoin - 0.472) < 1e-3);
});
test("Réponses · arrondis acceptés, erreurs reconnues", () => {
  const p = etape["menteur-plafond"], s = etape["menteur-saut"];
  for (const x of [2.1, 2.1035, 2.11]) assert(p.corriger({}, x));
  for (const x of [1.47, 0.63, 2.94, 3.57, 2.2, 10]) assert(!p.corriger({}, x));
  assert.match(p.commenter({}, 1.47), /ne disparaissent pas/);
  assert.match(p.commenter({}, 0.63), /tombés avant/);
  assert.match(p.commenter({}, 2.94), /Deux points/);
  assert.match(p.commenter({}, 3.57), /sans facteur/);
  assert.match(p.commenter({}, 5), /Séparez deux cas/);
  assert(s.corriger({}, 0.47) && !s.corriger({}, 0.53) && !s.corriger({}, 0.64));
  assert.match(s.commenter({}, 0.64), /additionné/);
  assert.match(s.commenter({}, 0.0064), /un seul éclair/);
  assert.match(s.commenter({}, 0.53), /aucun éclair/);
});
test("La moyenne dérive, le capteur témoin et la médiane se stabilisent", () => {
  const finales = (n) =>
    Array.from({ length: 200 }, (_, k) => simuler("derive" + k, n).moyennes.at(-1)[1]).sort((a, b) => a - b)[100];
  const [a, b, c] = [100, 1000, 10000].map(finales);
  assert(a > 3 && b > a + 0.8 && c > b + 0.8, [a, b, c].join(" "));
  const s = simuler("stable");
  assert.equal(s.moyennes[0][0], 1);
  assert.equal(s.moyennes.at(-1)[0], s.n);
  assert(Math.abs(s.temoin.at(-1)[1] - 1) < 0.1 && Math.abs(s.mediane - 1) < 0.15);
});
