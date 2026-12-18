// Règles de correction communes aux dossiers.

// Seuil de risque de tous les tests du jeu.
export const alpha = 0.05;

// Écart admis entre la réponse saisie et la valeur exacte : degrés de liberté
// exacts, p-valeurs à 0,01 près, autres résultats à 0,05 près.
export function tolerance(key) {
  return key.startsWith("df") ? 0 : (key.startsWith("p") ? 0.01 : 0.05) + 1e-12;
}

// Une p-valeur saisie doit être une probabilité.
export function plausible(key, x) {
  return !key.startsWith("p") || (x >= 0 && x <= 1);
}

// Motif des noms acceptés pour un khi deux : la famille et l'objectif du test,
// dans un ordre ou dans l'autre, après normalisation (voir method.js).
export function chiSquareName(purpose, suffix = "") {
  const family = "chi2";
  return new RegExp(
    "^(?:test )?(?:" +
      family +
      " " +
      purpose +
      "|" +
      purpose +
      " " +
      family +
      ")" +
      suffix +
      "$",
  );
}
