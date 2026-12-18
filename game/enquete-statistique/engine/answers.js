// Types de réponses numériques d'une fiche, indépendants de tout domaine
// mathématique. Chaque dossier déclare le type de chacun de ses champs.
//
// valid(x) : la saisie est recevable. Sinon la fiche est refusée sans pénalité,
// comme une saisie incomplète.
// correct(attendu, x) : la saisie est juste. Sinon elle compte comme une erreur
// de calcul et ouvre la reprise.
//
// D'autres domaines ajouteront ici leurs types (fraction exacte, expression,
// intervalle, point, ensemble…) sans toucher au barème.

// Marge des erreurs d'arrondi en virgule flottante.
const margin = 1e-12;
const finite = (x) => typeof x === "number" && Number.isFinite(x);

// Nombre réel accepté à `tolerance` près (écart absolu).
export const number = (tolerance) => ({
  kind: "number",
  tolerance,
  valid: finite,
  correct: (expected, x) => Math.abs(expected - x) <= tolerance + margin,
});

// Entier exact. Une saisie non entière est recevable, mais fausse.
export const integer = () => ({
  kind: "integer",
  tolerance: 0,
  valid: finite,
  correct: (expected, x) => expected === x,
});

// Probabilité : nombre de [0, 1] accepté à `tolerance` près.
export const probability = (tolerance) => ({
  ...number(tolerance),
  kind: "probability",
  valid: (x) => finite(x) && x >= 0 && x <= 1,
});
