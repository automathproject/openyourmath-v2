// Exécuter avec node tests/bareme.js. Une taille est fixée avant de voir la série.
// Pour chaque lot, on compare les trois préfixes des mêmes 40 observations, au
// seuil du dossier (5 %) et, pour mémoire, à 1 % : ce second tableau justifie
// que le dossier 2 ne fasse pas varier son seuil.
import { generate, solve } from "../engine/cases/index.js";
import { params } from "../engine/cases/batch.js";
import { play } from "../engine/game.js";
import assert from "node:assert/strict";
const { rules } = play(null, { action: "solo" }).response;
const N = 100000;
const sizes = [20, 30, 40];
for (const alpha of Object.keys(params.power).map(Number)) {
  const hits = [0, 0, 0];
  let rises = 0;
  for (let j = 0; j < N; j++) {
    const lot = generate("bareme/" + j + "/2", alpha);
    const tests = sizes.map((n) => solve(2, lot, n));
    rises += tests[1].numbers.p > tests[0].numbers.p;
    tests.forEach(({ choices }, i) => {
      hits[i] += (choices.final === "reject") === (lot.mu === 13);
    });
  }
  const expectedScore = (i, budget, cost) => {
    const hitRate = hits[i] / N;
    return (
      rules.base2 +
      rules.bonus2 +
      budget -
      i * cost +
      rules.truth * hitRate -
      rules.fine2 * (1 - hitRate)
    );
  };
  const scores = sizes.map((n, i) => ({
    mesures: n,
    accord: hits[i] / N,
    ancien: expectedScore(i, 30, 15),
    nouveau: expectedScore(i, rules.budget, rules.cost),
  }));
  console.log("Seuil " + alpha * 100 + " %");
  console.table(scores);
  console.log(
    "Fréquence d’une hausse de la p-valeur entre 20 et 30 mesures",
    rises / N,
  );
  assert(
    scores[1].nouveau > scores[0].nouveau &&
      scores[2].nouveau > scores[1].nouveau,
    "Acheter des mesures doit rester rentable à " + alpha,
  );
}
