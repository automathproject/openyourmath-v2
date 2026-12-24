# Indices pour les joueurs

Textes rédigés par l’IA, validés par le concepteur le 24 décembre 2026 (D61). Le jeu les lit dans `engine/indices.js` ; un test vérifie que les deux fichiers disent la même chose.

## Accès dans le jeu : l’appel radio

- **Le sergent donne la piste**, gratuitement, avec le dessin à manipuler s’il existe.
- **L’adjudante donne la méthode**, après la piste. L’appeler fait perdre le bonus de rapidité de la mission, jamais de points.
- **Le central radio remplace qui parle déjà dans la question**, à tort ou à raison. Le sergent se trompe souvent : il ne peut pas aussi mettre sur la voie. Le central ne répond pas seulement en cas d’erreur, sinon sa voix trahirait la réponse. Même règle pour les désaccords, où chacun défend un avis.
- **Le pari de la mission 9 n’a qu’une piste.** La méthode écrite plus bas reste hors du jeu.
- L’enseignant voit, par question, combien d’élèves ont appelé.

## Règles de rédaction

- **Deux niveaux par étape.** La *piste* dit où regarder, souvent par une question. La *méthode* nomme l’outil et amorce le premier pas.
- **Aucun indice ne donne la réponse**, ni celle d’une autre mission : les dossiers peuvent se faire dans n’importe quel ordre. Un indice peut s’appuyer sur une étape précédente de la même mission, déjà corrigée.
- **Un indice ne désigne pas la bonne option.** Il donne un moyen de les départager.
- La méthode suppose la piste lue. Elle peut suffire à finir le calcul, jamais à l’éviter.
- Treize étapes ont déjà un indice dans le jeu. Il ne s’affiche qu’après une réponse numérique fausse que le jeu ne reconnaît pas. La colonne « méthode » en reprend l’idée.

## Conseils valables partout

1. Écrivez l’événement avec des mots avant de l’écrire avec des symboles : « l’une ou l’autre », « les deux », « aucune ».
2. Testez une formule sur un cas facile : $t=0$, $t\to+\infty$, $n=1$.
3. Une probabilité est entre $0$ et $1$. Une fonction de répartition est croissante. Une densité a pour intégrale $1$, mais elle peut dépasser $1$.
4. Vérifiez les unités : une variance s’exprime en minutes au carré, un écart type en minutes.
5. Avant d’utiliser un théorème, relisez ses hypothèses une par une.
6. « Au plus $5$ % de risque » se traduit d’abord par une probabilité, ensuite par un calcul.

## 1. Les balises

| Étape | Piste | Méthode |
|---|---|---|
| 1 `min-quantite` | La première alerte dépend des deux balises. Quel événement sur $U$ se décrit par ce que fait *chacune* d’elles ? | Écrivez $\{U\le t\}$ et $\{U>t\}$ avec $T_A$ et $T_B$. L’un donne un « ou », l’autre un « et ». Avec des balises qui ne s’influencent pas, lequel mène à un produit ? |
| 2 `min-hypothese` | Cette égalité transforme un « et » en produit. Est-ce toujours permis ? | Mettez chaque proposition à l’épreuve : imaginez deux balises reliées, qui émettent toujours ensemble. L’égalité est-elle vraie ? La proposition est-elle vérifiée ? |
| 3 `min-loi` | L’étape 1 donne $\mathrm{P}(U>t)$, la question porte sur $\mathrm{P}(U\le t)$. | Pour une loi exponentielle de moyenne $m$, $\mathrm{P}(T>t)=e^{-t/m}$. Multipliez les deux termes, additionnez les exposants, puis passez au complémentaire. |
| 4 `max-quantite` | Refaites le raisonnement de l’étape 1. Pour que les deux balises aient émis, que doit-il s’être passé ? | Écrivez $\{V\le t\}$ et $\{V>t\}$ avec $T_A$ et $T_B$, puis gardez celui qui contient un « et ». |
| 5 `max-repartition` | Reprenez le « et » de l’étape 4. L’indépendance sert encore. | Écrivez $\mathrm{P}(T\le t)$ pour chacune des deux balises, puis combinez-les. Vérifiez votre formule en $t=0$ et quand $t\to+\infty$. |
| 6 `max-lecture` | À un même instant, quel événement est le plus rare : A a émis, B a émis, l’une des deux a émis, les deux ont émis ? | Choisissez la courbe avec cette comparaison. Partez ensuite de $0{,}9$ sur l’axe vertical, rejoignez la courbe, puis descendez vers les minutes. |
| 7 `max-densite` | Comment passe-t-on d’une fonction de répartition à une densité ? | $F_V$ est un produit : appliquez $(uv)'=u'v+uv'$. Une densité est positive, et son intégrale vaut $1$ : utilisez-le pour vérifier. |
| 8 `identification` | La question compare deux attentes. Une seule loi ne suffit pas : il faut les regarder ensemble. | Écrivez la densité du couple $(T_A,T_B)$, puis intégrez-la sur la zone où $T_A<T_B$. À $T_A=t$ fixé, $T_B$ va de $t$ à $+\infty$. |

