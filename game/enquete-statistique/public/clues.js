// L’identifiant de chaque découverte est conservé dans le carnet.
// Les pistes ne s’appuient que sur les relevés déjà visibles par l’élève et
// sur les paramètres publics du dossier (record.params, fournis par le serveur
// depuis engine/cases/*.js).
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
const total = ([lost, kept]) => lost + kept;
// Seuil de risque du dossier de l’élève, en pourcentage et en décimal.
const percent = (alpha) => String(alpha * 100).replace(".", ",") + " %";
const decimal = (alpha) => String(alpha).replace(".", ",");

export const clues = [
  {
    colonel: witness(
      "La colonelle",
      "Avant d’écouter le sergent, dites-moi ce qui pourrait vous faire changer d’avis. Quel résultat vous surprendrait si tout était normal ?",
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
      "Message de la colonelle. « Chaque dossier fixe son seuil : lisez-le dans la consigne, il n’est pas toujours de 5 %. Si vous utilisez une p-valeur, comparez-la au seuil avant de l’arrondir. »",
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
      ({ company }) => {
        const [lost, kept] = company[1];
        return `Pour la deuxième compagnie, calculez ${lost} ÷ (${lost} + ${kept}). Recommencez pour les deux autres. Le classement des taux est-il le même que celui des nombres de pertes ?`;
      },
    ),
    corporal: witness(
      "Le caporal",
      "À 2 h, on change de garde. J’ai séparé les fiches des deux heures qui précèdent la relève de celles des deux heures qui suivent.",
      "Comparer les deux tours de garde",
      ({ time }) =>
        `Avant la relève, je lis ${time[1][0]} sur ${total(time[1])}. Après, ${time[2][0]} sur ${total(time[2])}. Comparez aussi les deux autres créneaux. Que faudrait-il savoir sur les équipes de garde ?`,
    ),
    radio: witness(
      "Le radio",
      "Les équipes se relaient en décalé. Si vous voulez savoir qui travaillait quand, la fiche de service est au poste de garde.",
      "Comparer à conditions égales",
      "Imaginez que vous ne gardiez que les fiches de 2 h à 4 h. Pouvez-vous retrouver dans vos deux tableaux le taux de perte de chaque compagnie sur ces seules fiches ?",
    ),
    flag: object(
      "Drapeau",
      "Sur le planning, la dernière ligne est déchirée. Le caporal dit pouvoir la reconstituer grâce aux totaux des colonnes.",
      "Compter les cases libres",
      "Fixez les totaux de lignes et de colonnes. Dès qu’une case « Perdu » est remplie, sa voisine est imposée. La dernière ligne est aussi imposée. Combien de cases reste-t-il à choisir dans chaque tableau ?",
    ),
    guard: object(
      "Poste de garde",
      "Entre minuit et 4 h, plus de la moitié des gardes sont attribuées à la deuxième compagnie.",
      "Recouper les registres",
      "Repérez le créneau au taux de perte le plus élevé. Qui y est souvent de garde ? Une équipe aussi soigneuse que les autres pourrait-elle perdre davantage de matériel sur l’ensemble de la nuit ?",
    ),
    crate: object(
      "Caisse ouverte",
      "Une fiche vierge demande combien de pertes on aurait prévues pour la compagnie 2 si toutes les compagnies avaient le même taux de perte.",
      "Calculer un effectif théorique",
      ({ company }) => {
        const lost = company.reduce((n, row) => n + row[0], 0);
        const size = company.reduce((n, row) => n + total(row), 0);
        return `Il y a ${lost} pertes sur ${size} pièces. Appliquez ce taux aux ${total(company[1])} pièces de la compagnie 2. Gardez le résultat exact, même s’il n’est pas entier. Comparez-le aux ${company[1][0]} pertes observées.`;
      },
    ),
    trucks: object(
      "Camions",
      "Le même numéro de bordereau figure dans les deux registres. Le chauffeur inscrit à la fois la compagnie et l’heure sur chaque fiche.",
      "Vérifier les totaux",
      "Additionnez la colonne « Perdu » dans chaque tableau. Les deux sommes doivent coïncider. Faites deux analyses distinctes en conservant le même effectif total pour chacune.",
    ),
    quarters: object(
      "Panneaux des compagnies",
      "À côté de chaque effectif observé, le comptable a laissé une place pour une prévision et une autre pour l’écart à cette prévision.",
      "Assembler la statistique",
      ({ params }) =>
        `Pour chaque case, calculez (observé − attendu)² / attendu. Additionnez ces contributions, y compris celles de la colonne « Non perdu ». Comparez chaque somme à la valeur critique à ${percent(params.alpha)} pour les degrés de liberté du tableau.`,
    ),
  },
  {
    sergeant: witness(
      "Le sergent",
      "J’avais entouré toutes les mesures au-dessus de 12 cm. Le fournisseur m’a demandé si je pouvais refuser un lot pour un seul dépassement.",
      "Identifier la grandeur à tester",
      "Supposez que deux mesures valent 10 et 14 cm. Quelle est leur moyenne ? Relisez la clause sur la caisse et demandez-vous quelle grandeur le fournisseur garantit.",
    ),
    lot: object(
      "Caisse du fournisseur",
      "Extrait du contrat. « Une moyenne de 12 cm est encore conforme. Le refus doit être justifié par des preuves de dépassement. »",
      "Poser les hypothèses",
      "Écrivez H₀ avec toutes les moyennes conformes, égalité comprise. Pour H₁, de quel côté de 12 cm se trouvent les moyennes qui justifieraient un refus ? Pour le calcul, placez-vous à la limite de 12 cm.",
    ),
    chart: object(
      "Graphique des écarts",
      "Note en marge du graphique. « Pour l’intervalle à 95 %, partagez les 5 % restants entre les deux extrémités. Pour le refus du lot, quel côté compte ? »",
      "Construire l’intervalle à 95 %",
      "Sur les 20 premières valeurs, estimez l’écart-type corrigé s. La marge vaut le quantile à 97,5 % pour 19 degrés de liberté multiplié par s / √20. Retranchez puis ajoutez cette marge à la moyenne.",
    ),
    display: object(
      "Compteur de mesures",
      "Le registre a deux feuillets. Le premier s’arrête à la mesure 20 pour l’estimation. Le second repart de la mesure 1 et va jusqu’à la dernière pour la décision.",
      "Choisir les bonnes mesures",
      ({ values, params }) => {
        const n = values.length;
        return `Gardez les bornes calculées sur ${params.sizes.first} valeurs. Une fois la taille fixée, utilisez vos ${n} mesures pour calculer (moyenne − ${params.limit}) / (s / √${n}), avec s corrigé sur ces mêmes mesures. Cherchez la probabilité à droite avec ${n - 1} degrés de liberté.`;
      },
    ),
    gauge: object(
      "Jauge de puissance",
      "Pour étalonner cette jauge, on a simulé des lots de moyenne 13 cm. La jauge indique quelle proportion de ces lots a été refusée.",
      "Évaluer l’intérêt d’un achat",
      ({ values, params }) => {
        const { power, sizes, defective } = params,
          n = values.length,
          other = n === sizes.max ? n - sizes.step : n + sizes.step;
        return `Sur 100 lots de moyenne ${defective} cm, on en refuserait à juste titre environ ${power[n]} avec ${n} mesures, contre ${power[other]} avec ${other}. Cela garantit-il que dix mesures de plus feront baisser la p-valeur de votre lot ?`;
      },
    ),
  },
  {
    sergeant: witness(
      "Le sergent",
      "J’ai entouré le plus grand nombre du journal. L’analyste me demande si je pourrais aussi trouver un maximum lors d’une journée ordinaire.",
      "Éprouver le soupçon",
      ({ counts, params }) =>
        `Votre maximum vaut ${Math.max(...counts)}. Si on répartissait les ${params.alerts} alertes au hasard, obtiendrait-on forcément six nombres identiques ? Avant de désigner une tranche, examinez les six écarts au modèle.`,
    ),
    analyst: witness(
      "L’analyste",
      "J’ai laissé deux lignes dans mon rapport. Je dois d’abord dire si la journée entière paraît inhabituelle. C’est seulement dans ce cas qu’on me demande à quelle heure chercher.",
      "Décider avant de localiser",
      ({ params }) =>
        `Comparez la p-valeur globale à ${decimal(params.alpha)}. Si elle est inférieure au seuil, cherchez la plus grande contribution. Sinon, que pouvez-vous légitimement signaler sur la seule foi d’un pic ?`,
    ),
    cabin: object(
      "Bâtiment de veille",
      "Une tache masque la dernière ligne d’une copie du journal. Le total de 120 est encore lisible. Peut-on retrouver le nombre manquant ?",
      "Compter les valeurs libres",
      ({ counts, params }) =>
        `Masquez la dernière ligne et calculez ${params.alerts} − (${counts.slice(0, -1).join(" + ")}). Si cette ligne est imposée par les autres, combien d’effectifs peuvent varier librement ?`,
    ),
    screen: object(
      "Console",
      "Le manuel donne la même probabilité à chacune des six tranches. La colonne « Prévision » du journal est encore vide.",
      "Remplir la première ligne",
      ({ counts, params }) =>
        `L’effectif attendu E vaut ${params.alerts} ÷ ${params.slots}. Pour la première tranche, écrivez (${counts[0]} − E)² / E. Recommencez pour les cinq autres et additionnez les six contributions. Cherchez ensuite la probabilité à droite de cette somme.`,
    ),
    dish: object(
      "Parabole",
      "Une ancienne fiche indique 12 alertes le matin et 28 le soir, pour 20 attendues dans chaque tranche. L’analyste a souligné les deux lignes.",
      "Comparer un déficit et un excès",
      "Comparez (12 − 20)² / 20 et (28 − 20)² / 20. Que devient le signe de l’écart ? Dans votre propre journal, classez les contributions avant de proposer une tranche.",
    ),
  },
];

export function hintFor(clue, record) {
  return typeof clue.hint === "function" ? clue.hint(record) : clue.hint;
}
