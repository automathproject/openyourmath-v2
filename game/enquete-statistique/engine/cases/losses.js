// Dossier 1 · Les pertes de matériel : deux khi deux d'indépendance.
// Les tests établissent des associations ; l'explication causale (le créneau,
// pas la compagnie) vient de la simulation.
import { independent } from "../maths/statistique/tests.js";
import { number, integer } from "../answers.js";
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

// Le premier tableau doit rejeter l’indépendance au seuil de l’élève.
export function generate(r, alpha = params.alphas[0]) {
  const P = params;
  for (let trial = 0; trial < 10000; trial++) {
    const company = Array.from({ length: 3 }, () => [0, 0]),
      time = Array.from({ length: P.slots }, () => [0, 0]);
    for (let i = 0; i < P.observations; i++) {
      const slot = i % P.slots,
        c = r() < P.secondCompany[slot] ? 1 : r() < 0.5 ? 0 : 2,
        result = r() < (slot === P.riskySlot ? P.riskyLoss : P.usualLoss) ? 0 : 1;
      company[c][result]++;
      time[slot][result]++;
    }
    const a = independent(company),
      b = independent(time);
    const rate = ([l, n]) => l / (l + n);
    if (
      a.min >= P.minExpected &&
      b.min >= P.minExpected &&
      a.p < alpha &&
      b.x > 2 * a.x &&
      b.p < P.strongP &&
      rate(company[1]) > Math.max(rate(company[0]), rate(company[2])) &&
      rate(time[P.riskySlot]) === Math.max(...time.map(rate))
    )
      return { company, time };
  }
  throw Error("Tirage impossible");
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

// Champs numériques de la fiche et leur type de réponse.
export const fields = {
  x: number(0.05),
  df: integer(),
  x2: number(0.05),
  df2: integer(),
};

export const choices = {
  test: ["depend", "keep"],
  test2: ["depend", "keep"],
  cause: ["time", "random", "company"],
  final: ["clear", "accuse"],
};

// Ce que la fiche prouve, indépendamment des points qu'elle rapporte.
export function assess(choices, sol) {
  const tests =
    choices.test === sol.choices.test && choices.test2 === sol.choices.test2;
  return {
    correct: choices.final === sol.choices.final && tests,
    goodTest: tests,
    bonus: choices.cause === sol.choices.cause,
    truth: null,
    falseAccusation: choices.final === "accuse",
  };
}
export const bonusLabel = "Enquête";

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
