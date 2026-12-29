// Graphiques du rapport de la colonelle, affichés après le verdict seulement.
// Or : les données de l'élève. Bleu : ce qu'on attend sous l'hypothèse testée.
// Vert : un lot défectueux. Chaque valeur utile est aussi écrite en toutes lettres.
import { esc, fr, val } from "./kit/forms.js";

const sum = (a) => a.reduce((s, v) => s + v, 0);
const L = 600;
const svg = (height, description, body) =>
  `<div class="chart-box"><svg viewBox="0 0 ${L} ${height}" role="img" aria-label="${esc(description)}">${body}</svg></div>`;
const text = (x, y, label, anchor = "middle", kind = "") =>
  `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}"${kind && ` class="${kind}"`}>${label}</text>`;
const line = (x1, y1, x2, y2, kind) =>
  `<path class="${kind}" d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}"/>`;
// Colonne posée sur l'axe, au sommet arrondi.
function column(x, y, width, base, kind, title) {
  const r = Math.min(4, width / 2, base - y);
  return `<path class="${kind}" d="M${x.toFixed(1)} ${base}V${(y + r).toFixed(1)}q0 ${-r} ${r} ${-r}H${(x + width - r).toFixed(1)}q${r} 0 ${r} ${r}V${base}Z"><title>${esc(title)}</title></path>`;
}
const signed = (x) => (x < 0 ? "−" : "+") + fr(Math.abs(x), 1);

// Dossier 1. Pertes de la deuxième compagnie, comparées à deux prévisions : le
// même risque pour toutes les pièces, puis le risque de chaque créneau de garde.
// Comparer directement les taux de 2 h à 4 h serait trompeur : les deux autres
// compagnies n'y gardent qu'une vingtaine de pièces.
export function guards(held, company, time) {
  const total = sum(company.flat()),
    lost = sum(company.map((r) => r[0])),
    pieces = sum(held),
    slots = held.map((n, j) => {
      const rate = time[j][0] / sum(time[j]);
      return { n, rate, expected: n * rate };
    });
  return {
    pieces,
    slots,
    observed: company[1][0],
    flat: (pieces * lost) / total,
    scheduled: sum(slots.map((s) => s.expected)),
  };
}
function losses(c) {
  if (!c.debrief) return "";
  const g = guards(c.debrief.held, c.company, c.time);
  const names = c.sheet.tables[1].slice(2).map((row) => row[0]);
  const top = Math.max(g.observed, g.flat, g.scheduled);
  const bar = (label, value, kind) =>
    `<div class="bar-row"><span>${label}</span><div class="bar-track"><i class="${kind}" style="width:${((100 * value) / top).toFixed(1)}%"></i><b>${fr(value, 1)}</b></div></div>`;
  const before = g.observed - g.flat,
    after = g.observed - g.scheduled;
  return `<h3>Pertes de la deuxième compagnie, prévues et observées</h3>
  <div class="bars">${bar("Prévues si toutes les pièces couraient le même risque", g.flat, "ref")}${bar("Prévues d’après ses heures de garde", g.scheduled, "ref")}${bar("Observées", g.observed, "mine")}</div>
  <p>Sans regarder l’heure, l’écart à la prévision est de <strong>${signed(before)}</strong>. En tenant compte de ses heures de garde, il passe à <strong>${signed(after)}</strong>. ${Math.abs(after) <= 0.35 * before ? "L’heure rend compte de l’essentiel de l’excès." : "L’heure rend compte d’une partie de l’excès."}</p>
  <div class="scroll"><table><thead><tr><th>Créneau</th><th>Pièces gardées par la compagnie 2</th><th>Taux de perte du créneau</th><th>Pertes prévues</th></tr></thead><tbody>${g.slots
    .map(({ n, rate, expected }, j) => `<tr><td>${esc(names[j])}</td><td>${n}</td><td>${fr(100 * rate, 1)} %</td><td>${fr(expected, 1)}</td></tr>`)
    .join("")}<tr><td><b>Total</b></td><td><b>${g.pieces}</b></td><td></td><td><b>${fr(g.scheduled, 1)}</b></td></tr></tbody></table></div>
  <small>Pertes prévues = pièces gardées × taux de perte du créneau, toutes compagnies réunies. Vos deux registres ne donnaient pas les pièces gardées par créneau.</small>`;
}

