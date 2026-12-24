// Les personnages : mêmes listes au moteur et à l’écran, valeur contrôlée, sans effet sur la partie.
import test from "node:test";
import assert from "node:assert/strict";
import { play } from "../engine/game.js";
import { tailles, tirage } from "../engine/personnage.js";
import { camion, changer, CHOIX, grade, lire, portrait, rang, tete, valide } from "../public/personnage.js";
import { coureurs } from "../public/course.js";

const nombre = Object.keys(tailles).length;

test("Le moteur et les dessins ont les mêmes listes, dans le même ordre", () => {
  assert.deepEqual(Object.entries(CHOIX).map(([c, { choix }]) => [c, choix.length]), Object.entries(tailles));
});

test("Chaque choix se dessine, seul et avec les autres", () => {
  const codes = Object.keys(CHOIX).flatMap((c) => CHOIX[c].choix.map((_, k) => changer("0".repeat(nombre), c, k)));
  for (let k = 0; k < 300; k++) codes.push(tirage("joueur" + k));
  for (const c of codes) {
    assert(valide(c), c);
    for (const dessin of [portrait(c), tete(c), camion(c)]) {
      assert.match(dessin, /^<svg.*<\/svg>$/s);
      assert.doesNotMatch(dessin, /undefined|NaN|\[object/, c);
    }
  }
  const c = changer("0".repeat(nombre), "grade", 13);
  assert.equal(grade(c).abrege, "CDT");
  assert.equal(rang(c, "grade"), 13);
});

test("Le tirage de départ est stable, varié, et donne un aspirant", () => {
  const codes = Array.from({ length: 200 }, (_, k) => tirage("id" + k));
  assert.equal(tirage("id3"), codes[3]);
  assert(new Set(codes).size > 195);
  assert(codes.every((c) => lire(c).grade === "aspirant"));
  for (const c of Object.keys(CHOIX)) if (c !== "grade") assert.equal(new Set(codes.map((x) => rang(x, c))).size, tailles[c], c);
});

test("Le joueur change de personnage ; une valeur inconnue est refusée ; le score ne bouge pas", () => {
  const { state, response } = play(undefined, { action: "solo" }, 1e12);
  assert(valide(response.me.avatar));
  const faire = (avatar) => play(structuredClone(state), { action: "avatar", token: response.token, avatar }, 1e12);
  const choix = changer(response.me.avatar, "grade", 3), r = faire(choix);
  assert(r.write);
  assert.equal(r.response.me.avatar, choix);
  assert.equal(r.response.me.score, 0);
  assert.equal(r.state.players[0].avatar, choix);
  // Un choix enregistré qui n’existe plus laisse place au tirage de départ.
  r.state.players[0].avatar = changer(choix, "grade", 14);
  assert.equal(play(r.state, { action: "state", token: response.token }, 1e12).response.me.avatar, response.me.avatar);
  for (const faux of [undefined, 12, "", "0".repeat(nombre - 1), "0".repeat(nombre + 1), changer(choix, "tenue", 2), "<".repeat(nombre), "A" + choix.slice(1), [choix]])
    assert.throws(() => faire(faux), /Personnage inconnu/, String(faux));
});

test("En défi, chacun choisit avant le départ et les autres le voient", () => {
  let { state, response } = play(undefined, { action: "createChallenge", title: "Finale", minutes: 30, name: "Zoé", content: ["barrage"] }, 1e12);
  const faire = (token, action, plus) => {
    const r = play(structuredClone(state), { action, token, ...plus }, 1e12);
    if (r.write) state = r.state;
    return r.response;
  };
  const lou = faire(undefined, "join", { name: "Lou" });
  assert.equal(state.status, "waiting");
  const choix = changer(lou.me.avatar, "camion", 4);
  faire(lou.token, "avatar", { avatar: choix });
  const vue = faire(response.token, "state");
  assert.equal(vue.challenge.board.find((p) => p.name === "Lou").avatar, choix);
  assert.equal(coureurs(vue.challenge, 100).find((c) => c.nom === "Lou").avatar, choix);
});
