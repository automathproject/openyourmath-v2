// Pistes pédagogiques calculées uniquement à partir des données publiques.
const total = ([lost, kept]) => lost + kept;
// Seuil de risque du dossier de l’élève, en pourcentage et en décimal.
const percent = (alpha) => String(alpha * 100).replace(".", ",") + " %";
const decimal = (alpha) => String(alpha).replace(".", ",");

export const losses = {
  rates: ({ company }) => {
    const [lost, kept] = company[1];
    return `Pour la deuxième compagnie, calculez ${lost} ÷ (${lost} + ${kept}). Recommencez pour les deux autres. Le classement des taux est-il le même que celui des nombres de pertes ?`;
  },
  shifts: ({ time }) =>
    `De 0 h à 2 h, je lis ${time[1][0]} pertes sur ${total(time[1])}. De 2 h à 4 h, ${time[2][0]} sur ${total(time[2])}. Comparez aussi les deux autres créneaux. Qui tient la garde dans ces deux créneaux, d’après la fiche de service ?`,
  control:
    "Les créneaux 0 h – 2 h et 2 h – 4 h ont presque la même équipe de garde : environ 8 gardes sur 10 pour la deuxième compagnie. Comparez leurs taux de perte dans le tableau 2. Qu’est-ce qui change d’un créneau à l’autre ?",
  degrees:
    "Fixez les totaux de lignes et de colonnes. Dès qu’une case « Perdu » est remplie, sa voisine est imposée. La dernière ligne est aussi imposée. Combien de cases reste-t-il à choisir dans chaque tableau ?",
  confounding:
    "Repérez le créneau au taux de perte le plus élevé. Qui y est souvent de garde ? Une équipe aussi soigneuse que les autres pourrait-elle perdre davantage de matériel sur l’ensemble de la nuit ?",
  expected: ({ company }) => {
    const lost = company.reduce((n, row) => n + row[0], 0);
    const size = company.reduce((n, row) => n + total(row), 0);
    return `Il y a ${lost} pertes sur ${size} pièces. Appliquez ce taux aux ${total(company[1])} pièces de la compagnie 2. Gardez le résultat exact, même s’il n’est pas entier. Comparez-le aux ${company[1][0]} pertes observées.`;
  },
  totals:
    "Additionnez la colonne « Perdu » dans chaque tableau. Les deux sommes doivent coïncider. Faites deux analyses distinctes en conservant le même effectif total pour chacune.",
  statistic: ({ params }) =>
    `Pour chaque case, calculez (observé − attendu)² / attendu. Additionnez ces contributions, y compris celles de la colonne « Non perdu ». Comparez chaque somme à la valeur critique à ${percent(params.alpha)} pour les degrés de liberté du tableau.`,
};

export const batch = {
  mean: "Supposez que deux mesures valent 10 et 14 cm. Quelle est leur moyenne ? Relisez la clause sur la caisse et demandez-vous quelle grandeur le fournisseur garantit.",
  hypotheses: ({ params }) =>
    `Écrivez H₀ avec toutes les moyennes conformes, égalité comprise. Pour H₁, de quel côté de ${params.limit} cm se trouvent les moyennes qui justifieraient un refus ? Pour le calcul, placez-vous à la limite de ${params.limit} cm.`,
  interval: ({ params: { sizes } }) =>
    `Sur les ${sizes.first} premières valeurs, estimez l’écart-type corrigé s. La marge vaut le quantile à 97,5 % pour ${sizes.first - 1} degrés de liberté multiplié par s / √${sizes.first}. Retranchez puis ajoutez cette marge à la moyenne.`,
  sample: ({ values, params }) => {
    const n = values.length;
    return `Gardez les bornes calculées sur ${params.sizes.first} valeurs. Une fois la taille fixée, utilisez vos ${n} mesures pour calculer (moyenne − ${params.limit}) / (s / √${n}), avec s corrigé sur ces mêmes mesures. Cherchez la probabilité à droite avec ${n - 1} degrés de liberté.`;
  },
  power: ({ values, params }) => {
    const { power, sizes, defective } = params,
      n = values.length,
      other = n === sizes.max ? n - sizes.step : n + sizes.step;
    return `Sur 100 lots de moyenne ${defective} cm, on en refuserait à juste titre environ ${power[n]} avec ${n} mesures, contre ${power[other]} avec ${other}. Cela garantit-il que ${sizes.step} mesures de plus feront baisser la p-valeur de votre lot ?`;
  },
};

export const radar = {
  maximum: ({ counts, params }) =>
    `Votre maximum vaut ${Math.max(...counts)}. Si on répartissait les ${params.alerts} alertes au hasard, obtiendrait-on forcément six nombres identiques ? Avant de désigner une tranche, examinez les six écarts au modèle.`,
  decision: ({ params }) =>
    `Comparez la p-valeur globale à ${decimal(params.alpha)}. Si elle est inférieure au seuil, cherchez la plus grande contribution. Sinon, que pouvez-vous légitimement signaler sur la seule foi d’un pic ?`,
  degrees: ({ counts, params }) =>
    `Masquez la dernière ligne et calculez ${params.alerts} − (${counts.slice(0, -1).join(" + ")}). Si cette ligne est imposée par les autres, combien d’effectifs peuvent varier librement ?`,
  expected: ({ counts, params }) =>
    `L’effectif attendu E vaut ${params.alerts} ÷ ${params.slots}. Pour la première tranche, écrivez (${counts[0]} − E)² / E. Recommencez pour les cinq autres et additionnez les six contributions. Cherchez ensuite la probabilité à droite de cette somme.`,
  contributions:
    "Comparez (12 − 20)² / 20 et (28 − 20)² / 20. Que devient le signe de l’écart ? Dans votre propre journal, classez les contributions avant de proposer une tranche.",
};
