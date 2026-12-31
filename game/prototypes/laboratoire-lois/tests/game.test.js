import test from "node:test";
import assert from "node:assert/strict";
import { executeSession } from "../../../commun/engine/index.js";
import { openStore } from "../../../commun/engine/server.js";
import { play } from "../engine/game.js";
import { ateliers, etape, etapes } from "../engine/etapes.js";
import { statSync } from "node:fs";

const PROGRAMMES = etapes.filter((e) => e.code || ["logarithme", "cumul"].includes(e.id)).map((e) => e.id);
const F = "1-exp(-2t)", G = "-ln(1-U)/2";
function setup(t) {
  const store = openStore(":memory:");
  t.after(() => store.close());
  return (action, params = {}) => executeSession(store, { action, ...params }, play);
}
const joueur = (send, { code, token }) => ({
  repondre: (i, x) => send("answer", { code, token, i, values: { x }, score: 999 }),
  corriger: (i) => send("correction", { code, token, i }),
});
const rang = (vue, juste) => vue.ateliers[1].etapes[2].options.findIndex((o) => (o === etape("preuve").propositions[0].texte) === juste);

test("Solo : ordre des étapes, essais, barème et secret des solutions", async (t) => {
  const send = setup(t);
  const debut = await send("solo");
  const { repondre } = joueur(send, debut);
  assert.deepEqual(debut.ateliers[1].etapes.map((e) => e.etat), ["ouverte", "fermee", "fermee"]);
  const secret = (vue) => {
    const texte = JSON.stringify(vue);
    return !texte.includes("1-exp(-2t)") && !texte.includes("ln(1-U)");
  };
  assert.ok(secret(debut));
  await assert.rejects(repondre("simulateur", G), /pas ouverte/);
  await assert.rejects(repondre("repartition", "1-log(t)"), /ln/);
  await assert.rejects(repondre("repartition", 3), /Saisissez/);
  let vue = await repondre("repartition", "exp(-2t)");
  assert.equal(vue.me.errors, 1);
  assert.match(vue.ateliers[1].etapes[0].refus.message, /contraire/);
  assert.ok(secret(vue));
  await assert.rejects(repondre("repartition", " exp(-2t) "), /déjà essayé/);
  vue = await repondre("repartition", F);
  assert.equal(vue.me.score, 8);
  assert.equal(vue.ateliers[1].etapes[0].correction.formule, F);
  assert.ok(!JSON.stringify(vue).includes("ln(1-U)"));
  await assert.rejects(repondre("repartition", F), /pas ouverte/);
  vue = await repondre("simulateur", G);
  assert.equal(vue.me.score, 18);
  assert.ok(!JSON.stringify(vue).includes("l’est aussi"));
  vue = await repondre("preuve", rang(vue, true));
  assert.equal(vue.me.score, 28);
  assert.equal(vue.me.done, 3);
  assert.match(vue.ateliers[1].bilan, /Sur papier/);
  assert.equal(vue.ateliers[2].bilan, undefined);
});
test("Correction : après trois erreurs, sans point ; justification en deux essais", async (t) => {
  const send = setup(t);
  const { repondre, corriger } = joueur(send, await send("solo"));
  for (const x of ["t", "2t", "3t"]) {
    await assert.rejects(corriger("repartition"), /pas encore/);
    await repondre("repartition", x);
  }
  let vue = await corriger("repartition");
  assert.deepEqual([vue.me.score, vue.ateliers[1].etapes[0].etat, vue.ateliers[1].etapes[1].etat], [0, "finie", "ouverte"]);
  for (const x of ["U", "2U", "3U", "4U", "5U", "6U"]) await repondre("simulateur", x);
  vue = await repondre("simulateur", G);
  assert.equal(vue.me.score, 2);
  const faux = [0, 1, 2, 3].filter((k) => k !== rang(vue, true));
  await repondre("preuve", faux[0]);
  vue = await repondre("preuve", faux[1]);
  assert.deepEqual([vue.me.score, vue.ateliers[1].etapes[2].etat, vue.ateliers[1].etapes[2].points], [2, "finie", 0]);
});
test("Brouillon et reprise par code", async (t) => {
  const send = setup(t);
  const { code, token, me } = await send("solo");
  await send("saveDraft", { code, token, i: "repartition", version: 0, values: { x: "1-exp(" } });
  await assert.rejects(send("saveDraft", { code, token, i: "preuve", version: 0, values: { x: "1" } }));
  const autre = await send("resumePlayer", await send("playerCode", { code, token }));
  assert.equal(autre.me.id, me.id);
  assert.equal(autre.progress.drafts.repartition.values.x, "1-exp(");
});
test("Classe : départ, suivi, réponses refusées regroupées, clôture", async (t) => {
  const send = setup(t);
  const prof = await send("create"), { code } = prof;
  const a = await send("join", { code, name: "Lou" }), b = await send("join", { code, name: "Sam" });
  assert.equal(a.ateliers, undefined);
  await assert.rejects(joueur(send, a).repondre("repartition", F), /pas démarré/);
  await assert.rejects(send("start", a));
  await send("start", { code, token: prof.token });
  await Promise.all([joueur(send, a).repondre("repartition", "exp(-2t)"), joueur(send, b).repondre("repartition", "e^(-2t)")]);
  const vue = await joueur(send, a).repondre("repartition", F);
  assert.ok(!("players" in vue || "refus" in vue || "log" in vue));
  const suivi = await send("close", { code, token: prof.token });
  // Deux écritures de la même erreur ne font qu’une ligne.
  assert.deepEqual(suivi.refus.map((r) => [r.id, r.n]), [["repartition", 2]]);
  assert.deepEqual(suivi.players.map((p) => [p.name, p.score, p.etapes.find((e) => e.id === "repartition").etat]), [["Lou", 8, "reussie"], ["Sam", 0, "ouverte"]]);
  assert.ok(suivi.players.every((p) => !("token" in p || "progress" in p || "ordres" in p)));
  await assert.rejects(joueur(send, b).repondre("repartition", F), /terminée/);
});
test("Atelier 3 : ouvert dès le départ, indépendant, solutions cachées", async (t) => {
  const send = setup(t);
  const debut = await send("solo");
  const { repondre } = joueur(send, debut);
  assert.deepEqual(debut.ateliers.map((a) => a.etapes[0].etat), ["ouverte", "ouverte", "ouverte", "ouverte", "ouverte", "ouverte"]);
  assert.ok(!/√n\(M|sqrt n/.test(JSON.stringify(debut)));
  await assert.rejects(repondre("borne", "-√n"), /pas ouverte/);
  await assert.rejects(repondre("inconnue", "1"), /pas ouverte/);
  let vue = await repondre("standardiser", "2√n(M-0,5)");
  assert.deepEqual(vue.ateliers[2].etapes.map((e) => e.etat), ["finie", "ouverte", "fermee"]);
  assert.deepEqual(vue.ateliers[1].etapes.map((e) => e.etat), ["ouverte", "fermee", "fermee"]);
  assert.ok(!JSON.stringify(vue).includes("-\\\\sqrt n"));
  vue = await repondre("borne", "-√n");
  const bonne = vue.ateliers[2].etapes[2].options.indexOf(etape("cauchy").propositions[0].texte);
  vue = await repondre("cauchy", bonne);
  assert.deepEqual([vue.me.score, vue.me.done], [30, 3]);
  assert.match(vue.ateliers[2].bilan, /Sur papier/);
  // L’atelier 2 reste jouable après coup.
  vue = await repondre("repartition", F);
  assert.equal(vue.me.score, 40);
});

test("Atelier 4 : solutions cachées, puis parcours complet", async (t) => {
  const send = setup(t);
  const debut = await send("solo");
  const { repondre } = joueur(send, debut);
  const cache = (vue) => !/1\+2U|1\{,\}96|1,96/.test(JSON.stringify(vue));
  assert.ok(cache(debut));
  let vue = await repondre("estimateur", "racine(1+(1+2U)^3)");
  assert.match(vue.ateliers[3].etapes[0].refus.message, /hauteur moyenne/);
  vue = await repondre("estimateur", "2racine(1+(1+2U)^3)");
  assert.ok(!/1\{,\}96|1,96/.test(JSON.stringify(vue)));
  vue = await repondre("intervalle", "1,96S/√n");
  vue = await repondre("rejet", vue.ateliers[3].etapes[2].options.indexOf(etape("rejet").propositions[0].texte));
  assert.deepEqual([vue.me.score, vue.me.done], [28, 3]);
  assert.match(vue.ateliers[3].bilan, /Sur papier/);
});
test("Atelier 5 : solutions cachées, puis parcours complet", async (t) => {
  const send = setup(t);
  const debut = await send("solo");
  const { repondre } = joueur(send, debut);
  const montre = (vue, motif) => motif.test(JSON.stringify(vue));
  assert.ok(!montre(debut, /3200|ln U|ln\(U|2πV|2\\\\pi V/));
  let vue = await repondre("distance", "1-exp(-r^2/3200)");
  // L’étape 3 cite les formules de l’étape 2 : elle doit rester fermée.
  assert.ok(!montre(vue, /ln U|ln\(U|2πV|2\\\\pi V/));
  vue = await repondre("impact", "40racine(-2ln(U))cos(2πV)");
  assert.ok(!montre(vue, /0\{,\}711/));
  vue = await repondre("couple", vue.ateliers[4].etapes[2].options.indexOf(etape("couple").propositions[0].texte));
  assert.deepEqual([vue.me.score, vue.me.done], [30, 3]);
  assert.match(vue.ateliers[4].bilan, /Sur papier/);
});
test("Atelier 1 : solutions cachées, puis parcours complet", async (t) => {
  const send = setup(t);
  const debut = await send("solo");
  const { repondre } = joueur(send, debut);
  const montre = (vue, motif) => motif.test(JSON.stringify(vue));
  assert.ok(!debut.ateliers.slice(0, 5).some((a) => JSON.stringify(a.etapes).includes("rand(")));
  assert.ok(!montre(debut, /25U|arctan|tan\(|0,4\/|0\{,\}4\}/));
  let vue = await repondre("uniforme", "15+40U");
  assert.match(vue.ateliers[0].etapes[0].refus.message, /longueur/);
  vue = await repondre("uniforme", "15+25U");
  vue = await repondre("bernoulli", vue.ateliers[0].etapes[1].options.indexOf(etape("bernoulli").propositions[0].texte));
  assert.ok(!montre(vue, /sqrt n|√n|arctan/));
  vue = await repondre("proportion", "0,4/√n");
  assert.ok(!montre(vue, /arctan|\\tan/));
  vue = await repondre("aberrantes", "tan(π(U-1/2))");
  assert.deepEqual([vue.me.score, vue.me.done], [38, 4]);
  assert.match(vue.ateliers[0].bilan, /Sur papier/);
});
test("Atelier 6 : programmes visibles, corrections cachées, barème sur 40", async (t) => {
  const send = setup(t);
  let vue = await send("solo");
  const { repondre } = joueur(send, vue);
  const atelier = () => vue.ateliers[5];
  assert.deepEqual([PROGRAMMES.length, atelier().sur, vue.ateliers[0].sur, vue.ateliers[1].sur], [8, 40, 40, 30]);
  assert.match(atelier().etapes[0].code, /^seed/);
  for (const [k, id] of PROGRAMMES.entries()) {
    const e = atelier().etapes[k];
    // La correction et les programmes suivants ne sont pas envoyés d’avance.
    assert.ok(e.etat === "ouverte" && !e.correction && !atelier().etapes[k + 1]?.code);
    const rangs = etape(id).propositions.map((p) => e.options.indexOf(p.texte));
    if (k === 0) vue = await repondre(id, rangs[1]);
    vue = await repondre(id, rangs[0]);
  }
  assert.deepEqual([vue.me.score, vue.me.done], [37, 8]);
  assert.match(atelier().bilan, /notebook/);
});
test("Indications : une par une, 10 % des points au plus, visibles par l’enseignant seulement en nombre", async (t) => {
  const send = setup(t);
  const { code, token } = await send("create"), a = await send("join", { code, name: "Lou" });
  await send("start", { code, token });
  const demander = (i, rang) => send("indication", { code, token: a.token, i, rang });
  const premiere = (vue) => vue.ateliers[0].etapes[0];
  let vue = await send("state", { code, token: a.token });
  assert.deepEqual([premiere(vue).indications, premiere(vue).indicationsRestantes], [[], 2]);
  assert.ok(!JSON.stringify(vue).includes("Étirez"));
  await assert.rejects(demander("uniforme", 1));
  await assert.rejects(demander("bernoulli", 0), /pas ouverte/);
  vue = await demander("uniforme", 0);
  assert.equal(premiere(vue).indications.length, 1);
  assert.ok(!JSON.stringify(vue).includes("Étirez"));
  // Un double clic redemande la même : elle ne s’ouvre pas deux fois.
  await assert.rejects(demander("uniforme", 0), /déjà ouverte/);
  vue = await demander("uniforme", 1);
  assert.deepEqual([premiere(vue).indicationsRestantes, premiere(vue).enJeu], [0, 9]);
  await assert.rejects(demander("uniforme", 2));
  vue = await joueur(send, a).repondre("uniforme", "15+25U");
  assert.deepEqual([vue.me.score, premiere(vue).points, premiere(vue).indications], [9, 9, undefined]);
  const prof = await send("state", { code, token });
  assert.equal(prof.players[0].etapes[0].indications, 2);
  assert.ok(!JSON.stringify(prof).includes("Étirez"));
});
test("Indications : jamais plus de 10 % des points, même après des erreurs", async (t) => {
  const send = setup(t);
  let vue = await send("solo");
  const { repondre } = joueur(send, vue), { code, token } = vue;
  const trouver = (id) => vue.ateliers.flatMap((a) => a.etapes).find((e) => e.id === id);
  const demander = async (i, rang) => (vue = await send("indication", { code, token, i, rang }));
  // Question à 5 points : un demi-point, dont le total tient compte.
  assert.equal(trouver("graine").coutIndications, 0.5);
  await demander("graine", 0);
  await demander("graine", 1);
  assert.equal(trouver("graine").enJeu, 4.5);
  vue = await repondre("graine", trouver("graine").options.indexOf(etape("graine").propositions[0].texte));
  assert.deepEqual([vue.me.score, trouver("graine").points], [4.5, 4.5]);
  // Le plancher de 2 points reste positif : 1 point, puis 0 si l’on demande la correction.
  for (const x of ["U", "2U", "3U", "4U", "5U"]) vue = await repondre("uniforme", x);
  assert.equal(trouver("uniforme").enJeu, 2);
  await demander("uniforme", 0);
  assert.equal(trouver("uniforme").enJeu, 1);
  vue = await send("correction", { code, token, i: "uniforme" });
  assert.deepEqual([vue.me.score, trouver("uniforme").points], [4.5, 0]);
});
test("Habillage : décor présent, personnage connu, réplique de fin gardée pour la fin", async (t) => {
  const vue = await setup(t)("solo");
  const attente = vue.ateliers.find((a) => a.id === "attente");
  assert.equal(attente.ouverture.qui, "La colonelle");
  assert.equal(attente.cloture, undefined);
  for (const { id, ouverture, cloture } of ateliers) {
    for (const image of [id, id + "-carte"]) assert.ok(statSync(new URL(`../public/decors/${image}.webp`, import.meta.url)).size < 150_000, image);
    for (const { qui, texte } of [ouverture, cloture]) {
      const feuille = { "La colonelle": "colonelle", "Le sergent": "sergent", "L’adjudante": "adjudante" }[qui];
      assert.ok(texte && statSync(new URL(`../../../commun/public/portraits/${feuille}.webp`, import.meta.url)).size < 90_000, id);
    }
  }
});
test("Une partie commencée avant l’atelier 4 s’ouvre et se poursuit", () => {
  let { state, response } = play(undefined, { action: "solo" });
  const { token } = response;
  const jouer = (q) => ({ state, response } = play(state, { token, ...q })).response;
  jouer({ action: "answer", i: "repartition", values: { x: F } });
  // Telle qu’enregistrée par la version 2026.12.31-1.
  const [p] = state.players;
  for (const id of ["uniforme", "bernoulli", "proportion", "aberrantes", "estimateur", "intervalle", "rejet", "distance", "impact", "couple", ...PROGRAMMES]) delete p.etapes[id];
  for (const id of PROGRAMMES) delete p.ordres[id];
  delete p.ordres.bernoulli;
  delete p.ordres.rejet;
  delete p.ordres.couple;
  state = JSON.parse(JSON.stringify(state));
  let vue = jouer({ action: "state" });
  assert.deepEqual([vue.me.score, vue.me.done], [10, 1]);
  assert.deepEqual(vue.ateliers[3].etapes.map((e) => e.etat), ["ouverte", "fermee", "fermee"]);
  assert.throws(() => jouer({ action: "answer", i: "estimateur", values: { x: "(" } }));
  jouer({ action: "saveDraft", i: "estimateur", version: 0, values: { x: "2" } });
  jouer({ action: "answer", i: "estimateur", values: { x: "2racine(1+(1+2U)^3)" } });
  vue = jouer({ action: "answer", i: "intervalle", values: { x: "1,96S/√n" } });
  const { options } = vue.ateliers[3].etapes[2];
  assert.deepEqual(jouer({ action: "state" }).ateliers[3].etapes[2].options, options);
  vue = jouer({ action: "answer", i: "rejet", values: { x: options.indexOf(etape("rejet").propositions[0].texte) } });
  assert.equal(vue.me.score, 40);
});
