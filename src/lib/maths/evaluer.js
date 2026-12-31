// src/lib/maths/evaluer.js
// Évaluation d'un arbre MathJSON en un point. Seules les notations ci-dessous
// sont admises, et le coût reste proportionnel à la taille de l'arbre.

import { ErreurSaisie, operandes } from "./lecture.js";
import {
  decimal,
  estNul,
  estReel,
  exponentielle,
  oppose,
  produit,
  puissance,
  quotient,
  rationnel,
  reel,
  somme,
} from "./nombres.js";

const replier =
  (operation) =>
  (...a) =>
    a.reduce((x, y) => x && y && operation(x, y));

/** Fonction d'une variable réelle ; `pente` majore l'effet d'un arrondi de l'argument. */
const reelle =
  (f, pente = () => 1) =>
  (a) => {
    if (!estReel(a)) return null;
    const y = f(a.re);
    return reel(y, 0, Math.max(Math.abs(y), a.m * Math.abs(pente(a.re))));
  };

function entierNaturel(a, max) {
  return estReel(a) && Number.isInteger(a.re) && a.re >= 0 && a.re <= max
    ? a.re
    : null;
}
function factorielle(a) {
  const n = entierNaturel(a, 170);
  if (n === null) return null;
  let f = 1n;
  for (let k = 2n; k <= n; k++) f *= k;
  return rationnel(f);
}
function binomial(a, b) {
  const n = entierNaturel(a, 1000);
  const k = entierNaturel(b, 1000);
  if (n === null || k === null) return null;
  let c = 1n;
  for (let i = 1; i <= Math.min(k, n - k); i++)
    c = (c * BigInt(n - i + 1)) / BigInt(i);
  return rationnel(k > n ? 0n : c);
}
function racine(a, n = rationnel(2)) {
  const indice = entierNaturel(n, 1000);
  if (!indice || !estReel(a)) return null;
  if (a.re < 0 && !estNul(a)) {
    if (indice % 2 === 0) return null;
    const r = racine(oppose(a), n);
    return r && oppose(r);
  }
  const x = Math.max(0, a.re);
  const y =
    indice === 2
      ? Math.sqrt(x)
      : indice === 3
        ? Math.cbrt(x)
        : x ** (1 / indice);
  return reel(y, 0, x ? (y * a.m) / x : Math.sqrt(a.m * 1e-13));
}
const logarithme = (f) => (a) =>
  estReel(a) && !estNul(a) && a.re > 0 ? reelle(f, (x) => 1 / x)(a) : null;

const OPERATIONS = {
  Add: replier(somme),
  Subtract: replier((a, b) => somme(a, oppose(b))),
  Negate: oppose,
  Multiply: replier(produit),
  InvisibleOperator: replier(produit),
  Divide: replier(quotient),
  Rational: quotient,
  Power: puissance,
  Square: (a) => produit(a, a),
  Sqrt: (a) => racine(a),
  Root: racine,
  Delimiter: (a) => a,
  Exp: exponentielle,
  Ln: logarithme(Math.log),
  Lb: logarithme(Math.log2),
  Log: (a, base) => {
    if (!base) return logarithme(Math.log10)(a);
    const n = logarithme(Math.log)(a);
    const d = logarithme(Math.log)(base);
    return n && d && quotient(n, d);
  },
  Abs: (a) =>
    a.q ? (a.re < 0 ? oppose(a) : a) : reel(Math.hypot(a.re, a.im), 0, a.m),
  Sin: reelle(Math.sin),
  Cos: reelle(Math.cos),
  Tan: reelle(Math.tan, (x) => 1 / Math.cos(x) ** 2),
  Cot: reelle(
    (x) => 1 / Math.tan(x),
    (x) => 1 / Math.sin(x) ** 2,
  ),
  Arcsin: reelle(Math.asin),
  Arccos: reelle(Math.acos),
  Arctan: reelle(Math.atan),
  Sinh: reelle(Math.sinh, Math.cosh),
  Cosh: reelle(Math.cosh, Math.cosh),
  Tanh: reelle(Math.tanh),
  Arsinh: reelle(Math.asinh),
  Arcosh: reelle(Math.acosh),
  Artanh: reelle(Math.atanh),
  Factorial: factorielle,
  Binomial: binomial,
  Floor: reelle(Math.floor),
};
const COMPLEXES = {
  Conjugate: (a) => ({ ...a, im: -a.im }),
  Real: (a) => reel(a.re, 0, a.m),
  Imaginary: (a) => reel(a.im, 0, a.m),
  Argument: (a) => (estNul(a) ? null : reel(Math.atan2(a.im, a.re), 0, 1)),
};

