# L’Enquête de la base · Corrigés mathématiques

**Document enseignant** · [Énoncés correspondants](enonces.md) · [Fiche pédagogique](README.md) · [Barème et QCM](../conception/scenario-et-bareme.md)

Les résultats ci-dessous valent pour les données fixes de la feuille. En ligne, les tirages varient selon les élèves. On décide à partir des valeurs non arrondies, au seuil $\alpha=0{,}05$. Les valeurs intermédiaires affichées servent à vérifier les calculs.

<a id="dossier-1"></a>

## Dossier 1 · Les pertes de matériel

[Énoncé 1](enonces.md#dossier-1) · [Barème et variantes](../conception/scenario-et-bareme.md#dossier-1)

### 1. Comparer les taux

Les deux tableaux comptent les mêmes 33 pertes sur 400 pièces, soit **8,250 %**. La compagnie 2 a reçu 194 pièces, presque deux fois plus que la compagnie 1. Il faut donc rapporter les pertes au nombre de pièces confiées à chaque groupe.

| Groupe | Pertes / pièces confiées | Taux de perte |
|---|---:|---:|
| Compagnie 1 | 3 / 99 | 3,030 % |
| Compagnie 2 | 25 / 194 | 12,887 % |
| Compagnie 3 | 5 / 107 | 4,673 % |
| 22 h – 0 h | 1 / 100 | 1,000 % |
| 0 h – 2 h | 0 / 100 | 0,000 % |
| 2 h – 4 h | 31 / 100 | 31,000 % |
| 4 h – 6 h | 1 / 100 | 1,000 % |

### 2. Définir les deux hypothèses nulles

Chaque tableau croise deux variables qualitatives. On applique séparément deux **tests du khi-deux d’indépendance**.

- Registre des compagnies. Sous $H_0$, l’issue de l’inventaire est indépendante de la compagnie. Sous $H_1$, le taux de perte diffère entre au moins deux compagnies.
- Registre de nuit. Sous $H_0$, l’issue est indépendante du créneau. Sous $H_1$, le taux de perte diffère entre au moins deux créneaux.

L’indépendance des observations individuelles, admise dans l’énoncé, est une condition du modèle. L’indépendance entre les deux variables mesurées sur une même pièce est l’hypothèse à tester. Les deux analyses portent sur les mêmes pièces et ne constituent donc pas deux réplications indépendantes.

### 3. Construire les tableaux théoriques et décider

Notons $O_{ij}$ l’effectif observé, $n_{i\cdot}$ le total de la ligne et $n_{\cdot j}$ le total de la colonne. Sous l’hypothèse d’indépendance, on estime l’effectif attendu par le produit des marges divisé par le total.

$$
E_{ij}=\frac{n_{i\cdot}n_{\cdot j}}{400},
\qquad X^2=\sum_{i,j}\frac{(O_{ij}-E_{ij})^2}{E_{ij}}.
$$

| Compagnie | Pertes attendues | Pièces présentes attendues |
|---|---:|---:|
| 1 | 8,1675 | 90,8325 |
| 2 | 16,005 | 177,995 |
| 3 | 8,8275 | 98,1725 |

| Créneau | Pertes attendues | Pièces présentes attendues |
|---|---:|---:|
| 22 h – 0 h | 8,25 | 91,75 |
| 0 h – 2 h | 8,25 | 91,75 |
| 2 h – 4 h | 8,25 | 91,75 |
| 4 h – 6 h | 8,25 | 91,75 |

Tous les effectifs attendus dépassent 5. Le zéro **observé** entre minuit et 2 h ne gêne donc pas l’approximation. Exemple pour les pertes de la deuxième compagnie, $E=194\times33/400=16{,}005$. La contribution de cette case vaut $(25-16{,}005)^2/16{,}005\simeq5{,}055$. Il faut aussi compter la contribution des 169 pièces présentes et celles de toutes les autres cases.

Avec $r$ lignes et $c$ colonnes, les marges laissent $(r-1)(c-1)$ degrés de liberté. On rejette quand la statistique dépasse le quantile d’ordre 0,95 de la loi du khi-deux correspondante.

| Registre | $X^2$ | Degrés de liberté | Valeur critique | Décision |
|---|---:|---:|---:|---|
| Compagnies | 10,882 | 2 | 5,991 | Rejeter l’indépendance |
| Créneaux | 91,256 | 3 | 7,815 | Rejeter l’indépendance |

### 4. Répondre à la colonelle

> La deuxième compagnie enregistre le taux de perte le plus élevé. Elle assure aussi une grande partie des gardes entre minuit et 4 h, période qui inclut le pic de pertes. Je ne retiens pas l’accusation. Je demande les pertes et les effectifs confiés à chaque compagnie à l’intérieur de chaque créneau.

L’horaire est un **facteur de confusion plausible**. Les deux tableaux marginaux ne permettent pas de reconstituer les taux par compagnie à horaire fixé. Pour examiner cette piste, comparer ces taux au sein de chaque créneau, puis éventuellement les pondérer avec une répartition horaire commune. La plus grande des deux statistiques ne désigne pas une cause.

<a id="dossier-2"></a>

## Dossier 2 · Dumont Armement

[Énoncé 2](enonces.md#dossier-2) · [Barème et variantes](../conception/scenario-et-bareme.md#dossier-2)

### 1. Estimer la moyenne et la dispersion

Le paramètre $\mu$ est l’écart moyen de l’ensemble des tirs du lot, en cm. Avant observation, la moyenne empirique $\bar X_n$ est une variable aléatoire. Après observation, $\bar x_n$ est sa valeur sur les données recueillies. Pour des observations indépendantes de même loi, d’espérance $\mu$ et de variance $\sigma^2$,

$$
\bar X_n=\frac{1}{n}\sum_{i=1}^{n}X_i,\qquad
\mathbb E(\bar X_n)=\mu,\qquad
\operatorname{Var}(\bar X_n)=\frac{\sigma^2}{n}.
$$

La moyenne empirique est donc sans biais et sa variance décroît avec $n$. Pour estimer $\sigma^2$, on remplace $\mu$ par la moyenne observée. La somme des écarts à cette moyenne est nulle, ce qui retire un degré de liberté. Plus précisément,

$$
\sum_i(X_i-\bar X_n)^2=\sum_i(X_i-\mu)^2-n(\bar X_n-\mu)^2.
$$

En prenant les espérances, on obtient $n\sigma^2-\sigma^2=(n-1)\sigma^2$. Le diviseur $n-1$ rend donc **l’estimateur de la variance** sans biais. Cette propriété ne se transmet pas automatiquement à sa racine carrée.

Sur les 20 premiers tirs, la somme vaut 253,63 cm et la somme des carrés des écarts à la moyenne vaut 91,159855 cm².

$$
\bar x_{20}=\frac{253{,}63}{20}=12{,}6815,\qquad
s_{20}=\sqrt{\frac{91{,}159855}{19}}\simeq2{,}190\ \mathrm{cm}.
$$

La moyenne à trois décimales vaut **12,682 cm**. L’erreur-type estimée $s_{20}/\sqrt{20}$ vaut environ **0,490 cm**. L’écart-type décrit la dispersion des mesures individuelles, l’erreur-type mesure la précision de l’estimateur de la moyenne.

### 2. Construire l’intervalle bilatéral

Dans le modèle normal à variance inconnue, $(\bar X_n-\mu)/(S_n/\sqrt n)$ suit une loi de Student à $n-1$ degrés de liberté. En laissant 2,5 % dans chaque queue, on obtient

$$
I_{20}=\left[\bar x_{20}-t_{0{,}975\,;\,19}\frac{s_{20}}{\sqrt{20}},
\quad\bar x_{20}+t_{0{,}975\,;\,19}\frac{s_{20}}{\sqrt{20}}\right].
$$

Avec le quantile $t_{0{,}975\,;\,19}\simeq2{,}093024$, la marge d’erreur est d’environ 1,025 cm. L’intervalle demandé va **de 11,656 cm à 13,707 cm**. Il reste celui des 20 premiers tirs, quel que soit l’achat ultérieur.

Sur des échantillons répétés de même taille sous ce modèle, 95 % des intervalles ainsi construits couvriraient la moyenne vraie à long terme. Une fois les données observées, les bornes et la moyenne vraie sont fixes. Le niveau de 95 % qualifie la procédure de construction.

### 3. Traduire la clause de refus

On pose **$H_0:\mu\leq12$ contre $H_1:\mu>12$**. Un écart moyen inférieur à 12 cm satisfait le contrat. Seules les grandes valeurs positives de la statistique justifient un refus. On utilise le **test de Student à un échantillon, unilatéral à droite**.

Pour une taille fixée, la probabilité de refuser à tort sous $H_0$ est maximale à la frontière $\mu=12$. C’est à cette valeur que l’on calcule la p-valeur. Les réserves possibles sont 8, 4 ou 0 points pour 20, 30 ou 40 mesures.

### 4. Calculer et rendre un seul verdict

Pour les $n$ premières mesures, recalculer la moyenne et l’écart-type corrigé. Si $T_{n-1}$ suit la loi de Student de référence,

$$
t_{\mathrm{obs}}=\frac{\bar x_n-12}{s_n/\sqrt n},
\qquad p=\Pr(T_{n-1}\geq t_{\mathrm{obs}}).
$$

On refuse le lot si $p<0{,}05$. Les trois lignes sont des parcours alternatifs. Chacune utilise les valeurs intermédiaires non arrondies.

| $n$ | Moyenne (cm) | $s_n$ (cm) | Erreur-type (cm) | ddl | $t_{\mathrm{obs}}$ | $p$ | Verdict |
|---:|---:|---:|---:|---:|---:|---:|---|
| 20 | 12,682 | 2,190 | 0,490 | 19 | 1,391 | 0,090 | Accepter |
| 30 | 12,447 | 2,193 | 0,400 | 29 | 1,117 | 0,137 | Accepter |
| 40 | 12,894 | 2,266 | 0,358 | 39 | 2,495 | 0,008 | Refuser |

> Avec 20 ou 30 mesures, je ne dispose pas de preuves suffisantes du dépassement. J’accepte le lot selon la règle du contrat, sans pouvoir certifier sa conformité. Avec 40 mesures, le dépassement est statistiquement significatif et je recommande le refus.

L’intervalle bilatéral à 95 % utilise un quantile d’ordre 0,975. À taille égale, le test unilatéral à 5 % correspond à une **borne inférieure unilatérale à 95 %**, calculée avec le quantile d’ordre 0,95. En outre, l’intervalle initial et le test final peuvent porter sur des effectifs différents.

### 5. Interpréter le risque et la puissance

- **Première espèce.** Refuser un lot conforme. À la frontière $\mu=12$, le risque vaut 5 % pour le test à taille fixée sous le modèle retenu.
- **Seconde espèce.** Accepter un lot dont la moyenne excède 12 cm. La probabilité $\beta(\mu)$ dépend du dépassement réel.
- **Puissance.** Pour une moyenne donnée supérieure à 12 cm, $1-\beta(\mu)$ est la probabilité de détecter le dépassement. À seuil et dispersion fixés, augmenter $n$ améliore cette probabilité.

**Retour sur les achats.** Les tirs 21 à 30 ont une moyenne de 11,979 cm. Ils rapprochent la moyenne cumulée de 12 cm. Malgré la baisse de l’erreur-type, la statistique passe de 1,391 à 1,117 et la p-valeur augmente. Les dix derniers tirs ont une moyenne de 14,233 cm et l’indice d’un dépassement se renforce. Dans ce tirage, le générateur a choisi **13 cm**. Les deux acceptations sont donc des erreurs de seconde espèce, même si elles respectent la règle du test.

**Point de vigilance.** Les garanties usuelles au seuil de 5 % supposent une taille fixée indépendamment des observations. Si l’on choisit de poursuivre en fonction des premiers résultats, le risque global peut changer, même sans recalculer explicitement la p-valeur. Pour illustrer un plan à taille fixe, attribuer 20, 30 ou 40 mesures aux groupes avant de distribuer les données. Le jeu sert aussi à discuter ce choix adaptatif.

<a id="dossier-3"></a>

## Dossier 3 · Les alertes radar

[Énoncé 3](enonces.md#dossier-3) · [Barème et variantes](../conception/scenario-et-bareme.md#dossier-3)

### 1. Traduire le manuel en hypothèses

La variable observée est la tranche horaire d’une alerte, avec six modalités. Sous $H_0$, $p_1=\cdots=p_6=1/6$. Sous $H_1$, au moins une des six probabilités diffère de $1/6$. On examine chaque journal séparément par rapport au manuel.

### 2. Choisir la méthode

Le **test du khi-deux d’adéquation** compare une distribution observée à des probabilités fixées avant le relevé. Chaque effectif théorique vaut $120/6=20$, ce qui permet l’approximation du khi-deux sous l’hypothèse d’indépendance des alertes. Le total de 120 impose une contrainte et aucun paramètre n’est ajusté. Il reste donc $6-1=5$ degrés de liberté.

### 3. Calculer les contributions et la décision globale

$$
C_i=\frac{(O_i-20)^2}{20},\qquad
X^2=\sum_{i=1}^{6}C_i,\qquad
p=\Pr(\chi^2_5\geq X^2_{\mathrm{obs}}).
$$

| Tranche | Effectif A | Contribution A | Effectif B | Contribution B |
|---|---:|---:|---:|---:|
| 0 h – 4 h | 25 | 1,250 | 18 | 0,200 |
| 4 h – 8 h | 18 | 0,200 | 19 | 0,050 |
| 8 h – 12 h | 16 | 0,800 | 11 | 4,050 |
| 12 h – 16 h | 16 | 0,800 | 15 | 1,250 |
| 16 h – 20 h | 28 | 3,200 | 21 | 0,050 |
| 20 h – 24 h | 17 | 0,450 | 36 | 12,800 |
| **Total** | **120** | **6,700** | **120** | **18,400** |

- **Journal A.** $p\simeq0{,}244$. On ne rejette pas le modèle uniforme. Les 28 alertes de 16 h à 20 h contribuent pour $8^2/20=3{,}200$.
- **Journal B.** $p\simeq0{,}002$. On rejette le modèle uniforme. Le déficit de 8 h à 12 h contribue lui aussi, pour $(-9)^2/20=4{,}050$.

### 4. Signaler avec prudence

> **Journal A — Rien à signaler.** La répartition est compatible avec le manuel. Les données ne prouvent pas que les six probabilités soient exactement égales.
>
> **Journal B — Examiner en priorité la tranche de 20 h à 24 h.** On y observe 36 alertes au lieu des 20 attendues. Sa contribution de 12,800 sur 18,400 est la plus élevée. L’origine de cet écart reste à établir.

Le test porte sur l’ensemble de la répartition. Repérer ensuite la contribution la plus forte est une étape descriptive. Elle ne fournit ni un test distinct au seuil de 5 % sur la tranche choisie après observation, ni une preuve d’interférence.

## Reproduire les exemples

Dans le [moteur des dossiers](../engine/cases/index.js), `generate(id, 0.05)` reconstitue les données au seuil de 5 % des énoncés, et `solve(dossier, données, n)` produit les réponses validées par le jeu. Sans second argument, `generate` tire le seuil comme dans le jeu, 5 % ou 1 %. Les identifiants sont `scenario/1`, `bareme/740678/2`, `scenario/0/3` (A) et `scenario/10/3` (B). Pour le dossier 2, passer successivement 20, 30 et 40 comme valeur de `n`.

Les dossiers 1 et 3 sélectionnent certains tirages pour rendre le raisonnement lisible. Leurs exemples permettent de travailler la décision sur un cas particulier. On ne peut pas en déduire la fréquence des rejets en population. Le dossier 2 utilise un modèle normal de travail. Le simulateur arrondit les observations au centième et remplace chaque valeur négative par un nouveau tirage avant arrondi.
