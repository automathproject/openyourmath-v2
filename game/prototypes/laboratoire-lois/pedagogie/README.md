# Fiche pédagogique

**Prérequis, atelier 1 :** densité, fonction de répartition, loi exponentielle, logarithme. **Atelier 2 :** espérance et variance d’une moyenne, théorème central limite, fonction caractéristique (correction seulement). **Atelier 3 :** théorème de transfert, loi des grands nombres, théorème central limite, table de la loi normale.
**Matériel :** un écran par élève ou par binôme, du papier. **Durée prévue :** 15 à 20 min par atelier (non mesurée).

## Déroulement

1. Accueil, « Espace enseignant », « Créer une séance ». Les élèves entrent le code et un pseudonyme.
2. « Démarrer ». Demander d’écrire le calcul sur papier avant d’essayer une formule. Montrer le champ : `/` ouvre une fraction, `^` un exposant, « racine » une racine ; les flèches font sortir d’une case. Au téléphone, un clavier mathématique s’ouvre.
3. Le tableau de suivi montre l’étape de chacun et les réponses refusées, regroupées par erreur.
4. « Clôturer », puis discuter deux ou trois erreurs. Ramasser la preuve rédigée.

## Erreurs à discuter, atelier 1

| Réponse | Ce qu’elle révèle |
|---|---|
| $e^{-2t}$ pour $F$ | Confusion entre $\mathrm P(T>t)$ et $\mathrm P(T\le t)$ |
| $1-e^{-2U}$ | $F$ appliquée à $U$ au lieu de son inverse |
| $-2\ln(1-U)$ | Paramètre et moyenne confondus, ou équation mal résolue |
| $\frac12\ln(1-U)$ | Signe de $\ln$ sur $]0,1[$ |
| « Même moyenne, donc même loi » | $T=U$ a aussi pour moyenne $0{,}5$ |

**À retenir :** l’histogramme repère une erreur, il ne prouve pas la loi. La page ne corrige pas la rédaction.

## Erreurs à discuter, atelier 2

| Réponse | Ce qu’elle révèle |
|---|---|
| $(M-0{,}5)/0{,}5$ | Écart type d’une attente au lieu de celui de la moyenne |
| $2n(M-0{,}5)$ | $\mathrm V(M)=\sigma^2/n$, mais l’écart type se divise par $\sqrt n$ |
| $4\sqrt n(M-0{,}5)$ | Variance et écart type confondus |
| « L’espérance de Cauchy vaut $0$ par symétrie » | Existence de l’espérance non vérifiée |

**Point à faire remarquer :** pour $n=1$, $Z$ a déjà pour moyenne $0$ et pour écart type $1$, et environ $5$ % de ses valeurs dépassent $1{,}96$ en valeur absolue. Sa loi n’est pourtant pas normale : aucune valeur sous $-1$. Centrer et réduire ne rend pas normal.

**À retenir :** le théorème décrit une limite et suppose une variance finie. L’écart entre $Z$ et la loi normale passe de $0{,}159$ pour $n=1$ à $0{,}024$ pour $n=30$.

## Erreurs à discuter, atelier 3

| Réponse | Ce qu’elle révèle |
|---|---|
| $\sqrt{1+(1+2U)^3}$ | Hauteur moyenne de la courbe au lieu de l’aire : facteur $b-a$ oublié |
| $2\sqrt{1+U^3}$ | Points tirés dans $[0,1]$ au lieu de $[1,3]$ |
| $1{,}96\,S$ | Dispersion des valeurs confondue avec celle de la moyenne |
| $1{,}96\,S/n$ | $\mathrm V(M)=\sigma^2/n$, mais l’écart type se divise par $\sqrt n$ |
| « L’erreur du rejet diminue moins vite » | Dispersion plus grande et vitesse de convergence confondues |

**Point à faire remarquer :** avec la bonne formule, environ cinq intervalles sur cent manquent $I$, et rien ne permet de les reconnaître quand $I$ est inconnue. Pour $n=10$, il y en a plutôt huit ou neuf : $S$ est encore mal connu.

**À retenir :** une simulation donne une estimation **et** sa précision. Diviser l’erreur par $10$ demande $100$ fois plus de tirages.
