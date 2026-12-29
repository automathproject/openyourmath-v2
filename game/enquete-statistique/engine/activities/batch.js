import { drawUntil } from "../../../commun/engine/random.js";
import { activity } from "../../../commun/engine/activities/activity.js";
import { statisticalDraw, percent, statisticalSheet } from "./statistics.js";
// Dossier 2 · Dumont Armement : intervalle de Student sur les premières
// mesures, puis test unilatéral à droite sur toutes les mesures acquises.
import {
  normal,
  student,
  studentDensity,
  studentQuantile,
} from "../../../commun/engine/maths/distributions.js";
import { oneSampleT } from "../maths/statistique/tests.js";
import { number, probability } from "../../../commun/engine/answers.js";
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
  const v = drawUntil(
    () => normal(r, mu, params.sigma),
    (value) => value >= 0,
    { message: "Tirage de mesure impossible" },
  );
  return Math.round(v * 100) / 100;
}

function draw(r) {
  const mu = r() < params.defectiveShare ? params.defective : params.compliant;
  return {
    mu,
    values: Array.from({ length: sizes.max }, () => measure(r, mu)),
  };
}

export function solve(data, n = sizes.first) {
  const { m, se } = oneSampleT(data.values.slice(0, sizes.first), limit);
  const { t } = oneSampleT(data.values.slice(0, n), limit),
    p = student(t, n - 1);
  return {
    numbers: { lo: m - params.t975 * se, hi: m + params.t975 * se, t, p },
    choices: { final: p < alphaOf(data) ? "reject" : "accept", why: "power" },
    truth: data.mu,
  };
}

export const visible = (data, n = sizes.first) => ({
  values: data.values.slice(0, n),
});

// Débriefing : décision qu'aurait donnée chaque taille réellement acquise.
export function steps(data, n) {
  const out = [];
  for (let k = sizes.first; k <= Math.min(n, sizes.max); k += sizes.step) {
    const { numbers, choices } = solve(data, k);
    out.push({ n: k, p: numbers.p, decision: choices.final });
  }
  return out;
}

// Graphiques du rapport. Pour chaque taille acquise : la moyenne, l'intervalle à
// 95 % et la moyenne à dépasser pour refuser le lot. Pour la taille finale : la
// loi de la statistique dans un lot à la limite du contrat et dans un lot
// défectueux, avec la dispersion supposée de la jauge.
const curveCache = new Map();
function curves(n, alpha) {
  const key = n + "/" + alpha;
  if (!curveCache.has(key)) {
    const from = -4,
      step = 0.1,
      df = n - 1,
      shift = ((defective - limit) * Math.sqrt(n)) / sigma;
    const trace = (delta) =>
      Array.from({ length: 116 }, (_, k) =>
        Number(studentDensity(from + k * step, df, delta).toFixed(4)),
      );
    curveCache.set(key, {
      from,
      step,
      critical: studentQuantile(alpha, df),
      compliant: trace(0),
      defective: trace(shift),
    });
  }
  return curveCache.get(key);
}
export function debrief(data, n) {
  const alpha = alphaOf(data),
    sizesHeld = steps(data, n).map((step) => step.n);
  return {
    samples: sizesHeld.map((k) => {
      const { m, se } = oneSampleT(data.values.slice(0, k), limit),
        margin = studentQuantile(0.025, k - 1) * se;
      return {
        n: k,
        mean: m,
        lo: m - margin,
        hi: m + margin,
        critical: limit + studentQuantile(alpha, k - 1) * se,
      };
    }),
    curves: curves(sizesHeld.at(-1), alpha),
  };
}

// Champs numériques de la fiche et leur type de réponse.
export const fields = {
  lo: number(0.05),
  hi: number(0.05),
  t: number(0.05),
  p: probability(0.01),
};

export function assess(choices, sol) {
  return {
    decision: choices.final === sol.choices.final,
    power: choices.why === sol.choices.why,
    matchesQuality: (choices.final === "reject") === sol.truth > limit,
  };
}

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

const options = {
  final: { accept: "Accepter le lot", reject: "Refuser le lot" },
  why: {
    alpha: "Augmenter le seuil de risque",
    power: "Mieux détecter un dépassement réel",
    truth: "Garantir une décision sans erreur",
  },
};
function layout({ values, params }) {
  const { limit, sizes, alpha } = params;
  return {
    ...statisticalSheet(params, { degrees: false }),
    context: `À 100 m, le contrat impose un écart moyen des impacts au centre de la cible inférieur ou égal à ${limit} cm. Les mesures sont supposées indépendantes et suivre approximativement une même loi normale. Faut-il refuser le lot ?`,
    instruction: `Calculez l’intervalle bilatéral à 95 % sur les ${sizes.first} premières mesures. Fixez ensuite la taille finale de votre échantillon avant de calculer la p-valeur. Les mesures permettent-elles de conclure que la moyenne dépasse ${limit} cm ? L’écart-type de la population est inconnu.`,
    tables: [
      [
        "Écarts au centre",
        ["N°", "Écart (cm)"],
        ...values.map((v, j) => [j + 1, v]),
      ],
    ],
    labels: {
      lo: "Borne basse (cm)",
      hi: "Borne haute (cm)",
      t: "Statistique du test",
      p: "p-valeur",
      final: "Verdict",
      why: "Que permet un échantillon plus grand à seuil fixé ?",
    },
    groups: [
      {
        title: `Intervalle à 95 % · ${sizes.first} premières mesures`,
        fields: ["lo", "hi"],
      },
      { title: `Décision · ${values.length} mesures`, fields: ["t", "p"] },
      { key: "final", prompt: "Votre verdict" },
      { key: "why" },
    ],
    retained: ["lo", "hi", "why"],
  };
}
function explain(solution, result, params) {
  return (
    (assess(result.choices, solution).matchesQuality
      ? "Votre décision correspond à la qualité réelle du lot."
      : solution.truth > params.limit
        ? "Erreur de seconde espèce : vous avez accepté un lot non conforme."
        : "Erreur de première espèce : vous avez refusé un lot conforme.") +
    " Accepter le lot, c’est ne pas avoir de preuve suffisante d’un dépassement ; ce n’est pas prouver sa conformité. Un test correctement mené peut se tromper. À seuil fixé, un échantillon plus grand augmente ici la puissance sans garantir une p-valeur plus faible. La borne inférieure de l’intervalle bilatéral à 95 % correspond à un test unilatéral à 2,5 %, et non au test unilatéral à " +
    percent(params.alpha) +
    " de votre dossier. Choisir la taille après avoir regardé les premières mesures modifie le risque réel de première espèce : dans une vraie procédure de contrôle, la taille se fixe avant le relevé, d’après la puissance visée."
  );
}
// Question subsidiaire : conditions du test de Student sur une moyenne.
const conditions = {
  options: {
    sigma: "L’écart-type de la population est connu",
    independent: "Les mesures sont indépendantes",
    thirty: "L’échantillon compte au moins 30 mesures",
    normal: "Les mesures suivent approximativement une loi normale",
  },
  correct: ["independent", "normal"],
};
export default activity({
  id: "batch",
  conditions,
  generate: statisticalDraw(params, draw),
  params,
  publicParams,
  visible,
  fields,
  options,
  layout,
  solve,
  assess,
  method,
  explain,
  steps,
  debrief,
});
