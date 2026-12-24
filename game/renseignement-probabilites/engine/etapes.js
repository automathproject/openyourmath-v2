// Une étape est une activité du socle à un seul champ, « x ». Elle ajoute ce que
// le socle ignore : l’erreur typique derrière chaque mauvaise réponse et l’ordre
// des propositions, propre à chaque joueur. Tout reste sur le serveur.
import { activity, shuffled } from "../../commun/engine/index.js";

// La première proposition écrite est la bonne. Le joueur ne reçoit que des
// positions, tirées au sort : ni la clé ni l’ordre d’écriture ne sortent d’ici.
// apercu : facultatif, montre ce que produit une proposition (mission 6).
export function choix({ id, propositions, apercu, ...reste }) {
  const cles = propositions.map((_, k) => "p" + k);
  const interne = activity({
    id,
    fields: {},
    options: {
      x: Object.fromEntries(cles.map((k, i) => [k, propositions[i].texte])),
    },
    generate: () => ({}),
    visible: () => ({}),
    layout: () => ({
      instruction: reste.question,
      labels: { x: "Réponse" },
      groups: [{ key: "x" }],
    }),
    solve: () => ({ numbers: {}, choices: { x: cles[0] } }),
    assess: (choisi, solution) => ({ juste: choisi.x === solution.choices.x }),
  });
  const proposition = ({ ordre }, x) => propositions[ordre[x]];
  return {
    ...reste,
    id,
    propositions,
    tirer: (r) => ({ ordre: shuffled(r, [...propositions.keys()]) }),
    publier: ({ ordre }) => ({
      type: "choix",
      options: ordre.map((k) => propositions[k].texte),
    }),
    corriger(data, x) {
      if (!Number.isInteger(x) || !proposition(data, x))
        throw Error("Sélectionnez une réponse.");
      return interne.evaluate({}, undefined, { x: cles[data.ordre[x]] }).criteria
        .juste;
    },
    commenter: (data, x) => proposition(data, x).erreur,
    ecrire: (data, x) => proposition(data, x).texte,
    solution: propositions[0].texte,
    apercu: apercu && ((data, x) => apercu(proposition(data, x))),
    temoin: apercu && (() => apercu(propositions[0])),
  };
}

// Un piège reconnaît la valeur produite par une erreur typique.
export function nombre({ id, champ, attendu, pieges = [], ...reste }) {
  const interne = activity({
    id,
    fields: { x: champ },
    generate: () => ({}),
    visible: () => ({}),
    layout: () => ({
      instruction: reste.question,
      labels: { x: "Réponse" },
      groups: [{ fields: ["x"] }],
    }),
    solve: () => ({ numbers: { x: attendu }, choices: {} }),
    assess: () => ({}),
  });
  const unite = reste.unite ? " " + reste.unite : "";
  const fr = (x) =>
    x.toLocaleString("fr-FR", { maximumFractionDigits: 3, useGrouping: false });
  return {
    ...reste,
    id,
    champ,
    attendu,
    pieges,
    tirer: () => ({}),
    publier: () => ({ type: champ.kind, unite: reste.unite }),
    corriger: (_, x) =>
      !interne.evaluate({}, undefined, { x }).failed.length,
    commenter: (_, x) =>
      pieges.find((p) => champ.correct(p.valeur, x))?.erreur ??
      reste.autre?.(x) ??
      reste.indice,
    ecrire: (_, x) => fr(x) + unite,
    solution: reste.solution ?? fr(attendu) + unite,
  };
}

// Un emplacement à choisir sur un axe gradué : un seul essai, comme un pari, mais sans
// hasard. Le gain est une fonction connue de la place choisie ; attendu : la meilleure.
// Un choix est juste s’il perd au plus un point sur la meilleure place.
export function emplacement({ min, max, pas, gain, attendu, temoin, ...reste }) {
  return {
    ...reste,
    essais: 1,
    attendu,
    gain: (_, x) => gain(x),
    tirer: (r) => ({ serie: String(r()) }),
    publier: () => ({ type: "number", unite: reste.unite }),
    corriger(_, x) {
      if (!Number.isFinite(x) || x < min || x > max || !Number.isInteger((x - min) / pas))
        throw Error(reste.refus);
      return gain(x) >= gain(attendu) - 1;
    },
    commenter: () => undefined,
    ecrire: (_, x) => x.toLocaleString("fr-FR") + " " + reste.unite,
    temoin: ({ serie }, x) => temoin(serie, x),
  };
}

// Un pari : un seul essai, pas de bonne réponse absolue. Le gain dépend du choix
// et d’un tirage que le joueur ne connaît pas ; il peut être négatif.
// mesures : facultatif, des essais payants à prendre avant de choisir (mesures.js) ; leur
// coût se retire du gain, sans changer le verdict du pari.
// notes : ce que rapporte chaque choix, écrit sous lui.
export function pari({ options, notes, gain, mesures, ...reste }) {
  return {
    ...reste,
    essais: 1,
    gain: (data, x) => gain(data, x) - (mesures?.cout(data) ?? 0),
    mesures,
    publier: (data) => ({
      type: "choix",
      options,
      notes,
      ...(mesures && { mesures: mesures.publier(data) }),
    }),
    corriger(data, x) {
      if (!Number.isInteger(x) || !options[x])
        throw Error("Sélectionnez une réponse.");
      return gain(data, x) > 0;
    },
    commenter: () => undefined,
    ecrire: (_, x) => options[x],
  };
}
