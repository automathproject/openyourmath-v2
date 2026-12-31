# Cahier des charges

- **Public :** élèves du cours ALEA (L3), après la loi exponentielle et la fonction de répartition.
- **Objectifs :** construire un simulateur par inversion ; centrer et réduire une moyenne ; connaître les hypothèses et la portée du théorème central limite ; estimer une intégrale par simulation et en donner la précision.
- **Geste central :** écrire une formule, voir la loi qu’elle produit, corriger.
- **Cadre supposé :** en classe, sans compte ni installation ; ordinateur ou téléphone ; papier à côté.
- **Durée visée :** 15 à 20 minutes par atelier, à mesurer.
- **Place :** complément du « Convoi », où l’inversion se choisit parmi des formules. Sa mission 9 porte sur le nombre de mesures ; l’atelier 2 porte sur la variable centrée réduite et la qualité de l’approximation. Ici, tout s’écrit et s’expérimente.
- **Hors périmètre :** nombre de tirages à prévoir (mission 11 du « Convoi »), programmation, catalogue.

## Atelier 1

1. Calculer $F$. Le tracé montre les erreurs de signe et de constante.
2. Écrire la formule en $U$. Essais libres ; histogramme, trois mesures, lecture de $F(t)=U$ sur la courbe.
3. Justifier que $-\frac12\ln(1-U)$ et $-\frac12\ln(U)$ ont la même loi.
4. Rédiger la preuve sur papier (non corrigée par la page).

## Atelier 2

1. Écrire $Z$ avec $M$ et $n$. Un tableau donne moyenne et écart type pour six valeurs de $n$ : une erreur sur $\sqrt n$ s’y voit aussitôt.
2. Écrire la plus grande borne $b(n)$ avec $Z>b(n)$. La loi normale place une part visible de sa masse sous cette borne quand $n$ est petit.
3. Comparer les moyennes de tirages exponentiels et de Cauchy, puis dire ce que le théorème affirme.
4. Rédiger sur papier l’énoncé du théorème et le calcul de $\mathrm E(Z)$ et $\mathrm V(Z)$.

## Atelier 3

1. Écrire $W$, fonction de $U$, d’espérance $I=\int_1^3\sqrt{1+x^3}\,\mathrm dx$. Trois moyennes courantes se stabilisent, sur $I$ ou ailleurs. Les bornes $1$ et $3$ séparent les deux oublis courants : placer les points, multiplier par la longueur.
2. Écrire la demi-largeur $e$ avec $S$ et $n$. Cent intervalles sont tracés, ceux qui manquent $I$ sont comptés.
3. Comparer calcul simple et rejet à $n$ égal, puis expliquer l’écart de dispersion.
4. Rédiger sur papier le calcul de $\mathrm E(W)$ et l’intervalle de confiance.
