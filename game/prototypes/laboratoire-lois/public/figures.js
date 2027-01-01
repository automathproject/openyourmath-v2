// Repère SVG et figures de l’atelier. Les couleurs sont dans style.css.
const L = 460, HAUT = 270, M = { g: 38, d: 12, h: 10, b: 36 };
const fr = (x) => (Math.abs(x) < 1e-9 ? 0 : x).toLocaleString("fr-FR", { maximumFractionDigits: 3 });

function repere({ x: [x0, x1], y: [y0, y1], pasX, pasY, texteX = fr, nom, haut: H = HAUT, description }, dessin) {
  const X = (x) => M.g + ((x - x0) / (x1 - x0)) * (L - M.g - M.d);
  const Y = (y) => H - M.b - ((y - y0) / (y1 - y0)) * (H - M.h - M.b);
  let s = "";
  for (let x = Math.ceil(x0 / pasX) * pasX; x <= x1 + 1e-9; x += pasX)
    s += `<text x="${X(x)}" y="${H - M.b + 17}" text-anchor="middle">${texteX(x)}</text>`;
  // Sans pasY, l’axe vertical n’a pas de graduation.
  for (let y = pasY ? Math.ceil(y0 / pasY) * pasY : Infinity; y <= y1 + 1e-9; y += pasY)
    s += `<path class="grille" d="M${M.g} ${Y(y)}H${L - M.d}"/><text x="${M.g - 6}" y="${Y(y) + 4}" text-anchor="end">${fr(y)}</text>`;
  s += dessin(X, Y);
  s += `<path class="axe" d="M${M.g} ${Y(Math.max(0, y0))}H${L - M.d}"/>`;
  s += `<text x="${L - M.d}" y="${H - 3}" text-anchor="end">${nom}</text>`;
  return `<svg viewBox="0 0 ${L} ${H}" role="img" aria-label="${description}">${s}</svg>`;
}

// Graphe d’une fonction, interrompu là où elle sort du cadre ou n’est pas définie.
function graphe(f, [a, b], [c, d], X, Y, classe) {
  let chemin = "", leve = true;
  for (let k = 0; k <= 300; k++) {
    const x = a + ((b - a) * k) / 300, y = f(x);
    if (!Number.isFinite(y) || y < c || y > d) leve = true;
    else {
      chemin += `${leve ? "M" : "L"}${X(x).toFixed(1)} ${Y(y).toFixed(1)}`;
      leve = false;
    }
  }
  return `<path class="${classe}" d="${chemin}"/>`;
}

// Les mêmes tirages de U, sur une ligne par test. lignes : [nom, test].
export function tests(tirages, lignes) {
  const n = lignes.length;
  return repere({ x: [0, 1], y: [0, n], pasX: 0.2, haut: 170, nom: "U", description: `${tirages.length} tirages de U et les véhicules contrôlés par chaque équipe` }, (X, Y) =>
    lignes
      .map(([nom, test], k) => {
        const y = Y(n - k - 0.5);
        return `<path class="grille" d="M${X(0)} ${y}H${X(1)}"/><text x="${X(0) - 10}" y="${y + 4}" text-anchor="end">${nom}</text>` +
          tirages.map((u) => `<circle class="${test(u) ? "dessous" : "dessus"}" cx="${X(u).toFixed(1)}" cy="${y.toFixed(1)}" r="3"/>`).join("");
      })
      .join(""));
}

const TEMPS = { x: [0, 3], pasX: 0.5, nom: "t, en minutes" };

// Courbe de la formule d’un défi, sans la courbe à obtenir. connue : courbe que l’élève a déjà calculée.
export function courbeEssai(f, { x, pasX, nom, description, connue }) {
  const y = [-0.2, 1.4];
  return repere({ x, y, pasX, pasY: 0.2, nom, description }, (X, Y) =>
    (connue ? graphe(connue, x, y, X, Y, "reference") : "") + (f ? graphe(f, x, y, X, Y, "courbe") : ""));
}
export function lectureInverse(F, u, t) {
  const cadre = { ...TEMPS, y: [0, 1], pasY: 0.2 };
  return repere({ ...cadre, description: `Pour U = ${fr(u)}, la courbe de F donne t = ${fr(t)}` }, (X, Y) =>
    graphe(F, cadre.x, [0, 1.001], X, Y, "reference") +
    `<path class="lu" d="M${X(0)} ${Y(u)}H${X(t)}V${Y(0)}"/><circle class="point" cx="${X(t)}" cy="${Y(u)}" r="4"/>`);
}
// points : couples (U, instant lu) ; ceux dont l’instant est dans [a, b[ ressortent.
export function lectureReguliere(F, points, [a, b]) {
  const cadre = { ...TEMPS, y: [0, 1], pasY: 0.2 };
  return repere({ ...cadre, description: `${points.length} valeurs de U lues sur la courbe de F ; fenêtre de ${fr(a)} à ${fr(b)} minutes` }, (X, Y) => {
    const dedans = ([, t]) => t >= a && t < b;
    const trait = ([v, t], classe) => `<path class="${classe}" d="M${X(0)} ${Y(v).toFixed(1)}H${X(t).toFixed(1)}V${Y(0)}"/>`;
    return `<rect class="fenetre" x="${X(a)}" y="${Y(1)}" width="${X(b) - X(a)}" height="${Y(0) - Y(1)}"/>` +
      points.map((p) => trait(p, dedans(p) ? "lu plein" : "lu pale")).join("") +
      `<rect class="bande" x="${X(0) - 3}" y="${Y(F(b))}" width="6" height="${Y(F(a)) - Y(F(b))}"/>` +
      graphe(F, cadre.x, [0, 1.001], X, Y, "reference");
  });
}
// Solution de F(t) = u par dichotomie : la page ne contient pas la formule cherchée.
export function inverser(F, u) {
  let a = 0, b = 50;
  for (let k = 0; k < 60; k++) {
    const m = (a + b) / 2;
    if (F(m) < u) a = m;
    else b = m;
  }
  return a;
}

