import test from "node:test";
import assert from "node:assert/strict";
import missions from "../engine/missions/index.js";
import debats from "../engine/debats.js";
import { cours } from "../engine/classe.js";
import { play } from "../engine/game.js";
import { executeSession } from "../../commun/engine/index.js";
import { openStore } from "../../commun/engine/server.js";

function seance(t) {
  const store = openStore(":memory:");
  t.after(() => store.close());
  const send = (action, q = {}) => executeSession(store, { action, ...q }, play);
  return (async () => {
    const prof = await send("create");
    const cle = { code: prof.code, token: prof.token };
    return {
      send, prof, cle,
      ouvrir: (i, ouvrir = true) => send("mission", { ...cle, i, ouvrir }),
      eleve: async (name) => {
        const v = await send("join", { code: prof.code, name });
        return { v, cle: { code: v.code, token: v.token } };
      },
    };
  })();
}
const voir = (v, id) => v.missions.find((m) => m.id === id);
const bonne = (e, c) => (e.gain ? 0 : (e.attendu ?? c.options.indexOf(e.propositions[0].texte)));
async function jouer(send, cle, id, faux = () => undefined) {
  let v = await send("state", cle);
  for (const e of missions.find((m) => m.id === id).etapes) {
    const c = voir(v, id).courante;
    const x = faux(e, c);
    if (x !== undefined) v = await send("answer", { ...cle, i: e.id, essai: 1, x });
    v = await send("answer", { ...cle, i: e.id, essai: x === undefined ? 1 : 2, x: bonne(e, c) });
  }
  return v;
}

test("Chaque mission indique la partie du cours à avoir vue", () => {
  assert.deepEqual(Object.keys(cours).sort(), missions.map((m) => m.id).sort());
});

test("Rien n’est ouvert au départ, et une mission fermée ne livre que son titre", async (t) => {
  const { send, ouvrir, eleve } = await seance(t);
  const lou = await eleve("Lou");
  assert.equal(lou.v.status, "live");
  assert.equal(lou.v.maximum, 0);
  assert.equal(lou.v.epilogue, undefined);
  for (const m of missions) {
    const f = voir(lou.v, m.id);
    assert.equal(f.ferme, true);
    assert(!JSON.stringify(lou.v).includes(JSON.stringify(m.situation).slice(1, -1)), m.id);
  }
  await assert.rejects(send("answer", { ...lou.cle, i: "immediat", essai: 1, x: 0.4 }), /fermée/);
  await assert.rejects(send("saveDraft", { ...lou.cle, i: "immediat", version: 0, values: { x: "1" } }));
  await ouvrir("barrage");
  const v = await send("answer", { ...lou.cle, i: "immediat", essai: 1, x: 0.4 });
  assert.equal(v.me.score, 10);
  assert.equal(voir(v, "balises").ferme, true);
  const m = missions.find((m) => m.id === "barrage");
  assert.equal(v.maximum, m.etapes.reduce((n, e) => n + e.points, 0) + 10);
});

test("Fermer une mission garde les réponses et bloque la suite, désaccord compris", async (t) => {
  const { send, ouvrir, eleve } = await seance(t);
  const lou = await eleve("Lou");
  await ouvrir("barrage");
  await send("answer", { ...lou.cle, i: "immediat", essai: 1, x: 0.4 });
  await ouvrir("barrage", false);
  let v = await send("state", lou.cle);
  assert.equal(voir(v, "barrage").finies.length, 1);
  assert.equal(voir(v, "barrage").courante, undefined);
  assert.equal(voir(v, "barrage").bilan, undefined);
  await assert.rejects(send("answer", { ...lou.cle, i: "repartition", essai: 1, x: 0 }), /fermée/);
  await ouvrir("balises");
  v = await jouer(send, lou.cle, "balises");
  assert(voir(v, "balises").bilan.desaccord.courante);
  await ouvrir("balises", false);
  v = await send("state", lou.cle);
  assert.equal(voir(v, "balises").bilan.desaccord, undefined);
  await assert.rejects(send("answer", { ...lou.cle, i: "debat-silence", essai: 1, x: 2 }), /fermée/);
});

