// Ce module et les noms attendus restent sur le serveur jusqu’au verdict.
import { cases } from "./cases/index.js";

// Les méthodes attendues, leurs indices et le vocabulaire de leur domaine
// sont décrits dans activities/*.js. Ce module n'applique que des règles communes à
// tous les domaines : casse, accents, ponctuation et mots grammaticaux.
const grammar =
  /\b(?:d|du|de|des|la|l|le|a|un|une|pour|sur|au|en|par|entre|les|et)\b/g;
export function normalize(value, vocabulary = {}) {
  let s = value.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "");
  for (const [symbol, word] of vocabulary.symbols ?? [])
    s = s.replaceAll(symbol, word);
  s = s.replace(/[^a-z0-9]+/g, " ").trim();
  for (const [pattern, word] of vocabulary.synonyms ?? [])
    s = s.replace(pattern, word);
  s = s.replace(grammar, " ");
  if (vocabulary.ignored?.length)
    s = s.replace(
      new RegExp("\\b(?:" + vocabulary.ignored.join("|") + ")\\b", "g"),
      " ",
    );
  return s.replace(/\s+/g, " ").trim();
}
// Après ce nombre d’essais infructueux, l’élève peut faire révéler la méthode
// contre la pénalité « reveal » du barème.
export const revealAfter = 3;
export function identify(c, i, value) {
  if (!c.method || c.result || c.method.solved)
    throw Error("La méthode est déjà validée.");
  if (typeof value !== "string" || !value.trim() || value.length > 120)
    throw Error("Indiquez le nom du test.");
  const method = cases[i].method;
  const answer = normalize(value, method.vocabulary);
  c.method.attempts++;
  c.method.solved = method.matches(answer);
  // Pour le bilan d’un défi : les derniers noms proposés.
  c.method.tried = [...(c.method.tried ?? []), value.trim()].slice(-5);
  // Une réponse incomplète reçoit son aide ciblée, une seule fois de suite.
  const partial = c.method.solved
    ? null
    : method.partial?.find(
        (p) => p.pattern.test(answer) && c.method.hint !== p.hint,
      );
  if (c.method.solved) c.method.hint = "";
  else if (partial) c.method.hint = partial.hint;
  else c.method.hint = c.method.attempts === 1 ? method.hint : method.next;
}
export function reveal(c) {
  if (!c.method || c.result || c.method.solved)
    throw Error("La méthode est déjà validée.");
  if (c.method.attempts < revealAfter)
    throw Error(`Proposez au moins ${revealAfter} méthodes avant de demander la réponse.`);
  Object.assign(c.method, { solved: true, revealed: true, hint: "" });
}
// Offerte par un autre joueur dans un défi : connue, et sans pénalité.
export function offer(c) {
  if (!c.method || c.result || c.method.solved)
    throw Error("La méthode est déjà validée.");
  Object.assign(c.method, { solved: true, offered: true, hint: "" });
}
export function methodView(c, i, teacher) {
  const { tried, ...info } = c.method;
  if (c.result || teacher || c.method.revealed || c.method.offered) info.name = cases[i].method.name;
  if (!c.method.solved && c.method.attempts >= revealAfter) info.revealable = true;
  return info;
}
