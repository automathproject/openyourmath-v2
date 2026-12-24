// Temps réaliste de chaque mission, pour un élève à l’aise qui calcule à la main.
// Estimations tirées des corrigés TeX (exercices/dossiers), pas de mesures : à recaler
// sur les temps médians de l’écran enseignant. Tout est en minutes.
// Une étape comprend la lecture de la question, le raisonnement et la saisie.
const LIRE_CORRECTION = 0.5;
const estimations = {
  // Exponentielles à multiplier, une lecture de courbe, produit à dériver, puis une intégrale.
  balises: { enonce: 1, etapes: [1, 0.5, 1.5, 0.5, 1, 1, 2, 3] },
  // Probabilités totales, une formule à démontrer, puis un quantile avec un logarithme.
  barrage: { enonce: 1, essais: 1.5, etapes: [0.5, 2, 1.5, 1.5, 1.5, 1.5, 3] },
  // Changement de variable, une intégrale divergente, puis un compromis à chiffrer.
  faisceau: { enonce: 1.5, essais: 1.5, etapes: [2, 1.5, 1, 2.5, 1.5, 3] },
  // Une marginale à intégrer, un contre-exemple à trouver.
  cible: { enonce: 1.5, essais: 1.5, etapes: [0.5, 1.5, 1, 3, 2, 2, 1] },
  // Convolution, puis intégration par parties : l’étape de calcul la plus longue du jeu
  // avec le plafond de la mission 8.
  depart: { enonce: 1.5, etapes: [1, 2.5, 4, 1, 2.5, 2] },
  // Inverser une fonction de répartition à saut, puis un rapport d’aires.
  simulateur: { enonce: 1.5, etapes: [3, 1, 1.5, 2, 2] },
  // Tchebychev, puis quatre raisonnements sur les convergences.
  pont: { enonce: 1, etapes: [0.5, 1.5, 1, 3, 2.5, 2, 1.5, 2.5] },
  // Espérance d’une variable plafonnée : une intégrale et un complémentaire.
  menteur: { enonce: 1.5, etapes: [1.5, 5, 2.5, 2, 2] },
  // Peu de calcul, mais un relevé de bruit à examiner avant de parier.
  appareil: { enonce: 1.5, etapes: [1.5, 1.5, 3, 1.5] },
  materiel: { enonce: 1, etapes: [1, 1, 2, 2.5, 2.5] },
  croissant: { enonce: 1.5, etapes: [1, 1.5, 2.5, 2, 1] },
};
// « essais » laisse le temps d’essayer sur place : le bonus ne doit pas en dissuader.
export function tempsRealiste(m) {
  const { enonce, essais = 0, etapes } = estimations[m.id];
  if (etapes.length !== m.etapes.length) throw Error("Temps à estimer : " + m.id);
  return Math.ceil(enonce + essais + etapes.reduce((a, b) => a + b, 0) + LIRE_CORRECTION * (etapes.length - 1));
}
