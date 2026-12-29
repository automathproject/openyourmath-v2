import { drawUntil, pick } from "../../../commun/engine/random.js";
import { activity } from "../../../commun/engine/activities/activity.js";
import { statisticalDraw, percent, statisticalSheet } from "./statistics.js";
// Dossier 1 · Les pertes de matériel : deux khi deux d'indépendance.
// Les tests établissent des associations ; l'explication causale (le créneau,
// pas la compagnie) vient de la simulation.
import { independent } from "../maths/statistique/tests.js";
import { number, integer } from "../../../commun/engine/answers.js";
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
  observations: 400,
  // Quatre créneaux de nuit, parcourus à tour de rôle.
  slots: 4,
  // Probabilité que la deuxième compagnie assure la garde, par créneau.
  secondCompany: [0.2, 0.8, 0.8, 0.2],
  // Le créneau où les pertes sont fréquentes, et les taux de perte.
  riskySlot: 2,
  riskyLoss: 0.3,
  usualLoss: 0.03,
  // Contrôles du tirage : effectifs théoriques, deux rejets, second khi deux
  // plus du double du premier, taux de perte maximal à la bonne place.
  minExpected: 5,
  strongP: 0.001,
};
// Seuil de risque d'un dossier tiré.
const alphaOf = (data) => data.alpha ?? params.alphas[0];
// Ce que l'interface peut afficher.
export const publicParams = (data) => ({ alpha: alphaOf(data) });

const otherCompanies = [0, 2];

function registers(r) {
  const P = params;
  const company = Array.from({ length: 3 }, () => [0, 0]),
    time = Array.from({ length: P.slots }, () => [0, 0]),
    held = Array(P.slots).fill(0);
  for (let i = 0; i < P.observations; i++) {
    const slot = i % P.slots,
      c = r() < P.secondCompany[slot] ? 1 : pick(r, otherCompanies),
      result = r() < (slot === P.riskySlot ? P.riskyLoss : P.usualLoss) ? 0 : 1;
    company[c][result]++;
    time[slot][result]++;
    if (c === 1) held[slot]++;
  }
  return { company, time, held };
}

// Le premier tableau doit rejeter l’indépendance au seuil de l’élève.
function draw(r, alpha = params.alphas[0]) {
  const P = params;
  const rate = ([l, n]) => l / (l + n);
  return drawUntil(
    () => registers(r),
    ({ company, time }) => {
      const a = independent(company), b = independent(time);
      return (
        a.min >= P.minExpected &&
        b.min >= P.minExpected &&
        a.p < alpha &&
        b.x > 2 * a.x &&
        b.p < P.strongP &&
        rate(company[1]) > Math.max(rate(company[0]), rate(company[2])) &&
        rate(time[P.riskySlot]) === Math.max(...time.map(rate))
      );
    },
  );
}

export function solve(data) {
  const a = independent(data.company),
    b = independent(data.time);
  return {
    numbers: { x: a.x, df: a.df, x2: b.x, df2: b.df },
    choices: {
      test: "depend",
      test2: "depend",
      cause: "time",
      final: "clear",
    },
  };
}

export const visible = (data) => ({ company: data.company, time: data.time });

// Graphique du rapport : les pièces confiées à la deuxième compagnie, créneau
// par créneau. Ce croisement n'est ni dans les tableaux ni dans la fiche : il
// n'est montré qu'après le verdict. Absent des dossiers tirés avant son ajout.
export const debrief = ({ held }) => (held ? { held } : null);

// Champs numériques de la fiche et leur type de réponse.
export const fields = {
  x: number(0.05),
  df: integer(),
  x2: number(0.05),
  df2: integer(),
};

export function assess(choices, sol) {
  return {
    tests:
      choices.test === sol.choices.test && choices.test2 === sol.choices.test2,
    conclusion: choices.final === sol.choices.final,
    factor: choices.cause === sol.choices.cause,
  };
}

export const method = {
  name: "Khi deux d’indépendance",
  hint: "Pour classer une pièce dans le premier tableau, il faut connaître sa compagnie. Quelle autre information détermine sa colonne ? Que remplace-t-on dans le second tableau ?",
  next: "Les deux informations sont des catégories. Si elles étaient sans lien, chaque ligne aurait le même taux de perte théorique. Quelle méthode du lexique vérifie cette absence de lien ?",
  vocabulary,
  // Réponses incomplètes qui appellent une aide ciblée.
  partial: [
    {
      pattern: chiSquareFamily,
      hint: "Vous avez la famille. Précisez l’objectif du test. Cherchez-vous un lien entre deux variables qualitatives ou un écart à des proportions fixées à l’avance ?",
    },
  ],
  matches: (name) =>
    chiSquareName(
      "(?:independance|association|liaison|contingence|homogeneite)",
    ).test(name),
};

