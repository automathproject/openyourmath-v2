// Le numéro de dossier sélectionne l’activité. La graine reste une chaîne opaque.
import losses from "../activities/losses.js";
import batch from "../activities/batch.js";
import radar from "../activities/radar.js";

export const cases = [null, losses, batch, radar];
export const ids = cases.slice(1).map((_, index) => index + 1);

export function solve(i, data, n) {
  return cases[i].solve(data, n);
}
