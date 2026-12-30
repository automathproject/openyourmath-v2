// src/routes/api/prototype/reponse/+server.js
// Vérifie une réponse du prototype de questions interactives.
//   { question, reponses: [{ champ: latex }, …] }          → verdict de la dernière étape
//   { question, reponses: […], corrige: true }             → corrigé de cette étape

import { json } from "@sveltejs/kit";
import { corrige, juger } from "$lib/maths/question.js";
import { questionParId } from "$lib/server/prototype/questions.js";

const TAILLE_MAX = 8192;

export async function POST({ request }) {
  const texte = await request.text();
  if (texte.length > TAILLE_MAX)
    return json({ error: "Requête trop longue." }, { status: 413 });
  let corps;
  try {
    corps = JSON.parse(texte);
  } catch {
    return json({ error: "Requête invalide." }, { status: 400 });
  }
  const question = questionParId.get(corps?.question);
  if (!question)
    return json({ error: "Question introuvable." }, { status: 404 });
  try {
    return json(
      corps.corrige === true
        ? { solution: corrige(question, corps.reponses) }
        : juger(question, corps.reponses),
    );
  } catch (err) {
    if (err instanceof RangeError)
      return json({ error: err.message }, { status: 400 });
    throw err;
  }
}
