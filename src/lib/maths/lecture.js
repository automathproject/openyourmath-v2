// src/lib/maths/lecture.js
// Lecture d'une saisie LaTeX : du texte à un arbre contrôlé.
//
// L'analyse est celle de Compute Engine, par son seul module latex-syntax : il
// rend un arbre MathJSON sans rien calculer. Le moteur complet pèse dix fois
// plus et peut bloquer le serveur sur « 9^{9^{9^9}} ».
//
// Une saisie illisible ou ambiguë lève une ErreurSaisie : elle est signalée à
// l'élève, jamais comptée fausse.

import { LatexSyntax } from "@cortex-js/compute-engine/latex-syntax";

export class ErreurSaisie extends Error {}

export const LONGUEUR_MAX = 300;
// L'analyseur devient exponentiel sur « |||||… » : chaque barre peut ouvrir ou fermer.
const BARRES_MAX = 8;
const NOEUDS_MAX = 250;
const PROFONDEUR_MAX = 12;

const syntaxe = new LatexSyntax({ decimalSeparator: "{,}" });

// Fonctions écrites en toutes lettres, au clavier ou par \operatorname.
const FONCTIONS = {
  arcsin: "\\arcsin",
  arccos: "\\arccos",
  arctan: "\\arctan",
  atan: "\\arctan",
  argsh: "\\arsinh",
  argch: "\\arcosh",
  argth: "\\artanh",
  arsinh: "\\arsinh",
  arcosh: "\\arcosh",
  artanh: "\\artanh",
  sinh: "\\sinh",
  cosh: "\\cosh",
  tanh: "\\tanh",
  sh: "\\sinh",
  ch: "\\cosh",
  th: "\\tanh",
  sin: "\\sin",
  cos: "\\cos",
  tan: "\\tan",
  exp: "\\exp",
  ln: "\\ln",
  log: "\\log",
  re: "\\Re",
  im: "\\Im",
};
const NOMS = Object.keys(FONCTIONS)
  .sort((a, b) => b.length - a.length)
  .join("|");
const EN_LETTRES = new RegExp(
  `(?<![\\\\a-zA-Z])(${NOMS})(?=\\s*(?:\\(|\\\\left\\())`,
  "gi",
);
const NOMMEES = new RegExp(
  `\\\\(?:operatorname|mathrm|text)\\s*\\{\\s*(${NOMS})\\s*\\}`,
  "gi",
);

/**
 * Texte tapé sans champ mathématique : « sqrt(6) », « racine(6) » et « e^(-2t) »
 * deviennent \sqrt{6} et e^{-2t}. Une parenthèse non refermée est laissée telle
 * quelle : verifierParentheses la signale.
 */