// cadre : { debut, fin, classes, nom, description, densite, support, hauteur, trait }.
// Toutes les valeurs comptent dans la hauteur des barres, même hors du cadre.
export function histogramme(valeurs, cadre) {
  const { debut, fin, classes, densite, support = [debut, fin], trait } = cadre;
  const largeur = (fin - debut) / classes, effectifs = Array(classes).fill(0);
  for (const v of valeurs ?? []) {
    const k = Math.floor((v - debut) / largeur + 1e-9);
    if (k >= 0 && k < classes) effectifs[k]++;
  }
  const hauteurs = effectifs.map((n) => n / ((valeurs?.length || 1) * largeur));
  // Trois à six graduations, quelle que soit l’échelle.
  const vu = Math.min(cadre.plafond ?? Infinity, Math.max(cadre.hauteur, Math.max(...hauteurs) * 1.08));
  const pasY = [0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10].find((pas) => vu / pas <= 6) ?? 20;
  const pasX = cadre.pasX ?? 1;
  return repere({ x: [debut, fin], y: [0, vu], pasX, pasY, nom: cadre.nom, description: cadre.description }, (X, Y) =>
    hauteurs
      .map((h, k) => {
        const y = Y(Math.min(h, vu));
        return h ? `<rect class="barre" x="${(X(debut + k * largeur) + 0.5).toFixed(1)}" y="${y.toFixed(1)}" width="${(X(debut + largeur) - X(debut) - 1).toFixed(1)}" height="${(Y(0) - y).toFixed(1)}"/>` : "";
      })
      .join("") +
    (densite ? graphe(densite, support, [0, vu], X, Y, "reference") : "") +
    (support[0] > debut ? `<path class="reference" d="M${X(debut)} ${Y(0)}H${X(support[0])}"/>` : "") +
    (support[1] < fin ? `<path class="reference" d="M${X(support[1])} ${Y(0)}H${X(fin)}"/>` : "") +
    (trait >= debut && trait <= fin ? `<path class="lu" d="M${X(trait)} ${Y(0)}V${Y(vu)}"/>` : ""));
}
export const horsCadre = (valeurs, { debut, fin }) => valeurs.filter((v) => v < debut || v >= fin).length;

// ---- Atelier 4 ------------------------------------------------------------

const aire = (h, [a, b], X, Y) => {
  const points = Array.from({ length: 101 }, (_, k) => a + ((b - a) * k) / 100);
  return `<path class="aire" d="M${X(a)} ${Y(0)}${points.map((x) => `L${X(x).toFixed(1)} ${Y(h(x)).toFixed(1)}`).join("")}L${X(b)} ${Y(0)}Z"/>`;
};
const HEURES = { x: [0, 4], pasX: 1, nom: "x, en heures" };

const DEBIT = { ...HEURES, y: [0, 6], pasY: 1, description: "Courbe de h ; l’aire entre 1 et 3 est l’intégrale I" };
export const aireSousCourbe = (h, bornes, cadre = DEBIT) =>
  repere(cadre, (X, Y) => aire(h, bornes, X, Y) + graphe(h, cadre.x, cadre.y, X, Y, "reference"));

// suites : moyennes des n premières valeurs, relevées à des n régulièrement espacés en échelle logarithmique.
export function moyennesCourantes(suites, rangs, I, { haut = 12, pasY = 2, nom = "I" } = {}) {
  // Un peu de place à droite pour la dernière graduation.
  const cadre = { x: [1, 4.15], y: [0, haut] };
  return repere({ ...cadre, pasX: 1, pasY, texteX: (x) => (10 ** x).toLocaleString("fr-FR"), nom: "nombre n de tirages", description: `Moyenne des n premiers tirages, pour trois séries, et valeur de ${nom}` }, (X, Y) =>
    `<path class="lu" d="M${X(1)} ${Y(I)}H${X(4)}"/>` +
    suites
      .map((s) => {
        const visibles = s.map((m, k) => [Math.log10(rangs[k]), m]).filter(([, m]) => m >= cadre.y[0] && m <= cadre.y[1]);
        return visibles.length ? `<path class="courbe fine" d="M${visibles.map(([x, m]) => `${X(x).toFixed(1)} ${Y(m).toFixed(1)}`).join("L")}"/>` : "";
      })
      .join(""));
}