const CONSTANTES = {
  Pi: reel(Math.PI),
  ExponentialE: reel(Math.E),
  e: reel(Math.E),
};
const CONSTANTES_COMPLEXES = {
  i: reel(0, 1),
  ImaginaryUnit: reel(0, 1),
  j: reel(-0.5, Math.sqrt(3) / 2),
};
// L'analyseur donne un sens à \varphi ; dans un exercice c'est une lettre.
const LETTRES = { GoldenRatio: "varphi" };

/** « X » saisi pour « x », quand une seule des deux casses est attendue. */
export function resoudre(nom, connus) {
  const lettre = LETTRES[nom] ?? nom;
  if (connus.has(lettre)) return lettre;
  const autre =
    lettre === lettre.toLowerCase()
      ? lettre.toUpperCase()
      : lettre.toLowerCase();
  return lettre.length === 1 && connus.has(autre) ? autre : null;
}

const affichage = (nom) =>
  nom === "d_upright" ? "d" : nom.replace(/_upright$/, "");

/**
 * Contrôle les notations de l'arbre et rend ses lettres libres.
 * @param {unknown} arbre
 * @param {{ variables?: Iterable<string>, complexe?: boolean, libres?: boolean }} options
 *   libres : accepter d'autres lettres que `variables` (constantes d'intégration).
 * @returns {string[]} les lettres libres hors de `variables`, dans l'ordre d'apparition
 */
export function controler(
  arbre,
  { variables = [], complexe = false, libres = false } = {},
) {
  const connus = new Set(variables);
  const autres = new Set();
  (function visiter(n) {
    if (typeof n === "number" || typeof n === "bigint") return;
    if (typeof n === "string") {
      if (
        resoudre(n, connus) ||
        Object.hasOwn(CONSTANTES, n) ||
        (complexe && Object.hasOwn(CONSTANTES_COMPLEXES, n))
      )
        return;
      if (/Infinity$/.test(n))
        throw new ErreurSaisie(
          "L’infini n’est pas un nombre : il ne peut pas entrer dans un calcul.",
        );
      if (n === "Nothing") throw new ErreurSaisie("Saisissez une réponse.");
      if (!libres)
        // `lettre` permet à l'appelant de préciser : « remplacez λ par sa valeur ».
        throw Object.assign(
          new ErreurSaisie(
            `La lettre « ${affichage(n)} » n’est pas attendue dans cette réponse.`,
          ),
          { lettre: affichage(n) },
        );
      autres.add(LETTRES[n] ?? n);
      return;
    }
    if (!Array.isArray(n)) {
      if (n?.num === undefined || !decimal(String(n.num)))
        throw new ErreurSaisie("Ce nombre n’est pas compris.");
      return;
    }
    if (n[0] === "Equal")
      throw new ErreurSaisie(
        "Donnez seulement la valeur, sans le signe « = ».",
      );
    if (
      !Object.hasOwn(OPERATIONS, n[0]) &&
      !(complexe && Object.hasOwn(COMPLEXES, n[0]))
    ) {
      throw new ErreurSaisie("Cette notation n’est pas prise en charge ici.");
    }
    if (n[0] === "Delimiter" && Array.isArray(n[1]) && n[1][0] === "Sequence")
      throw new ErreurSaisie("On attend une seule valeur.");
    operandes(n)
      .slice(0, n[0] === "Delimiter" ? 1 : undefined)
      .forEach(visiter);
  })(arbre);
  return [...autres];
}

/**
 * Valeur de l'arbre, ou null là où l'expression n'est pas définie.
 * @param {unknown} arbre arbre déjà passé par `controler`
 * @param {Record<string, import('./nombres.js').Valeur>} [valeurs] valeur de chaque lettre
 * @param {boolean} [complexe]
 */
export function evaluer(arbre, valeurs = {}, complexe = false) {
  const connus = new Set(Object.keys(valeurs));
  return (function calculer(n) {
    if (typeof n === "number")
      return Number.isInteger(n)
        ? rationnel(n)
        : (decimal(String(n)) ?? reel(n));
    if (typeof n === "bigint") return rationnel(n);
    if (typeof n === "string") {
      const lettre = resoudre(n, connus);
      return lettre
        ? valeurs[lettre]
        : (CONSTANTES[n] ?? CONSTANTES_COMPLEXES[n]);
    }
    if (!Array.isArray(n)) return decimal(String(n.num));
    // e^x plutôt qu'une puissance d'un nombre arrondi : exact en 0, admis en complexe.
    if (
      n[0] === "Power" &&
      (n[1] === "e" || n[1] === "ExponentialE") &&
      !connus.has("e")
    )
      return exponentielle(calculer(n[2]));
    const arguments_ = (n[0] === "Delimiter" ? n.slice(1, 2) : n.slice(1)).map(
      calculer,
    );
    if (arguments_.includes(null)) return null;
    const resultat = (OPERATIONS[n[0]] ?? COMPLEXES[n[0]])(...arguments_);
    return resultat && (complexe || estReel(resultat)) ? resultat : null;
  })(arbre);
}
