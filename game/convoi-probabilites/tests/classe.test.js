import test from "node:test";
import assert from "node:assert/strict";
import missions from "../engine/missions/index.js";
import debats from "../engine/debats.js";
import { cours, regleBonus } from "../engine/classe.js";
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
const bonne = (e, c) => (e.gain ? (e.attendu ?? 0) : (e.attendu ?? c.options.indexOf(e.propositions[0].texte)));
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

test("Le temps passé se mesure par mission, sans les pauses, et reste entre l’élève et l’enseignant", () => {
  const min = 60000;
  let { state: s, response: prof } = play(undefined, { action: "create" }, 0);
  const agir = (cle, q, now) => play(s, { ...cle, ...q }, now).response;
  const maitre = { token: prof.token };
  for (const i of ["balises", "barrage"]) agir(maitre, { action: "mission", i, ouvrir: true }, 0);
  const lou = { token: agir({}, { action: "join", code: prof.code, name: "Lou" }, 0).token };
  let t = 0, v = agir(lou, { action: "chrono", i: "barrage" }, t);
  const etapes = missions.find((m) => m.id === "barrage").etapes;
  // Trois minutes par étape ; à la deuxième, une heure de pause non comptée.
  etapes.forEach((e, k) => {
    t += k === 1 ? 60 * min : 3 * min;
    if (k === 2) agir(lou, { action: "chrono", i: "barrage" }, t - min);
    v = agir(lou, { action: "answer", i: e.id, essai: 1, x: bonne(e, voir(v, "barrage").courante) }, t);
  });
  const attendu = 180 * (etapes.length - 1);
  const vue = agir(maitre, { action: "state" }, t);
  assert.equal(vue.players[0].suivi.barrage.temps, attendu);
  const m = voir(vue, "barrage");
  assert.equal(m.temps, attendu);
  assert.equal(m.questions[0].temps, 180);
  assert.equal(m.questions[1].temps, undefined);
  assert.equal(voir(vue, "balises").temps, undefined);
  assert(!JSON.stringify(v).includes('"temps"') && !JSON.stringify(v).includes('"chrono"'));
  assert.throws(() => agir(lou, { action: "chrono", i: "cible" }, t), /fermée/);
});

test("Le bonus de rapidité demande vitesse et justesse, et l’enseignant peut le couper", () => {
  const m = missions.find((m) => m.id === "barrage"), min = 60000;
  // Joue la mission : durée totale en minutes, nombre d’étapes ratées au premier essai.
  function partie({ duree, fautes = 0, actif = true, ouvre = true }) {
    const { state: s, response: prof } = play(undefined, { action: "create" }, 0);
    const agir = (cle, q, now) => play(s, { ...cle, ...q }, now).response;
    const maitre = { token: prof.token };
    agir(maitre, { action: "mission", i: m.id, ouvrir: true }, 0);
    if (!actif) agir(maitre, { action: "bonus", actif: false }, 0);
    let v = agir({}, { action: "join", code: prof.code, name: "Lou" }, 0);
    const lou = { token: v.token };
    assert.equal(!!voir(v, m.id).regleBonus, actif);
    if (ouvre) agir(lou, { action: "chrono", i: m.id }, 0);
    m.etapes.forEach((e, k) => {
      const c = voir(v, m.id).courante, t = (duree * min * (k + 1)) / m.etapes.length;
      const faux = k < fautes;
      if (faux) v = agir(lou, { action: "answer", i: e.id, essai: 1, x: c.type === "choix" ? c.options.indexOf(e.propositions[1].texte) : 0.1 }, t);
      // Rouvrir la mission ne relance pas le compte.
      if (ouvre) agir(lou, { action: "chrono", i: m.id }, t);
      v = agir(lou, { action: "answer", i: e.id, essai: faux ? 2 : 1, x: bonne(e, c) }, t);
    });
    const vue = agir(maitre, { action: "state" }, duree * min).players[0];
    assert.equal(vue.score, voir(v, m.id).score + (voir(v, m.id).bonus ?? 0));
    assert.equal(vue.suivi.barrage.bonus, voir(v, m.id).bonus);
    return voir(v, m.id).bonus;
  }
  const { minutes } = regleBonus(m), duree = minutes - 1;
  assert.equal(partie({ duree }), 8);
  assert.equal(partie({ duree, fautes: 1 }), 8);
  assert.equal(partie({ duree, fautes: 2 }), undefined);
  assert.equal(partie({ duree: minutes + 1 }), undefined);
  // Une longue pause compte dans le bonus, même si le suivi du temps l’ignore.
  assert.equal(partie({ duree: 200 }), undefined);
  assert.equal(partie({ duree, actif: false }), undefined);
  assert.equal(partie({ duree, ouvre: false }), undefined);
});

test("Chaque mission a un temps réaliste, estimé étape par étape", () => {
  for (const m of missions) {
    const { minutes, justes, points } = regleBonus(m);
    assert(minutes >= 10 && minutes <= 20, m.id + " : " + minutes);
    assert(justes < m.etapes.length && points >= 6, m.id);
  }
});
