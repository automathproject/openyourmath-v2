// Lois de probabilité usuelles en statistique (khi deux, Student, normale).
// Ce module ne connaît rien du jeu : il est partagé par le serveur, la démo et
// les tests, et pourra servir à d'autres jeux du catalogue. Le tirage
// pseudo-aléatoire, commun à tous les domaines, est dans engine/random.js.

// Γ aux seuls arguments utilisés ici (entiers et demi-entiers).
function lg(z) {
  let s = 0;
  while (z > 1) {
    s += Math.log(--z);
  }
  return z === 1 ? s : s + 0.5 * Math.log(Math.PI);
}
export function chiP(x, df) {
  const z = x / 2,
    a = df / 2;
  if (!z) return 1;
  if (df === 2) return Math.exp(-z);
  let t = 1 / a,
    s = t;
  if (z < a + 1) {
    for (let i = 1; i < 200; i++) {
      t *= z / (a + i);
      s += t;
      if (t < 1e-15 * s) break;
    }
    return 1 - s * Math.exp(a * Math.log(z) - z - lg(a));
  }
  // Fraction continue de la fonction gamma supérieure régularisée.
  let b = z + 1 - a,
    c = 1e100,
    d = 1 / b,
    h = d;
  for (let i = 1; i < 300; i++) {
    const u = i * (a - i);
    b += 2;
    d = 1 / (u * d + b);
    c = b + u / c;
    h *= d * c;
    if (Math.abs(d * c - 1) < 1e-14) break;
  }
  return Math.exp(a * Math.log(z) - z - lg(a)) * h;
}
function ibeta(x, a, b) {
  if (x === 0 || x === 1) return x;
  if (x > (a + 1) / (a + b + 2)) return 1 - ibeta(1 - x, b, a);
  let c = 1,
    d = 1 / (1 - ((a + b) * x) / (a + 1)),
    h = d;
  for (let i = 1; i <= 200; i++) {
    const k = a + 2 * i;
    for (const f of [
      (i * (b - i) * x) / ((k - 1) * k),
      (-(a + i) * (a + b + i) * x) / (k * (k + 1)),
    ]) {
      d = 1 / (1 + f * d);
      c = 1 + f / c;
      h *= d * c;
    }
    if (Math.abs(c * d - 1) < 1e-14) break;
  }
  return (
    (h *
      Math.exp(
        a * Math.log(x) + b * Math.log1p(-x) + lg(a + b) - lg(a) - lg(b),
      )) /
    a
  );
}
export function student(t, df) {
  const p = 0.5 * ibeta(df / (df + t * t), df / 2, 0.5);
  return t < 0 ? 1 - p : p;
}
// Valeur dépassée avec la probabilité p (quantile d'ordre 1 − p), par dichotomie.
export function studentQuantile(p, df) {
  let lo = -100,
    hi = 100;
  for (let i = 0; i < 60; i++) {
    const t = (lo + hi) / 2;
    if (student(t, df) > p) lo = t;
    else hi = t;
  }
  return (lo + hi) / 2;
}
// Densité de Student décentrée : loi de (Z + shift) / W, où Z est normale
// centrée réduite et W² un khi deux divisé par ses df degrés de liberté. Pour
// shift = 0, c'est la loi de Student. Intégrale sur W par la méthode des trapèzes.
export function studentDensity(t, df, shift = 0) {
  const scale = Math.log(2) + (df / 2) * Math.log(df / 2) - lg(df / 2),
    step = 0.01;
  let s = 0;
  for (let w = step; w < 6; w += step)
    s += Math.exp(scale + df * Math.log(w) - (df * w * w + (t * w - shift) ** 2) / 2);
  return (s * step) / Math.sqrt(2 * Math.PI);
}
// Tirage gaussien de Box-Muller. L'ordre des appels à r() fait partie des
// tirages enregistrés : ne pas le modifier.
export function normal(r, mu, sigma) {
  return (
    mu + sigma * Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r())
  );
}
