// Calculs et tirages communs au navigateur et au serveur. Aucune réponse ici.
export const densiteNormale = (x) => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI);

// Φ par sa série : φ(x)(x + x³/3 + x⁵/15 + …). Au-delà de 8, l’écart à 0 ou 1 est négligeable.
export function repartitionNormale(x) {
  if (Math.abs(x) > 8) return x < 0 ? 0 : 1;
  let terme = x, somme = x;
  for (let k = 3; Math.abs(terme) > 1e-17; k += 2) somme += terme *= (x * x) / k;
  return 0.5 + densiteNormale(x) * somme;
}

// Une attente de paramètre 1, par comparaisons (von Neumann). La page ne contient ainsi
// ni logarithme ni formule d’inversion, que l’atelier 2 demande de trouver.
export function attente(r = Math.random) {
  for (let entier = 0; ; entier++) {
    const premier = r();
    let u = premier, rang = 1;
    for (let v = r(); v < u; v = r()) {
      u = v;
      rang++;
    }
    if (rang % 2) return entier + premier;
  }
}
// Rapport des coordonnées d’un point uniforme du disque : la page ne contient pas la formule
// d’inversion, que l’atelier 1 demande de trouver.
export function cauchy(r = Math.random) {
  for (;;) {
    const x = 2 * r() - 1, y = 2 * r() - 1;
    if (y && x * x + y * y < 1) return x / y;
  }
}

export function moyennes(nombre, n, tirer) {
  return Float64Array.from({ length: nombre }, () => {
    let s = 0;
    for (let k = 0; k < n; k++) s += tirer();
    return s / n;
  });
}

// P(somme de n attentes de paramètre 1 ≤ x) : au moins n arrivées avant x.
export function repartitionSomme(n, x) {
  if (x <= 0) return 0;
  let logarithme = -x, manque = Math.exp(-x);
  for (let k = 1; k < n; k++) manque += Math.exp((logarithme += Math.log(x / k)));
  return 1 - manque;
}
// Plus grand écart entre la loi exacte de la moyenne centrée réduite et N(0,1).
export function ecartNormal(n) {
  let max = 0;
  for (let z = -4; z <= 4; z += 0.005)
    max = Math.max(max, Math.abs(repartitionSomme(n, n + z * Math.sqrt(n)) - repartitionNormale(z)));
  return Math.max(max, repartitionNormale(-Math.sqrt(n)));
}
export function largeurCentrale(valeurs) {
  const v = Float64Array.from(valeurs).sort();
  return v[Math.floor(0.75 * v.length)] - v[Math.floor(0.25 * v.length)];
}

// Intégrale de f sur [a, b] par la méthode de Simpson : la valeur de contrôle de l’atelier 4.
export function integrale(f, a, b, n = 200) {
  const pas = (b - a) / n;
  let s = f(a) + f(b);
  for (let k = 1; k < n; k++) s += (k % 2 ? 4 : 2) * f(a + k * pas);
  return (s * pas) / 3;
}
// Pour chaque série et chaque taille : moyenne m et écart type s des premiers tirages.
// tailles : croissantes. Rend une Map taille → [{ m, s }].
export function resumes(nombre, tailles, tirer) {
  const res = new Map(tailles.map((n) => [n, []]));
  for (let j = 0; j < nombre; j++) {
    let k = 0, m = 0, carres = 0;
    for (const n of tailles) {
      while (k < n) {
        const x = tirer(), ecart = x - m;
        m += ecart / ++k;
        carres += ecart * (x - m);
      }
      res.get(n).push({ m, s: Math.sqrt(carres / (n - 1)) });
    }
  }
  return res;
}

// Un tirage de N(0,1) par rejet, à partir de deux attentes : la page ne contient pas
// la méthode de Box-Müller, que l’atelier « Viser juste » demande de retrouver.
export function normale(r = Math.random) {
  for (;;) {
    const z = attente(r);
    if ((z - 1) ** 2 / 2 <= attente(r)) return r() < 0.5 ? -z : z;
  }
}
