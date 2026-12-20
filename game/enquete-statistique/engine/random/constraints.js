// Le générateur et les choix fixes sont créés avant la boucle par l’activité.
// On ne renouvelle que le candidat refusé. Une erreur de calcul reste visible.
export function drawUntil(
  draw,
  accept,
  { maxAttempts = 10000, message = "Tirage impossible" } = {},
) {
  if (!Number.isSafeInteger(maxAttempts) || maxAttempts < 1)
    throw new RangeError("Nombre de tentatives invalide.");
  for (let i = 0; i < maxAttempts; i++) {
    const candidate = draw();
    if (accept(candidate)) return candidate;
  }
  throw new Error(message);
}
