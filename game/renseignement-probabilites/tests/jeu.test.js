import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import refs from "../exercices/references.json" with { type: "json" };
import missions from "../engine/missions/index.js";
import { play } from "../engine/game.js";
import { executeSession, random } from "../../commun/engine/index.js";
import { openStore } from "../../commun/engine/server.js";

const toutes = missions.flatMap((m) => m.etapes);
const etape = Object.fromEntries(toutes.map((e) => [e.id, e]));
const position = (e, options, texte) => options.indexOf(texte ?? e.solution);

test("Les identifiants d’étape sont uniques dans tout le jeu", () => {
  assert.equal(new Set(toutes.map((e) => e.id)).size, toutes.length);
});

for (const m of missions)
  test(m.titre + " · concorde avec son exercice TeX", () => {
    const ref = refs[m.id];
    const tex = readFileSync(new URL("../exercices/dossiers/" + ref.uuid + ".tex", import.meta.url), "utf8");
    assert(tex.includes("\\uuid{" + ref.uuid + "}"));
    const questions = tex.split("\\question{").slice(1);
    assert.equal(questions.length, m.etapes.length);
    assert.equal(ref.questions.length, m.etapes.length);
    ref.questions.forEach(({ anchor, fields: [id] }, k) => {
      assert(questions[k].split("\\reponse{")[0].includes(anchor), anchor);
      assert.equal(m.etapes[k].id, id);
    });
    for (const [id, x] of Object.entries(ref.numbers))
      assert(Math.abs(etape[id].attendu - x) < 1e-3, id);
  });

test("Chaque erreur typique est reconnue sans donner la réponse", () => {
  for (const e of toutes) {
    if (e.gain) continue;
    if (e.propositions) {
      const [bonne, ...autres] = e.propositions;
      assert.equal(bonne.erreur, undefined);
      assert.equal(new Set(e.propositions.map((p) => p.texte)).size, e.propositions.length);
      assert(autres.every((p) => p.erreur && !p.erreur.includes(bonne.texte)), e.id);
      continue;
    }
    const textes = e.pieges.map((p) => {
      assert.equal(e.corriger({}, p.valeur), false);
      assert.equal(e.commenter({}, p.valeur), p.erreur);
      return p.erreur;
    });
    assert.equal(new Set(textes).size, textes.length);
  }
});

function partie(t) {
  const store = openStore(":memory:");
  t.after(() => store.close());
  return (action, q = {}) => executeSession(store, { action, ...q }, play);
}
const voir = (v, id) => v.missions.find((m) => m.id === id);
// Le premier choix d’un pari est le choix sûr, quel que soit le tirage.
const juste = (e) => (etape[e.id].gain ? (etape[e.id].attendu ?? 0) : etape[e.id].attendu ?? position(etape[e.id], e.options));
const gagne = (e) => (e.gain ? e.gain({}, e.attendu ?? 0) : e.points);

for (const m of missions)
  test(m.titre + " · parcours parfait, étapes suivantes cachées, bilan", async (t) => {
    const send = partie(t);
    let v = await send("solo");
    const cle = { code: v.code, token: v.token };
    const autre = missions.find((x) => x !== m);
    for (const e of m.etapes) {
      const c = voir(v, m.id).courante;
      assert.equal(c.id, e.id);
      const brut = JSON.stringify(v);
      for (const s of m.etapes.slice(c.rang))
        for (const texte of [s.question, s.contexte].filter((x) => typeof x === "string"))
          assert(!brut.includes(JSON.stringify(texte).slice(1, -1)), e.id + " révèle " + s.id);
      for (const secret of ["graine", "ordre", "pieges", "attendu", "erreur\"", "pics\""])
        assert(!brut.includes(secret), e.id + " · " + secret);
      if (typeof e.explication === "string")
        assert(!brut.includes(JSON.stringify(e.explication).slice(1, -1)));
      assert.equal(voir(v, m.id).bilan, undefined);
      v = await send("answer", { ...cle, i: e.id, essai: 1, x: juste(c) });
    }
    const fini = voir(v, m.id);
    const total = m.etapes.reduce((s, x) => s + gagne(x), 0);
    assert.equal(fini.score, total);
    assert.equal(v.me.score, total);
    assert.equal(v.me.errors, 0);
    assert.equal(fini.bilan.texte, m.bilans[0].texte);
    assert.equal(voir(v, autre.id).score, 0, "l’autre dossier n’a pas bougé");
    assert.equal(voir(v, autre.id).courante.rang, 1);
    const e = m.etapes.at(-1);
    await assert.rejects(send("answer", { ...cle, i: e.id, essai: 1, x: 0 }), /fermée/);
  });

