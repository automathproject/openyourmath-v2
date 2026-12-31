// Les deux sortes d’étape, avec leur barème.
import { ecriture } from "../public/formule.js";

export const formule = ({ juger, ...reste }) => ({
  type: "formule",
  bareme: (erreurs) => Math.max(2, 10 - 2 * erreurs),
  // La correction se demande, et ne rapporte rien.
  correctionApres: 3,
  juger: (_, x) => juger(x),
  ecrire: (_, x) => ecriture(x),
  ...reste,
});

// La première proposition est la bonne ; l’ordre affiché est tiré par joueur.
export const choix = (reste) => ({
  type: "choix",
  bareme: (erreurs) => (erreurs ? 4 : 10),
  // Avec quatre propositions, deux essais au plus.
  essais: 2,
  juger(ordre, x) {
    if (!Number.isInteger(x) || !this.propositions[ordre[x]]) throw Error("Sélectionnez une réponse.");
    const { message } = this.propositions[ordre[x]];
    return { juste: ordre[x] === 0, message };
  },
  ecrire(ordre, x) {
    return this.propositions[ordre[x]].texte;
  },
  ...reste,
});
