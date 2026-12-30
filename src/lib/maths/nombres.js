// src/lib/maths/nombres.js
// Nombres du moteur de vérification. Une valeur porte ses parties réelle et
// imaginaire en virgule flottante, une fraction exacte quand elle est connue
// (2^50 − 1 ne doit pas passer pour 2^50) et l'ordre de grandeur des termes qui
// l'ont produite, pour juger un reste d'arrondi à sa juste mesure.

/** @typedef {{ re: number, im: number, q: [bigint, bigint] | null, m: number }} Valeur */

// Au-delà, une fraction exacte coûterait trop cher : on garde le flottant.
const BITS_MAX = 4096;
const PRECISION = 1e-10;
const ARRONDI = 1e-13;

const absBig = (n) => (n < 0n ? -n : n);
export function pgcd(a, b) {
  a = absBig(a);
  b = absBig(b);
  while (b) [a, b] = [b, a % b];
  return a;
}
const bits = (n) => absBig(n).toString(16).length * 4;

function fraction(n, d) {
  if (d === 0n) return null;
  const g = pgcd(n, d) || 1n;
  if (d < 0n) [n, d] = [-n, -d];
  n /= g;
  d /= g;
  return bits(n) > BITS_MAX || bits(d) > BITS_MAX ? null : [n, d];
}

/** Quotient de deux entiers éventuellement trop grands pour un flottant. */
function flottant([n, d]) {
  const direct = Number(n) / Number(d);
  if (Number.isFinite(direct) && (direct !== 0 || n === 0n)) return direct;
  const decalage = BigInt(bits(d) - bits(n) + 64);
  const mantisse = decalage >= 0n ? (n << decalage) / d : n / (d << -decalage);
  return Number(mantisse) * 2 ** -Number(decalage);
}

const module = (a) => (a.im === 0 ? Math.abs(a.re) : Math.hypot(a.re, a.im));

/** Valeur flottante, ou null si elle n'est pas un nombre fini. @returns {Valeur | null} */
export function reel(re, im = 0, m = 0) {
  if (!Number.isFinite(re) || !Number.isFinite(im)) return null;
  return { re, im, q: null, m: Math.max(m, Math.hypot(re, im)) };
}

function exact(q) {
  if (!q) return null;
  const re = flottant(q);
  return Number.isFinite(re) ? { re, im: 0, q, m: Math.abs(re) } : null;
}

export const rationnel = (n, d = 1n) => exact(fraction(BigInt(n), BigInt(d)));

/** « 12 », « 0.05 », « 50e-2 » ; null si l'écriture n'est pas celle d'un décimal. */
export function decimal(texte) {
  const m = /^([+-]?)(\d*)\.?(\d*)(?:e([+-]?\d{1,3}))?$/i.exec(texte);
  if (!m || !(m[2] + m[3])) return null;
  const n = BigInt(m[1] + (m[2] + m[3]));
  const puissance = Number(m[4] ?? 0) - m[3].length;
  return puissance >= 0
    ? rationnel(n * 10n ** BigInt(puissance))
    : rationnel(n, 10n ** BigInt(-puissance));
}

export const oppose = (a) => ({
  re: -a.re,
  im: -a.im,
  q: a.q && [-a.q[0], a.q[1]],
  m: a.m,
});

export function somme(a, b) {
  const q =
    a.q && b.q && fraction(a.q[0] * b.q[1] + b.q[0] * a.q[1], a.q[1] * b.q[1]);
  return (q && exact(q)) || reel(a.re + b.re, a.im + b.im, Math.max(a.m, b.m));
}

export function produit(a, b) {
  const q = a.q && b.q && fraction(a.q[0] * b.q[0], a.q[1] * b.q[1]);
  return (
    (q && exact(q)) ||
    reel(
      a.re * b.re - a.im * b.im,
      a.re * b.im + a.im * b.re,
      Math.max(a.m * module(b), b.m * module(a)),
    )
  );
}

export function quotient(a, b) {
  if (estNul(b)) return null;
  const q = a.q && b.q && fraction(a.q[0] * b.q[1], a.q[1] * b.q[0]);
  if (q) return exact(q);
  const d = b.re * b.re + b.im * b.im;
  return reel(
    (a.re * b.re + a.im * b.im) / d,
    (a.im * b.re - a.re * b.im) / d,
    Math.max(a.m / Math.sqrt(d), (module(a) * b.m) / d),
  );
}

/** Exposant entier, positif ou négatif. */
function puissanceEntiere(a, n) {
  if (n < 0) {
    const inverse = puissanceEntiere(a, -n);
    return inverse && quotient(rationnel(1), inverse);
  }
  if (a.q && Math.max(bits(a.q[0]), bits(a.q[1])) * n <= BITS_MAX)
    return exact([a.q[0] ** BigInt(n), a.q[1] ** BigInt(n)]);
  const relatif = module(a) ? a.m / module(a) : 1;
  if (a.im === 0) {
    const re = a.re ** n;
    return reel(re, 0, Math.abs(re) * Math.max(1, n) * relatif);
  }
  const r = module(a) ** n;
  const t = Math.atan2(a.im, a.re) * n;
  return reel(r * Math.cos(t), r * Math.sin(t), r * Math.max(1, n) * relatif);
}

export function puissance(a, b) {
  const entier =
    b.im === 0 && Number.isInteger(b.re) && (b.q ? b.q[1] === 1n : true);
  if (entier) {
    if (a.re === 0 && a.im === 0)
      return b.re > 0 ? rationnel(0) : b.re === 0 ? rationnel(1) : null;
    return Math.abs(b.re) > 1e6 && a.im !== 0
      ? null
      : puissanceEntiere(a, b.re);
  }
  // Exposant non entier : base réelle positive, comme dans un cours.
  if (a.im !== 0 || a.re < 0) return null;
  if (a.re === 0) return b.im === 0 && b.re > 0 ? rationnel(0) : null;
  return exponentielle(produit(b, reel(Math.log(a.re))));
}

export function exponentielle(a) {
  if (!a) return null;
  if (a.q && a.q[0] === 0n) return rationnel(1);
  const r = Math.exp(a.re);
  return reel(
    r * Math.cos(a.im),
    a.im === 0 ? 0 : r * Math.sin(a.im),
    r * Math.max(1, a.m),
  );
}

export const estReel = (a) =>
  Math.abs(a.im) <= PRECISION * Math.max(1, module(a)) + ARRONDI * a.m;
export const estNul = (a) =>
  a.q
    ? a.q[0] === 0n
    : module(a) <= ARRONDI * a.m || (a.re === 0 && a.im === 0);

/** Égalité : exacte entre fractions, sinon aux erreurs d'arrondi près. */
export function egaux(a, b) {
  if (a.q && b.q) return a.q[0] === b.q[0] && a.q[1] === b.q[1];
  const ecart = Math.hypot(a.re - b.re, a.im - b.im);
  return (
    ecart <=
    PRECISION * Math.max(module(a), module(b)) + ARRONDI * Math.max(a.m, b.m)
  );
}
