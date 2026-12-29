import test from "node:test";
import assert from "node:assert/strict";
import { cases } from "../engine/cases/index.js";
import { play } from "../engine/game.js";
import { student, studentDensity, studentQuantile } from "../../commun/engine/maths/distributions.js";

const sum = (a) => a.reduce((s, v) => s + v, 0);

test("Loi de Student : quantile et densité décentrée retrouvent les valeurs connues", () => {
  assert(Math.abs(studentQuantile(0.025, 19) - 2.09302405) < 1e-7);
  assert(Math.abs(studentQuantile(0.05, 39) - 1.684875) < 1e-5);
  // La densité centrée est la dérivée de la fonction de répartition.
  for (const t of [-1.5, 0, 0.7, 3]) {
    const slope = (student(t - 1e-4, 19) - student(t + 1e-4, 19)) / 2e-4;
    assert(Math.abs(studentDensity(t, 19) - slope) < 1e-6, "t = " + t);
  }
});

test("Dossier 1 : le croisement des gardes ne sort qu’avec le verdict", () => {
  const data = cases[1].generate({ seed: "scenario/1" });
  assert.equal(sum(data.held), sum(data.company[1]));
  assert(data.held.every((n, j) => n <= sum(data.time[j])));
  assert(!JSON.stringify(cases[1].describe(data)).includes('"held"'));
  assert.deepEqual(cases[1].debrief(data), { held: data.held });
  // Un dossier tiré avant l’ajout du croisement garde son rapport, sans graphique.
  const { held, ...old } = data;
  assert.equal(cases[1].debrief(old), null);
});

test("Dossier 1 : les heures de garde rendent compte des pertes de la deuxième compagnie", () => {
  const ratios = Array.from({ length: 300 }, (_, j) => {
    const { company, time, held } = cases[1].generate({ seed: "gardes/" + j, alpha: 0.05 });
    return company[1][0] / sum(held.map((n, k) => (n * time[k][0]) / sum(time[k])));
  }).sort((a, b) => a - b);
  assert(ratios[15] > 0.88 && ratios[285] < 1.2, ratios[15] + " à " + ratios[285]);
});

test("Dossier 2 : intervalles, repère de refus et courbes s’accordent avec la correction", () => {
  const d = cases[2];
  for (let j = 0; j < 40; j++) {
    const data = d.generate({ seed: "graphique/" + j });
    for (const n of [20, 30, 40]) {
      const { samples, curves } = d.debrief(data, n);
      assert.deepEqual(samples.map((s) => s.n), [20, 30, 40].filter((k) => k <= n));
      const { lo, hi } = d.solve(data, n).numbers;
      assert(Math.abs(samples[0].lo - lo) < 1e-6 && Math.abs(samples[0].hi - hi) < 1e-6);
      for (const s of samples)
        assert.equal(s.mean > s.critical, d.solve(data, s.n).choices.final === "reject");
      const beyond = (ys) =>
        sum(ys.map((y, k) => (curves.from + k * curves.step > curves.critical ? y * curves.step : 0)));
      assert(Math.abs(beyond(curves.compliant) - 0.05) < 0.01);
      const power = d.publicParams(data).power[n] / 100;
      assert(Math.abs(beyond(curves.defective) - power) < 0.03, n + " : " + beyond(curves.defective));
    }
  }
});

test("Les données des graphiques sont réservées au joueur qui a rendu son verdict", () => {
  const { state, response } = play(null, { action: "solo" });
  const send = (action, args = {}) =>
    play(state, { action, i: 1, token: response.token, ...args }).response;
  assert(!JSON.stringify(send("state")).includes("held"));
  send("method", { method: "khi deux indépendance" });
  const { numbers, choices } = cases[1].solve(state.players[0].cases[1].data);
  const { debrief } = send("verdict", { answers: { ...numbers, ...choices } }).cases[0];
  assert.deepEqual(debrief, { held: state.players[0].cases[1].data.held });
});

// --- Affichage ---------------------------------------------------------------
const { guards, replay, deviation, reportTabs, reportAction } = await import("../public/charts.js");
const { chiP } = await import("../../commun/engine/maths/distributions.js");
const { random } = await import("../../commun/engine/random.js");

const report = (i, seed, n, alpha) => {
  const d = cases[i],
    data = d.generate({ seed, ...(alpha && { alpha }) });
  return { ...d.describe(data, n), answer: d.solve(data, n), debrief: d.debrief?.(data, n) };
};

test("Prévision d’après les gardes : même total et même calcul à la main", () => {
  const g = guards([20, 80, 80, 20], [[3, 97], [25, 175], [5, 95]], [[1, 99], [0, 100], [31, 69], [1, 99]]);
  assert.equal(g.pieces, 200);
  assert.equal(g.observed, 25);
  assert(Math.abs(g.flat - (200 * 33) / 400) < 1e-9);
  assert(Math.abs(g.scheduled - (0.2 + 0 + 24.8 + 0.2)) < 1e-9);
});

// Le χ² simulé avance par pas de 0,1 : sa queue s'écarte d'environ 0,007 de la loi continue.
test("Les journées rejouées retrouvent la p-valeur du khi deux", () => {
  const days = replay(20000, 120, 6, random("journées"));
  for (const counts of [[13, 20, 15, 14, 20, 38], [28, 20, 18, 17, 19, 18]]) {
    const mine = deviation(counts, 20),
      share = days.filter((d) => d >= mine).length / days.length;
    assert(Math.abs(share - chiP(mine / 20, 5)) < 0.02);
  }
});

test("Chaque rapport trace un graphique sans valeur manquante, y compris aux extrêmes", () => {
  for (let j = 0; j < 60; j++)
    for (const [i, n] of [[1], [2, 20], [2, 30], [2, 40], [3]]) {
      const html = reportTabs(report(i, "rendu/" + j, n), i, "<table></table>", 0);
      assert.match(html, /data-act="report:answers"/);
      assert.doesNotMatch(html, /NaN|undefined|Infinity/, i + "/" + j);
    }
  // Sans les données ajoutées, le rapport garde sa forme d'avant.
  assert.equal(reportTabs({ ...report(1, "rendu/1"), debrief: undefined }, 1, "<table></table>", 0), "<table></table>");
});

test("Rejouer des journées range chaque simulation, quel que soit le χ² observé", () => {
  const area = { innerHTML: "", querySelector: () => null };
  const root = { querySelector: () => ({ querySelector: () => area }) };
  const base = report(3, "rendu/1");
  for (const counts of [[20, 20, 20, 20, 20, 20], [28, 20, 18, 17, 19, 18], [13, 20, 15, 14, 20, 38], [70, 10, 10, 10, 10, 10]]) {
    const x = deviation(counts, 20) / 20;
    const c = { ...base, counts, answer: { numbers: { x, p: chiP(x, 5) } } };
    reportAction(root, "replay", "3", { cases: [null, null, c] });
    assert.doesNotMatch(area.innerHTML, /NaN|undefined|Infinity/);
    const days = [...area.innerHTML.matchAll(/class="(mine|ref)"[^>]*><title>[^<]*: (\d+) journées/g)];
    const beyond = Number(area.innerHTML.match(/dont (\d+) avec/)[1]);
    const total = Number(area.innerHTML.match(/aria-label="(\d+) journées/)[1]);
    assert.equal(sum(days.map((d) => +d[2])), total);
    assert.equal(sum(days.filter((d) => d[1] === "mine").map((d) => +d[2])), beyond, "χ² = " + x);
  }
});
