// src/lib/maths/ensembles.js
// Parties de R en notation française : « ]−1 ; 2] ∪ {5} », « R \ {1} », « R_+^* ».
// L'analyseur de Compute Engine refuse les crochets ouverts vers l'extérieur :
// on découpe ici l'ensemble, et on ne lui confie que les bornes.
//
// Un ensemble est { bornes, contient } : ses extrémités, et l'appartenance d'un
// réel. Deux ensembles sont égaux s'ils contiennent les mêmes bornes et les
// mêmes points entre deux bornes consécutives.

import { ErreurSaisie, decouper, lire, normaliser } from "./lecture.js";
import { controler, evaluer } from "./evaluer.js";
import { egaux, reel } from "./nombres.js";

const memeReel = (a, b) =>
  a === b ||
  (Number.isFinite(a) && Number.isFinite(b) && egaux(reel(a), reel(b)));

function borne(texte) {
  const t = texte.replace(/\s/g, "");
  if (/^\+?\\infty$/.test(t)) return Infinity;
  if (/^-\\infty$/.test(t)) return -Infinity;
  if (!t) throw new ErreurSaisie("Il manque une borne ou un élément.");
  const arbre = lire(texte);
  controler(arbre);
  const v = evaluer(arbre);
  if (!v) throw new ErreurSaisie("Une des bornes n’a pas de valeur.");
  return v.re;
}

const intervalle = (a, aInclus, b, bInclus) => ({
  bornes: [a, b],
  contient: (x) =>
    memeReel(x, a)
      ? aInclus && (!memeReel(a, b) || bInclus)
      : memeReel(x, b)
        ? bInclus
        : x > a && x < b,
});
const points = (liste) => ({
  bornes: liste,
  contient: (x) => liste.some((p) => memeReel(p, x)),
});

const REELS = {
  "": intervalle(-Infinity, false, Infinity, false),
  "*": { bornes: [-Infinity, 0, Infinity], contient: (x) => !memeReel(x, 0) },
  "+": intervalle(0, true, Infinity, false),
  "-": intervalle(-Infinity, false, 0, true),
  "+*": intervalle(0, false, Infinity, false),
  "-*": intervalle(-Infinity, false, 0, false),
};

function morceau(s) {
  if (/^\\(?:emptyset|varnothing)$/.test(s)) return points([]);
  const r = /^\\(?:R|mathbb\s*\{?\s*R\s*\}?|reals)(?![a-zA-Z])(.*)$/.exec(s);
  if (r) {
    const signes = r[1].replace(/\\ast/g, "*").replace(/[\s{}^_]/g, "");
    const cle =
      signes.replace(/[^+-]/g, "") + (signes.includes("*") ? "*" : "");
    if (!/^[+*-]*$/.test(signes) || !REELS[cle])
      throw new ErreurSaisie("Cet ensemble n’est pas compris.");
    return REELS[cle];
  }
  const accolades = /^\\\{(.*)\\\}$/s.exec(s);
  if (accolades) {
    if (!accolades[1].trim()) return points([]);
    return points(elements(accolades[1]).map(borne));
  }
  const crochets = /^([[\]])(.*)([[\]])$/s.exec(s);
  if (crochets) {
    let bornes = decouper(crochets[2], ";");
    // « [0,1] » : la virgule décimale n'aurait laissé qu'une borne.
    if (bornes.length === 1)
      bornes = crochets[2].replace(/\{,\}/g, ",").split(",");
    if (bornes.length !== 2)
      throw new ErreurSaisie(
        "Un intervalle a deux bornes, séparées par un point-virgule.",
      );
    const [a, b] = bornes.map(borne);
    if (a > b && !memeReel(a, b))
      throw new ErreurSaisie("Écrivez la plus petite borne en premier.");
    const [aInclus, bInclus] = [crochets[1] === "[", crochets[3] === "]"];
    if ((a === -Infinity && aInclus) || (b === Infinity && bInclus))
      throw new ErreurSaisie(
        "Le crochet est toujours ouvert du côté de l’infini.",
      );
    return intervalle(a, aInclus, b, bInclus);
  }
  if (/^\(.*\)$/s.test(s))
    throw new ErreurSaisie(
      "Utilisez des crochets pour un intervalle, des accolades pour des valeurs isolées.",
    );
  if (/<|>|\\(?:le|ge|leq|geq|lt|gt|leqslant|geqslant)(?![a-zA-Z])/.test(s))
    throw new ErreurSaisie(
      "Écrivez l’ensemble des solutions, avec des intervalles.",
    );
  throw new ErreurSaisie(
    "Écrivez un ensemble : intervalle entre crochets, valeurs isolées entre accolades.",
  );
}

