// Dossier 3 · Les alertes radar : khi deux d'adéquation à la loi uniforme.
// Les deux scénarios (journée ordinaire ou anomalie) sont équiprobables.
import { drawUntil, integerBetween } from "../../../commun/engine/random.js";
import { activity } from "../../../commun/engine/activities/activity.js";
import { statisticalDraw, percent, statisticalSheet } from "./statistics.js";
import { goodnessOfFit } from "../maths/statistique/tests.js";
import { number, integer, probability } from "../../../commun/engine/answers.js";
import {
  vocabulary,
  chiSquareFamily,
  chiSquareName,
} from "../maths/statistique/vocabulaire.js";

export const params = {
  // Seuils de risque possibles : chaque dossier d'un élève en reçoit un, tiré
  // avec sa graine et connu de l'élève. Le premier est celui des dossiers
  // enregistrés avant que le seuil varie.
  alphas: [0.05, 0.01],
  alerts: 120,
  // Six tranches de quatre heures, équiprobables d'après le manuel.
  slots: 6,
  // Part des alertes concentrées sur la tranche anormale, et part des
  // journées anormales (secrète).
  anomalyShare: 0.2,
  anomalyChance: 0.5,
  // Contrôles du tirage : une anomalie donne p < 1 % et un pic d'au moins 36 à
  // la bonne tranche ; une journée ordinaire donne p > 20 % et un pic d'au
  // moins 28, pour tenter le sergent.
  anomalyP: 0.01,
  anomalyPeak: 36,
  ordinaryP: 0.2,
  ordinaryPeak: 28,
};
const { alerts, slots } = params;
// Seuil de risque d'un dossier tiré.
const alphaOf = (data) => data.alpha ?? params.alphas[0];
export const publicParams = (data) => ({ alpha: alphaOf(data), alerts, slots });

const expected = Array(slots).fill(alerts / slots);
const fit = (counts) => goodnessOfFit(counts, expected);

function draw(r) {
  const P = params;
  const slot = () => integerBetween(r, 0, slots - 1);
  // Conserver le scénario et la tranche cible quand on refait le journal.
  const real = r() < P.anomalyChance, high = slot();
  const counts = drawUntil(
    () => {
      const journal = Array(slots).fill(0);
      for (let j = 0; j < alerts; j++)
        journal[real && r() < P.anomalyShare ? high : slot()]++;
      return journal;
    },
    (journal) => {
      const { p, peak } = fit(journal);
      return real
        ? p < P.anomalyP && peak === high && journal[high] >= P.anomalyPeak
        : p > P.ordinaryP && Math.max(...journal) >= P.ordinaryPeak;
    },
    { message: "Tirage radar impossible" },
  );
  return { counts, real };
}

export function solve(data) {
  const { p, x, df, peak } = fit(data.counts),
    alpha = alphaOf(data);
  return {
    numbers: { x, df, p },
    choices: {
      final: p < alpha ? "reject" : "keep",
      peak: p < alpha ? String(peak) : "none",
    },
  };
}

export const visible = (data) => ({ counts: data.counts });

// Champs numériques de la fiche et leur type de réponse.
export const fields = { x: number(0.05), df: integer(), p: probability(0.01) };

export function assess(choices, sol) {
  return {
    decision: choices.final === sol.choices.final,
    location: choices.peak === sol.choices.peak,
    unjustifiedReport:
      choices.final === "reject" && sol.choices.final === "keep",
  };
}

export const method = {
  name: "Khi deux d’adéquation",
  hint: "Une alerte occupe une tranche horaire. Avez-vous une deuxième caractéristique pour la classer, ou seulement une répartition prévue par le manuel ?",
  next: "Le manuel fixe les six probabilités avant le relevé. Quelle méthode du lexique compare les effectifs d’une seule variable aux prévisions d’un modèle ?",
  vocabulary,
  // Réponses incomplètes qui appellent une aide ciblée.
  partial: [
    {
      pattern: chiSquareFamily,
      hint: "Vous avez la famille. Précisez l’objectif du test. Les proportions attendues viennent-elles d’un deuxième classement des alertes ou du manuel ?",
    },
  ],
  matches: (name) =>
    chiSquareName(
      "(?:adequation|ajustement|conformite|uniformite)",
      "(?: loi uniforme)?",
    ).test(name),
};

const slotNames = Array.from(
  { length: params.slots },
  (_, i) =>
    (i * 24) / params.slots + " h – " + ((i + 1) * 24) / params.slots + " h",
);
const options = {
  final: {
    reject: "Rejeter la loi uniforme",
    keep: "Ne pas rejeter la loi uniforme",
  },
  peak: { none: "Rien à signaler", ...slotNames },
};
function layout({ counts, params }) {
  const threshold = percent(params.alpha);
  return {
    ...statisticalSheet(params),
    context:
      "Le manuel prévoit des tranches horaires équiprobables. Les horaires sont supposés indépendants et de même loi. Un pic dans le journal suffit-il à justifier un signalement ?",
    instruction:
      "Les " +
      params.alerts +
      " alertes sont-elles réparties comme le prévoit le manuel ? Examinez les " +
      params.slots +
      " tranches avant de conclure.",
    tables: [
      [
        "Journal des alertes",
        ["Tranche horaire", "Nombre d’alertes"],
        ...counts.map((n, j) => [slotNames[j], n]),
      ],
    ],
    labels: {
      x: "Statistique du test",
      df: "Degrés de liberté",
      p: "p-valeur",
      final: "Verdict",
      peak: "Signalement",
    },
    groups: [
      { fields: ["x", "df", "p"] },
      { key: "final", prompt: "Décision au seuil de " + threshold },
      {
        key: "peak",
        prompt:
          "Quelle tranche signaler ? Retenez la tranche en excès dont la contribution à la statistique est la plus forte.",
      },
    ],
  };
}
export function explain(solution) {
  return solution.choices.final === "keep"
    ? "Le pic visible est compatible avec les fluctuations d’un tirage uniforme. Le test ne justifie pas de signalement. Il ne prouve pas l’uniformité."
    : "Le test rejette l’uniformité. La tranche " +
        slotNames[solution.choices.peak] +
        " contribue le plus au khi deux. Le scénario simulé comportait bien une interférence.";
}
// Question subsidiaire : conditions du khi deux d’adéquation.
const conditions = {
  options: {
    independent: "Les horaires des alertes sont indépendants et de même loi",
    observed: "Chaque tranche compte autant d’alertes observées",
    expected: "Chaque effectif théorique vaut au moins 5",
    normal: "Le nombre d’alertes suit une loi normale",
  },
  correct: ["independent", "expected"],
};
export default activity({
  id: "radar",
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
});
