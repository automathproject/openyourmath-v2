// Ce que le défi demande au scénario. L’indication offerte est le nom de la
// méthode d’un dossier, celle que la colonelle révèle contre des points.
import { ids } from "../cases/index.js";
import { offer } from "../method.js";
import { summary } from "./results.js";

// Mêmes titres que public/story.js : un test compare les deux.
const titles = ["Les pertes de matériel", "Dumont Armement", "Les alertes radar"];
const found = (c) => c.method?.solved && !c.method.revealed && !c.method.offered;

/** @type {import("../../../commun/engine/contracts.js").ChallengeRules} */
export const challenge = {
  contents: ids.map((id, k) => ({ id, title: titles[k] })),
  // Les seuls messages que les joueurs peuvent s’envoyer dans ce jeu.
  reactions: {
    bravo: "Bravo !",
    courage: "Courage !",
    merci: "Merci !",
    presque: "On y est presque !",
    rattrape: "Je vous rattrape !",
  },
  summary,
  total: (s) => s.challenge.content.length,
  finished: (_, p) => ids.filter((i) => p.cases[i].result),
  givable: (_, p) => ids.filter((i) => found(p.cases[i])),
  receivable: (s, p) =>
    ids
      .filter((i) => {
        const { method, result } = p.cases[i];
        return s.open.includes(i) && method && !method.solved && !result;
      })
      .map((i) => ({ i, label: `Dossier ${i} · le test à utiliser` })),
  receive: (_, p, i) => offer(p.cases[i]),
};
