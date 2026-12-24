// Les mille nuits : liste du serveur, déroulé de la scène et phrases du volet.
import test from "node:test";
import assert from "node:assert/strict";
import { decisions, rejouer } from "../engine/nuit.js";
import { calendrier, compter, DUREE } from "../public/scene/nuits.js";
import { direBilan, direNuit } from "../public/nuits.js";

// change : premières décisions différentes de la bonne.
const partie = (change = {}, seules = decisions) =>
  Object.fromEntries(seules.map(({ e }) => {
    const x = change[e.id] ?? (e.gain ? (e.attendu ?? 0) : e.attendu);
    return [e.id, { data: { pics: true }, essais: [{ x, juste: e.gain ? true : x === e.attendu }] }];
  }));

test("la liste des nuits redonne exactement les comptes du récit", () => {
  for (const change of [{}, { marge: 3 }]) {
    const n = rejouer(partie(change), "liste");
    assert.equal(n.journal.length, n.total);
    const { sans, parLieu } = compter(n.journal, n.total, n.lignes.length);
    assert.equal(sans, n.sans);
    assert.deepEqual(parLieu, n.lignes.map((l) => l.nuits));
    assert.deepEqual(n.lignes.map((l) => l.numero), decisions.map((d) => d.mission.numero));
  }
});

test("le déroulé avance sans retour en arrière et finit sur toutes les nuits", () => {
  let avant = 0;
  const suivies = new Set();
  for (let t = 0; t < DUREE; t += 0.05) {
    const e = calendrier(t, 1000);
    assert(e.vues >= avant && e.vues <= 1000);
    assert(e.u === undefined || (e.u >= 0 && e.u <= 1));
    // Une nuit n’est comptée qu’une fois le convoi arrivé.
    if (e.nuit !== undefined) {
      suivies.add(e.nuit);
      assert.equal(e.vues, e.u === 1 ? e.nuit + 1 : e.nuit);
    }
    avant = e.vues;
  }
  assert.deepEqual([...suivies], [0, 1, 2]);
  assert.deepEqual(calendrier(DUREE, 1000), { vues: 1000, fini: true });
  assert(DUREE < 30);
});

test("le volet dit vrai, avec sept décisions, une seule ou aucun incident", () => {
  const n = rejouer(partie(), "phrases"), touchees = n.total - n.sans;
  const incidents = n.lignes.reduce((s, l) => s + l.nuits, 0);
  assert(incidents > touchees && touchees > Math.max(...n.lignes.map((l) => l.nuits)));
  assert(direBilan(n).includes(`${touchees} nuits en ont au moins un`) && direBilan(n).includes(`Le total des colonnes, ${incidents},`));
  const seule = rejouer(partie({}, decisions.slice(0, 1)), "phrases");
  assert.match(direBilan(seule), /Une seule décision/);
  const lignes = [{ incident: "Retard" }, { incident: "Caisses manquantes" }];
  assert.equal(direBilan({ lignes, journal: [0, 0], total: 2 }), "Aucun incident en 2 nuits.");
  assert.doesNotMatch(direBilan({ lignes, journal: [1, 2], total: 2 }), /plusieurs incidents/);
  assert.equal(direNuit({ lignes, journal: [3, 0] }, 0), "Nuit 1 : retard et caisses manquantes.");
  assert.match(direNuit({ lignes, journal: [0] }, 0), /aucun incident\. Une seule nuit/);
});
