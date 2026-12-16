// Ce module et les noms attendus restent sur le serveur jusqu’au verdict.
const methods = [
  null,
  {
    name: "Khi deux d’indépendance",
    hint: "Chaque tableau croise deux variables qualitatives. Cherchez si connaître l’une apporte de l’information sur l’autre.",
  },
  {
    name: "Test de Student à un échantillon, unilatéral à droite",
    hint: "Vous comparez une moyenne à une limite. Vous n’avez qu’un échantillon et vous devez estimer la dispersion à partir des mesures.",
  },
  {
    name: "Khi deux d’adéquation",
    hint: "Vous avez une seule variable en six classes. Comparez les effectifs observés à ceux que prévoit le manuel.",
  },
];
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
function matches(i, name) {
  if (i === 2) {
    // La décision sur le sens du test reste à la charge de l’élève.
    return (
      name !== "t" &&
      /^(?:(?:test )?(?:t(?: test)?(?: student)?|student))(?: (?:1 |seul )?echantillon| moyenne| unilaterale?| droite| superieur)*$/.test(
        name,
      )
    );
  }
  const purpose =
    i === 1
      ? "(?:independance|association|liaison|contingence|homogeneite)"
      : "(?:adequation|ajustement|conformite|uniformite)";
  const family = "chi2";
  const pattern =
    "^(?:test )?(?:" +
    family +
    " " +
    purpose +
    "|" +
    purpose +
    " " +
    family +
    ")";
  return new RegExp(pattern + (i === 3 ? "(?: loi uniforme)?" : "") + "$").test(
    name,
  );
}
export function identify(c, i, value) {
  if (!c.method || c.result || c.method.solved)
    throw Error("La méthode est déjà validée.");
  if (typeof value !== "string" || !value.trim() || value.length > 120)
    throw Error("Indiquez le nom du test.");
  const answer = normalize(value);
  c.method.attempts++;
  c.method.solved = matches(i, answer);
  c.method.hint = c.method.solved
    ? ""
    : i !== 2 && /^(?:test )?chi2$/.test(answer)
      ? "Vous avez la famille. Précisez le type de test en indiquant son objectif."
      : methods[i].hint;
}
export function methodView(c, i, teacher) {
  const info = { ...c.method };
  if (c.result || teacher) info.name = methods[i].name;
  return info;
}
