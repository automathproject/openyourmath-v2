// Tirage pseudo-aléatoire reproductible, indépendant de tout domaine
// mathématique : chaque élève reçoit ses propres données à partir d'une graine.
// La suite produite ne doit pas changer, sinon les parties déjà enregistrées
// recevraient d'autres données.

// Générateur reproductible à partir d'une graine textuelle.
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
