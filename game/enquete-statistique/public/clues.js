// L’identifiant de chaque découverte est conservé dans le carnet.
// Les pistes ne s’appuient que sur les relevés déjà visibles par l’élève et
// sur les paramètres publics du dossier (record.params, fournis par le serveur
// depuis les activités).
import { losses, batch, radar } from "./hints.js";
const witness = (name, text, topic, hint) => ({
  name,
  text,
  person: true,
  topic,
  hint,
});
const object = (name, text, topic, hint) => ({
  name,
  text,
  person: false,
  topic,
  hint,
});
export const clues = [
  {
    colonel: witness(
      "La colonelle",
      "Trois affaires m’attendent : du matériel qui disparaît d’après les registres de nuit, un lot de cartouches que Dumont dit conforme, et un pic dans le journal du radar. Chaque fois, le sergent a déjà sa conclusion. Avant de l’écouter, dites-moi ce que montreraient ces relevés si tout était normal, et quel écart vous ferait vraiment changer d’avis.",
    ),
    map: object(
      "Plan de la base",
      "Trois annotations au crayon. Dans la cour, deux registres à recouper. Chez Dumont, une moyenne à comparer au contrat. À la station, une répartition à vérifier.",
    ),
    files: object(
      "Chemises cartonnées",
      "Sur chaque fiche, deux phrases à compléter avant de calculer. « Pour l’instant, je suppose que… » puis « Pour me faire changer d’avis, il faudrait montrer que… »",
    ),
    phone: object(
      "Téléphone",
      "Message de la colonelle. « Le seuil α n’est pas le même dans tous les dossiers : lisez-le dans la fiche de verdict avant tout calcul. Au moment de décider, demandez-vous à quoi comparer votre p-valeur, ou votre statistique. Et méfiez-vous des arrondis : face à 5 %, 0,0496 et 0,050 ne racontent pas la même histoire. »",
    ),
    archive: object(
      "Archives",
      "Un rapport affirme que tout est normal. Dans la marge, la colonelle a écrit « Avez-vous prouvé cela ou simplement manqué de preuves du contraire ? »",
    ),
    stamp: object(
      "Tampon",
      "Avant de signer, relisez vos choix. La reprise permet de corriger les nombres, mais les décisions restent enregistrées.",
    ),
    lamp: object(
      "Lampe verte",
      "Pense-bête du bureau. « Au tableur, changez l’affichage à trois décimales. Gardez les valeurs complètes dans les formules. »",
    ),
  },
  {
    sergeant: witness(
      "Le sergent",
      "J’ai compté les pertes de la deuxième compagnie. Le caporal me demande combien de pièces on lui avait confiées. Pourquoi ça changerait mon rapport ?",
      "Comparer les taux",
      losses.rates,
    ),
    corporal: witness(
      "Le caporal",
      "On relève la garde toutes les deux heures. J’ai mis à part les fiches de 0 h à 2 h et celles de 2 h à 4 h : c’est presque la même équipe.",
      "Comparer les deux tours de garde",
      losses.shifts,
    ),
    radio: witness(
      "Le radio",
      "Les compagnies ne gardent pas aux mêmes heures. La fiche de service, au poste de garde, dit qui tient chaque créneau.",
      "Comparer à conditions égales",
      losses.control,
    ),
    flag: object(
      "Drapeau",
      "Au pied du mât, le planning des levers de couleurs a perdu sa dernière ligne. Le caporal dit pouvoir la reconstituer grâce aux totaux des colonnes.",
      "Compter les cases libres",
      losses.degrees,
    ),
    guard: object(
      "Poste de garde",
      "Fiche de service. De 22 h à 0 h et de 4 h à 6 h, la deuxième compagnie tient environ 2 gardes sur 10. De 0 h à 2 h et de 2 h à 4 h, environ 8 sur 10.",
      "Recouper les registres",
      losses.confounding,
    ),
    crate: object(
      "Caisse ouverte",
      "Une fiche vierge demande combien de pertes on aurait prévues pour la compagnie 2 si toutes les compagnies avaient le même taux de perte.",
      "Calculer un effectif théorique",
      losses.expected,
    ),
    trucks: object(
      "Camions",
      "Le même numéro de bordereau figure dans les deux registres. Le chauffeur inscrit à la fois la compagnie et l’heure sur chaque fiche.",
      "Vérifier les totaux",
      losses.totals,
    ),
    quarters: object(
      "Panneaux des compagnies",
      "À côté de chaque effectif observé, le comptable a laissé une place pour une prévision et une autre pour l’écart à cette prévision.",
      "Assembler la statistique",
      losses.statistic,
    ),
  },
  {
    sergeant: witness(
      "Le sergent",
      "J’avais entouré toutes les mesures au-dessus de {limit} cm. Le fournisseur m’a demandé si je pouvais refuser un lot pour un seul dépassement.",
      "Identifier la grandeur à tester",
      batch.mean,
    ),
    lot: object(
      "Caisse du fournisseur",
      "Extrait du contrat. « Une moyenne de {limit} cm est encore conforme. Le refus doit être justifié par des preuves de dépassement. »",
      "Poser les hypothèses",
      batch.hypotheses,
    ),
    chart: object(
      "Graphique des écarts",
      "Note en marge du graphique. « Pour l’intervalle à 95 %, partagez les 5 % restants entre les deux extrémités. Pour le refus du lot, quel côté compte ? »",
      "Construire l’intervalle à 95 %",
      batch.interval,
    ),
    display: object(
      "Compteur de mesures",
      "Le registre a deux feuillets. Le premier s’arrête à la mesure {first} pour l’estimation. Le second repart de la mesure 1 et va jusqu’à la dernière pour la décision.",
      "Choisir les bonnes mesures",
      batch.sample,
    ),
    gauge: object(
      "Jauge de puissance",
      "Pour étalonner cette jauge, on a simulé des lots de moyenne {defective} cm. La jauge indique quelle proportion de ces lots a été refusée.",
      "Évaluer l’intérêt d’un achat",
      batch.power,
    ),
  },
  {
    sergeant: witness(
      "Le sergent",
      "J’ai entouré le plus grand nombre du journal. L’analyste me demande si je pourrais aussi trouver un maximum lors d’une journée ordinaire.",
      "Éprouver le soupçon",
      radar.maximum,
    ),
    analyst: witness(
      "L’analyste",
      "J’ai laissé deux lignes dans mon rapport. Je dois d’abord dire si la journée entière paraît inhabituelle. C’est seulement dans ce cas qu’on me demande à quelle heure chercher.",
      "Décider avant de localiser",
      radar.decision,
    ),
    cabin: object(
      "Bâtiment de veille",
      "Une tache masque la dernière ligne d’une copie du journal. Le total de {alerts} est encore lisible. Peut-on retrouver le nombre manquant ?",
      "Compter les valeurs libres",
      radar.degrees,
    ),
    screen: object(
      "Console",
      "Le manuel donne la même probabilité à chacune des six tranches. La colonne « Prévision » du journal est encore vide.",
      "Remplir la première ligne",
      radar.expected,
    ),
    dish: object(
      "Parabole",
      "Une ancienne fiche indique 12 alertes dans une tranche et 28 dans une autre, pour 20 attendues dans chacune. L’analyste a souligné les deux lignes.",
      "Comparer un déficit et un excès",
      radar.contributions,
    ),
  },
];

export function hintFor(clue, record) {
  return typeof clue.hint === "function" ? clue.hint(record) : clue.hint;
}

export function clueText(clue, record) {
  const params = record?.params;
  return clue.text.replace(/\{(limit|first|defective|alerts)\}/g,
    (_, key) => key === "first" ? params.sizes.first : params[key]);
}

// Témoins et objets qui remettent les relevés du dossier. Les index renvoient
// aux tableaux de la fiche (sheet.tables). Les relevés ne rapportent ni ne
// coûtent de points : le bouton « Tous les documents » les ouvre aussi.
// « by » complète « Détenu par » dans le porte-documents.
export const holders = [
  {},
  {
    sergeant: { tables: [0], label: "Registre par compagnie", by: "le sergent" },
    corporal: { tables: [1], label: "Registre par créneau", by: "le caporal" },
  },
  { display: { tables: [0], label: "Relevés des mesures", by: "le compteur de mesures" } },
  { screen: { tables: [0], label: "Journal des alertes", by: "la console" } },
];
