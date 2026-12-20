const definitions = (entries) =>
  "<dl>" +
  Object.entries(entries)
    .map(([k, v]) => "<dt>" + k + "</dt><dd>" + v + "</dd>")
    .join("") +
  "</dl>";
export const lexicon = `<h3>Notions</h3>${definitions({
  "Hypothèse nulle (H₀)":
    "Modèle de référence soumis au test. Ne pas le rejeter ne prouve pas qu’il est vrai.",
  "Seuil α":
    "Risque maximal admis de rejeter à tort H₀. Il est indiqué dans la consigne de chaque dossier.",
  "p-valeur":
    "Sous H₀, probabilité d’obtenir une statistique au moins aussi extrême dans le sens du test.",
  "Khi deux d’adéquation":
    "Compare les effectifs observés d’une variable à leur répartition théorique.",
  "Khi deux d’indépendance":
    "Évalue le lien entre deux variables qualitatives dans un tableau croisé.",
  "Test de comparaison de deux moyennes":
    "Compare les moyennes de deux populations à partir de deux échantillons.",
  "Degrés de liberté":
    "Nombre de valeurs pouvant varier indépendamment des contraintes du modèle.",
  "Effectif attendu (ou théorique)":
    "Effectif qu’on prévoirait dans une case si le modèle de H₀ était exact. Il n’est pas forcément entier : on le garde exact.",
  "Statistique de test":
    "Nombre calculé sur les données qui mesure l’écart au modèle de H₀, par exemple une somme de contributions (observé − attendu)² / attendu.",
  "Valeur critique":
    "Pour un test à droite, comme le khi deux, seuil que la statistique de test ne dépasse qu’avec une probabilité α sous H₀. Au-delà, on rejette H₀. Un test bilatéral utilise deux valeurs critiques et partage α entre elles.",
  "Quantile d’ordre q":
    "Valeur que la variable ne dépasse qu’avec une probabilité q. Le quantile d’ordre 0,975 laisse 2,5 % à sa droite.",
  "Test unilatéral ou bilatéral":
    "Un test unilatéral ne cherche un écart que d’un côté (moyenne trop grande, par exemple). Un test bilatéral rejette des deux côtés et partage α entre les deux extrémités.",
  "Écart-type corrigé s":
    "Écart-type estimé sur un échantillon en divisant la somme des carrés des écarts par n − 1 au lieu de n.",
  "Intervalle de confiance à 95 %":
    "Sur de nombreux échantillons, environ 95 % des intervalles construits ainsi contiendraient le vrai paramètre.",
  "Test de Student":
    "Compare une moyenne à une référence lorsque la dispersion de la population est inconnue.",
  "Erreur de première espèce": "Rejeter H₀ alors qu’elle est vraie.",
  "Erreur de seconde espèce": "Ne pas rejeter H₀ alors qu’elle est fausse.",
  Puissance:
    "Probabilité de rejeter H₀ pour une alternative donnée. Elle vaut 1 − β, où β est le risque de seconde espèce. À seuil fixé, elle augmente avec la taille de l’échantillon et l’écart à détecter, et diminue avec la dispersion.",
  "Contribution au khi deux":
    "Terme (observé − attendu)² / attendu d’une case. La statistique est la somme des contributions. Une forte contribution peut venir d’un excès comme d’un déficit.",
  "Facteur de confusion":
    "Variable liée aux deux phénomènes comparés, susceptible d’expliquer une association.",
})}<h3>Au tableur</h3><p>Fonctions de LibreOffice Calc et d’Excel en français. Le nom anglais est entre parenthèses. Séparez les arguments par un point-virgule.</p>${definitions(
  {
    "Moyenne et écart-type corrigé":
      "<code>MOYENNE(plage)</code> et <code>ECARTYPE.STANDARD(plage)</code> (STDEV.S).",
    "Valeur critique d’un khi deux":
      "<code>LOI.KHIDEUX.INVERSE.DROITE(α; ddl)</code> (CHISQ.INV.RT) laisse α à droite : 0,05 pour un seuil de 5 %, 0,01 pour 1 %.",
    "p-valeur d’un khi deux":
      "<code>LOI.KHIDEUX.DROITE(statistique; ddl)</code> (CHISQ.DIST.RT) donne la probabilité à droite.",
    "Quantile de Student pour un intervalle à 95 %":
      "<code>LOI.STUDENT.INVERSE.BILATERALE(0,05; ddl)</code> (T.INV.2T) donne le quantile d’ordre 0,975.",
    "p-valeur d’un test de Student":
      "À droite : <code>LOI.STUDENT.DROITE(t; ddl)</code> (T.DIST.RT). À gauche : <code>LOI.STUDENT.N(t; ddl; VRAI)</code> (T.DIST). Bilatéral : <code>LOI.STUDENT.BILATERALE(ABS(t); ddl)</code> (T.DIST.2T). Choisissez selon H₁.",
    "Racine carrée": "<code>RACINE(x)</code> (SQRT).",
  },
)}`;