## 2. Le barrage

| Étape | Piste | Méthode |
|---|---|---|
| 1 `immediat` | Dans quels cas l’attente est-elle *exactement* nulle ? | Si la voie est fermée, l’attente suit une loi exponentielle. Quelle est alors la probabilité qu’elle vaille exactement $0$ ? Voyez ce qu’il reste à compter. |
| 2 `repartition` | Deux situations sont possibles au barrage. Traitez-les séparément. | Formule des probabilités totales : pour chaque situation, multipliez sa probabilité par celle d’attendre au plus $t$. Vérifiez la valeur en $t=0$ avec l’étape 1. |
| 3 `nature` | Imaginez le graphe de $F$ : que se passe-t-il en $0$, puis après $0$ ? | Loi discrète : $F$ ne monte que par sauts. Loi absolument continue : $F$ n’a aucun saut. Confrontez votre graphe aux deux définitions. |
| 4 `indicatrice` | Une fois la nuit fixée, $T(\omega)$ est un simple nombre. Prenez par exemple $7$. | Tracez la fonction de $t$ qui vaut $1$ si $7>t$ et $0$ sinon. L’intégrale est l’aire sous ce tracé. Remplacez ensuite $7$ par $T(\omega)$. |
| 5 `formule-esperance` | Que vaut l’espérance d’une indicatrice ? | $\mathrm{E}(\mathbf{1}_A)=\mathrm{P}(A)$. Appliquez-le sous l’intégrale, puis écrivez cette probabilité avec $F(t)$. |
| 6 `moyenne` | La formule de l’étape 5 ne demande que $F$, que vous connaissez. | Calculez $1-F(t)$ pour $t\ge 0$ avec l’étape 2, puis intégrez de $0$ à $+\infty$. |
| 7 `marge` | Vous cherchez l’instant où $F$ atteint $0{,}95$. | Résolvez $F(m)=0{,}95$ : isolez l’exponentielle, puis prenez le logarithme. $F$ tient déjà compte des nuits où la voie est libre. |

## 3. Le faisceau

