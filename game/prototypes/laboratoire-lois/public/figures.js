// Repère SVG et figures de l’atelier. Les couleurs sont dans style.css.
const L = 460, H = 270, M = { g: 38, d: 12, h: 10, b: 36 };
const fr = (x) => x.toLocaleString("fr-FR", { maximumFractionDigits: 2 });

function repere({ x: [x0, x1], y: [y0, y1], pasX, pasY, nom, description }, dessin) {
  const X = (x) => M.g + ((x - x0) / (x1 - x0)) * (L - M.g - M.d);
  const Y = (y) => H - M.b - ((y - y0) / (y1 - y0)) * (H - M.h - M.b);
  let s = "";
  for (let x = Math.ceil(x0 / pasX) * pasX; x <= x1 + 1e-9; x += pasX)
    s += `<text x="${X(x)}" y="${H - M.b + 17}" text-anchor="middle">${fr(x)}</text>`;
  for (let y = Math.ceil(y0 / pasY) * pasY; y <= y1 + 1e-9; y += pasY)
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

const TEMPS = { x: [0, 3], pasX: 0.5, nom: "t, en minutes" };

export function courbeRepartition(f) {
  const cadre = { ...TEMPS, y: [-0.2, 1.4], pasY: 0.2 };
  return repere({ ...cadre, description: "Courbe de votre formule entre 0 et 3 minutes" }, (X, Y) =>
    f ? graphe(f, cadre.x, cadre.y, X, Y, "courbe") : "");
}

// Lecture d’un tirage : de U, sur l’axe vertical, à l’instant t où F(t) = U.
export function lectureInverse(F, u, t) {
  const cadre = { ...TEMPS, y: [0, 1], pasY: 0.2 };
  return repere({ ...cadre, description: `Pour U = ${fr(u)}, la courbe de F donne t = ${fr(t)}` }, (X, Y) =>
    graphe(F, cadre.x, [0, 1.001], X, Y, "reference") +
    `<path class="lu" d="M${X(0)} ${Y(u)}H${X(t)}V${Y(0)}"/><circle class="point" cx="${X(t)}" cy="${Y(u)}" r="4"/>`);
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
  const pasY = [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10].find((pas) => vu / pas <= 6) ?? 20;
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
    (trait >= debut && trait <= fin ? `<path class="lu" d="M${X(trait)} ${Y(0)}V${Y(vu)}"/>` : ""));
}
export const horsCadre = (valeurs, { debut, fin }) => valeurs.filter((v) => v < debut || v >= fin).length;
