import test from "node:test";
import assert from "node:assert/strict";
import refs from "../exercices/references.json" with { type: "json" };
import { random } from "../../commun/engine/index.js";
import { play } from "../engine/game.js";
import mission, { bruit, ecartType, parametres, pic, points, simuler } from "../engine/missions/appareil.js";

const etape = Object.fromEntries(mission.etapes.map((e) => [e.id, e]));

test("Les deux bruits sont centrés, d’écart type 2 m", () => {
  assert.deepEqual(refs.appareil.data, parametres);
  assert(Math.abs(pic - 43.3) < 0.1);
  for (const pics of [false, true]) {
    const r = random("bruit" + pics);
    const v = Array.from({ length: 400000 }, () => bruit(r, pics));
    assert(Math.abs(v.reduce((a, b) => a + b, 0) / v.length) < 0.02);
    assert(Math.abs(ecartType(v) - 2) < 0.1, String(ecartType(v)));
  }
});
test("Risque à 64 mesures : tenu avec un bruit normal, pas avec des pics", () => {
  const s = simuler("controle", 60000);
  assert(Math.abs(s.regulier.risque - 0.0455) < 0.004);
  assert(Math.abs(s.rares.risque - 0.112) < 0.006);
  assert.equal(s.rares.classes.reduce((a, b) => a + b, 0), 60000);
});
test("64 mesures · variantes justes acceptées, erreurs reconnues", () => {
  const e = etape["appareil-nombre"];
  for (const x of [62, 64, 65]) assert(e.corriger({}, x));
  for (const x of [16, 32, 63, 61, 66, 320]) assert(!e.corriger({}, x));
  assert.match(e.commenter({}, 40), /Trop peu/);
  assert.match(e.commenter({}, 100), /en trop/);
});
test("Lire les essais rapporte plus que la prudence, parier à l’aveugle moins", () => {
  const e = etape["appareil-choix"];
  let lecteur = 0, aveugle = 0, pics = 0;
  const n = 20000;
  for (let k = 0; k < n; k++) {
    const data = e.tirer(random("joueur" + k));
    const s = ecartType(data.mesures);
    pics += data.pics;
    lecteur += e.gain(data, s > 1 && s < 4 ? 1 : 0);
    aveugle += e.gain(data, 1);
  }
  assert(Math.abs(pics / n - 0.5) < 0.02);
  assert(lecteur / n > 2 * points.sur, String(lecteur / n));
  assert(aveugle / n < points.sur, String(aveugle / n));
});
test("Le pari · un seul essai, capteur caché, score négatif conservé", () => {
  const vus = new Set();
  for (let k = 0; vus.size < 2 && k < 60; k++) {
    const { state } = play(null, { action: "solo" });
    const p = state.players[0];
    p.etapes = Object.fromEntries(["appareil-loi", "appareil-nombre"].map((id) => [id, { data: etape[id].tirer(random("x")), essais: [{ x: 0, juste: false }], fin: { at: 1, delta: 0 } }]));
    const { pics } = etape["appareil-choix"].tirer(random(p.graine + "/appareil-choix"));
    if (vus.has(pics)) continue;
    vus.add(pics);
    const lire = (v) => v.missions.find((m) => m.id === "appareil");
    const v = play(state, { action: "state", token: p.token }).response;
    const c = lire(v).courante;
    assert.equal(c.essais, 1);
    assert.match(c.contexte, /Dix mesures d’essai/);
    assert(!/pics|4\{,\}6|11\$/.test(JSON.stringify(c)));
    const w = play(state, { action: "answer", token: p.token, i: c.id, essai: 1, x: 1 }).response;
    assert.equal(w.me.score, pics ? -26 : 34);
    const finie = lire(w).finies.at(-1);
    assert(finie.pari && finie.contexte === c.contexte);
    assert.match(finie.explication, pics ? /n’est pas tenue/ : /est tenue/);
    assert.equal(lire(w).courante.id, "appareil-portee");
    assert.throws(() => play(state, { action: "answer", token: p.token, i: c.id, essai: 2, x: 0 }), /fermée/);
  }
  assert.equal(vus.size, 2);
});
