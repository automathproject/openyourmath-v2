// Exporte la banque de QCM du jeu (engine/activities/qcm.json) au format des qcm
// d'openyourmath (content/qcm, syntaxe exo7qcm) : un fichier .tex par question
// dans exercices/qcm/. La banque du jeu reste la source : modifier qcm.json,
// puis relancer `node tools/exporter-qcm.js`. tests/exercices.test.js vérifie
// que les fichiers exportés sont à jour.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "..");
export const outDir = join(root, "exercices", "qcm");

// Identifiant openyourmath (même espace que les exercices) et titre de chaque
// question. Les identifiants ne changent plus une fois attribués.
export const meta = {
  Q1: { uuid: "M8v7", titre: "Interpréter une p-valeur" },
  Q2: { uuid: "3AzR", titre: "Ce que prouve un rejet d'indépendance" },
  Q3: { uuid: "Hf2r", titre: "Degrés de liberté d'un tableau de contingence" },
  Q4: { uuid: "jydT", titre: "Effectif théorique d'un tableau de contingence" },
  Q5: { uuid: "fGjK", titre: "Tenir compte d'un facteur de confusion" },
  Q6: { uuid: "Jg4h", titre: "Interpréter un intervalle de confiance" },
  Q7: { uuid: "46dg", titre: "Taille de l'échantillon et largeur de l'intervalle" },
  Q8: { uuid: "h0sD", titre: "Accepter un lot non conforme" },
  Q9: { uuid: "rjCo", titre: "Puissance d'un test" },
  Q10: { uuid: "zEgh", titre: "Ce qui augmente la puissance d'un test" },
  Q11: { uuid: "bh9S", titre: "Abaisser le seuil de risque" },
  Q12: { uuid: "rKl1", titre: "Puissance et acceptations à tort" },
  Q13: { uuid: "PgGr", titre: "Choisir un test unilatéral" },
  Q14: { uuid: "wh50", titre: "Degrés de liberté d'un test d'adéquation" },
  Q15: { uuid: "8wD0", titre: "Interpréter un non-rejet" },
  Q16: { uuid: "BdoU", titre: "Repérer la classe la plus suspecte" },
  Q17: { uuid: "hmmk", titre: "Effectif attendu sous la loi uniforme" },
  Q18: { uuid: "Kbil", titre: "Contribution d'une classe au khi deux" },
};

// Contexte de chaque examen, pour qu'une question se lise hors du jeu.
const dossiers = {
  1: {
    theme: "test du khi deux d'indépendance, tableau de contingence",
    texte:
      "Question de l'examen du dossier « Les pertes de matériel » de l'Enquête de la base. Deux registres classent les mêmes 400 pièces selon leur compagnie, puis selon leur créneau de garde, et selon qu'elles ont été perdues ou retrouvées ; un test du khi deux d'indépendance est mené sur chaque registre.",
  },
  2: {
    theme: "intervalle de confiance, test de Student, risques d'erreur, puissance",
    texte:
      "Question de l'examen du dossier « Dumont Armement » de l'Enquête de la base. Le contrat d'un lot de cartouches d'entraînement impose un écart moyen des impacts au centre de la cible inférieur ou égal à 12 cm ; on teste la moyenne d'un échantillon de mesures, d'écart-type inconnu, pour décider de refuser ou non le lot.",
  },
  3: {
    theme: "test du khi deux d'adéquation, loi uniforme",
    texte:
      "Question de l'examen du dossier « Les alertes radar » de l'Enquête de la base. Les alertes d'une journée sont comptées dans six tranches de quatre heures, et l'on teste si elles suivent la loi uniforme prévue par le manuel.",
  },
};

// Formules écrites en clair dans la banque, réécrites en LaTeX. L'ordre compte :
// les expressions longues passent avant les symboles isolés.
const formulas = [
  ["(r − 1)(c − 1)", "$(r-1)(c-1)$"],
  ["(4 − 1)(2 − 1) = 3", "$(4-1)(2-1)=3$"],
  ["1/√n", "$1/\\sqrt{n}$"],
  ["1 − 0,53 = 0,47", "$1-0{,}53=0{,}47$"],
  ["1 − β", "$1-\\beta$"],
  ["(O − E)² / E", "$(O-E)^2/E$"],
  ["120 × 1/6 = 20", "$120\\times1/6=20$"],
  ["(12 − 20)² / 20 = 64 / 20 = 3,2", "$(12-20)^2/20=64/20=3{,}2$"],
  ["Nombre de classes − 1 = 5", "Nombre de classes moins 1, soit 5"],
  ["H₁ : moyenne > 12 cm", "$H_1$ : moyenne $>12$ cm"],
  ["−3,2", "$-3{,}2$"],
  ["2 h–4 h", "2 h -- 4 h"],
  ["H₀", "$H_0$"],
  ["H₁", "$H_1$"],
  ["α", "$\\alpha$"],
  ["β", "$\\beta$"],
  ["×", "$\\times$"],
  ["÷", "$\\div$"],
  [" ", " "],
  ["%", "\\%"],
];

export function latex(text) {
  for (const [from, to] of formulas) text = text.split(from).join(to);
  // Hors des formules, il ne doit rester ni symbole mathématique ni caractère
  // spécial de LaTeX : sinon, compléter la table ci-dessus.
  const left = text
    .replace(/\$[^$]*\$/g, "")
    .replace(/\\%/g, "")
    .match(/[−²√₀₁αβ×÷&#_^~\\{}$]/u);
  if (left) throw Error(`Caractère à réécrire : ${left[0]} dans « ${text} »`);
  return text;
}

export function qcmTex(q) {
  const { uuid, titre } = meta[q.id],
    d = dossiers[q.dossier];
  const answers = Object.entries(q.choix)
    .map(([k, v]) => `  \\${k === q.reponse ? "good" : "bad"}{${latex(v)}}`)
    .join("\n");
  return `% L'Enquête de la base (jeu.openyourmath.org), examen du dossier ${q.dossier}, question ${q.id} (groupe ${q.groupe}).
% Fichier produit par tools/exporter-qcm.js à partir de engine/activities/qcm.json : modifier la banque du jeu,
% puis relancer l'export.
\\uuid{${uuid}}
\\titre{Enquête de la base : ${titre}}
\\niveau{L2}
\\module{Analyse de données}
\\chapitre{Statistique}
\\sousChapitre{Tests d'hypothèses, intervalle de confiance}
\\theme{${d.theme}}
\\auteur{Maxime Nguyen}
\\ia{Claude Opus 5.5 (Anthropic) ; mise au format ; 2026-12-18}
\\datecreate{2026-12-18}
\\organisation{AMSCC}
\\difficulte{1}
\\contenu{
\\texte{${latex(d.texte)}}

\\begin{question}
\\qtype{onlyone}
${latex(q.question)}
\\begin{answers}
${answers}
\\end{answers}
\\begin{explanations}
${latex(q.explication)}
\\end{explanations}
\\end{question}
}
`;
}

export const bank = () =>
  JSON.parse(readFileSync(join(root, "engine", "activities", "qcm.json"), "utf8"));

if (import.meta.main) {
  mkdirSync(outDir, { recursive: true });
  for (const q of bank()) writeFileSync(join(outDir, meta[q.id].uuid + ".tex"), qcmTex(q));
  console.log("QCM exportés dans", outDir);
}