const OPERATIONS = {
  cup: (A, B) => (x) => A.contient(x) || B.contient(x),
  cap: (A, B) => (x) => A.contient(x) && B.contient(x),
  setminus: (A, B) => (x) => A.contient(x) && !B.contient(x),
};

/** Notation commune : délimiteurs simples, et sans « S = » ni « x ∈ ». */
function simplifier(saisie) {
  const s = normaliser(saisie)
    .replace(
      /\\(?:left|right|mleft|mright|bigl?|bigr|Bigl?|Bigr)(?![a-zA-Z])\s*/g,
      "",
    )
    .replace(/\\lbrack(?![a-zA-Z])/g, "[")
    .replace(/\\rbrack(?![a-zA-Z])/g, "]")
    .replace(/\\lbrace(?![a-zA-Z])/g, "\\{")
    .replace(/\\rbrace(?![a-zA-Z])/g, "\\}")
    .replace(/\\[,;:!]/g, " ")
    .replace(/\\ /g, " ")
    .replace(/\\(?:backslash|smallsetminus)(?![a-zA-Z])/g, "\\setminus")
    .replace(
      /^\s*(?:(?:\\mathcal\s*\{?\s*S\s*\}?|\\mathscr\s*\{?\s*S\s*\}?|[A-Z])\s*=|[a-z]\s*\\in(?![a-zA-Z]))/,
      "",
    )
    .trim();
  if (s.split("\\{").length !== s.split("\\}").length)
    throw new ErreurSaisie("Il manque une accolade, ouvrante ou fermante.");
  return s;
}

/** Partie de R décrite par la saisie. Union, intersection et différence se lisent de gauche à droite. */
export function lireEnsemble(saisie) {
  const s = simplifier(saisie);
  const parts = s.split(/\\(cup|cap|setminus)(?![a-zA-Z])/);
  if (parts.length > 25)
    throw new ErreurSaisie("Cette réponse est trop longue.");
  let resultat = morceau(parts[0].trim());
  for (let k = 1; k < parts.length; k += 2) {
    const B = morceau(parts[k + 1].trim());
    resultat = {
      bornes: [...resultat.bornes, ...B.bornes],
      contient: OPERATIONS[parts[k]](resultat, B),
    };
  }
  return resultat;
}

function reperes(...ensembles) {
  const tri = ensembles
    .flatMap((E) => E.bornes)
    .filter(Number.isFinite)
    .sort((a, b) => a - b);
  const bornes = tri.filter((x, k) => k === 0 || !memeReel(x, tri[k - 1]));
  if (!bornes.length) return { bornes, milieux: [0] };
  const milieux = bornes.slice(1).map((x, k) => (x + bornes[k]) / 2);
  return {
    bornes,
    milieux: [
      bornes[0] - 1 - Math.abs(bornes[0]),
      ...milieux,
      bornes.at(-1) + 1 + Math.abs(bornes.at(-1)),
    ],
  };
}

/** @returns {'egaux' | 'bornes' | 'differents'} 'bornes' : seules des bornes isolées diffèrent. */
export function comparer(A, B) {
  const { bornes, milieux } = reperes(A, B);
  if (milieux.some((x) => A.contient(x) !== B.contient(x))) return "differents";
  if (!bornes.some((x) => A.contient(x) !== B.contient(x))) return "egaux";
  return milieux.some((x) => A.contient(x)) ? "bornes" : "differents";
}

/** Éléments d'une liste « a ; b ». La virgule seule serait prise pour une décimale. */
function elements(liste) {
  const morceaux = decouper(liste, ";");
  if (morceaux.length === 1 && /,/.test(liste.replace(/\d\{,\}\d/g, "")))
    throw new ErreurSaisie("Séparez les valeurs par des points-virgules.");
  return morceaux;
}

/** Morceaux LaTeX d'un ensemble fini : « {a ; b} », « a ; b » ou « x = a ». */
export function lireListe(saisie) {
  const s = simplifier(saisie);
  if (/^\\(?:emptyset|varnothing)$/.test(s)) return [];
  if (/^[[\]]/.test(s))
    throw new ErreurSaisie(
      "Écrivez les valeurs entre accolades : les crochets désignent un intervalle.",
    );
  const accolades = /^\\\{(.*)\\\}$/s.exec(s);
  const interieur = (accolades ? accolades[1] : s).replace(
    /(^|;)\s*[a-zA-Z](?:_\{?\d\}?)?\s*=/g,
    "$1",
  );
  if (accolades && !interieur.trim()) return [];
  return elements(interieur);
}
