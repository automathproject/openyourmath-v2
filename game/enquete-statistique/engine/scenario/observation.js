import { cases } from "../cases/index.js";
import { observation } from "./rules.js";
export const size = (i, p) => observation(cases[i], p.bought);
// Une reprise en cours ne garde que les champs que le dossier déclare encore
// (un champ peut avoir été retiré depuis son ouverture), sans débloquer les
// décisions ni modifier les verdicts déjà enregistrés.
export function activeRetry(c, i) {
  if (!c.retry) return c.retry;
  const kept = (k) => Object.hasOwn(cases[i].fields, k);
  const numbers = Object.fromEntries(
    Object.entries(c.retry.numbers).filter(([k]) => kept(k)),
  );
  return { ...c.retry, numbers, failed: c.retry.failed.filter(kept) };
}
