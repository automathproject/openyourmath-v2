// src/lib/maths/compiler.js
// Une saisie changée en fonction de nombres ordinaires, pour tracer une courbe ou
// simuler : evaluer.js garde des fractions exactes et des ordres de grandeur, ce
// qui est trop lent sur des dizaines de milliers de valeurs.
//
//   const f = compiler('2\\sqrt n(M-0{,}5)', ['M', 'n']);
//   f.en(0.7, 9)       // 1.2
//   f.contient('n')    // true
//
// Ne sert pas à juger une égalité : verifier.js le fait, sans erreur d'arrondi.

import { lire, operandes } from "./lecture.js";
import { controler, resoudre } from "./evaluer.js";

// Mêmes limites que dans evaluer.js : un grand entier bloquerait le calcul.
const factorielle = (n) => {
  if (!Number.isInteger(n) || n < 0 || n > 170) return NaN;
  let f = 1;
  for (let k = 2; k <= n; k++) f *= k;
  return f;
};
const binomial = (n, k) => {
  if (![n, k].every((x) => Number.isInteger(x) && x >= 0 && x <= 1000))
    return NaN;
  let c = 1;
  for (let i = 1; i <= k; i++) c *= (n - i + 1) / i;
  return Math.round(c);
};
const racine = (a, n = 2) =>
  n === 2
    ? Math.sqrt(a)
    : a < 0 && n % 2 === 1
      ? -((-a) ** (1 / n))
      : a ** (1 / n);
// Hors de l'ensemble de définition : NaN, même là où le flottant donnerait ±∞.
const quotient = (a, b) => (b === 0 ? NaN : a / b);
const positif = (f) => (x) => (x > 0 ? f(x) : NaN);
const ln = positif(Math.log);

const OPERATIONS = {
  Add: (a, b) => a + b,
  Subtract: (a, b) => a - b,
  Negate: (a) => -a,
  Multiply: (a, b) => a * b,
  InvisibleOperator: (a, b) => a * b,
  Divide: quotient,
  Rational: quotient,
  Power: (a, b) => (a === 0 && b < 0 ? NaN : a ** b),
  Square: (a) => a * a,
  Sqrt: Math.sqrt,
  Root: racine,
  Delimiter: (a) => a,
  Exp: Math.exp,
  Ln: ln,
  Lb: positif(Math.log2),
  Log: (a, base) =>
    base === undefined ? positif(Math.log10)(a) : quotient(ln(a), ln(base)),
  Abs: Math.abs,
  Sin: Math.sin,
  Cos: Math.cos,
  Tan: Math.tan,
  Cot: (x) => 1 / Math.tan(x),
  Arcsin: Math.asin,
  Arccos: Math.acos,
  Arctan: Math.atan,
  Sinh: Math.sinh,
  Cosh: Math.cosh,
  Tanh: Math.tanh,
  Arsinh: Math.asinh,
  Arcosh: Math.acosh,
  Artanh: Math.atanh,
  Factorial: factorielle,
  Binomial: binomial,
  Floor: Math.floor,
};
const REPLIEES = new Set([
  "Add",
  "Subtract",
  "Multiply",
  "InvisibleOperator",
  "Divide",
]);
const CONSTANTES = { Pi: Math.PI, ExponentialE: Math.E, e: Math.E };

/**
 * @param {string} saisie LaTeX, ou texte « ln(2)/3 »
 * @param {string[]} variables lettres admises, dans l'ordre des arguments de `en`
 * @returns {{ en: (...valeurs: number[]) => number, contient: (lettre: string) => boolean }}
 *   `en` rend NaN là où l'expression n'est pas définie. Lève une ErreurSaisie
 *   comme verifier() signale une saisie illisible.
 */
export function compiler(saisie, variables) {
  const arbre = lire(saisie);
  controler(arbre, { variables });
  const connus = new Set(variables);
  const vues = new Set();
  const point = new Float64Array(variables.length);

  const calcul = (function visiter(n) {
    if (typeof n === "number" || typeof n === "bigint") {
      const x = Number(n);
      return () => x;
    }
    if (typeof n === "string") {
      const lettre = resoudre(n, connus);
      if (!lettre) {
        const x = CONSTANTES[n];
        return () => x;
      }
      vues.add(lettre);
      const rang = variables.indexOf(lettre);
      return () => point[rang];
    }
    if (!Array.isArray(n)) {
      const x = Number(n.num);
      return () => x;
    }
    const [f, g, ...reste] = operandes(n)
      .slice(0, n[0] === "Delimiter" ? 1 : undefined)
      .map(visiter);
    const operation = OPERATIONS[n[0]];
    if (!g) return REPLIEES.has(n[0]) ? f : () => operation(f());
    // Somme ou produit de plusieurs termes : de gauche à droite.
    return reste.reduce(
      (cumul, h) => () => operation(cumul(), h()),
      () => operation(f(), g()),
    );
  })(arbre);

  return {
    en: (...valeurs) => {
      for (let k = 0; k < point.length; k++) point[k] = valeurs[k];
      return calcul();
    },
    contient: (lettre) => vues.has(lettre),
  };
}
