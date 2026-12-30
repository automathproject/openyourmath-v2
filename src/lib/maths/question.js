// src/lib/maths/question.js
// Une question interactive : une ou plusieurs étapes, chacune avec un énoncé et
// des champs de saisie. Ce module sépare ce que voit l'élève (questionPublique)
// de ce qui reste sur le serveur (réponses attendues, contrôles, corrigé).
//
//   { id, titre, etapes: [{ enonce, champs: [{ id, avant, apres, libelle, saisie,
//     attendu }], controle, solution }] }
//
// Sans état : l'élève renvoie ses réponses depuis la première étape, et
// l'énoncé d'une étape ne sort que si les précédentes sont justes.

import { ErreurSaisie, lireMatrice, verifier } from "./verifier.js";

const etapePublique = ({ enonce, champs }) => ({
  enonce,
  champs: champs.map(
    ({ id, avant = "", apres = "", libelle, saisie = {} }) => ({
      id,
      avant,
      apres,
      libelle,
      saisie,
    }),
  ),
});

export function questionPublique({ etapes, ...reste }) {
  return {
    ...reste,
    etapes: etapes.length,
    premiere: etapePublique(etapes[0]),
  };
}

const GRAVITE = ["juste", "forme", "faux", "illisible"];
const pire = (statuts) =>
  statuts.reduce(
    (a, b) => (GRAVITE.indexOf(b) > GRAVITE.indexOf(a) ? b : a),
    "juste",
  );

function jugerEtape(etape, reponses) {
  const champs = {};
  const lus = {};
  for (const { id, attendu } of etape.champs) {
    const saisie = typeof reponses?.[id] === "string" ? reponses[id] : "";
    if (attendu.type !== "libre") {
      champs[id] = verifier(attendu, saisie);
      continue;
    }
    // Réponse ouverte : le moteur lit la matrice, la question contrôle la propriété.
    try {
      lus[id] = lireMatrice(saisie, attendu.lignes, attendu.colonnes);
      champs[id] = { statut: "juste", message: "" };
    } catch (err) {
      if (!(err instanceof ErreurSaisie)) throw err;
      champs[id] = { statut: "illisible", message: err.message };
    }
  }
  const statut = pire(Object.values(champs).map((v) => v.statut));
  if (statut === "juste" && etape.controle) {
    const message = etape.controle(lus);
    if (message) return { statut: "faux", message, champs: {} };
  }
  return { statut, message: "", champs };
}

/** Vérifie que les étapes déjà franchies le sont vraiment ; rend l'étape en cours. */
function etapeCourante(question, reponses) {
  const valide =
    Array.isArray(reponses) &&
    reponses.length >= 1 &&
    reponses.length <= question.etapes.length;
  if (
    !valide ||
    !reponses
      .slice(0, -1)
      .every((r, k) => jugerEtape(question.etapes[k], r).statut === "juste")
  ) {
    throw new RangeError("Étape inaccessible.");
  }
  return question.etapes[reponses.length - 1];
}

/**
 * @param {object} question définition privée
 * @param {Record<string, string>[]} reponses une entrée par étape, la dernière étant à juger
 */
export function juger(question, reponses) {
  const etape = etapeCourante(question, reponses);
  const verdict = jugerEtape(etape, reponses.at(-1));
  if (verdict.statut !== "juste") return verdict;
  const suivante = question.etapes[reponses.length];
  return {
    ...verdict,
    solution: etape.solution,
    suivante: suivante ? etapePublique(suivante) : null,
  };
}

/** Corrigé de l'étape en cours ; `reponses` contient les étapes déjà réussies, puis l'étape abandonnée. */
export function corrige(question, reponses) {
  return etapeCourante(question, reponses).solution;
}
