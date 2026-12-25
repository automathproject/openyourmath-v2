// Le défi : missions ouvertes au départ, indication offerte sans perdre le bonus.
import test from "node:test";
import assert from "node:assert/strict";
import { play, scenario } from "../engine/game.js";
import { MISSIONS } from "../public/defi.js";
import missions from "../engine/missions/index.js";

const creer = (q) => {
  let { state, response } = play(undefined, { action: "createChallenge", title: "Finale", minutes: 30, content: ["barrage"], name: "Zoé", ...q }, 1e12);
  const partie = { zoe: response.token, now: 1e12 };
  partie.faire = (token, action, plus) => {
    const copie = structuredClone(state);
    const r = play(copie, { action, token, ...plus }, (partie.now += 1000));
    if (r.write) state = r.state;
    return r.response;
  };
  partie.id = (nom) => state.players.find((p) => p.name === nom).id;
  return partie;
};
const juste = (e, courante) => e.attendu ?? courante.options.indexOf(e.propositions[0].texte);

test("L’interface et le moteur proposent les mêmes missions", () => {
  assert.deepEqual(MISSIONS, scenario.challenge.contents);
});

test("Seules les missions choisies s’ouvrent, au départ ; le classement montre tout le monde", () => {
  const p = creer(), lou = p.faire(undefined, "join", { name: "Lou" }).token;
  assert(p.faire(lou, "state").missions.every((m) => m.ferme));
  const v = p.faire(p.zoe, "launch");
  assert.deepEqual(v.missions.filter((m) => !m.ferme).map((m) => m.id), ["barrage"]);
  assert.deepEqual(v.challenge.board.map((x) => x.name), ["Zoé", "Lou"]);
  // Un joueur créateur ne reçoit ni la vue enseignant, ni ses solutions.
  assert.equal(v.teacher, false);
  assert.equal(v.players, undefined);
});

test("Bilan : chaque étape et chaque désaccord des missions choisies, essais compris", () => {
  const barrage = missions.find((m) => m.id === "barrage");
  const p = creer(), [e] = barrage.etapes;
  p.faire(p.zoe, "launch");
  const { courante } = p.faire(p.zoe, "state").missions[1], bon = juste(e, courante);
  const faux = e.attendu === undefined ? (bon + 1) % courante.options.length : e.attendu / 2;
  p.faire(p.zoe, "answer", { i: e.id, essai: 1, x: faux });
  p.faire(p.zoe, "answer", { i: e.id, essai: 2, x: bon });
  const total = p.faire(p.zoe, "finish").challenge.total;
  const { questions, answers } = p.faire(p.zoe, "report");
  assert.equal(questions.length, total);
  assert.deepEqual([questions[0].later, questions[0].solution, questions[0].errors.length], [1, e.solution, 1]);
  assert.deepEqual(answers[p.id("Zoé")][e.id].tries.map((t) => t.ok), [false, true]);
  assert(questions.slice(1).every((q) => q.solution === undefined));
  // Le suivi compte les étapes de la mission, sans son désaccord.
  const { groups, players } = p.faire(p.zoe, "progress");
  assert.deepEqual(groups, [{ title: "2. Le barrage", total: barrage.etapes.length }]);
  assert.deepEqual(players[p.id("Zoé")], [{ done: 1, started: true }]);
});

test("Une méthode offerte garde le bonus de rapidité, une méthode demandée le perd", () => {
  const barrage = missions.find((m) => m.id === "barrage");
  for (const offerte of [true, false]) {
    const p = creer(), lou = p.faire(undefined, "join", { name: "Lou" }).token;
    p.faire(p.zoe, "launch");
    const jouer = (token, e) => {
      const c = p.faire(token, "state").missions[1].courante;
      return p.faire(token, "answer", { i: e.id, essai: 1, x: juste(e, c) });
    };
    const [premiere, ...suite] = barrage.etapes;
    p.faire(lou, "chrono", { i: "barrage" });
    if (offerte) {
      const to = p.id("Lou");
      assert.throws(() => p.faire(p.zoe, "offer", { to, i: premiere.id }), /plus utile/);
      jouer(p.zoe, premiere);
      assert.deepEqual(p.faire(p.zoe, "helpable", { to }).options, [{ i: premiere.id, label: "Mission 2 · étape 1" }]);
      p.faire(p.zoe, "offer", { to, i: premiere.id });
      const [cadeau] = p.faire(lou, "state").challenge.me.inbox;
      const { radio } = p.faire(lou, "openGift", { gift: cadeau.id }).missions[1].courante;
      assert.equal(radio.recus.length, 2);
    } else for (const niveau of [1, 2]) p.faire(lou, "appel", { i: premiere.id, niveau });
    jouer(lou, premiere);
    let v;
    for (const e of suite) v = jouer(lou, e);
    assert.equal(v.missions[1].bonus, offerte ? 8 : undefined);
    assert.equal(v.challenge.feed[0].text, "2. Le barrage");
  }
});
