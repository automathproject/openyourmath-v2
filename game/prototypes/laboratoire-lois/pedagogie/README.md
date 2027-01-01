# Fiche pédagogique

**Prérequis, atelier 1 :** loi uniforme, variance d’une somme de variables indépendantes. **Atelier 2 :** densité, fonction de répartition, loi exponentielle, logarithme, primitive de $\frac{1}{1+x^2}$. **Atelier 3 :** espérance et variance d’une moyenne, théorème central limite, fonction caractéristique (correction seulement). **Atelier 4 :** théorème de transfert, loi des grands nombres, théorème central limite, table de la loi normale. **Atelier 5 :** théorème de transfert, inversion (atelier 2), intégrale double, hypothèses des théorèmes limites. **Atelier 6 :** densité d’un couple, coordonnées polaires, inversion (atelier 2), intervalle de confiance (atelier 4).
**Matériel :** un écran par élève ou par binôme, du papier. **Durée prévue :** 15 à 20 min par atelier (non mesurée).

## Déroulement

1. Accueil, « Espace enseignant », « Créer une séance ». Les élèves entrent le code et un pseudonyme.
   En attendant le départ, ils peuvent composer leur personnage ; il n’a aucun effet sur les points. Ils peuvent aussi indiquer leur classe, utile si plusieurs classes partagent la séance.
2. « Démarrer ». Demander d’écrire le calcul sur papier avant d’essayer une formule. Montrer le champ : `/` ouvre une fraction, `^` un exposant, « racine » une racine ; les flèches font sortir d’une case. Au téléphone, un clavier mathématique s’ouvre.
3. Chaque élève voit en haut de l’écran son avancement, ses points et le nombre d’indications ouvertes. Le tableau de suivi de l’enseignant montre l’étape de chacun et les réponses refusées, regroupées par erreur. « Projeter le classement » n’affiche que les dix premiers, défis compris ; chaque élève voit aussi sa propre place sous les cartes des ateliers.
4. « Clôturer », puis discuter deux ou trois erreurs. Ramasser la preuve rédigée.

## Erreurs à discuter, atelier 1

| Réponse | Ce qu’elle révèle |
|---|---|
| $15+40U$ | Borne supérieure confondue avec la longueur de l’intervalle |
| « L’équipe A seulement » | Le test $U<p$ appris comme une recette, sans calcul de probabilité |
| $0{,}16/n$ ou $0{,}4\sqrt n$ | Variance prise pour l’écart type, ou nombre $K$ pris pour la proportion $K/n$ |

**À retenir :** un programme juste ne donne presque jamais la valeur exacte. On juge un écart en le comparant à l’écart type.

## Erreurs à discuter, atelier 2

