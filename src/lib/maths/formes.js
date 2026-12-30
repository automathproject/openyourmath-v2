// src/lib/maths/formes.js
// Forme d'une réponse déjà jugée juste : fraction irréductible, valeur exacte,
// expression développée ou factorisée. On lit l'arbre tel que l'élève l'a écrit.
// Chaque contrôle rend null si la forme convient, sinon ce qui manque.

import { evaluer } from "./evaluer.js";
import { egaux, pgcd, rationnel, somme } from "./nombres.js";

const est = (n, ...tetes) => Array.isArray(n) && tetes.includes(n[0]);
const nu = (n) => (est(n, "Delimiter") ? nu(n[1]) : n);
const entier = (n) => {
  n = nu(n);
  if (est(n, "Negate")) n = nu(n[1]);
  if (typeof n === "number" || typeof n === "bigint")
    return Number.isInteger(Number(n)) ? BigInt(n) : null;
  return n?.num !== undefined && /^\d+$/.test(String(n.num))
    ? BigInt(n.num)
    : null;
};

/** Vrai si l'arbre contient un nombre à virgule. */
export function aDecimales(n) {
  if (Array.isArray(n)) return n.slice(1).some(aDecimales);
  if (typeof n === "number") return !Number.isInteger(n);
  return n?.num !== undefined && /[.e]/i.test(String(n.num));
}

/** Nombre de chiffres après la virgule d'un décimal écrit seul, sinon null. */
export function chiffres(arbre) {
  let n = nu(arbre);
  if (est(n, "Negate")) n = nu(n[1]);
  const texte = typeof n === "number" ? String(n) : n?.num;
  const m = /^\d*\.(\d+)$/.exec(String(texte ?? ""));
  return m ? m[1].length : null;
}

export function irreductible(arbre) {
  let n = nu(arbre);
  if (est(n, "Negate")) n = nu(n[1]);
  if (entier(n) !== null) return null;
  if (!est(n, "Divide", "Rational"))
    return "La valeur est juste. Donnez-la sous forme de fraction irréductible.";
  const [a, b] = [entier(n[1]), entier(n[2])];
  if (a === null || b === null)
    return "La valeur est juste. Donnez-la sous forme de fraction irréductible.";
  return pgcd(a, b) === 1n && b !== 1n
    ? null
    : "La valeur est juste, mais la fraction se simplifie encore.";
}

const depend = (n, x) =>
  Array.isArray(n)
    ? n.slice(1).some((o) => depend(o, x))
    : typeof n === "string" && n.toLowerCase() === x.toLowerCase();

export function developpee(arbre, x) {
  const message =
    "L’expression est juste, mais elle n’est pas entièrement développée.";
  const sommeEnX = (n) => est(nu(n), "Add", "Subtract") && depend(n, x);
  return (function visiter(n) {
    if (!Array.isArray(n)) return null;
    if (est(n, "Multiply", "InvisibleOperator") && n.slice(1).some(sommeEnX))
      return message;
    if (est(n, "Power", "Square") && sommeEnX(n[1])) return message;
    if (est(n, "Negate", "Divide") && sommeEnX(n[1])) return message;
    for (const o of n.slice(1)) if (visiter(o)) return message;
    return null;
  })(arbre);
}

/** Facteurs de l'arbre, exposants entiers et signes retirés. */
function facteurs(n) {
  n = nu(n);
  if (est(n, "Multiply", "InvisibleOperator"))
    return n.slice(1).flatMap(facteurs);
  if (est(n, "Negate")) return facteurs(n[1]);
  if (est(n, "Power") && entier(n[2]) !== null) return facteurs(n[1]);
  if (est(n, "Divide")) return [...facteurs(n[1]), ...facteurs(n[2])];
  return [n];
}

/** Coefficients [c, b, a] d'un facteur de degré au plus 2, sinon null. */
function trinome(n, x, complexe) {
  const v = [0, 1, 2, 3, 4, 5].map((k) =>
    evaluer(n, { [x]: rationnel(k) }, complexe),
  );
  if (v.includes(null)) return null;
  const tierces = v.slice(3).map((_, k) => {
    const g = somme(v[k + 3], produitEntier(v[k + 1], 3));
    const d = somme(v[k], produitEntier(v[k + 2], 3));
    return g && d && egaux(g, d);
  });
  if (tierces.includes(false) || tierces.includes(null)) return null;
  const a = {
    re: (v[2].re - 2 * v[1].re + v[0].re) / 2,
    im: (v[2].im - 2 * v[1].im + v[0].im) / 2,
  };
  const b = { re: v[1].re - v[0].re - a.re, im: v[1].im - v[0].im - a.im };
  return [v[0], b, a];
}
const produitEntier = (a, k) => ({
  re: a.re * k,
  im: a.im * k,
  q: a.q && [a.q[0] * BigInt(k), a.q[1]],
  m: a.m * k,
});

/**
 * Produit de facteurs irréductibles : degré 1, ou degré 2 sans racine réelle
 * lorsqu'on factorise sur R.
 */
export function factorisee(arbre, x, complexe = false) {
  const message =
    "L’expression est juste, mais elle n’est pas entièrement factorisée.";
  for (const f of facteurs(arbre)) {
    if (!depend(f, x)) continue;
    const t = trinome(f, x, complexe);
    if (!t) return message;
    const [c, b, a] = t;
    const echelle = Math.max(
      Math.hypot(a.re, a.im),
      Math.hypot(b.re, b.im),
      Math.hypot(c.re, c.im),
    );
    if (Math.hypot(a.re, a.im) <= 1e-10 * echelle) continue;
    if (complexe || b.re * b.re - 4 * a.re * c.re >= -1e-9 * echelle * echelle)
      return message;
  }
  return null;
}