// Dossier 2. Pour chaque taille : moyenne, intervalle à 95 % et moyenne à
// dépasser pour refuser. Puis la puissance, lue sur les deux lois de t.
function batch(c) {
  if (!c.debrief) return "";
  const { samples, curves } = c.debrief,
    { limit, defective, sigma, power } = c.params;
  const from = Math.floor(Math.min(limit, ...samples.map((s) => s.lo)) * 2) / 2,
    to = Math.ceil(Math.max(limit, ...samples.map((s) => s.hi)) * 2) / 2;
  const x0 = 104, x1 = L - 28, X = (v) => x0 + ((v - from) / (to - from)) * (x1 - x0);
  const row = 32, base = 26 + samples.length * row;
  const ticks = [];
  for (let v = Math.ceil(from); v <= to; v++) ticks.push(v);
  const intervals = svg(
    base + 24,
    samples.map((s) => `${s.n} mesures : moyenne ${fr(s.mean, 2)} cm, intervalle de ${fr(s.lo, 2)} à ${fr(s.hi, 2)} cm, refus au-delà de ${fr(s.critical, 2)} cm`).join(". "),
    ticks.map((v) => line(X(v), 22, X(v), base, "grid") + text(X(v), base + 17, v + (v === ticks.at(-1) ? " cm" : ""))).join("") +
      line(X(limit), 18, X(limit), base, "limit") +
      text(X(limit), 12, "limite du contrat") +
      samples
        .map((s, j) => {
          const y = 22 + (j + 0.5) * row;
          return `<g><title>${s.n} mesures · moyenne ${fr(s.mean, 2)} cm · intervalle [${fr(s.lo, 2)} ; ${fr(s.hi, 2)}] · refus au-delà de ${fr(s.critical, 2)} cm</title><rect class="hit" x="0" y="${y - row / 2}" width="${L}" height="${row}"/>${text(x0 - 12, y + 5, s.n + " mesures", "end")}${line(X(s.lo), y, X(s.hi), y, "interval")}${line(X(s.critical), y - 10, X(s.critical), y + 10, "critical")}<circle class="mine ring" cx="${X(s.mean).toFixed(1)}" cy="${y}" r="6"/></g>`;
        })
        .join(""),
  );
  const last = samples.at(-1),
    refused = last.mean > last.critical;

  const H = 196, floor = 164, { from: t0, step, critical, compliant, defective: bad } = curves;
  const end = t0 + (compliant.length - 1) * step,
    top = Math.max(...compliant, ...bad);
  const T = (t) => 8 + ((t - t0) / (end - t0)) * (L - 16),
    Y = (y) => floor - (y / top) * (floor - 42);
  const path = (ys) => "M" + ys.map((y, k) => T(t0 + k * step).toFixed(1) + " " + Y(y).toFixed(1)).join("L");
  // Surface sous la courbe au-delà du repère de refus.
  const tail = (ys) => {
    const at = (critical - t0) / step,
      k = Math.ceil(at),
      edge = ys[k - 1] + (ys[k] - ys[k - 1]) * (at - k + 1);
    const points = ys.slice(k).map((y, j) => T(t0 + (k + j) * step).toFixed(1) + " " + Y(y).toFixed(1));
    return `M${T(critical).toFixed(1)} ${floor}V${Y(edge).toFixed(1)}L${points.join("L")}V${floor}Z`;
  };
  const summit = (ys) => T(t0 + ys.indexOf(Math.max(...ys)) * step);
  const t = c.answer.numbers.t,
    shownT = Math.min(end, Math.max(t0, t));
  const curve = svg(
    H,
    `Avec ${last.n} mesures, on refuse le lot si la statistique dépasse ${fr(critical, 2)}. Cela arrive dans ${power[last.n]} % des lots de moyenne ${defective} cm et ${c.sheet.threshold} des lots de moyenne ${limit} cm. La vôtre vaut ${fr(t, 2)}.`,
    `<path class="area bad" d="${tail(bad)}"/><path class="area ok" d="${tail(compliant)}"/>` +
      line(8, floor, L - 8, floor, "axis") +
      `<path class="curve ok" d="${path(compliant)}"/><path class="curve bad" d="${path(bad)}"/>` +
      text(summit(compliant) - 14, 34, `Lots de moyenne ${limit} cm`, "end") +
      text(summit(bad) + 14, 34, `Lots de moyenne ${defective} cm`, "start") +
      line(T(critical), 2, T(critical), floor + 5, "critical") +
      text(T(critical) + 8, 13, "refus →", "start") +
      `<circle class="mine ring" cx="${T(shownT).toFixed(1)}" cy="${floor}" r="6"/>` +
      text(Math.min(L - 60, Math.max(60, T(shownT))), floor + 24, `votre t = ${fr(t, 2)}`),
  );
  return `<h3>Votre moyenne et la limite de ${limit} cm</h3>
  <ul class="legend"><li><i class="dot mine"></i>Moyenne et intervalle à 95 %</li><li><i class="tick"></i>Moyenne à dépasser pour refuser</li></ul>
  ${intervals}
  <p>Avec ${last.n} mesures, votre moyenne (${fr(last.mean, 2)} cm) ${refused ? "dépasse" : "ne dépasse pas"} le repère de refus (${fr(last.critical, 2)} cm). Dépasser ${limit} cm ne suffit pas : il faut dépasser ce que le hasard explique.</p>
  <h3>La puissance avec ${last.n} mesures</h3>
  ${curve}
  <p>À droite du trait, on refuse le lot. La surface verte est la puissance, <strong>${power[last.n]} %</strong> ; la bleue est le seuil, ${c.sheet.threshold}. La partie de la courbe verte à gauche du trait correspond aux mauvais lots acceptés.</p>
  <small>Courbes calculées avec une dispersion supposée de ${fr(sigma)} cm, celle de la jauge.</small>`;
}

