import test from "node:test";
import assert from "node:assert/strict";
import { createGame } from "../engine/index.js";
import { avecClasse, champClasse, maClasse } from "../public/classe.js";

const partie = (classes) => {
  const play = createGame({
    format: { gameId: "essai", schemaVersion: 1, scenarioVersion: 1 },
    soloName: "Solo",
    classes,
    setup() {},
    initialize() {},
    points: () => 0,
    complete: () => false,
    act() {},
    view: (s, who) => ({ code: s.code, solo: s.solo, status: s.status, teacher: who === s, route: [], board: [], ...(who !== s && { me: { name: who.name, classe: who.classe } }) }),
  });
  let { state, response } = play(undefined, { action: "create" }, 1e12);
  const faire = (token, action, plus) => {
    const r = play(structuredClone(state), { action, token, ...plus }, 1e12);
    if (r.write) state = r.state;
    return r.response;
  };
  return { faire, prof: response.token, joueurs: () => state.players };
};

test("Classe : facultative, à l’entrée ou ensuite, même écriture pour tous", () => {
  const { faire, prof, joueurs } = partie(true);
  const lou = faire(undefined, "join", { name: "Lou", classe: "  1re  Brigade " }), sam = faire(undefined, "join", { name: "Sam", classe: "" });
  assert.equal(lou.me.classe, "1re Brigade");
  assert.equal(sam.me.classe, undefined);
  assert.equal(faire(undefined, "join", { name: "Ada" }).me.classe, undefined);
  assert.equal(faire(sam.token, "classe", { classe: "1REbrigade" }).me.classe, "1re Brigade");
  assert.equal(faire(lou.token, "classe", { classe: "2e brigade" }).me.classe, "2e brigade");
  assert.equal(faire(lou.token, "classe", { classe: " " }).me.classe, undefined);
  for (const classe of ["x".repeat(25), "a\nb", 3]) assert.throws(() => faire(lou.token, "classe", { classe }), /Classe invalide/);
  assert.throws(() => faire(undefined, "join", { name: "Max", classe: 3 }), /Classe invalide/);
  assert.equal(joueurs().length, 3, "Une classe refusée n’inscrit personne");
  faire(prof, "start");
  assert.equal(faire(lou.token, "classe", { classe: "1A" }).me.classe, "1A");
  faire(prof, "close");
  assert.throws(() => faire(lou.token, "classe", { classe: "2" }), /terminée/);
});

test("Classe : un jeu qui ne l’active pas l’ignore à l’entrée et refuse l’action", () => {
  const { faire, joueurs } = partie(undefined);
  const { token } = faire(undefined, "join", { name: "Lou", classe: "1A" });
  assert(!("classe" in joueurs()[0]));
  assert.throws(() => faire(token, "classe", { classe: "1A" }), /ne demande pas la classe/);
});

test("Classe : affichage, texte du joueur neutralisé", () => {
  assert.equal(avecClasse({ name: "Lou" }), "Lou");
  assert.match(avecClasse({ name: "Lou", classe: "1A" }), /^Lou <small class="classe">1A<\/small>$/);
  for (const html of [avecClasse({ name: "<b>", classe: "<i>" }), champClasse('"><i>'), maClasse({ classe: "<i>" }), maClasse({ classe: "<i>" }, true)]) assert.doesNotMatch(html, /<[bi]>/);
  assert.match(maClasse({}), /Indiquer ma classe/);
  assert.equal(maClasse({}, true), "");
});
