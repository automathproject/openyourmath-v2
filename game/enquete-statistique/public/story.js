// Personnages et lieux du jeu. La fiche scolaire reste autonome.
export const title = [
  "",
  "Les pertes de matériel",
  "Dumont Armement",
  "Les alertes radar",
];
export const topic = [
  "",
  "Cour de la base · Registres de nuit",
  "Stand de mesure · Contrôle du lot",
  "Station radar · Journal de veille",
];
export const stories = [
  "",
  "Des radios, des jumelles et des batteries disparaissent lors des exercices de nuit. Je soupçonne la deuxième compagnie. Les registres justifient-ils cette accusation ?",
  "Le contrat d’un lot de cartouches d’entraînement limite l’écart moyen des impacts au centre de la cible, à 100 m. Le fournisseur garantit la conformité du lot, mais le sergent en doute. Faut-il refuser la livraison ?",
  "Le manuel prévoit autant d’alertes à toute heure. Le sergent soupçonne une interférence à heure fixe. L’analyste demande d’abord de vérifier le journal entier. Avez-vous assez de preuves pour la signaler ?",
];

export function mission(i, record) {
  if (i !== 2) return stories[i];
  return `Le contrat d’un lot de cartouches d’entraînement fixe à ${record.params.limit} cm l’écart moyen maximal des impacts au centre de la cible, à 100 m. Le fournisseur garantit la conformité du lot, mais le sergent en doute. Faut-il refuser la livraison ?`;
}

// Où trouver les relevés dans le décor du dossier.
export const whereDocuments = [
  "",
  "Le sergent détient le registre par compagnie et le caporal le registre par créneau. Explorez aussi la cour pour retrouver la fiche de service et vérifier les témoignages.",
  "Le compteur de mesures, au stand, donne accès aux relevés du lot.",
  "La console de la station affiche le journal des alertes.",
];

export const ids = title.slice(1).map((_, index) => index + 1);
