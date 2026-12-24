import test from "node:test";
import assert from "node:assert/strict";
import refs from "../exercices/references.json" with { type: "json" };
import mission, { aire, dedans, parametres, serie, simuler, tirages } from "../engine/missions/croissant.js";
import missions from "../engine/missions/index.js";
import { play } from "../engine/game.js";

const etape = Object.fromEntries(mission.etapes.map((e) => [e.id, e]));

test("La zone tient dans le rectangle de la carte, et son aire est connue", () => {
  assert.deepEqual(refs.croissant.data, parametres);
  const n = 1000;
  let c = 0;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const x = (i + 0.5) / n, y = (j + 0.5) / n;
      if (!dedans(x, y)) continue;
      c++;
      assert(Math.abs(x - 0.5) <= 0.25 && Math.abs(y - 0.675) <= 0.1, x + " " + y);
    }
  assert(Math.abs(c / n ** 2 - aire) < 2e-4, c / n ** 2 + " " + aire);
});
test("18 000 tirages · la précision est tenue sur 100 séries", () => {
  assert.equal(tirages, 18000);
  const echecs = Array.from({ length: 100 }, (_, k) => serie("serie/" + k) / tirages).filter((m) => Math.abs(m - aire) >= 0.01);
  assert(echecs.length <= 5);
  const b = simuler("bilan");
  assert.equal(b.releves.at(-1)[0], tirages);
  assert(Math.abs(b.releves.at(-1)[1] - b.touches / tirages) < 1e-5);
});
test("Réponses · inégalité stricte acceptée, erreurs reconnues", () => {
  const e = etape["croissant-tirages"];
  // Un calcul saisi peut laisser une erreur d’arrondi minuscule.
  for (const x of [18000, 18001, 0.09 / (0.05 * 0.01 ** 2)]) assert(e.corriger({}, x), String(x));
  for (const x of [17999, 18002, 50000, 500]) assert(!e.corriger({}, x));
  assert.match(e.commenter({}, 50000), /trois fois/);
  assert.match(e.commenter({}, 0.25 / (0.05 * 0.01 ** 2)), /trois fois/);
  assert.match(e.commenter({}, 500), /sergent/);
  assert.match(e.commenter({}, 3458), /central limite/);
  assert.match(e.commenter({}, 10000), /9 %/);
  assert.match(e.commenter({}, 30000), /en trop/);
});
test("Lecture · même comptage à chaque affichage, puis épilogue du jeu", () => {
  let { state, response: v } = play(null, { action: "solo" });
  const token = v.token;
  const contextes = new Set();
  for (const m of missions)
    for (const e of m.etapes) {
      assert.equal(v.epilogue, undefined);
      const c = v.missions.find((x) => x.id === m.id).courante;
      if (c.id === "croissant-lecture") {
        contextes.add(c.contexte);
        ({ state, response: v } = play(state, { action: "state", token }));
        contextes.add(v.missions.find((x) => x.id === m.id).courante.contexte);
      }
      const x = e.gain ? (e.attendu ?? 0) : (e.attendu ?? c.options.indexOf(e.propositions[0].texte));
      ({ state, response: v } = play(state, { action: "answer", token, i: c.id, essai: 1, x }));
    }
  assert.equal(contextes.size, 1);
  assert.match([...contextes][0], /Sur 18 000 points, \d{3} tombent.*\$0\{,\}03\d\d\$/);
  assert.match(v.epilogue.texte, /hypothèses/);
});