| Étape | Piste | Méthode |
|---|---|---|
| 1 `faisceau-repartition` | On connaît la loi de l’angle, pas celle de la distance. Traduisez $X\le x$ en condition sur $\Theta$. | La tangente est croissante sur $\left]0,\frac{\pi}{2}\right[$ : on peut l’inverser sans changer le sens de l’inégalité. Pour une loi uniforme, une probabilité est un rapport de longueurs. |
| 2 `faisceau-densite` | Vous avez la fonction de répartition. Il reste une opération. | Dérivez $F$, sans perdre la constante. La dérivée de $\arctan$ est $x\mapsto\dfrac{1}{1+x^2}$. |
| 3 `faisceau-proche` | À quel angle correspond une distance de $1$ km ? | Calculez $F(1)$, ou comparez cet angle à l’intervalle $\left]0,\frac{\pi}{2}\right[$ tout entier. |
| 4 `faisceau-esperance` | Avant de calculer une espérance, il faut vérifier qu’elle existe. | Écrivez la fonction à intégrer, puis simplifiez-la pour $x$ très grand. Comparez-la à une fonction dont vous connaissez l’intégrale. |
| 5 `faisceau-longueur` | Traduisez : la probabilité que l’éclair tombe avant la longueur $\ell$ vaut $0{,}9$. | Résolvez $F(\ell)=0{,}9$. Isolez d’abord l’arctangente. Si vous calculez une tangente, l’angle est en radians. |
| 6 `faisceau-halte` | Deux choses coûtent des points : la route et le risque. Que devient chacune quand on s’éloigne de $O$ ? | Le convoi est repéré si $g-0{,}5\le X\le g+0{,}5$. Écrivez cette probabilité avec $F$, calculez-la pour quelques distances, puis comparez les points. |

## 4. La cible

| Étape | Piste | Méthode |
|---|---|---|
| 1 `carre-densite` | « Uniforme » veut dire que la densité est constante dans la zone. | L’intégrale de la densité vaut $1$ : constante × aire $=1$. Attention à la longueur du côté. |
| 2 `carre-independance` | Si on connaît $X$, les valeurs possibles de $Y$ changent-elles ? | Calculez les deux marginales, puis comparez leur produit à la densité du couple, dans le carré *et* en dehors. |
| 3 `demi-densite` | Même raisonnement qu’à l’étape 1, avec une autre zone. | Calculez l’aire d’un demi-disque de rayon $1$. La constante multipliée par cette aire vaut $1$. |
| 4 `demi-marginale` | À hauteur $y$ fixée, quelle est la largeur de la zone ? | $f_Y(y)=\displaystyle\int f(x,y)\,dx$. Tirez les bornes de $x^2+y^2\le 1$ : elles dépendent de $y$. |
| 5 `demi-covariance` | $\mathrm{Cov}(X,Y)=\mathrm{E}(XY)-\mathrm{E}(X)\,\mathrm{E}(Y)$. Avant tout calcul, regardez la forme de la zone. | Que devient la zone si l’on remplace $x$ par $-x$ ? Et le produit $xy$ ? Déduisez-en $\mathrm{E}(X)$ et $\mathrm{E}(XY)$. |
| 6 `demi-independance` | La covariance ne répond pas à cette question : il faut comparer deux fonctions. | Placez-vous dans un coin du rectangle qui entoure le demi-disque. Que vaut la densité du couple ? Que valent les marginales ? |
| 7 `demi-decision` | $X$ est connue. Le demi-disque limite alors $Y$. | La cible vérifie $X^2+Y^2\le 1$. Remplacez $X$ par sa valeur, puis isolez $Y$, sans oublier la dernière opération. |

## 5. L’heure de départ

| Étape | Piste | Méthode |
|---|---|---|
| 1 `depart-bornes` | Une attente n’est jamais négative. | Le produit $f(x)\,f(t-x)$ est nul dès qu’un des deux facteurs l’est. Écrivez la condition sur $x$, puis celle sur $t-x$. |
| 2 `depart-densite` | Écrivez le produit avant d’intégrer, et regardez ce qui dépend encore de $x$. | $f(x)=\lambda e^{-\lambda x}$. Regroupez les deux exponentielles, puis intégrez entre les bornes de l’étape 1. |
| 3 `depart-retard` | « Plus de $20$ minutes » : quelle partie de la densité faut-il intégrer ? | Calculez $\displaystyle\int_{20}^{+\infty}\lambda^2t\,e^{-\lambda t}\,dt$ par parties, en dérivant le facteur $t$. |
| 4 `depart-caracteristique` | Revenez à la définition : $\varphi_X(t)=\mathrm{E}\left(e^{itX}\right)$. | L’exponentielle d’une somme est un produit. À quelle condition l’espérance d’un produit se sépare-t-elle ? |
| 5 `depart-loi` | Calculez la fonction caractéristique de la somme, puis reconnaissez-la. | Regroupez les termes en $it$, puis les termes en $-\frac{t^2}{2}$. Comparez avec la forme rappelée : le coefficient de $-\frac{t^2}{2}$ est un *carré*. |
| 6 `depart-annonce` | Le convoi est en retard si la route dure plus que la durée annoncée $m$. | Traduisez le risque en $\mathrm{P}(T_1+T_2\le m)$. Centrez et réduisez avec l’étape 5, puis cherchez dans la table la valeur qui correspond. |

## 6. Le simulateur

| Étape | Piste | Méthode |
|---|---|---|
| 1 `simulateur-attente` | On cherche la valeur de $t$ que $F$ associe à un nombre $U$ tiré entre $0$ et $1$. | Quelles valeurs de $U$ tombent dans le saut de $F$ en $0$ ? Pour les autres, résolvez $F(t)=U$. |
| 2 `simulateur-impact` | Le hasard du faisceau vient de l’angle. Simulez-le d’abord. | Par quoi multiplier un nombre uniforme sur $]0,1[$ pour qu’il soit uniforme sur $\left]0,\frac{\pi}{2}\right[$ ? Appliquez ensuite $X=\tan\Theta$. |
| 3 `simulateur-proche` | La cible est uniforme : toutes les zones de même aire ont la même probabilité. | Divisez l’aire de la petite zone par l’aire totale. $500$ mètres font $0{,}5$ km. |
| 4 `simulateur-rayon` | Refaites l’étape 3 avec une distance $r$ quelconque. | Vous obtenez $\mathrm{P}(R\le r)$. Égalez-la à $U$, puis isolez $r$. |
| 5 `simulateur-couple` | Prenez une valeur de $U$ et placez le point. Recommencez avec une autre. | Fixez l’angle. Combien de distances ce simulateur peut-il encore donner ? Et une cible vraiment uniforme ? |

## 7. Le pont

| Étape | Piste | Méthode |
|---|---|---|
| 1 `pont-esperance` | Commencez par l’espérance d’une seule mesure. | L’espérance est linéaire : additionnez les $n$ espérances, puis divisez par $n$. |
| 2 `pont-variance` | Deux opérations à suivre : additionner $n$ mesures, puis diviser par $n$. | Les bruits sont indépendants, donc les variances s’ajoutent. Puis $\mathrm{V}(aX)=a^2\,\mathrm{V}(X)$, avec $a=\frac1n$. |
| 3 `pont-loi` | Deux mots comptent dans la question : « exactement » et « pour tout $n$ ». | Essayez $n=1$ : que dit la question de la loi d’un seul bruit ? Demandez-vous ensuite quand une somme garde cette loi. |
| 4 `pont-nombre` | Tchebychev borne la probabilité d’un écart à l’aide de la variance. De quelle variable ? | $\mathrm{P}(\lvert Z-\mathrm{E}(Z)\rvert\ge\varepsilon)\le\dfrac{\mathrm{V}(Z)}{\varepsilon^2}$. Prenez $Z=M_n$ avec les étapes 1 et 2, puis imposez que la borne ne dépasse pas $0{,}05$. |
| 5 `pont-probabilite` | $E_n$ ne vaut que $0$ ou $1$. Que veut dire « $E_n$ est loin de $0$ » ? | Pendant le balayage $k$, quelle part de l’écran l’écho couvre-t-il ? Que devient cette part quand la nuit avance ? |
| 6 `pont-trajectoire` | Suivez un seul balayage : combien de fois l’écho passe-t-il sur le pont ? | À quelle condition une suite formée uniquement de $0$ et de $1$ tend-elle vers $0$ ? Comparez avec ce qui se passe à chaque balayage. |
| 7 `echo-carre` | Combien de fois l’écho apparaît-il en tout : un nombre fini, ou une infinité ? | Pensez au lemme de Borel-Cantelli. Regardez la somme des probabilités, puis laquelle des deux parties du lemme demande l’indépendance. |
| 8 `echo-unique` | Un seul tirage décide de toute la nuit. Choisissez $R=0{,}3$ et déroulez les premiers tours. | À $R$ fixé, à partir de quel tour l’inégalité $R<\frac1n$ cesse-t-elle d’être vraie ? Y a-t-il une valeur de $R$ qui fait exception, et avec quelle probabilité ? |

## 8. Le capteur menteur

| Étape | Piste | Méthode |
|---|---|---|
| 1 `menteur-hypothese` | Écrivez la liste des hypothèses de la loi des grands nombres, puis cochez celles que donne l’énoncé. | Pour celles que l’énoncé ne donne pas, il faut calculer. La densité $f$ est fournie : étudiez $x\,f(x)$ quand $x$ est grand. |
| 2 `menteur-plafond` | Le plafond crée deux cas. Que vaut $Y$ dans chacun ? | Ajoutez l’intégrale de $x\,f(x)$ jusqu’à $10$ et $10\,\mathrm{P}(X>10)$. La dérivée de $\ln(1+x^2)$ vous aidera pour l’intégrale. |
| 3 `menteur-limite` | Avec un plafond $A$ fixé, la loi des grands nombres s’applique. Que dit-elle ? | La moyenne sans plafond reste au-dessus de la moyenne plafonnée. Que devient $\mathrm{E}(\min(X,A))$ quand on relève le plafond ? |
| 4 `menteur-saut` | « Au moins un » se calcule mieux par son contraire. | Calculez la probabilité qu’un éclair tombe avant $100$ km, puis que les cent y tombent tous. |
| 5 `menteur-decision` | Quelle question la colonelle se pose-t-elle vraiment : une moyenne, ou un endroit où voir des éclairs ? | Pour chaque recommandation, demandez-vous si la quantité proposée se stabilise quand on relève plus d’éclairs. |

## 9. L’appareil de remplacement

| Étape | Piste | Méthode |
|---|---|---|
| 1 `appareil-loi` | $M_n-d$ devient très petit, et $\sqrt n$ devient très grand. Lequel l’emporte ? | Calculez la variance de $\sqrt n\,(M_n-d)$. Dépend-elle de $n$ ? Quel théorème donne alors la loi limite ? |
| 2 `appareil-nombre` | L’écart type à utiliser est celui de la moyenne, pas celui d’une mesure. | Écrivez que $2$ écarts types de $M_n$ ne dépassent pas $0{,}5$, isolez $\sqrt n$, puis élevez au carré. |
| 3 `appareil-choix` | Avant de choisir, mesurez. Les erreurs que vous voyez ressemblent-elles aux $2$ m annoncés ? | Deux appareils peuvent avoir le même écart type : l’un se trompe un peu à chaque fois, l’autre rarement mais beaucoup. Auquel ressemblent vos dix mesures ? Pesez ensuite ce que vous gagnez et ce que vous risquez. |
| 4 `appareil-portee` | « Garantir », c’est être vrai pour *tous* les appareils d’écart type $2$ m. | Relisez l’énoncé du théorème : parle-t-il d’un nombre de mesures précis ? Comparez avec ce que dit Tchebychev. |

## 10. L’état du matériel

| Étape | Piste | Méthode |
|---|---|---|
| 1 `materiel-rare` | Beaucoup de balises, une panne très rare : à quelle approximation cela fait-il penser ? | La loi approchée doit garder la même espérance que $N$. Calculez $np$. |
| 2 `materiel-aucune` | « Aucune panne » : quelle valeur de $N$ ? | Pour une loi de Poisson de paramètre $\lambda$, $\mathrm{P}(N=k)=e^{-\lambda}\,\dfrac{\lambda^k}{k!}$. Prenez le paramètre de l’étape 1. |
| 3 `materiel-nombreux` | Ici, une caisse abîmée n’est pas un événement rare. | Comparez $np$ et $n(1-p)$ : sont-ils grands tous les deux ? La loi approchée garde l’espérance $np$ et la variance $np(1-p)$. Ne confondez pas variance et écart type. |
| 4 `materiel-stock` | $C$ est un nombre entier, la loi normale est continue. Où placer la frontière entre $50$ et $51$ ? | Remplacez $C\le 50$ par la même condition à mi-chemin, centrez et réduisez avec l’étape 3, puis lisez la table. |
| 5 `materiel-decision` | C’est l’étape 4 à l’envers : la probabilité est connue, le stock ne l’est pas. | Pour un stock $k$, refaites la correction de continuité, puis choisissez dans la table la valeur qui correspond à $0{,}95$. Un nombre de caisses est entier : dans quel sens arrondir ? |

## 11. Le croissant

| Étape | Piste | Méthode |
|---|---|---|
| 1 `croissant-variance` | $X_1$ ne vaut que $0$ ou $1$. Que vaut $X_1^2$ ? | $\mathrm{V}(X_1)=\mathrm{E}(X_1^2)-\mathrm{E}(X_1)^2$. Calculez les deux espérances. |
| 2 `croissant-borne` | Le rectangle donne une information sur $p$. Laquelle ? | Le point est uniforme : $p$ est un rapport d’aires. Étudiez ensuite les variations de $p\mapsto p(1-p)$ sur les valeurs possibles de $p$. |
| 3 `croissant-tirages` | On ne connaît pas la variance, mais on sait la majorer. | Appliquez l’inégalité de Tchebychev à $M_n$, avec la majoration de l’étape 2 et $\varepsilon=0{,}01$. La borne doit rester sous $0{,}05$. |
| 4 `croissant-lecture` | Qu’est-ce qui est aléatoire : l’aire de la zone, ou les points tirés ? | Imaginez que cent équipes refassent chacune la simulation. Que garantit l’étape 3 sur l’ensemble de ces équipes ? Et sur la vôtre ? |
| 5 `croissant-precision` | Repérez où la précision $\varepsilon$ intervient dans la borne de l’étape 3. | Pour garder le même risque, $n\,\varepsilon^2$ ne doit pas changer. Que devient $\varepsilon^2$ quand $\varepsilon$ est dix fois plus petit ? |

## Désaccords

Une seule piste par désaccord : il s’agit de juger des arguments, pas de calculer.

| Désaccord | Piste |
|---|---|
| `debat-silence` | Écrivez la probabilité d’attendre encore $t$ minutes, *sachant* que vingt minutes sont passées. |
| `debat-arret` | Une moyenne change quand on dispose d’une information nouvelle. Laquelle a-t-on ici, et l’énoncé dit-il ce que devient l’attente dans ce cas ? |
| `debat-variance` | Développez le carré de $(X-\mathrm{E}(X))+(Y-\mathrm{E}(Y))$. Quel terme relie $X$ et $Y$ ? |
| `debat-pluie` | Quand il pleut, les deux étapes ralentissent-elles ensemble ? Regardez le signe de la covariance, puis jusqu’où elle peut aller. |
| `debat-borne` | Que signifie exactement « au plus » ? Imaginez un bruit très favorable, puis un bruit très défavorable, de même écart type. |
| `debat-mediane` | L’espérance est infinie. Toutes les autres quantités le sont-elles ? Cherchez-en une que quelques impacts très lointains ne dérangent pas. |
| `debat-cloche` | Distinguez deux histogrammes : celui des attentes, et celui des moyennes de nombreuses attentes. Duquel parle le théorème ? |
| `debat-volume` | Que compte chaque tirage : une position, ou seulement « dedans » ou « dehors » ? Où la dimension apparaît-elle dans la borne ? |

## Indices visuels

Demande du concepteur : un indice peut être une image ou une animation. Un visuel remplace la piste quand il fait voir l’idée plus vite qu’une phrase.

Règles :

- **Montrer la situation, pas le résultat.** Le visuel ne porte ni la formule cherchée, ni la valeur numérique attendue. La colonne « À ne pas montrer » fixe la limite.
- **Un geste plutôt qu’un film** quand c’est possible : le joueur déplace un curseur et constate.
- **Lisible sans animation** : si le joueur a réduit les animations, une image fixe suffit.
- **Lisible en 2D** : la vue 3D n’est pas disponible partout.

« Existe » : une scène ou une figure du jeu à reprendre, en la limitant. « À dessiner » : rien d’équivalent aujourd’hui.

| Étape | Ce que l’on voit | À ne pas montrer | Origine |
|---|---|---|---|
| `min-quantite`, `max-quantite` | Une ligne de temps par balise, avec l’instant de son signal. Un curseur $t$ avance ; chaque balise s’allume quand elle émet. Le joueur observe quand « l’une a émis » et quand « les deux ont émis ». | Les événements écrits en symboles. | À dessiner |
| `identification` | Un nuage de nuits : $T_A$ en abscisse, $T_B$ en ordonnée, et la diagonale. | La proportion de points de chaque côté. | À dessiner |
| `repartition` | Deux files de camions : voie libre, voie fermée. À l’instant $t$, on voit lesquels sont passés. | La courbe de $F$. | Existe en partie : essai du barrage |
| `formule-esperance` | Vingt nuits en barres empilées. Le joueur les range, puis déplace $t$ : la même surface se compte nuit par nuit, ou instant par instant. | Le nom de la proportion obtenue, et la valeur de la surface. | Dessiné |
| `marge` | Les colonnes de l’histogramme se cumulent, jusqu’à une ligne horizontale à $0{,}95$. | L’abscisse du point d’arrivée. | Existe : « Cumuler les colonnes » |
| `faisceau-repartition` | L’émetteur tourne : l’angle balayé et la longueur de route couverte grandissent ensemble. | La formule qui relie les deux probabilités. | Existe : essai du faisceau |
| `demi-marginale` | Une tranche horizontale monte dans le demi-disque ; sa largeur se dessine à côté. | La largeur en fonction de $y$. | Existe en partie : mur jaune |
| `demi-covariance` | Chaque cible apparaît avec son reflet est-ouest, d’une couleur selon le signe de $xy$. | La somme des produits. | À dessiner |
| `demi-independance` | Le rectangle qui entoure le demi-disque, avec un point que le joueur promène. Deux voyants : « la cible peut être ici », « $X$ et $Y$ prennent chacune ces valeurs ». | Un point déjà placé au bon endroit. | À dessiner |
| `depart-bornes` | Une barre de longueur $t$, partagée entre les deux attentes par un curseur. | Les bornes chiffrées. | À dessiner |
| `simulateur-attente` | Le graphe de $F$. Le joueur choisit une hauteur $U$ ; un trait part vers la courbe, puis descend vers une attente. | La formule de la lecture inverse. | Dessiné |
| `simulateur-rayon` | Des couronnes de même épaisseur, coloriées : les plus lointaines sont plus grandes. | La probabilité de chaque couronne. | À dessiner |
| `simulateur-couple` | Le joueur choisit $U$ ; un seul point se place. Il recommence trois ou quatre fois. | La courbe complète. | À dessiner |
| `pont-variance` | Des moyennes de $1$, puis $4$, puis $16$ mesures : le nuage se resserre autour de $d$. | Les écarts types chiffrés. | À dessiner |
| `pont-probabilite` | Les premiers balayages, l’un sous l’autre : les cases deviennent plus étroites. | La probabilité de chaque ligne. | Existe : bilan du pont, limité à quatre balayages |
| `pont-trajectoire` | Un trait vertical marque le pont sur ces mêmes balayages. Le joueur lance le balayage suivant lui-même. | Le mot « toujours », et un grand nombre de balayages. | Dessiné |
| `echo-unique` | Un réglage $R$ à déplacer. Les tours où l’écho apparaît s’allument. | Le comportement en $R=0$. | À dessiner |
| `menteur-plafond` | Le graphe de $x\mapsto\min(x,10)$, avec ses deux morceaux de couleurs différentes. | Les deux valeurs à additionner. | À dessiner |
| `menteur-saut` | Une série de cent éclairs qui se déroule, avec sa moyenne. Le joueur peut en relancer d’autres. | La fréquence des séries avec un saut. | Existe en partie : bilan du capteur |
| `appareil-choix` | Deux appareils de même écart type : l’un se trompe un peu à chaque fois, l’autre rarement mais beaucoup. | Lequel est le nôtre. | Existe : bilan de l’appareil |
| `materiel-stock` | Les colonnes $49$, $50$ et $51$ sous la courbe en cloche, avec une frontière à déplacer. | La bonne position de la frontière. | À dessiner |
| `croissant-borne` | La carte et son rectangle, à côté de la courbe de $p\mapsto p(1-p)$. | La partie de la courbe à retenir. | À dessiner |
| `croissant-lecture` | Cent équipes simulent la même zone : cent proportions, chacune avec sa marge de $0{,}01$. | Le compte des équipes qui se trompent, et la position de la nôtre. | À dessiner |
| `debat-pluie` | Deux barres de durée qui s’allongent ensemble, puis indépendamment. | L’écart type du total. | À dessiner |
| `debat-mediane` | Des impacts sur la route. Un seul part très loin : la moyenne bondit, le milieu de la liste bouge à peine. | La valeur dont ce milieu se rapproche. | À dessiner |
| `debat-cloche` | Deux histogrammes vides, étiquetés « attentes » et « moyennes de cent attentes », qui reçoivent leurs dix premières valeurs. | Leur forme finale. | À dessiner |

Quatre étapes où un visuel serait trompeur, trop bavard ou inutile :

- `indicatrice` : essayé puis retiré. Un rectangle qui se colore n’apprend rien ; la difficulté est à l’étape suivante.
- `faisceau-esperance` : une aire qui grandit sans fin donne la réponse, et une aire tracée jusqu’à une borne finie laisse croire à une limite.
- `depart-loi` : l’animation des carrés de variance, au bilan, donne directement l’écart type.
- `max-lecture` : la courbe est déjà la question.

## Points à trancher

- **Des indices proches de la réponse.** `demi-decision`, `depart-retard`, `materiel-aucune` et `max-densite` donnent presque tout le calcul au second niveau. C’est voulu : il ne reste qu’à l’exécuter. À durcir si le concepteur préfère.
- **`appareil-choix`** est un pari, avec un seul essai : seule la piste est donnée.
- **Visuels validés (23 déc.) :** `formule-esperance`, `simulateur-attente` et `pont-trajectoire`, ce dernier limité à quatre balayages.
