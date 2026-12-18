// Dossier 2 · Dumont Armement : intervalle de Student sur les premières
// mesures, puis test unilatéral à droite sur toutes les mesures acquises.
import { normal, student } from "../maths/statistique/distributions.js";
import { oneSampleT } from "../maths/statistique/tests.js";
import { number, probability } from "../answers.js";
import { vocabulary } from "../maths/statistique/vocabulaire.js";

export const params = {
  // Seuil de risque, connu de l'élève. Il ne varie pas dans ce dossier : la
  // ligne « Qualité réelle du lot » dépend de la puissance, qui tombe de 53 à
  // 25 % à 1 % (20 mesures). Un élève tiré à 1 % perdrait en moyenne une
  // douzaine de points à travail égal (voir tests/bareme.js).
  alphas: [0.05],
  // Clause du contrat : une moyenne de 12 cm est encore conforme (H₀ : μ ≤ 12).
  limit: 12,
  // Écart-type des mesures, inconnu de l'élève.
  sigma: 2.5,
  // Moyenne d'un lot défectueux, et part des lots défectueux (secrète).
  defective: 13,
  compliant: 11,
  defectiveShare: 0.75,
  // Tailles d'échantillon : 20 mesures fournies, achats par tranches de 10.
  sizes: { first: 20, step: 10, max: 40 },
  // Quantile à 97,5 % de la loi de Student à first − 1 = 19 degrés de liberté.
  t975: 2.09302405,
  // Puissance du test unilatéral pour des lots de moyenne 13 cm, en %, selon
  // le seuil (simulation de 200 000 lots par taille, vérifiée dans
  // tests/game.test.js). La ligne 1 % documente le choix de rester à 5 %.
  power: {
    0.05: { 20: 53, 30: 69, 40: 80 },
    0.01: { 20: 25, 30: 41, 40: 55 },
  },
};
// Ce que l'interface peut afficher : ni la part des lots défectueux, ni la
// moyenne des lots conformes.
const { limit, sigma, defective, sizes, power } = params;
// Seuil de risque d'un dossier tiré.
const alphaOf = (data) => data.alpha ?? params.alphas[0];
export const publicParams = (data) => {
  const alpha = alphaOf(data);
  return { alpha, limit, sigma, defective, sizes, power: power[alpha] };
};

// Mesure positive arrondie au centième.
export function measure(r, mu) {
  let v;
  do {
    v = normal(r, mu, params.sigma);
  } while (v < 0);
  return Math.round(v * 100) / 100;
}

export function generate(r) {
  const mu = r() < params.defectiveShare ? params.defective : params.compliant;
  return {
    mu,
    values: Array.from({ length: sizes.max }, () => measure(r, mu)),
  };
}

export function solve(data, n) {
  const { m, se } = oneSampleT(data.values.slice(0, sizes.first), limit);
  const { t } = oneSampleT(data.values.slice(0, n), limit),
    p = student(t, n - 1);
  return {
    numbers: { lo: m - params.t975 * se, hi: m + params.t975 * se, t, p },
    choices: { final: p < alphaOf(data) ? "reject" : "accept", why: "power" },
    truth: data.mu,
  };
}

// Taille de l'échantillon après un nombre d'achats donné.
export const sampleSize = (bought) => sizes.first + sizes.step * bought;
export const maxPurchases = (sizes.max - sizes.first) / sizes.step;

export const visible = (data, n) => ({ values: data.values.slice(0, n) });

// Débriefing : décision qu'aurait donnée chaque taille réellement acquise.
export function steps(data, n) {
  const out = [];
  for (let k = sizes.first; k <= Math.min(n, sizes.max); k += sizes.step) {
    const { numbers, choices } = solve(data, k);
    out.push({ n: k, p: numbers.p, decision: choices.final });
  }
  return out;
}

// Champs numériques de la fiche et leur type de réponse.
export const fields = {
  lo: number(0.05),
  hi: number(0.05),
  t: number(0.05),
  p: probability(0.01),
};

export const choices = {
  why: ["power", "alpha", "truth"],
  final: ["reject", "accept"],
};

export function assess(choices, sol) {
  const correct = choices.final === sol.choices.final;
  return {
    correct,
    goodTest: correct,
    bonus: choices.why === sol.choices.why,
    // Refuser est juste quand la moyenne réelle dépasse la limite du contrat.
    truth: (choices.final === "reject") === (sol.truth > limit),
    falseAccusation: false,
  };
}
export const bonusLabel = "Taille de l’échantillon";

export const method = {
  name: "Test de Student à un échantillon, unilatéral à droite",
  vocabulary,
  // Réponses incomplètes qui appellent une aide ciblée : ces mots trahissent un
  // mauvais sens de test.
  partial: [
    {
      pattern: /\b(?:bilateral|bilaterale|gauche|inferieur)\b/,
      hint: "Un écart moyen de 10 cm justifierait-il un refus ? Et de 14 cm ? Choisissez le sens du test en fonction de la clause du contrat.",
    },
  ],
  hint: `Le contrat fournit le nombre ${limit}. Est-ce une deuxième série de mesures ou une limite à laquelle comparer la moyenne de votre unique échantillon ?`,
  next: "L’écart-type de la population est inconnu. Vous l’estimez sur les mesures du lot. Quelle méthode du lexique compare alors une moyenne à une valeur de référence ?",
  // La décision sur le sens du test reste à la charge de l’élève.
  matches: (name) =>
    name !== "t" &&
    /^(?:(?:test )?(?:t(?: test)?(?: student)?|student))(?: (?:1 |seul )?echantillon| moyenne| unilaterale?| droite| superieur)*$/.test(
      name,
    ),
};
