// Le convoi en défi : missions choisies, tirage commun, nuit finale et course.
import test from "node:test";
import assert from "node:assert/strict";
import { play } from "../engine/game.js";
import missions from "../engine/missions/index.js";
import { coureurs } from "../public/course.js";

const partie = (q) => {
  let { state, response } = play(undefined, { action: "createChallenge", title: "Finale", minutes: 30, name: "Zoé", ...q }, 1e12), now = 1e12;
  return {
    zoe: response.token,
    etat: () => state,
    faire(token, action, plus) {
      const r = play(structuredClone(state), { action, token, ...plus }, (now += 1000));
      if (r.write) state = r.state;
      return r.response;
    },
  };
};
const bonne = (e, c) => (e.gain ? (e.attendu ?? 0) : (e.attendu ?? c.options.indexOf(e.propositions[0].texte)));
const voir = (v, id) => v.missions.find((m) => m.id === id);
function finir(p, token, id) {
  let v = p.faire(token, "state");
  for (const e of missions.find((m) => m.id === id).etapes)
    v = p.faire(token, "answer", { i: e.id, essai: 1, x: bonne(e, voir(v, id).courante) });
  return v;
}

test("Même appareil pour tous les joueurs d’un défi, et le jeu le dit", () => {
  const sortes = new Set();
  for (let k = 0; k < 24; k++) {
    const p = partie({ content: ["appareil"] });
    const jetons = [p.zoe, ...["Lou", "Sam", "Max"].map((name) => p.faire(undefined, "join", { name }).token)];
    p.faire(p.zoe, "launch");
    const paris = jetons.map((t) => {
      let v = p.faire(t, "state");
      for (const e of missions.find((m) => m.id === "appareil").etapes) {
        const { courante } = voir(v, "appareil");
        if (e.id === "appareil-choix") {
          assert.match(courante.partage, /même appareil/);
          assert(!JSON.stringify(v).includes(p.etat().tirage));
          return voir(p.faire(t, "answer", { i: e.id, essai: 1, x: 1 }), "appareil").finies.at(-1).points;
        }
        assert.equal(courante.partage, undefined);
        v = p.faire(t, "answer", { i: e.id, essai: 1, x: bonne(e, courante) });
      }
    });
    assert.equal(new Set(paris).size, 1, "Un même pari rapporte autant à tous");
    sortes.add(paris[0]);
  }
  assert.equal(sortes.size, 2, "Les deux sortes d’appareils sortent encore");
});

test("Hors d’un défi, chacun garde son tirage", () => {
  const { state, response } = play(undefined, { action: "solo" }, 1e12);
  assert.equal(state.tirage, undefined);
  assert(response.missions.every((m) => !m.hors));
});

test("Seules les missions du défi comptent pour la carte, le total et la nuit finale", () => {
  const p = partie({ content: ["barrage", "cible"] });
  const attente = p.faire(p.zoe, "state");
  assert.deepEqual(attente.missions.filter((m) => !m.hors).map((m) => m.id), ["barrage", "cible"]);
  const { maximum } = attente;
  assert.equal(p.faire(p.zoe, "launch").maximum, maximum);
  assert.equal(finir(p, p.zoe, "barrage").epilogue, undefined);
  const fin = finir(p, p.zoe, "cible");
  assert(fin.epilogue.nuit.lignes.length > 0, "Les missions du défi suffisent");
  assert.equal(p.faire(p.zoe, "finish").maximum, maximum);
});

test("La course montre les équipes, ou les premiers et soi-même", () => {
  const board = Array.from({ length: 40 }, (_, k) => ({ id: "j" + k, name: "J" + k, score: 80 - 3 * k }));
  const c = (me, plus) => coureurs({ teams: [], board, me: { id: me }, ...plus }, 80);
  assert.deepEqual(c("j2").map((x) => x.id), ["j0", "j1", "j2", "j3", "j4", "j5"]);
  assert.deepEqual(c("j33").map((x) => x.id), ["j0", "j1", "j2", "j3", "j4", "j33"]);
  // Qui organise sans jouer ne prend pas de voie.
  assert.deepEqual(c("prof").map((x) => x.id), ["j0", "j1", "j2", "j3", "j4", "j5"]);
  assert.equal(c("j33").at(-1).part, 0, "Un score négatif reste au départ");
  assert.equal(coureurs({ teams: [], board: [{ id: "a", name: "A", score: 95 }], me: {} }, 80)[0].part, 1);
  const teams = [{ name: "Bravo", players: 2, score: 40 }, { name: "Alpha", players: 1, score: 20 }, { name: "Delta", players: 0, score: 0 }];
  assert.deepEqual(c("j2", { teams, me: { id: "j2", team: "Alpha" } }).map((x) => [x.nom, x.moi, x.part]), [["Bravo", false, 0.5], ["Alpha", true, 0.25]]);
});
