# L’Enquête de la base · Feuille d’exercices

**Nom et prénom** ____________________________________  **Date** ______________

La colonelle vous demande trois avis motivés. Pour chaque dossier, indiquez la méthode retenue, expliquez pourquoi elle convient et terminez par un court message à la colonelle. Un résultat numérique seul ne suffit pas.

Travaillez au **seuil de 5 %**. Conservez toute la précision des calculs intermédiaires. Donnez les résultats finaux à **trois décimales**, sauf les effectifs observés et les degrés de liberté, qui sont entiers. Vous pouvez utiliser un tableur ou une calculatrice statistique. Les données de cette feuille sont communes à toute la classe.

<a id="dossier-1"></a>

## Dossier 1 · Les pertes de matériel

« On me signale 25 pertes dans la deuxième compagnie, contre seulement 3 et 5 dans les deux autres. Puis-je mettre la deuxième compagnie en cause ? »

Les deux registres décrivent les **mêmes 400 pièces** confiées pendant des exercices de nuit. Chaque pièce apparaît une fois dans chacun des registres. Pour les calculs, on modélise les observations individuelles comme indépendantes.

| Compagnie | Pièces perdues | Pièces retrouvées à l’inventaire |
|---|---:|---:|
| 1 | 3 | 96 |
| 2 | 25 | 169 |
| 3 | 5 | 102 |

| Créneau de garde | Pièces perdues | Pièces retrouvées à l’inventaire |
|---|---:|---:|
| 22 h – 0 h | 1 | 99 |
| 0 h – 2 h | 0 | 100 |
| 2 h – 4 h | 31 | 69 |
| 4 h – 6 h | 1 | 99 |

Une note du poste de garde précise qu’entre minuit et 4 h, plus de la moitié des gardes sont attribuées à la deuxième compagnie.

1. Calculez le taux de perte global, puis les taux par compagnie et par créneau. Pourquoi les trois nombres cités par la colonelle suffisent-ils mal à comparer les compagnies ?
2. Pour **chaque registre**, formulez une hypothèse nulle et une hypothèse alternative. Quelle méthode permet d’étudier le lien entre le classement des pièces et leur disparition ?
3. Construisez les deux tableaux d’effectifs attendus sous les hypothèses nulles. Vérifiez les conditions d’application de votre méthode. Pour chaque registre, donnez la statistique, les degrés de liberté, la valeur critique et la décision. **Aucune p-valeur n’est demandée.**
4. Quel renseignement du poste de garde change votre lecture du premier tableau ? Quelle comparaison supplémentaire demanderiez-vous ? Dites à la colonelle si vous retenez l’accusation et justifiez votre réponse.

<a id="dossier-2"></a>

## Dossier 2 · Dumont Armement

À 100 m, le contrat impose un écart moyen au centre de la cible **inférieur ou égal à 12 cm**. La colonelle peut refuser le lot si les mesures apportent suffisamment de preuves d’un dépassement. On modélise les écarts par des observations indépendantes de même loi normale, de moyenne $\mu$ et d’écart-type $\sigma$ inconnus.

Les vingt premières mesures, en centimètres, sont disponibles gratuitement.

| Tirs | Écarts au centre en cm, dans l’ordre du relevé |
|---|---|
| 1 à 10 | 13,27 · 11,40 · 14,09 · 13,43 · 11,11 · 13,14 · 9,17 · 15,29 · 10,75 · 11,86 |
| 11 à 20 | 16,23 · 8,06 · 11,31 · 10,74 · 11,74 · 15,13 · 14,80 · 12,46 · 15,14 · 14,51 |

1. Quel paramètre le contrat vise-t-il ? Proposez un estimateur de ce paramètre. Calculez son estimation et l’écart-type corrigé des vingt mesures. Pourquoi utilise-t-on le diviseur $n-1$ pour estimer la variance ?
2. À partir de ces **vingt premières mesures uniquement**, construisez un intervalle de confiance bilatéral à 95 % pour la moyenne. Que signifie le niveau de confiance de 95 % ?
3. Formulez les hypothèses qui traduisent la clause de refus. Indiquez de quel côté une valeur extrême de la statistique conduirait à refuser le lot. Vous disposez de 8 points de réserve. Chaque bloc de dix mesures supplémentaires coûte 4 points. **Inscrivez votre taille finale avant de consulter les compléments et de calculer la p-valeur.**

   Taille retenue $n$ (20, 30 ou 40) __________  Réserve restante __________

4. Sur l’ensemble des $n$ mesures retenues, calculez la statistique, ses degrés de liberté et la p-valeur. Recommandez-vous d’accepter ou de refuser le lot ? Expliquez pourquoi l’intervalle de la question 2 ne règle pas à lui seul cette question.
5. Quel risque prend-on en refusant un lot conforme ? Et en acceptant un lot dont la moyenne dépasse 12 cm ? À seuil fixé, que gagne-t-on généralement en augmentant la taille de l’échantillon ?

**Après le verdict, en classe.** Comparez les résultats obtenus pour les trois tailles. Une p-valeur peut-elle augmenter alors que l’on dispose de plus de mesures ? Proposez une explication à partir des moyennes observées.

<a id="dossier-3"></a>

## Dossier 3 · Les alertes radar

Le manuel prévoit qu’une alerte a la même probabilité de survenir dans chacune des six tranches de quatre heures. L’analyste signale un pic et souhaite lancer une inspection. Le radar a fonctionné sans interruption.

Vous disposez de deux journaux de journées différentes. **Traitez-les séparément.** Chacun contient 120 alertes. On suppose que les horaires des alertes d’une même journée sont indépendants et suivent la même loi.

| Tranche | Journal A | Journal B |
|---|---:|---:|
| 0 h – 4 h | 25 | 18 |
| 4 h – 8 h | 18 | 19 |
| 8 h – 12 h | 16 | 11 |
| 12 h – 16 h | 16 | 15 |
| 16 h – 20 h | 28 | 21 |
| 20 h – 24 h | 17 | 36 |

1. Quelle est la variable observée pour chaque alerte ? Traduisez le modèle du manuel en probabilités et formulez les deux hypothèses à examiner.
2. Choisissez une méthode et justifiez-la. Déterminez les effectifs attendus, vérifiez les conditions d’application et expliquez le nombre de degrés de liberté.
3. Pour chaque journal, calculez la contribution de chaque tranche, la statistique globale et la p-valeur. Donnez votre décision au seuil de 5 %.
4. Si les données justifient un signalement, indiquez la tranche à examiner en priorité et expliquez votre choix. Sinon, dites ce qu’on peut conclure sur le modèle du manuel. Que prouvent les données au sujet d’une éventuelle interférence ?

---

## Annexe détachable · Mesures complémentaires du dossier 2

**Bloc 1 — Pour un choix de 30 ou 40 mesures.** Ajoutez ces valeurs à celles des tirs 1 à 20.

| Tirs | Écarts au centre en cm |
|---|---|
| 21 à 30 | 11,04 · 11,20 · 14,06 · 12,11 · 13,91 · 7,47 · 11,34 · 14,54 · 14,08 · 10,04 |

**Bloc 2 — Pour un choix de 40 mesures.** Conservez aussi les trente premières observations.

| Tirs | Écarts au centre en cm |
|---|---|
| 31 à 40 | 13,67 · 11,36 · 14,64 · 13,52 · 14,93 · 17,22 · 16,88 · 13,30 · 11,29 · 15,52 |
