import test from "node:test";
import assert from "node:assert/strict";
import { executeSession } from "../../../commun/engine/index.js";
import { openStore } from "../../../commun/engine/server.js";
import { play } from "../engine/game.js";
import { etape } from "../engine/etapes.js";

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
const rang = (vue, juste) => vue.ateliers[0].etapes[2].options.findIndex((o) => (o === etape("preuve").propositions[0].texte) === juste);

test("Solo : ordre des étapes, essais, barème et secret des solutions", async (t) => {
  const send = setup(t);
  const debut = await send("solo");
  const { repondre } = joueur(send, debut);
  assert.deepEqual(debut.ateliers[0].etapes.map((e) => e.etat), ["ouverte", "fermee", "fermee"]);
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
  assert.match(vue.ateliers[0].etapes[0].refus.message, /contraire/);
  assert.ok(secret(vue));
  await assert.rejects(repondre("repartition", " exp(-2t) "), /déjà essayé/);
  vue = await repondre("repartition", F);
  assert.equal(vue.me.score, 8);
  assert.equal(vue.ateliers[0].etapes[0].correction.formule, F);
  assert.ok(!JSON.stringify(vue).includes("ln(1-U)"));
  await assert.rejects(repondre("repartition", F), /pas ouverte/);
  vue = await repondre("simulateur", G);
  assert.equal(vue.me.score, 18);
  assert.ok(!JSON.stringify(vue).includes("l’est aussi"));
  vue = await repondre("preuve", rang(vue, true));
  assert.equal(vue.me.score, 28);
  assert.equal(vue.me.done, 3);
  assert.match(vue.ateliers[0].bilan, /Sur papier/);
  assert.equal(vue.ateliers[1].bilan, undefined);
});
test("Correction : après trois erreurs, sans point ; justification en deux essais", async (t) => {
  const send = setup(t);
  const { repondre, corriger } = joueur(send, await send("solo"));
  for (const x of ["t", "2t", "3t"]) {
    await assert.rejects(corriger("repartition"), /pas encore/);
    await repondre("repartition", x);
  }
  let vue = await corriger("repartition");
  assert.deepEqual([vue.me.score, vue.ateliers[0].etapes[0].etat, vue.ateliers[0].etapes[1].etat], [0, "finie", "ouverte"]);
  for (const x of ["U", "2U", "3U", "4U", "5U", "6U"]) await repondre("simulateur", x);
  vue = await repondre("simulateur", G);
  assert.equal(vue.me.score, 2);
  const faux = [0, 1, 2, 3].filter((k) => k !== rang(vue, true));
  await repondre("preuve", faux[0]);
  vue = await repondre("preuve", faux[1]);
  assert.deepEqual([vue.me.score, vue.ateliers[0].etapes[2].etat, vue.ateliers[0].etapes[2].points], [2, "finie", 0]);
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
  assert.deepEqual(suivi.players.map((p) => [p.name, p.score, p.etapes[0].etat]), [["Lou", 8, "reussie"], ["Sam", 0, "ouverte"]]);
  assert.ok(suivi.players.every((p) => !("token" in p || "progress" in p || "ordres" in p)));
  await assert.rejects(joueur(send, b).repondre("repartition", F), /terminée/);
});
test("Atelier 2 : ouvert dès le départ, indépendant, solutions cachées", async (t) => {
  const send = setup(t);
  const debut = await send("solo");
  const { repondre } = joueur(send, debut);
  assert.deepEqual(debut.ateliers.map((a) => a.etapes[0].etat), ["ouverte", "ouverte", "ouverte"]);
  assert.ok(!/√n\(M|sqrt n/.test(JSON.stringify(debut)));
  await assert.rejects(repondre("borne", "-√n"), /pas ouverte/);
  await assert.rejects(repondre("inconnue", "1"), /pas ouverte/);
  let vue = await repondre("standardiser", "2√n(M-0,5)");
  assert.deepEqual(vue.ateliers[1].etapes.map((e) => e.etat), ["finie", "ouverte", "fermee"]);
  assert.deepEqual(vue.ateliers[0].etapes.map((e) => e.etat), ["ouverte", "fermee", "fermee"]);
  assert.ok(!JSON.stringify(vue).includes("-\\\\sqrt n"));
  vue = await repondre("borne", "-√n");
  const bonne = vue.ateliers[1].etapes[2].options.indexOf(etape("cauchy").propositions[0].texte);
  vue = await repondre("cauchy", bonne);
  assert.deepEqual([vue.me.score, vue.me.done], [30, 3]);
  assert.match(vue.ateliers[1].bilan, /Sur papier/);
  // L’atelier 1 reste jouable après coup.
  vue = await repondre("repartition", F);
  assert.equal(vue.me.score, 40);
});

test("Atelier 3 : solutions cachées, puis parcours complet", async (t) => {
  const send = setup(t);
  const debut = await send("solo");
  const { repondre } = joueur(send, debut);
  const cache = (vue) => !/1\+2U|1\{,\}96|1,96/.test(JSON.stringify(vue));
  assert.ok(cache(debut));
  let vue = await repondre("estimateur", "racine(1+(1+2U)^3)");
  assert.match(vue.ateliers[2].etapes[0].refus.message, /hauteur moyenne/);
  vue = await repondre("estimateur", "2racine(1+(1+2U)^3)");
  assert.ok(!/1\{,\}96|1,96/.test(JSON.stringify(vue)));
  vue = await repondre("intervalle", "1,96S/√n");
  vue = await repondre("rejet", vue.ateliers[2].etapes[2].options.indexOf(etape("rejet").propositions[0].texte));
  assert.deepEqual([vue.me.score, vue.me.done], [28, 3]);
  assert.match(vue.ateliers[2].bilan, /Sur papier/);
});
test("Une partie commencée avant l’atelier 3 s’ouvre et se poursuit", () => {
  let { state, response } = play(undefined, { action: "solo" });
  const { token } = response;
  const jouer = (q) => ({ state, response } = play(state, { token, ...q })).response;
  jouer({ action: "answer", i: "repartition", values: { x: F } });
  // Telle qu’enregistrée par la version 2026.12.31-1.
  const [p] = state.players;
  for (const id of ["estimateur", "intervalle", "rejet"]) delete p.etapes[id];
  delete p.ordres.rejet;
  state = JSON.parse(JSON.stringify(state));
  let vue = jouer({ action: "state" });
  assert.deepEqual([vue.me.score, vue.me.done], [10, 1]);
  assert.deepEqual(vue.ateliers[2].etapes.map((e) => e.etat), ["ouverte", "fermee", "fermee"]);
  assert.throws(() => jouer({ action: "answer", i: "estimateur", values: { x: "(" } }));
  jouer({ action: "saveDraft", i: "estimateur", version: 0, values: { x: "2" } });
  jouer({ action: "answer", i: "estimateur", values: { x: "2racine(1+(1+2U)^3)" } });
  vue = jouer({ action: "answer", i: "intervalle", values: { x: "1,96S/√n" } });
  const { options } = vue.ateliers[2].etapes[2];
  assert.deepEqual(jouer({ action: "state" }).ateliers[2].etapes[2].options, options);
  vue = jouer({ action: "answer", i: "rejet", values: { x: options.indexOf(etape("rejet").propositions[0].texte) } });
  assert.equal(vue.me.score, 40);
});
