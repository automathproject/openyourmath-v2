# Cahier des charges

- **Public :** élèves du cours ALEA (L3), après la loi exponentielle et la fonction de répartition.
- **Objectifs :** construire un simulateur par inversion ; centrer et réduire une moyenne ; connaître les hypothèses et la portée du théorème central limite ; estimer une intégrale par simulation et en donner la précision ; simuler un couple normal et distinguer la loi du couple de ses lois marginales.
- **Geste central :** écrire une formule, voir la loi qu’elle produit, corriger.
- **Cadre supposé :** en classe, sans compte ni installation ; ordinateur ou téléphone ; papier à côté.
- **Durée visée :** 15 à 20 minutes par atelier, à mesurer.
- **Place :** complément du « Convoi », où l’inversion se choisit parmi des formules. Sa mission 9 porte sur le nombre de mesures ; l’atelier 3 porte sur la variable centrée réduite et la qualité de l’approximation. Ici, tout s’écrit et s’expérimente.
- **Hors périmètre :** nombre de tirages à prévoir (mission 11 du « Convoi »), programmation, catalogue.

## Atelier 1

1. Étirer et décaler $U$ pour obtenir la loi uniforme sur $[15,40]$.
2. Reconnaître que trois tests différents simulent la même loi de Bernoulli : seule la longueur de l’intervalle compte.
3. Calculer l’écart type de la proportion $K/n$ et s’en servir pour juger un écart observé.
4. Construire la loi de Cauchy par inversion et regarder la part des valeurs hors de $[-20,20]$.

## Atelier 2

1. Calculer $F$. Le tracé montre les erreurs de signe et de constante.
2. Écrire la formule en $U$. Essais libres ; histogramme, trois mesures, lecture de $F(t)=U$ sur la courbe.
3. Justifier que $-\frac12\ln(1-U)$ et $-\frac12\ln(U)$ ont la même loi.
4. Rédiger la preuve sur papier (non corrigée par la page).

## Atelier 3

1. Écrire $Z$ avec $M$ et $n$. Un tableau donne moyenne et écart type pour six valeurs de $n$ : une erreur sur $\sqrt n$ s’y voit aussitôt.
2. Écrire la plus grande borne $b(n)$ avec $Z>b(n)$. La loi normale place une part visible de sa masse sous cette borne quand $n$ est petit.
3. Comparer les moyennes de tirages exponentiels et de Cauchy, puis dire ce que le théorème affirme.
4. Rédiger sur papier l’énoncé du théorème et le calcul de $\mathrm E(Z)$ et $\mathrm V(Z)$.

## Atelier 4

1. Écrire $W$, fonction de $U$, d’espérance $I=\int_1^3\sqrt{1+x^3}\,\mathrm dx$. Trois moyennes courantes se stabilisent, sur $I$ ou ailleurs. Les bornes $1$ et $3$ séparent les deux oublis courants : placer les points, multiplier par la longueur.
2. Écrire la demi-largeur $e$ avec $S$ et $n$. Cent intervalles sont tracés, ceux qui manquent $I$ sont comptés.
3. Comparer calcul simple et rejet à $n$ égal, puis expliquer l’écart de dispersion.
4. Rédiger sur papier le calcul de $\mathrm E(W)$ et l’intervalle de confiance.

## Atelier 5

1. Calculer $G(r)=\mathrm P(D\le r)$ en coordonnées polaires. Un cercle réglable compte les impacts ; un tableau compare la formule aux 10 000 largages.
2. Écrire $X$ avec $U$ (distance) et $V$ (direction) : méthode de Box-Müller, en réinvestissant l’inversion de l’atelier 2.
3. Expliquer pourquoi l’équipe qui écrit deux cosinus obtient deux bons histogrammes et une probabilité fausse. L’intervalle de confiance de l’atelier 4 se resserre alors autour d’une mauvaise valeur.
4. Rédiger sur papier le calcul polaire, puis dire quand la simulation devient nécessaire.

## Atelier 6

Huit questions à choix, à 5 points, pour remplacer les questions de programmation du TP. Chacune porte sur une erreur qui ne provoque aucun message : graine remise au début, tirage placé hors de la boucle, proportion écrite avec `mean`, logarithme de $0$, histogramme mal normalisé, moyennes successives, facteur $b-a$ oublié, tirages réutilisés ou non. L’élève lit du code, il n’en écrit pas.
