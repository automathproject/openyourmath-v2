// Vocabulaire statistique, pour reconnaître le nom d'un test saisi librement
// (voir engine/method.js, qui applique d'abord les règles communes : casse,
// accents, ponctuation, mots grammaticaux).
export const vocabulary = {
  // Symboles remplacés avant le retrait des caractères non alphanumériques.
  symbols: [["χ", "chi"]],
  // Graphies d'une même notion, réduites à une forme unique.
  synonyms: [[/\b(?:khi|chi|ki|x)\s*(?:2|deux|carre)\b/g, "chi2"]],
  // Mots sans valeur discriminante dans les noms de tests.
  ignored: ["pearson", "statistique"],
};

// Réponse qui nomme la famille du khi deux sans préciser l'objectif du test.
export const chiSquareFamily = /\bchi2\b/;

// Motif des noms acceptés pour un khi deux : la famille et l'objectif du test,
// dans un ordre ou dans l'autre, après normalisation.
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
