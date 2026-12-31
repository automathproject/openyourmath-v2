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
// ni logarithme ni formule d’inversion, que l’atelier 1 demande de trouver.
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
export const cauchy = (r = Math.random) => Math.tan(Math.PI * (r() - 0.5));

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
