// src/routes/prototype/questions/+page.server.js
// Page de démonstration du moteur de saisie. Seule la partie publique des
// questions part au navigateur : ni réponse attendue, ni corrigé, ni étape suivante.

import { questionPublique } from "$lib/maths/question.js";
import { QUESTIONS, THEMES } from "$lib/server/prototype/questions.js";

export function load({ setHeaders }) {
  setHeaders({ "x-robots-tag": "noindex" });
  const questions = QUESTIONS.map(questionPublique);
  return {
    themes: THEMES.map((nom) => ({
      nom,
      questions: questions.filter((q) => q.theme === nom),
    })),
  };
}
