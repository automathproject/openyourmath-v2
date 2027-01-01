import test from "node:test";
import assert from "node:assert/strict";
import { executeSession } from "../../../commun/engine/index.js";
import { openStore } from "../../../commun/engine/server.js";
import { play } from "../engine/game.js";
import { ateliers, etape, etapes } from "../engine/etapes.js";
import { barre, detail, places, PRIORITAIRES, suivantDe } from "../public/suivi.js";
import { changer, rang as reglage, valide } from "../../../commun/public/personnage.js";
import { statSync } from "node:fs";

const PROGRAMMES = etapes.filter((e) => !e.defi).filter((e) => e.code || ["logarithme", "cumul"].includes(e.id)).map((e) => e.id);
const G = "-ln(1-U)/2";
function setup(t) {
  const store = openStore(":memory:");
  t.after(() => store.close());
  return (action, params = {}) => executeSession(store, { action, ...params }, play);
}
const joueur = (send, { code, token }) => ({
  repondre: (i, x) => send("answer", { code, token, i, values: { x }, score: 999 }),
  corriger: (i) => send("correction", { code, token, i }),
});
// Rang affiché de la proposition k d’une question à choix ; la bonne est la première.
const rang = (vue, id, k = 0) => vue.ateliers.flatMap((a) => a.etapes).find((e) => e.id === id).options.indexOf(etape(id).propositions[k].texte);