const test = {
  depend: "Rejeter l’indépendance",
  keep: "Ne pas rejeter l’indépendance",
};
const options = {
  test,
  test2: test,
  cause: {
    company: "La compagnie",
    time: "Le créneau horaire",
    random: "Le hasard",
  },
  final: {
    accuse: "Accuser la deuxième compagnie",
    clear: "Ne pas retenir l’accusation",
  },
};
function layout({ company, time, params }) {
  const threshold = percent(params.alpha);
  const prompt = "Décision au seuil de " + threshold;
  const hours = ["22 h – 0 h", "0 h – 2 h", "2 h – 4 h", "4 h – 6 h"];
  return {
    ...statisticalSheet(params),
    context:
      "Deux registres classent les mêmes pièces par compagnie puis par créneau. On suppose les observations individuelles indépendantes. D’après la fiche de service, la deuxième compagnie tient environ 2 gardes sur 10 de 22 h à 0 h et de 4 h à 6 h, et environ 8 sur 10 de 0 h à 2 h et de 2 h à 4 h. Peut-on la mettre en cause ?",
    discussion:
      "Les deux tests permettent-ils d’accuser une compagnie ? Quel rôle joue le créneau horaire ?",
    legacyLabels: { p: "p-valeur", p2: "p-valeur · T2" },
    // Le seuil figure dans la fiche de verdict, pas dans le porte-documents.
    instruction:
      "Traitez chaque tableau séparément : ils classent les mêmes " +
      company.flat().reduce((sum, n) => sum + n, 0) +
      " pièces, une fois par compagnie, une fois par créneau. Pour chacun, cherchez si le taux de perte dépend du classement des pièces. Confrontez ensuite vos deux conclusions et la fiche de service pour répondre à la colonelle.",
    guidance:
      "Pour chaque tableau, comparez la statistique calculée à la valeur critique au seuil de " +
      threshold +
      ".",
    methodPrompt:
      "Quel test statistique utiliseriez-vous pour les deux tableaux ?",
    tables: [
      [
        "Tableau 1 · Compagnie et issue",
        ["Compagnie", "Perdu", "Non perdu"],
        ...company.map((r, j) => ["Compagnie " + (j + 1), ...r]),
      ],
      [
        "Tableau 2 · Créneau et issue",
        ["Créneau", "Perdu", "Non perdu"],
        ...time.map((r, j) => [hours[j], ...r]),
      ],
    ],
    labels: {
      x: "Statistique du test",
      df: "Degrés de liberté",
      x2: "Statistique · T2",
      df2: "Degrés de liberté · T2",
      test: "Tableau 1",
      test2: "Tableau 2",
      cause: "Facteur explicatif",
      final: "Verdict",
    },
    groups: [
      { title: "Tableau 1 · Compagnie", fields: ["x", "df"] },
      { key: "test", prompt },
      {
        title: "Tableau 2 · Créneau",
        fields: ["x2", "df2"],
        captions: { x2: "Statistique du test", df2: "Degrés de liberté" },
      },
      { key: "test2", prompt },
      {
        key: "cause",
        prompt:
          "D’après les deux tableaux et la fiche de service, quel facteur explique le mieux les pertes ?",
      },
      { key: "final", prompt: "Votre verdict" },
    ],
  };
}
function explain() {
  return "Les deux tests rejettent l’indépendance. La deuxième compagnie assure davantage de gardes dans les créneaux à risque. Dans ce registre simulé, seul le créneau modifie le risque de perte. Les tableaux seuls ne prouvent pas la cause des pertes. Faute de preuves suffisantes, on ne retient pas l’accusation.";
}
// Question subsidiaire : conditions du khi deux d’indépendance.
const conditions = {
  options: {
    normal: "Les nombres de pertes suivent une loi normale",
    independent: "Les observations individuelles sont indépendantes",
    balanced: "Les groupes comparés ont le même effectif",
    expected: "Chaque effectif théorique vaut au moins 5",
  },
  correct: ["independent", "expected"],
};
export default activity({
  id: "losses",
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
  debrief,
});