// Dossier 3. Journées sans anomalie rejouées dans le navigateur. Les khi deux
// sont comparés en entiers (somme des carrés des écarts) : aucun arrondi.
export const deviation = (counts, expected) => sum(counts.map((n) => (n - expected) ** 2));
export function replay(days, alerts, slots, random = Math.random) {
  return Array.from({ length: days }, () => {
    const counts = Array(slots).fill(0);
    for (let j = 0; j < alerts; j++) counts[Math.floor(random() * slots)]++;
    return deviation(counts, alerts / slots);
  });
}
const thousands = (n) => n.toLocaleString("fr-FR");
const batchOfDays = 1000,
  mostDays = 10000;
let simulated = [];
function radar(c) {
  const { counts } = c,
    { alerts, slots } = c.params,
    expected = alerts / slots;
  const names = c.sheet.tables[0].slice(2).map((row) => row[0]);
  const floor = 132, top = Math.max(...counts), band = (L - 30) / slots,
    Y = (n) => floor - (n / top) * (floor - 24);
  const journal = svg(
    158,
    "Alertes par tranche : " + counts.map((n, j) => names[j] + ", " + n).join(" ; ") + ". Attendu : " + fr(expected) + " par tranche.",
    counts
      .map((n, j) => {
        const middle = 15 + (j + 0.5) * band;
        return column(middle - 12, Y(n), 24, floor, "mine", `${names[j]} : ${n} alertes, contribution ${fr((n - expected) ** 2 / expected, 2)}`) + text(middle, floor + 18, esc(names[j]));
      })
      .join("") +
      line(8, floor, L - 8, floor, "axis") +
      line(8, Y(expected), L - 8, Y(expected), "limit") +
      counts.map((n, j) => text(15 + (j + 0.5) * band, Y(n) - 6, n, "middle", "strong")).join(""),
  );
  return `<h3>Votre journal et les ${fr(expected)} alertes attendues par tranche</h3>${journal}
  <h3>Et si rien d’anormal ne s’était passé ?</h3><div class="replay">${replayView(c)}</div>`;
}
function replayView(c) {
  const { alerts, slots } = c.params,
    expected = alerts / slots,
    mine = deviation(c.counts, expected),
    x = mine / expected,
    days = simulated.length;
  const button = days < mostDays
    ? `<button type="button" class="small" data-act="replay:3">Rejouer ${thousands(batchOfDays)} journées ${days ? "de plus" : "sans anomalie"}</button>`
    : "";
  if (!days)
    return `<p>Votre χ² vaut ${fr(x, 2)}. Faites rejouer des journées où les ${slots} tranches ont la même probabilité, puis comptez celles dont le χ² est au moins aussi grand.</p>${button}`;
  const beyond = simulated.filter((d) => d >= mine).length;
  // Une limite de classe tombe sur le χ² de l'élève : les deux couleurs ne se mélangent pas.
  const end = Math.max(20, Math.ceil(x) + 3),
    width = end > 40 ? 2 : 1;
  const start = (mine / expected) % width,
    bins = Array(Math.ceil((end - start) / width) + 1).fill(0);
  for (const d of simulated) {
    const k = Math.floor((d - mine) / expected / width + 1e-9) + Math.round((x - start) / width) + 1;
    bins[Math.min(bins.length - 1, Math.max(0, k))]++;
  }
  const floor = 132, top = Math.max(...bins),
    X = (v) => 8 + (Math.min(end, v) / end) * (L - 16),
    Y = (n) => floor - (n / top) * (floor - 30);
  const bars = bins
    .map((n, k) => {
      const lo = Math.max(0, start + (k - 1) * width),
        hi = start + k * width;
      if (!n || lo >= end) return "";
      return column(X(lo) + 1, Y(n), Math.max(1, X(hi) - X(lo) - 2), floor, lo >= x - 1e-9 ? "mine" : "ref", `χ² ${k === bins.length - 1 ? "d’au moins " + fr(lo, 1) : "de " + fr(lo, 1) + " à " + fr(hi, 1)} : ${n} journées`);
    })
    .join("");
  const ticks = Array.from({ length: Math.floor(end / 5) + 1 }, (_, k) => 5 * k).filter((v) => end <= 40 || v % 10 === 0);
  const side = X(x) > L - 150;
  const chart = svg(
    156,
    `${days} journées simulées, dont ${beyond} avec un χ² d’au moins ${fr(x, 2)}.`,
    bars + line(8, floor, L - 8, floor, "axis") +
      ticks.map((v) => text(X(v), floor + 18, v, v === 0 ? "start" : v === end ? "end" : "middle")).join("") +
      line(X(x), 16, X(x), floor, "critical") +
      text(X(x) + (side ? -8 : 8), 24, "votre χ² = " + fr(x, 2), side ? "end" : "start"),
  );
  const count = beyond
    ? `<strong>${thousands(beyond)}</strong> ${beyond > 1 ? "ont" : "a"} un χ² au moins aussi grand que le vôtre (en or), soit ${fr((100 * beyond) / days, 1)} %`
    : "<strong>aucune</strong> n’a un χ² aussi grand que le vôtre";
  return `${chart}<p>Sur ${thousands(days)} journées simulées sans anomalie, ${count}. Votre p-valeur, ${val(c.answer.numbers.p)}, estime cette même proportion par la loi du khi deux.</p>${button}`;
}