test("Solo : ordre des étapes, essais, barème et secret des solutions", async (t) => {
  const send = setup(t);
  const debut = await send("solo");
  const { repondre } = joueur(send, debut);
  const cache = (vue, motif) => !motif.test(JSON.stringify(vue));
  assert.deepEqual(debut.ateliers[1].etapes.map((e) => e.etat), ["ouverte", "fermee", "fermee", "fermee", "fermee"]);
  assert.ok(cache(debut, /ln\(1-U\)|arctan|tan\(|P\}\(a</));
  await assert.rejects(repondre("simulateur", G), /pas ouverte/);
  let vue = await repondre("lecture", rang(debut, "lecture", 2));
  assert.equal(vue.me.errors, 1);
  assert.match(vue.ateliers[1].etapes[0].refus.message, /T=U/);
  await assert.rejects(repondre("lecture", rang(vue, "lecture", 2)), /déjà essayé/);
  vue = await repondre("lecture", rang(vue, "lecture"));
  assert.equal(vue.me.score, 4);
  assert.match(vue.ateliers[1].etapes[0].correction.texte, /inversion/);
  assert.ok(cache(vue, /ln\(1-U\)/));
  await assert.rejects(repondre("lecture", 0), /pas ouverte/);
  await assert.rejects(repondre("simulateur", "log(U)"), /ln/);
  await assert.rejects(repondre("simulateur", 3), /Saisissez/);
  vue = await repondre("simulateur", G);
  assert.equal(vue.me.score, 14);
  assert.ok(cache(vue, /l’est aussi/));
  vue = await repondre("preuve", rang(vue, "preuve"));
  assert.equal(vue.me.score, 24);
  assert.equal(vue.ateliers[1].bilan, undefined);
  assert.ok(cache(vue, /arctan|\\tan/));
  vue = await repondre("aberrantes", "tan(π(U-1/2))");
  assert.deepEqual([vue.me.score, vue.me.done], [34, 4]);
  assert.match(vue.ateliers[1].bilan, /Sur papier/);
  assert.equal(vue.ateliers[2].bilan, undefined);
});
test("Correction : après trois erreurs, sans point ; question à choix en deux essais", async (t) => {
  const send = setup(t);
  let vue = await send("solo");
  const { repondre, corriger } = joueur(send, vue);
  for (const x of ["U", "2U", "3U"]) {
    await assert.rejects(corriger("uniforme"), /pas encore/);
    await repondre("uniforme", x);
  }
  vue = await corriger("uniforme");
  assert.deepEqual([vue.me.score, vue.ateliers[0].etapes[0].etat, vue.ateliers[0].etapes[1].etat], [0, "finie", "ouverte"]);
  await repondre("lecture", rang(vue, "lecture", 1));
  vue = await repondre("lecture", rang(vue, "lecture", 3));
  assert.deepEqual([vue.me.score, vue.ateliers[1].etapes[0].etat, vue.ateliers[1].etapes[0].points], [0, "finie", 0]);
  for (const x of ["U", "2U", "3U", "4U", "5U", "6U"]) await repondre("simulateur", x);
  vue = await repondre("simulateur", G);
  assert.equal(vue.me.score, 2);
});
test("Brouillon et reprise par code", async (t) => {
  const send = setup(t);
  const { code, token, me } = await send("solo");
  await send("saveDraft", { code, token, i: "uniforme", version: 0, values: { x: "15+(" } });
  await assert.rejects(send("saveDraft", { code, token, i: "preuve", version: 0, values: { x: "1" } }));
  const autre = await send("resumePlayer", await send("playerCode", { code, token }));
  assert.equal(autre.me.id, me.id);
  assert.equal(autre.progress.drafts.uniforme.values.x, "15+(");
});
test("Classe : départ, suivi, réponses refusées regroupées, clôture", async (t) => {
  const send = setup(t);
  const prof = await send("create"), { code } = prof;
  const a = await send("join", { code, name: "Lou" }), b = await send("join", { code, name: "Sam" });
  assert.equal(a.ateliers, undefined);
  await assert.rejects(joueur(send, a).repondre("uniforme", "15+25U"), /pas démarré/);
  await assert.rejects(send("start", a));
  await send("start", { code, token: prof.token });
  await Promise.all([joueur(send, a).repondre("uniforme", "15+40U"), joueur(send, b).repondre("uniforme", "40U+15")]);
  const vue = await joueur(send, a).repondre("uniforme", "15+25U");
  assert.ok(!("players" in vue || "refus" in vue || "log" in vue));
  const suivi = await send("close", { code, token: prof.token });
  // Deux écritures de la même erreur ne font qu’une ligne.
  assert.deepEqual(suivi.refus.map((r) => [r.id, r.n]), [["uniforme", 2]]);
  assert.deepEqual(suivi.players.map((p) => [p.name, p.score, p.etapes.find((e) => e.id === "uniforme").etat]), [["Lou", 8, "reussie"], ["Sam", 0, "ouverte"]]);
  assert.ok(suivi.players.every((p) => !("token" in p || "progress" in p || "ordres" in p)));
  await assert.rejects(joueur(send, b).repondre("uniforme", "15+25U"), /terminée/);
});
test("Atelier 3 : ouvert dès le départ, indépendant, solutions cachées", async (t) => {
  const send = setup(t);
  const debut = await send("solo");
  const { repondre } = joueur(send, debut);
  assert.deepEqual(debut.ateliers.map((a) => a.etapes[0].etat), ["ouverte", "ouverte", "ouverte", "ouverte", "ouverte", "ouverte", "ouverte"]);
  assert.ok(!/√n\(M|sqrt n/.test(JSON.stringify(debut)));
  await assert.rejects(repondre("borne", "-√n"), /pas ouverte/);
  await assert.rejects(repondre("inconnue", "1"), /pas ouverte/);
  let vue = await repondre("standardiser", "2√n(M-0,5)");
  assert.deepEqual(vue.ateliers[2].etapes.map((e) => e.etat), ["finie", "ouverte", "fermee", "fermee"]);
  assert.deepEqual(vue.ateliers[1].etapes.map((e) => e.etat), ["ouverte", "fermee", "fermee", "fermee", "fermee"]);
  assert.ok(!JSON.stringify(vue).includes("-\\\\sqrt n"));
  vue = await repondre("borne", "-√n");
  const bonne = vue.ateliers[2].etapes[2].options.indexOf(etape("cauchy").propositions[0].texte);
  vue = await repondre("cauchy", bonne);
  assert.deepEqual([vue.me.score, vue.me.done], [30, 3]);
  assert.match(vue.ateliers[2].bilan, /Sur papier/);
  // L’atelier 2 reste jouable après coup.
  vue = await repondre("lecture", rang(vue, "lecture"));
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
  const montre = (vue, motif) => motif.test(JSON.stringify(vue.ateliers[4]));
  assert.ok(!montre(debut, /ln\(|1\+U\+2V|variance est infinie|1\+8U/));
  let vue = await repondre("infini", "racine(1-ln(1-U)/2)");
  assert.match(vue.ateliers[4].etapes[0].refus.message, /densité est \$2e/);
  vue = await repondre("infini", "racine(1-ln(1-U)/2)/2");
  assert.ok(!montre(vue, /1\+U\+2V/));
  vue = await repondre("double", "2racine(1+U+2V)");
  vue = await repondre("variance", rang(vue, "variance"));
  assert.ok(!montre(vue, /1\+8U|préférentiel/));
  assert.deepEqual([vue.me.score, vue.me.done], [28, 3]);
  assert.match(vue.ateliers[4].bilan, /Sur papier/);
});
test("Atelier 6 : solutions cachées, puis parcours complet", async (t) => {
  const send = setup(t);
  const debut = await send("solo");
  const { repondre } = joueur(send, debut);
  const montre = (vue, motif) => motif.test(JSON.stringify(vue.ateliers));
  assert.ok(!montre(debut, /3200|ln U|ln\(U|2πV|2\\\\pi V/));
  let vue = await repondre("distance", "1-exp(-r^2/3200)");
  // L’étape 3 cite les formules de l’étape 2 : elle doit rester fermée.
  assert.ok(!montre(vue, /ln U|ln\(U|2πV|2\\\\pi V/));
  vue = await repondre("impact", "40racine(-2ln(U))cos(2πV)");
  assert.ok(!montre(vue, /0\{,\}711/));
  vue = await repondre("couple", vue.ateliers[5].etapes[2].options.indexOf(etape("couple").propositions[0].texte));
  assert.deepEqual([vue.me.score, vue.me.done], [30, 3]);
  assert.match(vue.ateliers[5].bilan, /Sur papier/);
});
test("Atelier 1 : solutions cachées, puis parcours complet", async (t) => {
  const send = setup(t);
  const debut = await send("solo");
  const { repondre } = joueur(send, debut);
  const montre = (vue, motif) => motif.test(JSON.stringify(vue.ateliers));
  assert.ok(!debut.ateliers.slice(0, 6).some((a) => JSON.stringify(a.etapes).includes("rand(")));
  assert.ok(!montre(debut, /25U|arctan|tan\(|0,4\/|0\{,\}4\}/));
  let vue = await repondre("uniforme", "15+40U");
  assert.match(vue.ateliers[0].etapes[0].refus.message, /longueur/);
  vue = await repondre("uniforme", "15+25U");
  vue = await repondre("bernoulli", vue.ateliers[0].etapes[1].options.indexOf(etape("bernoulli").propositions[0].texte));
  assert.ok(!montre(vue, /sqrt n|√n|arctan/));
  vue = await repondre("proportion", "0,4/√n");
  assert.deepEqual([vue.me.score, vue.me.done], [28, 3]);
  assert.match(vue.ateliers[0].bilan, /Sur papier/);
});
test("Atelier 7 : programmes visibles, corrections cachées, barème sur 40", async (t) => {
  const send = setup(t);
  let vue = await send("solo");
  const { repondre } = joueur(send, vue);
  const atelier = () => vue.ateliers[6];
  assert.deepEqual([PROGRAMMES.length, atelier().sur, vue.ateliers[0].sur, vue.ateliers[1].sur], [8, 40, 30, 40]);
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
  assert.equal(trouver("graine").coutIndication, 0.5);
  await demander("graine", 0);
  assert.equal(trouver("graine").coutIndication, 0);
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
  // Telle qu’enregistrée par la version 2026.12.31-1 : deux ateliers, dont l’ancienne étape 1 de l’atelier 2.
  const [p] = state.players;
  const connues = ["simulateur", "preuve", "standardiser", "borne", "cauchy"];
  for (const { id } of etapes) if (!connues.includes(id)) delete p.etapes[id], delete p.ordres[id];
  p.etapes.repartition = { errors: 0, essais: [], result: { at: 1, delta: 10, texte: "1-exp(-2t)" } };
  state = JSON.parse(JSON.stringify(state));
  let vue = jouer({ action: "state" });
  // Les points de l’étape retirée restent ; la nouvelle étape 1 est à faire.
  assert.deepEqual([vue.me.score, vue.me.done], [10, 0]);
  assert.deepEqual(vue.ateliers[1].etapes.map((e) => e.etat), ["ouverte", "fermee", "fermee", "fermee", "fermee"]);
  assert.deepEqual(vue.ateliers[3].etapes.map((e) => e.etat), ["ouverte", "fermee", "fermee", "fermee"]);
  assert.throws(() => jouer({ action: "answer", i: "estimateur", values: { x: "(" } }));
  jouer({ action: "saveDraft", i: "estimateur", version: 0, values: { x: "2" } });
  jouer({ action: "answer", i: "estimateur", values: { x: "2racine(1+(1+2U)^3)" } });
  vue = jouer({ action: "answer", i: "intervalle", values: { x: "1,96S/√n" } });
  const { options } = vue.ateliers[3].etapes[2];
  assert.deepEqual(jouer({ action: "state" }).ateliers[3].etapes[2].options, options);
  vue = jouer({ action: "answer", i: "rejet", values: { x: options.indexOf(etape("rejet").propositions[0].texte) } });
  assert.equal(vue.me.score, 40);
  // L’atelier 2 se termine, même si l’élève avait déjà réussi son simulateur.
  state.players[0].etapes.simulateur = { errors: 0, essais: [], result: { at: 2, delta: 10, texte: G } };
  vue = jouer({ action: "answer", i: "lecture", values: { x: rang(vue, "lecture") } });
  assert.deepEqual(vue.ateliers[1].etapes.map((e) => e.etat), ["finie", "finie", "ouverte", "fermee", "fermee"]);
  vue = jouer({ action: "answer", i: "preuve", values: { x: rang(vue, "preuve") } });
  vue = jouer({ action: "answer", i: "aberrantes", values: { x: "tan(πU)" } });
  assert.deepEqual([vue.me.score, vue.ateliers[1].etapes.filter((e) => !e.defi).every((e) => e.etat === "finie")], [80, true]);
});
test("Défi : facultatif, compté à part, jouable une fois tout le reste fini", async (t) => {
  const send = setup(t);
  let vue = await send("solo");
  const { code, token } = vue, { repondre, corriger } = joueur(send, vue);
  const defi = (k) => vue.ateliers[k].etapes.at(-1);
  const demander = async (i, rang) => (vue = await send("indication", { code, token, i, rang }));
  assert.ok(vue.ateliers.every((a) => a.etapes.at(-1).defi && a.etapes.filter((e) => e.defi).length === 1));
  assert.ok(!/racine\(U\)|sqrt U|Gumbel|antithétiques/.test(JSON.stringify(vue)));
  assert.equal(defi(0).question, undefined);
  await assert.rejects(repondre("dernier", "15+25racine(U)"), /pas ouverte/);
  // Toutes les étapes obligatoires, sans aucun défi.
  for (const { etapes: liste } of ateliers)
    for (const e of liste.filter((x) => !x.defi)) vue = await repondre(e.id, e.type === "choix" ? rang(vue, e.id) : e.correction.formule);
  assert.deepEqual([vue.me.score, vue.me.done], [230, 27]);
  assert.ok(vue.ateliers.every((a) => a.bilan && a.cloture));
  assert.deepEqual(vue.ateliers.map((a) => a.sur), [30, 40, 30, 30, 30, 30, 40]);
  assert.ok(vue.ateliers.every((a) => a.etapes.at(-1).etat === "ouverte"));
  // Chaque indication coûte 2 points ; après une erreur et trois indications, il en reste 2.
  assert.deepEqual([defi(0).enJeu, defi(0).coutIndication, defi(0).indicationsRestantes], [10, 2, 3]);
  for (const k of [0, 1, 2]) {
    await demander("dernier", k);
    assert.equal(defi(0).enJeu, 8 - 2 * k);
  }
  vue = await repondre("dernier", "15+25U");
  assert.equal(defi(0).enJeu, 2);
  vue = await repondre("dernier", "15+25racine(U)");
  assert.deepEqual([vue.me.score, defi(0).points, vue.me.done], [232, 2, 27]);
  // Réussir rapporte toujours 1 point, et le coût annoncé s’arrête là.
  for (const x of ["U", "2U", "3U"]) vue = await repondre("sachant", x);
  assert.equal(defi(1).enJeu, 4);
  await demander("sachant", 0);
  assert.deepEqual([defi(1).enJeu, defi(1).coutIndication], [2, 1]);
  await demander("sachant", 1);
  await demander("sachant", 2);
  assert.deepEqual([defi(1).enJeu, defi(1).coutIndication], [1, 0]);
  vue = await corriger("sachant");
  assert.deepEqual([vue.me.score, defi(1).points], [232, 0]);
  // Question à choix : deux erreurs ferment le défi, sans point.
  for (const k of [1, 2]) vue = await repondre("memoire", rang(vue, "memoire", k));
  assert.deepEqual([vue.me.score, defi(6).etat, defi(6).points], [232, "finie", 0]);
});
test("Barre de suivi : étapes, points, défis à part et indications", async (t) => {
  const send = setup(t);
  let vue = await send("solo");
  const { code, token } = vue, { repondre } = joueur(send, vue);
  const texte = (a) => barre(vue, a && vue.ateliers.find((x) => x.id === a)).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  assert.equal(texte(), "Ateliers terminés 0 / 7 Total des points 0 / 230 Indications 0");
  assert.match(texte("premieres"), /1 2 3 ★ Points de l’atelier 0 \/ 30 Total des points 0 \/ 230 Indications 0$/);
  for (const n of [0, 1]) await send("indication", { code, token, i: "uniforme", rang: n });
  await repondre("uniforme", "15+40U");
  vue = await repondre("uniforme", "15+25U");
  // Le nombre d’indications reste affiché une fois l’étape finie.
  assert.equal(detail(vue.ateliers[0].etapes[0]), "7 points · 1 erreur · 2 indications");
  assert.match(texte("premieres"), /✓ 2 3 ★ Points de l’atelier 7 \/ 30 Total des points 7 \/ 230 Indications 2$/);
  assert.match(barre(vue, vue.ateliers[0]), /aria-label="Étape 2 : à faire, 10 points en jeu"/);
  assert.match(barre(vue, vue.ateliers[0]), /aria-label="Étape 3 : pas encore ouverte"[^>]* disabled/);
  vue = await repondre("bernoulli", rang(vue, "bernoulli"));
  vue = await repondre("proportion", "0,4/√n");
  vue = await repondre("dernier", "15+25racine(U)");
  assert.match(texte("premieres"), /✓ ✓ ✓ ✓ Points de l’atelier 27 \/ 30 Total des points 27 \/ 230 Points des défis 10 \/ 10 Indications 2$/);
  for (const k of [1, 2]) vue = await repondre("lecture", rang(vue, "lecture", k));
  assert.match(texte("attente"), /– 2 3 4 ★ Points de l’atelier 0 \/ 40/);
  assert.match(texte(), /^Ateliers terminés 1 \/ 7 Total des points 27/);
});

test("Parcours prioritaire : ces ateliers passent d’abord, puis les autres dans l’ordre", () => {
  const fait = (ids) => ateliers.map((a) => ({ id: a.id, etapes: a.etapes.map((e) => ({ defi: e.defi, etat: !e.defi && ids.includes(a.id) ? "finie" : "ouverte" })) }));
  const apres = (id, ids = [id]) => {
    const liste = fait(ids);
    return suivantDe(liste, liste.find((a) => a.id === id))?.id;
  };
  assert(PRIORITAIRES.every((id) => ateliers.some((a) => a.id === id)));
  assert.equal(apres("premieres"), "attente");
  assert.equal(apres("attente"), "moyenne");
  assert.equal(apres("integrale"), "attente");
  assert.equal(apres("programme"), "attente");
  assert.equal(apres("integrale", PRIORITAIRES), "tirages");
  assert.equal(apres("programme", [...PRIORITAIRES, "programme"]), "premieres");
  assert.equal(apres("programme", ateliers.map((a) => a.id)), undefined);
});

test("Personnage : tiré au sort, modifiable dès la salle d’attente, vu par l’enseignant, sans effet sur les points", () => {
  let { state, response } = play(undefined, { action: "create" }, 1e12);
  const prof = response.token;
  const faire = (token, action, plus) => {
    const r = play(structuredClone(state), { action, token, ...plus }, 1e12);
    if (r.write) state = r.state;
    return r.response;
  };
  const lou = faire(undefined, "join", { name: "Lou" }), depart = lou.me.avatar;
  assert(valide(depart));
  assert.equal(state.players[0].avatar, undefined, "Une partie sans choix enregistré reste lisible");
  const choix = changer(depart, "coiffure", (reglage(depart, "coiffure") + 1) % 9);
  const vue = faire(lou.token, "avatar", { avatar: choix });
  assert.equal(vue.me.avatar, choix);
  assert.equal(vue.me.score, 0);
  assert.equal(faire(prof, "state").players[0].avatar, choix);
  assert.throws(() => faire(lou.token, "avatar", { avatar: "<b>" }), /Personnage inconnu/);
  assert.deepEqual(vue.board, [{ id: vue.me.id, name: "Lou", score: 0, avatar: choix }], "Le classement ne dit rien d’autre");
  faire(prof, "start");
  faire(prof, "close");
  assert.throws(() => faire(lou.token, "avatar", { avatar: depart }), /terminée/);
  assert.equal(faire(lou.token, "state").me.avatar, choix);
});

test("Classement : les premiers et soi-même, ex aequo, sans montrer qui est dernier", () => {
  const classe = (...scores) => scores.map((score, k) => ({ id: "e" + k, score }));
  const vus = (board, moi, n) => {
    const { lignes, autres } = places({ board, me: moi && { id: moi } }, n);
    return [lignes.map((p) => `${p.rang ?? "–"}${p.id}${p.moi ? "*" : ""}`).join(" "), autres];
  };
  assert.deepEqual(vus(classe(0, 0), "e0"), ["", 0]);
  assert.deepEqual(vus(classe(30, 20, 20, 10), "e2"), ["1e0 2e1 2e2* 4e3", 0]);
  assert.deepEqual(vus(classe(9, 8, 7, 6, 5, 4, 3, 2), "e6"), ["1e0 2e1 3e2 4e3 5e4 7e6*", 2]);
  assert.deepEqual(vus(classe(9, 8, 7, 6, 5, 4, 0, 0), "e7"), ["1e0 2e1 3e2 4e3 5e4 –e7*", 2]);
  assert.deepEqual(vus(classe(9, 8, 0), undefined, 10), ["1e0 2e1", 1]);
  assert.deepEqual(vus(classe(9, 0, 0), "e2"), ["1e0 –e2*", 1]);
});

test("Classe : rendue à l’élève, au classement et à l’enseignant ; absente si elle n’est pas donnée", () => {
  const cree = play(undefined, { action: "create" }, 1e12);
  const lou = play(cree.state, { action: "join", name: "Lou", classe: "1re brigade" }, 1e12);
  const sam = play(lou.state, { action: "join", name: "Sam" }, 1e12);
  assert.equal(lou.response.me.classe, "1re brigade");
  assert(!("classe" in sam.response.me));
  assert.deepEqual(sam.response.board.map((p) => p.classe), ["1re brigade", undefined]);
  const prof = play(sam.state, { action: "state", token: cree.response.token }, 1e12).response;
  assert.deepEqual(prof.players.map((p) => p.classe), ["1re brigade", undefined]);
});
