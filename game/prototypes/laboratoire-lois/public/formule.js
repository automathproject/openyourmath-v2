// Lit une formule saisie par l’élève, en LaTeX (champ mathématique) ou en texte (secours).
// La lecture est celle du moteur du site, réuni dans vendor/ : aucun code saisi n’est exécuté.
// Le même module sert au navigateur (essais) et au serveur (validation).
import { compiler, normaliser } from "./vendor/maths.min.js";

// Limite des brouillons du socle.
export const LONGUEUR = 128;

const seulementU = "L’ordinateur ne connaît que $U$. Exprimez le résultat avec $U$.";
const chiffres = "Remplacez les lettres $\\lambda$, $\\mu$ et $\\sigma$ par leurs valeurs.";
const grecques = { lambda: chiffres, mu: chiffres, sigma: chiffres };
const MetN = "Ici, les variables sont $M$ et $n$.";
const rayon = "Ici, la variable est $r$.";
const UetV = "L’ordinateur ne connaît que $U$ et $V$. Exprimez le résultat avec ces deux nombres.";
const SetN = "Ici, les variables sont $S$ et $n$.";
// lettres, dans l’ordre des arguments de evaluer ; ailleurs : conseil pour une autre lettre.
export const VARIABLES = {
  t: { lettres: ["t"], ailleurs: { x: "Ici, la variable est $t$.", U: "Ici, la variable est $t$.", ...grecques } },
  U: { lettres: ["U"], ailleurs: { t: seulementU, x: seulementU, ...grecques } },
  Mn: { lettres: ["M", "n"], ailleurs: { x: MetN, U: MetN, t: MetN, Z: "C’est $Z$ que l’on cherche : écrivez une formule avec $M$ et $n$.", ...grecques } },
  Sn: { lettres: ["S", "n"], ailleurs: { M: SetN, W: SetN, U: SetN, x: SetN, I: "$I$ est inconnue : la demi-largeur ne peut pas en dépendre.", lambda: chiffres, sigma: "L’écart type exact $\\sigma$ est inconnu : utilisez $S$, celui que l’on observe." } },
  r: { lettres: ["r"], ailleurs: { D: "Ici, la variable est le nombre $r$.", x: rayon, y: rayon, t: rayon, U: rayon, ...grecques } },
  x: { lettres: ["x"], ailleurs: { n: "La limite ne dépend plus de $n$. Écrivez-la avec $x$.", t: "Ici, la variable est $x$.", U: "Ici, la variable est $x$.", ...grecques } },
  G: { lettres: ["G"], ailleurs: { r: "Écrivez la probabilité avec $G$, sans remplacer $G(r)$ par son expression.", p: "Ici, la variable est $G$.", n: "Il y a trois colis : remplacez $n$ par $3$.", ...grecques } },
  UV: { lettres: ["U", "V"], ailleurs: { r: UetV, x: UetV, y: UetV, t: UetV, D: UetV, n: UetV, theta: "Exprimez l’angle avec $V$.", ...grecques } },
  K: { lettres: ["n"], ailleurs: { p: "Remplacez $p$ par sa valeur, $0{,}2$.", K: "$K$ change à chaque simulation : l’écart type ne dépend que de $n$.", U: "Ici, la variable est $n$.", N: "Ici, la variable est $n$.", ...grecques } },
  n: { lettres: ["n"], ailleurs: { M: "La borne ne doit dépendre que de $n$. Quelles valeurs $M$ peut-elle prendre ?", ...grecques } },
};

// Écriture affichable par KaTeX, identique pour deux saisies qui ne diffèrent que par les espaces.
export const ecriture = (texte) => normaliser(texte).replaceAll("\\exponentialE", "e").replace(/\s+/g, " ").trim();

export function lire(texte, { lettres, ailleurs }) {
  if (String(texte).length > LONGUEUR) throw Error("Cette formule est trop longue.");
  if (/\\log|(?<![a-zA-Z])log/.test(texte)) throw Error("Écrivez ln pour le logarithme népérien.");
  try {
    const { en, contient } = compiler(texte, lettres);
    return { evaluer: en, contient, tex: ecriture(texte) };
  } catch (err) {
    const nom = [err.lettre, err.lettre?.toUpperCase(), err.lettre?.toLowerCase()].find((x) => x && Object.hasOwn(ailleurs, x));
    const conseil = nom && ailleurs[nom];
    throw conseil ? Error(conseil) : err;
  }
}
