// src/lib/maths/jeu.js
// Point d'entrée du moteur pour les jeux. Il est réuni en un seul fichier par
// scripts/build-maths-jeu.js, car un jeu tourne sans installation de paquets.
//
// saisie() donne un type de champ au format du socle (game/commun/engine/
// answers.js) : l'activité rend dans `solve` la réponse attendue en LaTeX.
//
//   fields: { f: saisie({ type: 'expression', variables: 'x' }) },
//   solve: ({ a }) => ({ numbers: { f: `${a}x^2` }, choices: {} }),

import { verifier } from "./verifier.js";

export { ErreurSaisie, lireMatrice, verifier } from "./verifier.js";
export { normaliser } from "./lecture.js";
export { compiler } from "./compiler.js";
export { corrige, juger, questionPublique } from "./question.js";

/**
 * Une saisie illisible, ou juste mais pas dans la forme demandée, lève une
 * erreur rédigée pour le joueur : le socle refuse alors l'action sans compter
 * de tentative.
 * @param {Record<string, any>} attendu description sans `valeur`
 */
export const saisie = (attendu) => ({
  kind: "maths",
  valid: (x) => typeof x === "string",
  correct(valeur, x) {
    const { statut, message } = verifier({ ...attendu, valeur }, x);
    if (statut === "illisible" || statut === "forme") throw Error(message);
    return statut === "juste";
  },
});