// Un trait vertical par série : l’intervalle [M-e, M+e]. Ceux qui manquent I sont rouges et plus épais.
export function intervalles(series, I, demi) {
  const pasY = [0.05, 0.1, 0.2, 0.5, 1, 2].find((pas) => demi / pas <= 3) ?? 5;
  const y = [I - demi, I + demi], n = series.length;
  return repere({ x: [0, n + 1], y, pasX: 20, pasY, nom: "numéro de la série", description: `${n} moyennes et leurs intervalles, comparés à I` }, (X, Y) => {
    const Yb = (v) => Y(Math.min(y[1], Math.max(y[0], v))).toFixed(1);
    return (
      series
        .map(({ m, e }, k) => {
          const x = X(k + 1).toFixed(1);
          const trait = Number.isFinite(e) ? `<path class="intervalle${Math.abs(m - I) > e ? " manque" : ""}" d="M${x} ${Yb(m - e)}V${Yb(m + e)}"/>` : "";
          return trait + `<circle class="point" cx="${x}" cy="${Yb(m)}" r="1.6"/>`;
        })
        .join("") + `<path class="lu" d="M${X(0)} ${Y(I)}H${X(n + 1)}"/>`
    );
  });
}

export const nuage = (points, h, bornes, m) =>
  repere({ ...HEURES, y: [0, 6], pasY: 1, description: `${points.length} points uniformes dans le rectangle, au-dessus ou au-dessous de la courbe` }, (X, Y) =>
    points.map(([x, y]) => `<circle class="${y <= h(x) ? "dessous" : "dessus"}" cx="${X(x).toFixed(1)}" cy="${Y(y).toFixed(1)}" r="2.2"/>`).join("") +
    `<path class="cadre" d="M${X(bornes[0])} ${Y(0)}V${Y(m)}H${X(bornes[1])}V${Y(0)}"/>` +
    graphe(h, bornes, [0, 6], X, Y, "reference"));

// ---- Atelier 5 ------------------------------------------------------------

// Le terrain vu de dessus : plus la case est claire, plus g est grande. Même échelle sur les deux axes.
export function terrain(g, [a, b]) {
  const pas = 0.1, [bas, haut] = [g(0, 0), g(a, b)];
  return repere({ x: [0, 2.5], y: [0, b], pasX: 0.5, pasY: 0.5, haut: M.h + M.b + ((L - M.g - M.d) * b) / 2.5, nom: "x, en hm ; y vers le haut", description: `Terrain de ${a} sur ${b} hectomètres ; épaisseur de terre de ${fr(bas)} à ${fr(haut)} décimètres` }, (X, Y) => {
    let s = "";
    for (let i = 0; i < Math.round(a / pas); i++)
      for (let j = 0; j < Math.round(b / pas); j++) {
        const part = (g((i + 0.5) * pas, (j + 0.5) * pas) - bas) / (haut - bas);
        s += `<rect class="terre" fill-opacity="${(0.15 + 0.85 * part).toFixed(2)}" x="${X(i * pas).toFixed(1)}" y="${Y((j + 1) * pas).toFixed(1)}" width="${(X(pas) - X(0)).toFixed(1)}" height="${(Y(0) - Y(pas)).toFixed(1)}"/>`;
      }
    return s + `<path class="cadre" d="M${X(0)} ${Y(0)}V${Y(b)}H${X(a)}V${Y(0)}"/><text x="${X(a) + 10}" y="${Y(b) + 14}">${fr(haut)} dm dans ce coin</text><text x="${X(a) + 10}" y="${Y(0) - 8}">${fr(bas)} dm au coin x = 0, y = 0</text>`;
  });
}

// ---- Atelier 6 ------------------------------------------------------------

// Impacts autour du but, à la même échelle sur les deux axes. rayon : cercle à atteindre.
export function impacts(points, rayon, description) {
  const bord = 150, cadre = { x: [-bord, bord], y: [-bord, bord], pasX: 50, pasY: 50, haut: L - M.g - M.d + M.h + M.b };
  return repere({ ...cadre, nom: "X vers l’est, Y vers le nord (m)", description }, (X, Y) =>
    points
      .filter(([x, y]) => Math.abs(x) <= bord && Math.abs(y) <= bord)
      .map(([x, y]) => `<circle class="${Math.hypot(x, y) <= rayon ? "dessous" : "dessus"}" cx="${X(x).toFixed(1)}" cy="${Y(y).toFixed(1)}" r="1.9"/>`)
      .join("") +
    `<circle class="courbe" cx="${X(0)}" cy="${Y(0)}" r="${(X(rayon) - X(0)).toFixed(1)}"/><path class="axe" d="M${X(0) - 6} ${Y(0)}h12M${X(0)} ${Y(0) - 6}v12"/>`);
}
