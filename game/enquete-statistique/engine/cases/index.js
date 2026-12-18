// Les trois dossiers de l'enquête. Chaque module réunit le contenu
// mathématique d'un dossier : paramètres, tirage, corrigé, règles de
// correction et méthode attendue. Ils restent sur le serveur, sauf
// publicParams(données), transmis à l'interface avec le dossier.
import { random } from "../random.js";
import * as losses from "./losses.js";
import * as batch from "./batch.js";
import * as radar from "./radar.js";

export const cases = [null, losses, batch, radar];
export const ids = [1, 2, 3];

// La graine se termine par le numéro du dossier. Le seuil de risque est tiré
// parmi ceux du dossier avec une graine dérivée : les données restent celles
// des versions précédentes quand il vaut 5 %. `alpha` impose un seuil (corrigés
// sur papier, équilibrage).
export function generate(seed, alpha) {
  const dossier = cases[Number(seed.split("/").at(-1))],
    { alphas } = dossier.params;
  alpha ??= alphas[Math.floor(random(seed + "/seuil")() * alphas.length)];
  return { ...dossier.generate(random(seed), alpha), alpha };
}

// n est la taille d'échantillon acquise ; seul le dossier 2 l'utilise.
export function solve(i, data, n) {
  return cases[i].solve(data, n);
}
