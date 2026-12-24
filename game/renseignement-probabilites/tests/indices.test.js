import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import missions from "../engine/missions/index.js";
import debats from "../engine/debats.js";
import { indices } from "../engine/indices.js";
import { regleBonus } from "../engine/classe.js";
import { play } from "../engine/game.js";

const voir = (v, id) => v.missions.find((m) => m.id === id);
const bonne = (e, c) => (e.gain ? (e.attendu ?? 0) : (e.attendu ?? c.options.indexOf(e.propositions[0].texte)));
const min = 60000;
function solo() {
  const { state: s, response: v } = play(undefined, { action: "solo" }, 0);
  return { v, agir: (q, now = min) => play(s, { token: v.token, ...q }, now).response };
}

test("Chaque étape a sa piste et sa méthode, chaque désaccord sa piste", () => {
  const etapes = missions.flatMap((m) => m.etapes);
  assert.deepEqual(Object.keys(indices).sort(), [...etapes, ...debats].map((e) => e.id).sort());
  for (const e of etapes) assert.equal(indices[e.id].length, e.gain && e.attendu === undefined ? 1 : 2, e.id);
  for (const d of debats) assert.equal(indices[d.id].length, 1, d.id);
});

test("Le document de conception et le jeu ont les mêmes textes", () => {
  const texte = readFileSync(new URL("../conception/indices.md", import.meta.url), "utf8").split("## Indices visuels")[0];
  for (const [, id, reste] of texte.matchAll(/^\|(?: \d)? `([\w-]+)` \|(.*)\|$/gm)) {
    const ecrits = reste.split(" | ").map((x) => x.trim().replace(/\*([^*$|]+)\*/g, "$1"));
    assert.deepEqual(indices[id], ecrits.slice(0, indices[id].length), id);
  }
});

test("Un indice ne sort du serveur que s’il est demandé, dans l’ordre", () => {
  const { v, agir } = solo(), id = "min-quantite";
  const cite = (v, k) => JSON.stringify(v).includes(JSON.stringify(indices[id][k]).slice(1, -1));
  assert.equal(cite(v, 0) || cite(v, 1), false);
  assert.deepEqual(voir(v, "balises").courante.radio, { recus: [], suite: { niveau: 1, qui: "Le sergent", cout: false } });
  assert.throws(() => agir({ action: "appel", i: id, niveau: 2 }), /déjà passé/);
  let r = agir({ action: "appel", i: id, niveau: 1 });
  assert.equal(cite(r, 0) && !cite(r, 1), true);
  assert.deepEqual(voir(r, "balises").courante.radio.suite, { niveau: 2, qui: "L’adjudante", cout: true });
  assert.throws(() => agir({ action: "appel", i: id, niveau: 1 }), /déjà passé/);
  r = agir({ action: "appel", i: id, niveau: 2 });
  assert.equal(voir(r, "balises").courante.radio.recus.length, 2);
  assert.equal(voir(r, "balises").courante.radio.suite, undefined);
  assert.throws(() => agir({ action: "appel", i: id, niveau: 3 }), /déjà passé/);
  assert.throws(() => agir({ action: "appel", i: "min-loi", niveau: 1 }), /fermée/);
  // Appeler ne consomme pas d’essai et ne change pas les points.
  assert.equal(voir(r, "balises").courante.essai, 1);
  r = agir({ action: "answer", i: id, essai: 1, x: bonne(missions[0].etapes[0], voir(r, "balises").courante) });
  assert.equal(r.me.score, missions[0].etapes[0].points);
});

test("Qui parle dans une étape n’y donne pas d’indice, qu’il ait raison ou tort", () => {
  for (const m of missions) {
    const { v: debut, agir } = solo();
    let v = debut;
    for (const e of m.etapes) {
      for (const niveau of indices[e.id].keys()) v = agir({ action: "appel", i: e.id, niveau: niveau + 1 });
      const c = voir(v, m.id).courante, parle = m.repliques[e.id]?.qui;
      assert.deepEqual(c.radio.recus.map((r) => r.qui), ["Le sergent", "L’adjudante"].slice(0, indices[e.id].length).map((q) => (q === parle ? "Le central radio" : q)), e.id);
      v = agir({ action: "answer", i: e.id, essai: 1, x: bonne(e, c) });
    }
  }
});

test("La méthode coûte le bonus de rapidité, pas la piste", () => {
  const m = missions.find((m) => m.id === "barrage");
  for (const [niveaux, bonus] of [[0, 8], [1, 8], [2, undefined]]) {
    const { v: debut, agir } = solo();
    let v = debut;
    agir({ action: "chrono", i: m.id }, 0);
    for (const e of m.etapes) {
      for (let n = 1; n <= niveaux; n++) v = agir({ action: "appel", i: e.id, niveau: n });
      if (niveaux === 2) assert.equal(voir(v, m.id).courante.radio.suite, undefined);
      v = agir({ action: "answer", i: e.id, essai: 1, x: bonne(e, voir(v, m.id).courante) });
    }
    assert.equal(voir(v, m.id).bonus, bonus);
    assert.equal(voir(v, m.id).score, voir(v, m.id).maximum);
    // Le désaccord : une seule piste, d’une voix neutre.
    const d = debats.find((d) => d.mission === m.id);
    v = agir({ action: "appel", i: d.id, niveau: 1 });
    assert.deepEqual(voir(v, m.id).bilan.desaccord.courante.radio, { recus: [{ qui: "Le central radio", texte: indices[d.id][0] }] });
  }
  assert(regleBonus(m).points === 8);
});

test("L’enseignant voit combien d’élèves ont appelé, sans que les autres le sachent", () => {
  const { state: s, response: prof } = play(undefined, { action: "create" }, 0);
  const agir = (cle, q) => play(s, { ...cle, ...q }, min).response, maitre = { token: prof.token };
  agir(maitre, { action: "mission", i: "barrage", ouvrir: true });
  const [lou, sam] = ["Lou", "Sam"].map((name) => ({ token: agir({}, { action: "join", code: prof.code, name }).token }));
  agir(lou, { action: "appel", i: "immediat", niveau: 1 });
  agir(lou, { action: "appel", i: "immediat", niveau: 2 });
  agir(sam, { action: "appel", i: "immediat", niveau: 1 });
  assert.throws(() => agir(sam, { action: "appel", i: "min-quantite", niveau: 1 }), /fermée/);
  const vue = agir(maitre, { action: "state" });
  const q = voir(vue, "barrage").questions[0];
  assert.deepEqual([q.pistes, q.methodes], [2, 1]);
  assert.equal(vue.players.find((p) => p.name === "Lou").suivi.barrage.appels, 2);
  assert(!JSON.stringify(agir(sam, { action: "state" })).includes("appels"));
});