const charts = { 1: losses, 2: batch, 3: radar };
// Colonne de droite du rapport : le graphique d'abord, les réponses à côté. Le
// choix reste le même quand la page est redessinée.
const chosen = new Map();
export function reportTabs(c, i, answers, wrong) {
  const chart = charts[i]?.(c);
  if (!chart) return answers;
  const view = chosen.get(i) ?? "chart";
  const tab = (id, label) =>
    `<button type="button" class="small${view === id ? " on" : ""}" data-act="report:${id}" aria-pressed="${view === id}">${label}</button>`;
  return `<div class="report-view" data-case="${i}" data-view="${view}"><div class="actions compact report-tabs">${tab("chart", "Graphique")}${tab("answers", "Réponses" + (wrong ? " · " + wrong + " à revoir" : ""))}</div>
  <div class="chart">${chart}</div><div class="report-answers">${answers}</div></div>`;
}
export function reportAction(root, action, value, data) {
  const view = root.querySelector(".report-view");
  if (!view) return;
  if (action === "replay") {
    const c = data.cases[2];
    simulated = simulated.concat(replay(batchOfDays, c.params.alerts, c.params.slots));
    const area = view.querySelector(".replay");
    area.innerHTML = replayView(c);
    area.querySelector("button")?.focus({ preventScroll: true });
    return;
  }
  chosen.set(Number(view.dataset.case), value);
  view.dataset.view = value;
  for (const button of view.querySelectorAll(".report-tabs button")) {
    const on = button.dataset.act === "report:" + value;
    button.classList.toggle("on", on);
    button.setAttribute("aria-pressed", String(on));
  }
}
