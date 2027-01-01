// Les personnages dans le jeu : valeur contrôlée, sans effet sur la partie. Dessins et listes : tests du socle.
import test from "node:test";
import assert from "node:assert/strict";
import { play } from "../engine/game.js";
import { tailles } from "../../commun/engine/personnage.js";
import { changer, valide } from "../../commun/public/personnage.js";
import { coureurs } from "../public/course.js";

const nombre = Object.keys(tailles).length;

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
