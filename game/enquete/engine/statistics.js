// Ce module pur est partagé par la démo, le serveur de classe et les tests.
export function random(seed) {
  let x = 2166136261;
  for (const c of seed) x = Math.imul(x ^ c.charCodeAt(0), 16777619);
  return () => {
    x = (x + 0x6d2b79f5) | 0;
    let z = Math.imul(x ^ (x >>> 15), 1 | x);
    z ^= z + Math.imul(z ^ (z >>> 7), 61 | z);
    return ((z ^ (z >>> 14)) >>> 0) / 4294967296;
  };
}
const sum = (a) => a.reduce((s, v) => s + v, 0);
const mean = (a) => sum(a) / a.length;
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
export function independent(rows) {
  const totals = rows.map(sum),
    n = sum(totals),
    p = sum(rows.map((r) => r[0])) / n;
  const expected = totals.map((v) => [p * v, (1 - p) * v]);
  const x = sum(
    rows.map((r, i) =>
      sum(r.map((v, j) => (v - expected[i][j]) ** 2 / expected[i][j])),
    ),
  );
  return {
    x,
    df: rows.length - 1,
    p: chiP(x, rows.length - 1),
    min: Math.min(...expected.flat()),
  };
}
function losses(r) {
  for (let trial = 0; trial < 10000; trial++) {
    const company = [
        [0, 0],
        [0, 0],
        [0, 0],
      ],
      time = [
        [0, 0],
        [0, 0],
        [0, 0],
        [0, 0],
      ];
    for (let i = 0; i < 400; i++) {
      const slot = i % 4,
        c = r() < [0.2, 0.8, 0.8, 0.2][slot] ? 1 : r() < 0.5 ? 0 : 2,
        result = r() < (slot === 2 ? 0.3 : 0.03) ? 0 : 1;
      company[c][result]++;
      time[slot][result]++;
    }
    const a = independent(company),
      b = independent(time);
    const rate = ([l, n]) => l / (l + n);
    if (
      a.min >= 5 &&
      b.min >= 5 &&
      a.p < 0.05 &&
      b.x > 2 * a.x &&
      b.p < 0.001 &&
      rate(company[1]) > Math.max(rate(company[0]), rate(company[2])) &&
      rate(time[2]) === Math.max(...time.map(rate))
    )
      return { company, time };
  }
  throw Error("Tirage impossible");
}
export function measure(r, mu) {
  let v;
  do {
    v =
      mu +
      2.5 * Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  } while (v < 0);
  return Math.round(v * 100) / 100;
}
export function estimate(sample) {
  const n = sample.length,
    m = mean(sample),
    se = Math.sqrt(sum(sample.map((x) => (x - m) ** 2)) / (n - 1) / n);
  return { m, se, t: (m - 12) / se };
}
function radar(r) {
  const real = r() < 0.5,
    high = Math.floor(r() * 6);
  for (let i = 0; i < 10000; i++) {
    const counts = Array(6).fill(0);
    for (let j = 0; j < 120; j++)
      counts[real && r() < 0.2 ? high : Math.floor(r() * 6)]++;
    const { p, peak } = uniform(counts);
    if (
      real
        ? p < 0.01 && peak === high && counts[high] >= 36
        : p > 0.2 && Math.max(...counts) >= 28
    )
      return { counts, real };
  }
  throw Error("Tirage radar impossible");
}
export function uniform(counts) {
  const terms = counts.map((n) => (n - 20) ** 2 / 20),
    x = sum(terms);
  return { x, p: chiP(x, 5), peak: terms.indexOf(Math.max(...terms)) };
}
export function generate(id) {
  const r = random(id);
  if (id.endsWith("/1")) return losses(r);
  if (id.endsWith("/2")) {
    const mu = r() < 0.75 ? 13 : 11;
    return { mu, values: Array.from({ length: 40 }, () => measure(r, mu)) };
  }
  return radar(r);
}
export function solve(i, data, n) {
  if (i === 1) {
    const a = independent(data.company),
      b = independent(data.time);
    return {
      numbers: { x: a.x, df: a.df, x2: b.x, df2: b.df },
      choices: {
        test: "depend",
        test2: "depend",
        cause: "time",
        final: "clear",
      },
    };
  }
  if (i === 2) {
    const { m, se } = estimate(data.values.slice(0, 20));
    const { t } = estimate(data.values.slice(0, n)),
      p = student(t, n - 1);
    return {
      numbers: { lo: m - 2.09302405 * se, hi: m + 2.09302405 * se, t, p },
      choices: { final: p < 0.05 ? "reject" : "accept", why: "power" },
      truth: data.mu,
    };
  }
  const { p, x, peak } = uniform(data.counts);
  return {
    numbers: { x, df: 5, p },
    choices: {
      final: p < 0.05 ? "reject" : "keep",
      peak: p < 0.05 ? String(peak) : "none",
    },
  };
}
