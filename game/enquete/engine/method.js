// Ce module et les noms attendus restent sur le serveur jusqu’au verdict.
const methods = [
  null,
  {
    name: "Khi deux d’indépendance",
    hint: "Pour classer une pièce dans le premier tableau, il faut connaître sa compagnie. Quelle autre information détermine sa colonne ? Que remplace-t-on dans le second tableau ?",
    next: "Les deux informations sont des catégories. Si elles étaient sans lien, chaque ligne aurait le même taux de perte théorique. Quelle méthode du lexique vérifie cette absence de lien ?",
    family:
      "Vous avez la famille. Précisez l’objectif du test. Cherchez-vous un lien entre deux variables qualitatives ou un écart à des proportions fixées à l’avance ?",
  },
  {
    name: "Test de Student à un échantillon, unilatéral à droite",
    direction:
      "Un écart moyen de 10 cm justifierait-il un refus ? Et de 14 cm ? Choisissez le sens du test en fonction de la clause du contrat.",
    hint: "Le contrat fournit le nombre 12. Est-ce une deuxième série de mesures ou une limite à laquelle comparer la moyenne de votre unique échantillon ?",
    next: "L’écart-type de la population est inconnu. Vous l’estimez sur les mesures du lot. Quelle méthode du lexique compare alors une moyenne à une valeur de référence ?",
  },
  {
    name: "Khi deux d’adéquation",
    hint: "Une alerte occupe une tranche horaire. Avez-vous une deuxième caractéristique pour la classer, ou seulement une répartition prévue par le manuel ?",
    next: "Le manuel fixe les six probabilités avant le relevé. Quelle méthode du lexique compare les effectifs d’une seule variable aux prévisions d’un modèle ?",
    family:
      "Vous avez la famille. Précisez l’objectif du test. Les proportions attendues viennent-elles d’un deuxième classement des alertes ou du manuel ?",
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
  const method = methods[i];
  if (c.method.solved) c.method.hint = "";
  else if (
    method.family &&
    /\bchi2\b/.test(answer) &&
    c.method.hint !== method.family
  )
    c.method.hint = method.family;
  else if (
    i === 2 &&
    c.method.hint !== method.direction &&
    /\b(?:bilateral|bilaterale|gauche|inferieur)\b/.test(answer)
  )
    c.method.hint = method.direction;
  else c.method.hint = c.method.attempts === 1 ? method.hint : method.next;
}
export function methodView(c, i, teacher) {
  const info = { ...c.method };
  if (c.result || teacher) info.name = methods[i].name;
  return info;
}