| Réponse | Ce qu’elle révèle |
|---|---|
| « Les valeurs de $U$ proches de $0$ sont les plus fréquentes » | Le resserrement des instants attribué au hasard, et non à la pente de $F$ |
| « $F$ est croissante » | Propriété vraie, mais qui ne donne pas la loi : $T=U$ est croissante aussi |
| $1-e^{-2U}$ | $F$ appliquée à $U$ au lieu de son inverse |
| $-2\ln(1-U)$ | Paramètre et moyenne confondus, ou équation mal résolue |
| $\frac12\ln(1-U)$ | Signe de $\ln$ sur $]0,1[$ |
| « Même moyenne, donc même loi » | $T=U$ a aussi pour moyenne $0{,}5$ |
| $\frac1\pi\arctan(U)+\frac12$ | $F$ appliquée à $U$, au lieu de $F^{-1}$ |
| $\tan(\frac{\pi U}2)$ | $F$ calculée en intégrant depuis $0$ : la moitié négative est oubliée |

**Étape 1 :** elle porte l’idée de l’atelier. Projeter la figure, placer la fenêtre entre 0 et 0,5 min, puis entre 1,5 et 2 min : même durée, mais la bande sur l’axe de $U$ passe de 0,63 à 0,03. **Étape 4 :** la méthode n’est pas rappelée. Un élève bloqué doit revenir à l’équation $F(t)=U$ de l’étape 2.

**À retenir :** l’histogramme repère une erreur, il ne prouve pas la loi. La page ne corrige pas la rédaction.

## Erreurs à discuter, atelier 3

| Réponse | Ce qu’elle révèle |
|---|---|
| $(M-0{,}5)/0{,}5$ | Écart type d’une attente au lieu de celui de la moyenne |
| $2n(M-0{,}5)$ | $\mathrm V(M)=\sigma^2/n$, mais l’écart type se divise par $\sqrt n$ |
| $4\sqrt n(M-0{,}5)$ | Variance et écart type confondus |
| « L’espérance de Cauchy vaut $0$ par symétrie » | Existence de l’espérance non vérifiée |

**Point à faire remarquer :** pour $n=1$, $Z$ a déjà pour moyenne $0$ et pour écart type $1$, et environ $5$ % de ses valeurs dépassent $1{,}96$ en valeur absolue. Sa loi n’est pourtant pas normale : aucune valeur sous $-1$. Centrer et réduire ne rend pas normal.

**À retenir :** le théorème décrit une limite et suppose une variance finie. L’écart entre $Z$ et la loi normale passe de $0{,}159$ pour $n=1$ à $0{,}024$ pour $n=30$.

## Erreurs à discuter, atelier 4

| Réponse | Ce qu’elle révèle |
|---|---|
| $\sqrt{1+(1+2U)^3}$ | Hauteur moyenne de la courbe au lieu de l’aire : facteur $b-a$ oublié |
| $2\sqrt{1+U^3}$ | Points tirés dans $[0,1]$ au lieu de $[1,3]$ |
| $1{,}96\,S$ | Dispersion des valeurs confondue avec celle de la moyenne |
| $1{,}96\,S/n$ | $\mathrm V(M)=\sigma^2/n$, mais l’écart type se divise par $\sqrt n$ |
| « L’erreur du rejet diminue moins vite » | Dispersion plus grande et vitesse de convergence confondues |

**Point à faire remarquer :** avec la bonne formule, environ cinq intervalles sur cent manquent $I$, et rien ne permet de les reconnaître quand $I$ est inconnue. Pour $n=10$, il y en a plutôt huit ou neuf : $S$ est encore mal connu.

**À retenir :** une simulation donne une estimation **et** sa précision. Diviser l’erreur par $10$ demande $100$ fois plus de tirages.

## Erreurs à discuter, atelier 5

| Réponse | Ce qu’elle révèle |
|---|---|
| $\sqrt{1-\frac12\ln(1-U)}$ | Densité $2e^{-2t}$ confondue avec $e^{-2t}$ : facteur $\frac12$ oublié |
| $(1-U)\sqrt{1-\frac12\ln(1-U)}$ | $e^{-2t}$ compté deux fois : dans la loi des points et dans la fonction |
| $\sqrt{1+U+2V}$ | Épaisseur moyenne au lieu du volume : aire du domaine oubliée |
| $2\sqrt{1+3U}$ | Même tirage pour les deux variables : les points restent sur une diagonale |
| « Il faut plus de tirages » | Confiance dans le nombre, sans vérifier les hypothèses du théorème |

**Point à faire remarquer :** à l’étape 3, les intervalles fautifs sont presque tous trop bas et étroits. Tant qu’aucune valeur très grande n’est sortie, rien dans les données ne signale le problème : seul le calcul de $\mathrm E(W^2)$ le montre.

**À retenir :** on peut choisir la loi des points, à condition de diviser par sa densité. La loi des grands nombres demande une espérance finie ; l’intervalle de confiance demande aussi une variance finie.

## Erreurs à discuter, atelier 6

| Réponse | Ce qu’elle révèle |
|---|---|
| $\frac{r}{1600}e^{-r^2/3200}$ | Densité de $D$ donnée au lieu de sa fonction de répartition |
| $1-e^{-r/40}$ | Loi exponentielle appliquée à $D$ ; c’est $D^2$ qui la suit |
| $40\sqrt{-2\ln U}$ | Distance confondue avec l’écart vers l’est : la projection manque |
| $40\sqrt{-2\ln U}\,\cos(2\pi U)$ | Même tirage pour la distance et la direction |
| « Il faudrait un nouveau $U$ pour $Y$ » | Partager un tirage n’empêche pas l’indépendance : c’est le cas avec cosinus et sinus |

**Point à faire remarquer :** l’intervalle de confiance de l’équipe B devient très étroit autour d’une valeur fausse. Il mesure l’erreur due au hasard, jamais une erreur de modèle ou de programme.

**À retenir :** contrôler chaque variable ne suffit pas. Pour un couple, il faut aussi regarder le nuage de points.

## Erreurs à discuter, atelier 7

| Question | À faire dire |
|---|---|
| Tirage hors de la boucle | La moyenne est juste et la loi est fausse : contrôler une moyenne ne suffit pas |
| `mean(rand(10000) < 0.2)` | Une proportion est la moyenne d’une indicatrice |
| `density=True` avec `range` | Les tirages non affichés comptent quand même |
| Facteur $b-a$ oublié | Tester la fonction avec $g=1$ avant de s’en servir |

L’élève lit du code sans en écrire : prévoir ensuite au moins une fonction à programmer dans le notebook.

## Passer au Python

Les corrections des étapes de simulation donnent le code correspondant, à recopier dans un notebook après `from pylab import *`. Deux points à faire remarquer :

- `U = rand()` garde le tirage ; écrire `rand()` deux fois donne deux tirages différents. `U*(1-U)` ne dépasse jamais $0{,}25$, `rand()*(1-rand())` peut le faire.
- `log` est le logarithme népérien, et `rand()` peut renvoyer $0$ : on écrit `log(1 - U)`, ou `U = 1 - rand()`.

## Lien avec le Convoi

Le laboratoire se passe avant le départ : on y programme le simulateur que le Convoi utilise à sa mission 6. Les deux se jouent séparément. L’étape sur la loi de Cauchy, dans « Moyennes d’attentes », explique ce que découvre la mission 8 du Convoi : la faire de préférence après cette mission.

## Indications

Chaque question a deux ou trois indications : la première rappelle une idée, la dernière décrit la méthode. Aucune ne donne la réponse. Hors défis, elles coûtent en tout 10 % des points de la question, quel que soit le nombre d’indications ouvertes : 1 point sur 10, ou 0,5 sur 5. C’est assez pour chercher d’abord, et moins cher qu’une réponse fausse : un élève bloqué a intérêt à demander de l’aide plutôt qu’à deviner. Le tableau de suivi montre combien chacun en a ouvert : si la moitié de la classe ouvre la dernière, mieux vaut une explication au tableau.

Dans les défis, les trois indications coûtent 2 points **chacune** et vont plus loin : l’idée, l’équation, puis le dernier calcul. Avec les trois, il reste 4 points sur 10 pour une réponse juste du premier coup.

## Défis

Chaque atelier se termine par une question facultative, sur 10 points comptés à part. Elle s’ouvre quand les autres étapes sont finies. La loi visée n’est pas affichée : demander le calcul sur papier.

| Atelier | Réponse | Erreur à discuter |
|---|---|---|
| 1 | $15+25\sqrt U$ | $15+25U^2$ : fonction de répartition appliquée au lieu d’être inversée |
| 2 | $-\frac12\ln\left(1-(1-e^{-2})U\right)$ | $-\frac12\ln(1-U)$ : condition oubliée |
| 3 | $e^{-e^{-x}}$ | Attendre une loi normale : le théorème central limite parle de sommes, pas de maximums |
| 4 | $h(1+2U)+h(3-2U)$ | Somme de deux estimateurs de $I$ au lieu de leur moyenne |
| 5 | $\dfrac{4\,h(X)}{X}$ avec $X=\sqrt{1+8U}$ | $2\,h(X)$ : facteur des points uniformes, alors que la densité varie |
| 6 | $3G^2-2G^3$ | $3G^2(1-G)$ : le cas des trois réussites oublié |
| 7 | Loi exponentielle de paramètre $2$ | « Plus étalée, car on ne garde que les longues attentes » |

Le défi 3 est le plus difficile. Il utilise la caractérisation de la convergence en loi par les fonctions de répartition.

## Ordre conseillé

**Si le temps manque :** les ateliers 2, 3 et 4, dans cet ordre et sans leurs défis, soit 100 points. Ils couvrent l’inversion, le théorème central limite et l’estimation d’une intégrale. La page les marque « Prioritaire ». S’il ne reste du temps que pour deux, garder les ateliers 2 et 4 : le théorème central limite vient alors du cours. La liste se change dans `public/suivi.js`.

Les ateliers sont tous ouverts dès le départ. L’ordre 1 à 7 suit les besoins : l’atelier 4 utilise le théorème de l’atelier 3, et les ateliers 5 et 6 utilisent l’inversion de l’atelier 2 et l’intervalle de l’atelier 4. L’atelier 7 montre du code qui contient les formules des autres : le garder pour la fin.