test("Une partie enregistrée avant la mission 1 reprend et l’accueille", () => {
  const { state } = play(null, { action: "solo" });
  const p = state.players[0];
  const { etapes } = missions.find((m) => m.id === "barrage");
  // Forme du premier prototype : toutes les étapes du barrage, tirées d’avance.
  p.etapes = Object.fromEntries(etapes.map((e) => [e.id, { data: e.tirer(random(p.graine + "/" + e.id)), essais: [] }]));
  p.etapes.immediat.essais.push({ x: 0.4, juste: true });
  p.etapes.immediat.fin = { at: 1, delta: 10 };
  const v = play(state, { action: "state", token: p.token }).response;
  assert.equal(v.me.score, 10);
  assert.equal(voir(v, "barrage").courante.id, "repartition");
  const c = voir(v, "balises").courante;
  assert.equal(c.id, "min-quantite");
  const w = play(state, { action: "answer", token: p.token, i: c.id, essai: 1, x: juste(c) }).response;
  assert.equal(w.me.score, 20);
});

test("Second essai à moitié, puis réponse donnée ; saisies refusées sans pénalité", async (t) => {
  const send = partie(t);
  let v = await send("solo");
  const cle = { code: v.code, token: v.token };
  const repondre = (i, essai, x) => send("answer", { ...cle, i, essai, x });
  for (const x of [-1, 1.2, null, "0.4"]) await assert.rejects(repondre("immediat", 1, x));
  await assert.rejects(repondre("repartition", 1, 0), /fermée/);
  v = await repondre("immediat", 1, 0);
  assert.match(voir(v, "barrage").courante.retour.texte, /loi à densité/);
  assert.equal(voir(v, "barrage").courante.enJeu, 5);
  await assert.rejects(repondre("immediat", 1, 0), /déjà enregistrée/);
  await assert.rejects(repondre("immediat", 2, 0), /déjà proposé/);
  v = await repondre("immediat", 2, 0.4);
  assert.equal(v.me.score, 5);
  for (const x of [9, -1, 0.5]) await assert.rejects(repondre("repartition", 1, x));
  const o = voir(v, "barrage").courante.options;
  for (const [k, p] of etape.repartition.propositions.slice(1, 3).entries())
    v = await repondre("repartition", k + 1, position(etape.repartition, o, p.texte));
  assert.equal(v.me.score, 5);
  assert.equal(voir(v, "barrage").finies[1].solution, etape.repartition.solution);
  assert.equal(voir(v, "barrage").courante.id, "nature");
});

test("Brouillon, reprise par code et tirage conservés", async (t) => {
  const send = partie(t);
  let v = await send("solo");
  const cle = { code: v.code, token: v.token };
  v = await send("answer", { ...cle, i: "immediat", essai: 1, x: 0.4 });
  await send("saveDraft", { ...cle, i: "repartition", version: 0, values: { x: "2" } });
  await assert.rejects(send("saveDraft", { ...cle, i: "marge", version: 0, values: { x: "2" } }));
  const autre = await send("resumePlayer", await send("playerCode", cle));
  assert.deepEqual(autre.missions, v.missions);
  assert.equal(autre.progress.drafts.repartition.values.x, "2");
});

test("Ordre conseillé · une mission ne renvoie qu’à des missions précédentes", () => {
  assert.deepEqual(missions.map((m) => m.numero), missions.map((_, k) => k + 1));
  for (const m of missions) for (const n of m.apres ?? []) assert(n > 0 && n < m.numero, m.id);
});

test("L’ordre des propositions varie d’un joueur à l’autre", () => {
  const vus = new Set();
  for (let k = 0; k < 40; k++) {
    const c = voir(play(null, { action: "solo" }).response, "balises").courante;
    vus.add(position(etape[c.id], c.options));
  }
  assert.equal(vus.size, 4);
});

test("Classe · la vue enseignant ne contient ni jeton ni tirage", async (t) => {
  const send = partie(t);
  const prof = await send("create");
  const cle = { code: prof.code, token: prof.token };
  const eleve = await send("join", { code: prof.code, name: "Lou" });
  await send("mission", { ...cle, i: "barrage", ouvrir: true });
  await send("answer", { code: prof.code, token: eleve.token, i: "immediat", essai: 1, x: 0.4 });
  const vue = await send("state", cle);
  assert.equal(vue.players[0].score, 10);
  assert(!/token|graine|etapes/.test(JSON.stringify(vue)));
});
