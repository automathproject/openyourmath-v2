// Ce module et les noms attendus restent sur le serveur jusqu’au verdict.
import { cases } from "./cases/index.js";

// Les méthodes attendues et leurs indices sont décrits dans cases/*.js.
function normalize(value) {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replaceAll("χ", "chi")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\b(?:khi|chi|ki|x)\s*(?:2|deux|carre)\b/g, "chi2")
    .replace(
      /\b(?:d|du|de|des|la|l|le|a|un|une|pour|sur|au|en|par|entre|les|et)\b/g,
      " ",
    )
    .replace(/\b(?:pearson|statistique)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
export function identify(c, i, value) {
  if (!c.method || c.result || c.method.solved)
    throw Error("La méthode est déjà validée.");
  if (typeof value !== "string" || !value.trim() || value.length > 120)
    throw Error("Indiquez le nom du test.");
  const answer = normalize(value);
  c.method.attempts++;
  const method = cases[i].method;
  c.method.solved = method.matches(answer);
  if (c.method.solved) c.method.hint = "";
  else if (
    method.family &&
    /\bchi2\b/.test(answer) &&
    c.method.hint !== method.family
  )
    c.method.hint = method.family;
  else if (
    method.direction &&
    c.method.hint !== method.direction &&
    method.wrongSide.test(answer)
  )
    c.method.hint = method.direction;
  else c.method.hint = c.method.attempts === 1 ? method.hint : method.next;
}
export function methodView(c, i, teacher) {
  const info = { ...c.method };
  if (c.result || teacher) info.name = cases[i].method.name;
  return info;
}
