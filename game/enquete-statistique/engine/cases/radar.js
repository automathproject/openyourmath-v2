// Dossier 3 · Les alertes radar : khi deux d'adéquation à la loi uniforme.
// Les deux scénarios (journée ordinaire ou anomalie) sont équiprobables.
import { goodnessOfFit } from "../maths/statistique/tests.js";
import { number, integer, probability } from "../answers.js";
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

export function generate(r) {
  const P = params;
  const real = r() < P.anomalyChance,
    high = Math.floor(r() * slots);
  for (let i = 0; i < 10000; i++) {
    const counts = Array(slots).fill(0);
    for (let j = 0; j < alerts; j++)
      counts[real && r() < P.anomalyShare ? high : Math.floor(r() * slots)]++;
    const { p, peak } = fit(counts);
    if (
      real
        ? p < P.anomalyP && peak === high && counts[high] >= P.anomalyPeak
        : p > P.ordinaryP && Math.max(...counts) >= P.ordinaryPeak
    )
      return { counts, real };
  }
  throw Error("Tirage radar impossible");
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

export const choices = {
  peak: ["none", ...Array.from({ length: slots }, (_, k) => String(k))],
  final: ["keep", "reject"],
};

export function assess(choices, sol) {
  const correct = choices.final === sol.choices.final;
  return {
    correct,
    goodTest: correct,
    bonus: correct && choices.peak === sol.choices.peak,
    truth: null,
    // Signaler une anomalie alors que le test ne la justifie pas.
    falseAccusation: choices.final === "reject" && sol.choices.final === "keep",
  };
}
export const bonusLabel = "Enquête";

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