test("Ouvrir deux fois ne referme pas ; un élève ne peut rien ouvrir", async (t) => {
  const { send, cle, ouvrir, eleve } = await seance(t);
  await ouvrir("balises");
  const v = await ouvrir("balises");
  assert.equal(voir(v, "balises").ouverte, true);
  assert.equal(v.log.length, 1);
  const lou = await eleve("Lou");
  await assert.rejects(send("mission", { ...lou.cle, i: "pont", ouvrir: true }));
  await assert.rejects(send("mission", { ...cle, i: "inconnue", ouvrir: true }), /inconnue/);
  await assert.rejects(send("mission", { ...cle, i: "pont" }));
  const solo = await send("solo");
  await assert.rejects(send("mission", { code: solo.code, token: solo.token, i: "pont", ouvrir: true }));
});

test("Suivi · codes par étape, erreurs regroupées et confidentialité", async (t) => {
  const { send, cle, ouvrir, eleve } = await seance(t);
  await ouvrir("balises");
  const [lou, sam] = [await eleve("Lou"), await eleve("Sam")];
  const e = missions.find((m) => m.id === "balises").etapes[0];
  const erreur = e.propositions[1].texte;
  // La même erreur, à une place différente chez chacun, est comptée ensemble.
  await jouer(send, lou.cle, "balises", (x, c) => (x === e ? c.options.indexOf(erreur) : undefined));
  const c = voir(sam.v, "balises").courante ?? voir(await send("state", sam.cle), "balises").courante;
  await send("answer", { ...sam.cle, i: e.id, essai: 1, x: c.options.indexOf(erreur) });
  const v = await send("state", cle);
  const parNom = Object.fromEntries(v.players.map((p) => [p.name, p]));
  assert.match(parNom.Lou.suivi.balises.codes, /^21+$/);
  assert.equal(parNom.Lou.suivi.balises.debat, ".");
  assert.match(parNom.Sam.suivi.balises.codes, /^~\.+$/);
  const [q] = voir(v, "balises").questions;
  assert.deepEqual([q.premier, q.second, q.manquee, q.enCours], [0, 1, 0, 1]);
  assert.deepEqual(q.erreurs, [{ texte: erreur, n: 2 }]);
  assert.deepEqual([voir(v, "balises").commencee, voir(v, "balises").finie], [2, 1]);
  assert(!/token|graine|etapes|ordre/.test(JSON.stringify(v)));
  const vueSam = JSON.stringify(await send("state", sam.cle));
  assert(!vueSam.includes("Lou"), "un élève ne voit pas les autres");
  assert(!/suivi|premier"/.test(vueSam));
});

test("Clôture · plus de réponse, et une nuit avec les seules décisions prises", async (t) => {
  const { send, cle, ouvrir, eleve } = await seance(t);
  const [lou, sam] = [await eleve("Lou"), await eleve("Sam")];
  await ouvrir("barrage");
  await ouvrir("balises");
  const v = await jouer(send, lou.cle, "barrage");
  assert.equal(v.epilogue, undefined);
  await send("close", cle);
  const fin = await send("state", lou.cle);
  assert.equal(fin.epilogue.nuit.lignes.length, 1);
  assert.equal(fin.epilogue.nuit.lignes[0].titre, "Le barrage");
  assert.equal(voir(fin, "balises").ferme, true);
  assert.equal((await send("state", sam.cle)).epilogue, undefined);
  await assert.rejects(send("answer", { ...lou.cle, i: "min-quantite", essai: 1, x: 0 }), /terminée/);
  await assert.rejects(ouvrir("pont"), /terminée/);
});

test("Classe complète · 35 élèves, une vue enseignant qui reste légère", () => {
  let { state, response } = play(null, { action: "create" });
  const prof = response.token;
  for (const m of missions) play(state, { action: "mission", token: prof, i: m.id, ouvrir: true });
  for (let k = 0; k < 35; k++) {
    const { token } = play(state, { action: "join", name: "Élève " + k }).response;
    const p = state.players.at(-1);
    for (const e of [...missions.flatMap((m) => m.etapes), ...debats]) {
      const v = play(state, { action: "state", token }).response;
      const m = v.missions.find((m) => (m.courante ?? m.bilan?.desaccord?.courante)?.id === e.id);
      play(state, { action: "answer", token, i: e.id, essai: 1, x: bonne(e, m.courante ?? m.bilan.desaccord.courante) });
    }
    if (k === 1) state.players.splice(1, 1, ...Array.from({ length: 34 }, (_, n) => ({ ...p, id: "e" + n, name: "Élève " + n, token: "t" + n })));
    if (state.players.length >= 35) break;
  }
  const debut = performance.now();
  const taille = JSON.stringify(play(state, { action: "state", token: prof }).response).length;
  assert(taille < 90000, String(taille));
  assert(performance.now() - debut < 200);
  assert.equal(state.players.length, 35);
});