function accoler(s) {
  const debut = /(?:(?<![\\a-zA-Z])(?:sqrt|racine)|\^)\s*\(/gi;
  for (let m; (m = debut.exec(s));) {
    let k = debut.lastIndex;
    for (let ouvertes = 1; ouvertes && k < s.length; k++)
      ouvertes += s[k] === "(" ? 1 : s[k] === ")" ? -1 : 0;
    if (s[k - 1] !== ")" || k === debut.lastIndex) break;
    const tete = m[0][0] === "^" ? "^{" : "\\sqrt{";
    s = `${s.slice(0, m.index)}${tete}${s.slice(debut.lastIndex, k - 1)}}${s.slice(k)}`;
    // Reprendre à l'intérieur : « sqrt(1+sqrt(2)) ».
    debut.lastIndex = m.index + tete.length;
  }
  return s;
}

/** Réécritures communes à toutes les saisies, sans changer leur sens. */
export function normaliser(saisie) {
  let s = String(saisie ?? "")
    .replace(/[\u00a0\u202f\t\n]/g, " ")
    .replace(/[−–]/g, "-")
    .trim();
  if (s.length > LONGUEUR_MAX)
    throw new ErreurSaisie("Cette réponse est trop longue.");
  if (/\\placeholder/.test(s))
    throw new ErreurSaisie("Complétez les cases vides.");
  if (!s.replace(/\\[ ,;:!]|[{}\s]/g, ""))
    throw new ErreurSaisie("Saisissez une réponse.");
  s = accoler(s)
    .replace(NOMMEES, (_, nom) => `${FONCTIONS[nom.toLowerCase()]} `)
    .replace(EN_LETTRES, (_, nom) => `${FONCTIONS[nom.toLowerCase()]} `)
    .replace(
      /\\(?:arg(sh|ch|th)|Arg(sh|ch|th))(?![a-zA-Z])/g,
      (_, a, b) => `${FONCTIONS["arg" + (a ?? b)]} `,
    )
    // Espaces entre chiffres : « 50 000 » est un nombre, « 3 4 » un oubli.
    .replace(/(\d)(?:\s|\\[ ,;:]|~)+(?=\d{3}(?!\d))/g, "$1");
  if (/\d(?:\s|\\[ ,;:]|~)+\d/.test(s))
    throw new ErreurSaisie("Il manque un signe entre deux nombres.");
  return s.replace(/(\d)\s*(?:,|\{,\})\s*(?=\d)/g, "$1{,}");
}

const tete = (n) => (Array.isArray(n) ? n[0] : undefined);
export const operandes = (n) => (Array.isArray(n) ? n.slice(1) : []);

const GROUPE = /^oymgroupe_(\d+)$/;
const LETTRE = /^[a-zA-Z](?:_\w+)?$/;
// « C(x+1) » : l'analyseur y voit une fonction C, l'élève une constante.
const applique = (n) =>
  Array.isArray(n) &&
  n.length === 2 &&
  typeof n[0] === "string" &&
  LETTRE.test(n[0]);
const enProduit = (n) => ["InvisibleOperator", n[0], ["Delimiter", n[1]]];

/**
 * Arbre sans positions, ni enveloppes { fn } et { sym }, ni espaces, où une
 * lettre suivie d'une parenthèse est un produit.
 */
function epurer(n, groupes) {
  if (Array.isArray(n)) {
    // L'exposant de « C(x+1)^2 » ne porte que sur la parenthèse.
    if (n[0] === "Power" && applique(n[1]?.fn ?? n[1])) {
      const base = n[1]?.fn ?? n[1];
      return [
        "InvisibleOperator",
        base[0],
        [
          "Power",
          ["Delimiter", epurer(base[1], groupes)],
          epurer(n[2], groupes),
        ],
      ];
    }
    const propre = n
      .filter((o) => !(Array.isArray(o) && o[0] === "HorizontalSpacing"))
      .map((o) => epurer(o, groupes));
    if (propre[0] === "InvisibleOperator" && propre.length === 2)
      return propre[1];
    return applique(propre) ? enProduit(propre) : propre;
  }
  if (n && typeof n === "object") {
    if (n.fn) return epurer(n.fn, groupes);
    if (n.sym) return epurer(n.sym, groupes);
  }
  const groupe = typeof n === "string" && GROUPE.exec(n);
  return groupe ? groupes[groupe[1]] : n;
}

const NOTATIONS = {
  Measurement: "Écrivez une seule valeur, sans le signe ±.",
  Integrate: "Calculez l’intégrale : elle ne peut pas rester dans la réponse.",
  Sum: "Calculez la somme : elle ne peut pas rester dans la réponse.",
  Product: "Calculez le produit : il ne peut pas rester dans la réponse.",
  Limit: "Calculez la limite : elle ne peut pas rester dans la réponse.",
  ContinuationPlaceholder: "N’écrivez pas de points de suspension.",
};
const FONCTION_SEULE =
  /^(?:Ln|Log|Exp|Sin|Cos|Tan|Cot|Sinh|Cosh|Tanh|Arcsin|Arccos|Arctan|Arsinh|Arcosh|Artanh|Sqrt|Abs)$/;
const BINAIRE =
  /^(?:Power|Divide|Rational|Root|Subtract|Binomial|Multiply|Equal)$/;
const FONCTION =
  /^(?:Ln|Log|Lb|Exp|Sin|Cos|Tan|Cot|Sinh|Cosh|Tanh|Arcsin|Arccos|Arctan|Arsinh|Arcosh|Artanh)$/;

function verifierArbre(n, compte = { noeuds: 0 }) {
  if (++compte.noeuds > NOEUDS_MAX)
    throw new ErreurSaisie("Cette réponse est trop longue.");
  if (typeof n === "string") {
    if (FONCTION_SEULE.test(n))
      throw new ErreurSaisie(
        "Une fonction attend son argument entre parenthèses.",
      );
    if (NOTATIONS[n]) throw new ErreurSaisie(NOTATIONS[n]);
    if (n.startsWith("'"))
      throw new ErreurSaisie("Écrivez la réponse sans texte.");
    return;
  }
  if (!Array.isArray(n)) return;
  const h = tete(n);
  if (h === "Error" || h === "Superscript" || h === "Subscript") {
    const code = String(n[1]?.str ?? n[1] ?? "");
    throw new ErreurSaisie(
      /missing/.test(code) || h !== "Error"
        ? "Il manque un élément dans cette écriture."
        : "Cette écriture n’est pas comprise.",
    );
  }
  if (NOTATIONS[h]) throw new ErreurSaisie(NOTATIONS[h]);
  if (n.length === 1 || (n.length === 2 && BINAIRE.test(h)))
    throw new ErreurSaisie("Il manque un élément dans cette écriture.");
  // « ln x sin x » est lu ln(x sin x) : l'élève pensait sans doute au produit.
  if (
    FONCTION.test(h) &&
    tete(n[1]) === "InvisibleOperator" &&
    operandes(n[1]).some((o) =>
      FONCTION.test(tete(o) === "Power" ? tete(o[1]) : tete(o)),
    )
  ) {
    throw new ErreurSaisie(
      "Ajoutez des parenthèses autour de l’argument de la fonction.",
    );
  }
  for (const o of operandes(n)) {
    if (Array.isArray(o)) {
      // Une « séquence » hors d'un couple signale un signe oublié ou de trop.
      if (tete(o) === "Sequence" && h !== "Delimiter")
        operandes(o).forEach((x) => verifierArbre(x, compte));
      verifierArbre(o, compte);
    } else if (typeof o === "string") verifierArbre(o, compte);
    else compte.noeuds++;
  }
}

/**
 * Refuse avant l'analyse ce qui n'est pas refermé : l'analyseur essaierait
 * toutes les lectures possibles, en un temps exponentiel.
 */
function verifierParentheses(s) {
  const ouvertes = [];
  const fermante = { "(": ")", "{": "}", "[": "]" };
  let gauches = 0;
  for (const [signe] of s.matchAll(
    /\\left(?![a-zA-Z])|\\right(?![a-zA-Z])|\\[{}]|\\sqrt\s*\[|[(){}[\]]/g,
  )) {
    if (signe === "\\left") gauches++;
    else if (signe === "\\right") {
      if (--gauches < 0)
        throw new ErreurSaisie("Il y a une parenthèse fermante de trop.");
    } else if (signe.startsWith("\\sqrt")) ouvertes.push("]");
    else if (signe === "[" || signe === "\\{" || signe === "\\}") {
      throw new ErreurSaisie(
        "Dans un calcul, utilisez seulement des parenthèses.",
      );
    } else if (fermante[signe]) ouvertes.push(fermante[signe]);
    else if (ouvertes.pop() !== signe)
      throw new ErreurSaisie(
        signe === "]"
          ? "Dans un calcul, utilisez seulement des parenthèses."
          : "Il y a une parenthèse fermante de trop.",
      );
    if (ouvertes.length > PROFONDEUR_MAX)
      throw new ErreurSaisie(
        "Cette réponse contient trop de parenthèses imbriquées.",
      );
  }
  if (ouvertes.length || gauches)
    throw new ErreurSaisie(
      ouvertes.at(-1) === ")"
        ? "Il manque une parenthèse fermante."
        : "Il manque un élément dans cette écriture.",
    );
}

/**
 * Analyse chaque parenthèse à part, des plus profondes aux plus larges, puis
 * remonte son arbre à sa place. L'analyseur ne voit jamais deux parenthèses
 * emboîtées : une erreur au fond de « sin(sin(sin(… » s'arrête à son niveau au
 * lieu de relancer l'exploration à chaque étage.
 */
function analyser(s, dehors = true) {
  const groupes = [];
  let plat = "";
  for (let k = 0; k < s.length; k++) {
    if (s[k] !== "(") {
      plat += s[k];
      continue;
    }
    const debut = k + 1;
    for (let ouvertes = 1; ouvertes;) {
      k++;
      if (s[k] === "(") ouvertes++;
      else if (s[k] === ")") ouvertes--;
    }
    const dedans = s.slice(debut, k);
    if (!dedans.trim())
      throw new ErreurSaisie("Il manque un élément entre les parenthèses.");
    // Un couple « (a ; b) » : chaque coordonnée est analysée à part.
    const parties = dehors ? decouper(dedans, ";") : [dedans];
    const symboles = parties.map((partie) => {
      if (!partie) throw new ErreurSaisie("Il manque une coordonnée.");
      return `\\mathrm{oymgroupe}_{${groupes.push(analyser(partie, false)) - 1}}`;
    });
    plat += `(${symboles.join(";")})`;
  }
  let arbre;
  try {
    arbre = epurer(syntaxe.parse(plat), groupes);
  } catch {
    throw new ErreurSaisie("Cette écriture n’est pas comprise.");
  }
  verifierArbre(arbre);
  return arbre;
}

/** Arbre MathJSON brut (« 2/4 » n'est pas simplifié). Lève une ErreurSaisie. */
export function lire(saisie) {
  const s = normaliser(saisie);
  if ((s.match(/\||\\(?:l|r)?vert|\\mid/gi) ?? []).length > BARRES_MAX)
    throw new ErreurSaisie("Cette réponse contient trop de barres.");
  verifierParentheses(s);
  // « 1/2x » : (1/2)x ou 1/(2x) ? L'analyseur choisit le second, sans le dire.
  if (
    /\/\s*\d+(?:\{,\}\d+)?\s*(?:[a-zA-Z(]|\\(?!cdot|times|right|div|\})[a-zA-Z])/.test(
      s,
    )
  ) {
    throw new ErreurSaisie(
      "Ajoutez des parenthèses, ou écrivez une fraction : ce quotient peut se lire de deux façons.",
    );
  }
  // « 2^50 » ou « n^0,5 » tapé d'une traite : MathLive ne garde que le premier
  // chiffre en exposant.
  if (/\^\s*(?:\d|\{\s*\d\s*\})\s*(?:\{,\}\s*)?\d/.test(s)) {
    throw new ErreurSaisie(
      "Seul le premier chiffre est en exposant. Placez le curseur dans l’exposant pour écrire les suivants.",
    );
  }
  const arbre = analyser(
    s.replace(/\\left\s*\(/g, "(").replace(/\\right\s*\)/g, ")"),
  );
  if (tete(arbre) === "Sequence")
    throw new ErreurSaisie("Cette écriture n’est pas comprise.");
  return arbre;
}

/** Coupe `s` à chaque séparateur situé hors de toute parenthèse ou accolade. */
export function decouper(s, separateur) {
  const morceaux = [];
  let profondeur = 0;
  let debut = 0;
  for (let k = 0; k < s.length; k++) {
    if ("({".includes(s[k])) profondeur++;
    else if (")}".includes(s[k])) profondeur--;
    else if (
      profondeur === 0 &&
      s.startsWith(separateur, k) &&
      s[k - 1] !== "\\"
    ) {
      morceaux.push(s.slice(debut, k));
      debut = k + separateur.length;
    }
  }
  morceaux.push(s.slice(debut));
  return morceaux.map((m) => m.trim());
}
