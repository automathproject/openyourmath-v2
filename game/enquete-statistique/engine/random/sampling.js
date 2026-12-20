// La source r, fournie par l’appelant, renvoie un réel dans [0, 1[.
// La source à graine fournit 32 bits par appel.
// Un entier ou un choix consomme exactement un appel, même avec une seule issue.
export function integerBetween(r, min, max) {
  const size = max - min + 1;
  if (
    !Number.isSafeInteger(min) ||
    !Number.isSafeInteger(max) ||
    size > 2 ** 32 ||
    size < 1
  )
    throw new RangeError("Intervalle entier invalide.");
  return min + Math.floor(r() * size);
}

export function pick(r, items) {
  if (!items.length) throw new RangeError("Choix dans une liste vide.");
  return items[integerBetween(r, 0, items.length - 1)];
}

// Fisher-Yates sur une copie pour conserver l’ordre de la banque d’origine.
export function shuffled(r, items) {
  const result = [...items];
  for (let j = result.length - 1; j > 0; j--) {
    const k = integerBetween(r, 0, j);
    [result[j], result[k]] = [result[k], result[j]];
  }
  return result;
}
