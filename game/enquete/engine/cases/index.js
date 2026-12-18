// Les trois dossiers de l'enquête. Chaque module réunit le contenu
// mathématique d'un dossier : paramètres, tirage, corrigé, règles de
// correction et méthode attendue. Ils restent sur le serveur, sauf
// publicParams, transmis à l'interface avec le dossier.
import { random } from "../stats/distributions.js";
import * as losses from "./losses.js";
import * as batch from "./batch.js";
import * as radar from "./radar.js";

export const cases = [null, losses, batch, radar];
export const ids = [1, 2, 3];

// La graine se termine par le numéro du dossier.
export function generate(seed) {
  return cases[Number(seed.split("/").at(-1))].generate(random(seed));
}

// n est la taille d'échantillon acquise ; seul le dossier 2 l'utilise.
export function solve(i, data, n) {
  return cases[i].solve(data, n);
}
