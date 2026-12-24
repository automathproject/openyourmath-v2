# Jeu de probabilités — Scénario

**Document de travail enseignant · 22 décembre 2026 · Validé le 22 décembre 2026 (D16) · Contient les solutions**

Ce scénario combine les trois fils retenus par le concepteur : une opération continue (le convoi), une enquête (le capteur menteur) et des dossiers indépendants (la salle de veille). Les calculs sont dans le [contenu des missions](missions.md), les arbitrages dans le [journal](decisions.md).

## L’histoire en une page

Un convoi de ravitaillement doit rejoindre un poste isolé. Le joueur est officier de quart en salle de veille : les dossiers sont sur son bureau, dans un ordre conseillé, et chacun appelle une décision. Dans le même temps, les relevés du réseau se contredisent. Le sergent est sûr qu’un appareil a été saboté.

La vérité apparaît à la mission 8 : **aucun appareil ne ment**. On a calculé une moyenne là où l’espérance est infinie. L’outil était bon, l’hypothèse était fausse. C’est l’idée du jeu : avant d’appliquer un théorème, vérifier ce qu’il demande.

| Fil | Rôle | Ce que voit le joueur |
|---|---|---|
| Le convoi | Donne un enjeu à chaque décision | Une carte où le convoi avance d’une étape par mission finie dans l’ordre. Une étape mal jugée change de couleur et laisse une trace |
| Le capteur menteur | Relie les missions par une énigme | Un carnet où chaque mission dépose une pièce, avec sa fiche de cours |
| La salle de veille | Permet de jouer mission par mission | Un dossier par mission, avec un résumé autonome |

## Les personnages

- **La colonelle** confie les dossiers et commente les verdicts. Elle ne donne jamais la réponse.
- **Le sergent** est pressé. Il défend l’erreur typique de la mission, avec un argument qui paraît raisonnable.
- **L’adjudante** est prudente. Elle réclame une garantie de plus, parfois sans raison.
- **Le lieutenant** connaît ses théorèmes et les cite avec assurance, parfois sans vérifier leurs hypothèses. Il n’intervient que dans les désaccords.

Aucun des trois n’a toujours raison. À la mission 9, avec un capteur gaussien, la prudence coûte 26 points. À la mission 11, elle est gratuite. Suivre toujours la même voix ne doit donc jamais suffire.

## Les désaccords : qui a raison ?

À la fin de huit missions, le sergent, l’adjudante et le lieutenant défendent chacun un avis qui paraît vrai. Le joueur dit qui a raison, ou « aucun des trois ». Deux essais, 10 points, comptés à part de la mission. Chaque voix a raison deux fois, et deux fois personne n’a raison.

| Mission | Désaccord | Qui a raison | Idée travaillée |
|---|---|---|---|
| 1 | La balise silencieuse | Le lieutenant | Loi exponentielle sans mémoire |
| 2 | Arrêté au barrage | L’adjudante | Moyenne conditionnelle, voie fermée |
| 4 | La somme des coordonnées | Le sergent | Covariance nulle : suffisante pour ajouter les variances |
| 5 | La pluie sur les deux étapes | L’adjudante | Covariance positive : l’écart type augmente |
| 7 | Seize pour cent | Aucun | Une borne n’est ni le risque, ni un minimum |
| 8 | Retrouver l’émetteur | Le lieutenant | Médiane quand l’espérance est infinie |
| 9 | Dix mille attentes | Aucun | Le TCL parle des moyennes, pas des données |
| 11 | Du terrain au nuage | Le sergent | Monte Carlo : précision indépendante de la dimension |

Les textes complets sont dans [debats.js](../engine/debats.js), qui fait foi. Après modification, lancer `npm run exporter:qcm` pour régénérer les QCM de `exercices/qcm/`.

## Jouer mission par mission

1. En classe, l’enseignant ouvre une mission quand la notion a été vue en cours, et peut la refermer. En solo, tout est ouvert.
2. Chaque dossier commence par un **résumé de situation** de deux ou trois phrases. On peut donc le jouer sans avoir réussi, ni même joué, le précédent.
3. Un échec coûte des points et change le commentaire de la colonelle. Il ne bloque jamais le convoi.
4. Chaque résultat utile à une mission ultérieure est rappelé dans son énoncé.
5. La pièce de carnet est donnée après le verdict, juste ou faux. Le secret des missions 3 et 8 n’est pas révélé avant la mission 8.

## Prologue

> **La colonelle.** Le convoi part cette nuit. Vous n’aurez jamais la vérité, seulement des mesures. Dites-moi combien il en faut, et ce que vous supposez en les utilisant.
>
> **Le sergent.** Et un de nos appareils raconte n’importe quoi, mon colonel. Je parie sur un sabotage.
>
> **L’adjudante.** Tant que nous n’avons rien prouvé, on ne touche à rien.

## Les onze missions

### 1. Les balises — bloc exponentielle

- **Situation.** Des balises surveillent l’itinéraire. Chacune émet après une durée aléatoire.
- **Le sergent.** « Pour la dernière balise, on additionne les attentes. »
- **Décision.** Dire quand attendre la première alerte, quand toutes auront émis, puis de quelle balise vient un signal.
- **Pièce du carnet.** *J’ai multiplié des probabilités : avais-je le droit ?* (indépendance)

### 2. Le barrage — loi mixte

- **Situation.** Un point de contrôle barre la route. Quatre fois sur dix, la voie est libre.
- **Le sergent.** « Une attente, c’est une exponentielle. »
- **Décision.** Fixer la marge de temps qui suffit dans 95 % des cas.
- **Pièce du carnet.** *Cette loi n’a pas de densité, mais elle a une fonction de répartition.*

### 3. Le faisceau — changement de variable

- **Situation.** Un émetteur tournant, caché à 1 km de la route, envoie des éclairs dans des directions uniformes. Une colline arrête ceux qui partent vers l’ouest. Des capteurs relèvent leur point d’impact sur la route.
- **Le sergent.** « Angle uniforme, donc impacts uniformes. »
- **Décision.** Donner la loi des impacts, puis la longueur de route à surveiller pour voir neuf éclairs sur dix. Choisir enfin où le convoi fait halte : près, il risque d’être repéré ; loin, il perd du temps.
- **Pièce du carnet.** *Des impacts bien réels, mais une espérance infinie. À garder.*

### 4. La cible — couples

- **Situation.** Deux capteurs donnent chacun une coordonnée d’un véhicule inconnu, dans une zone carrée puis dans un demi-disque, au nord de la route.
- **Le sergent.** « Covariance nulle : les deux coordonnées n’ont rien à voir. »
- **Décision.** Dire si connaître une coordonnée renseigne sur l’autre.
- **Pièce du carnet.** *Décorrélé ne veut pas dire indépendant.*

### 5. L’heure de départ — somme

- **Situation.** Le trajet compte deux étapes. Il faut annoncer une heure d’arrivée.
- **Le sergent.** « On additionne les écarts types. »
- **L’adjudante.** « Prenons la marge bilatérale, elle est plus grande. »
- **Décision.** Fixer la durée à annoncer pour un risque de retard de 5 %.
- **Pièce du carnet.** *Les variances s’ajoutent si les étapes sont indépendantes ; la fonction caractéristique donne toute la loi.*

### 6. Le simulateur — simulation de lois

- **Situation.** Avant de partir, l’équipe veut rejouer la nuit sur ordinateur, à partir d’un simple générateur uniforme.
- **Le sergent.** « Pour un point au hasard dans le demi-disque, je tire l’angle et le rayon uniformément. »
- **Décision.** Choisir la bonne formule de tirage pour chaque élément du trajet.
- **Pièce du carnet.** *Mon simulateur ne vaut que ce que vaut sa loi.*

### 7. Le pont — Tchebychev et bosses glissantes

- **Situation.** Un télémètre mesure la distance d’un pont. Un écho parasite glisse sur l’écran, de plus en plus fin.
- **Le sergent.** « L’écho devient rare, il va finir par disparaître. »
- **Décision.** Fixer le nombre de mesures, puis dire si l’écho disparaît pour de bon.
- **Pièce du carnet.** *Rare à chaque instant ne veut pas dire fini.*

### 8. Le capteur menteur — loi des grands nombres

- **Situation.** On fait la moyenne des impacts de la mission 3 pour poster une patrouille. Plus on mesure, plus la position annoncée s’éloigne.
- **Le sergent.** « Appareil saboté. Je le débranche. »
- **L’adjudante.** « Multiplions les mesures par cent, la moyenne se calmera. »
- **Décision.** Débrancher l’appareil, continuer les mesures, ou renoncer à la moyenne.
- **Révélation.** Tous deux se trompent. L’appareil fonctionne et cent fois plus de mesures aggraveraient la dérive : l’espérance des impacts est infinie, et leur moyenne tend vers l’infini.
- **La colonelle.** « Pas de saboteur, donc. Seulement un théorème qu’on n’a pas lu jusqu’au bout. L’affaire est close. »

L’affaire doit être close ici : si le soupçon durait, il soufflerait la réponse de la mission 9.

### 9. L’appareil de remplacement — Tchebychev ou TCL

- **Situation.** Un nouveau télémètre arrive, à essayer sur une cible connue. Chaque essai coûte un point.
- **Le sergent.** « Soixante-quatre mesures, et on avance. »
- **L’adjudante.** « Trois cent vingt, et on est couverts. »
- **Décision.** Décider combien d’essais prendre (D64), puis choisir l’outil.
- **Pièce du carnet.** *Le TCL est vrai à la limite. À 64 mesures, cela dépend du capteur.*

Les deux voix sont volontairement équilibrées, car la bonne réponse dépend du capteur tiré pour ce joueur.

### 10. L’état du matériel — approximations

- **Situation.** Avant la dernière étape, il faut prévoir les pannes de balises et les caisses endommagées.
- **Le sergent.** « Beaucoup d’essais, donc loi normale. »
- **Décision.** Choisir l’approximation adaptée à chaque comptage, puis le nombre de caisses de rechange.
- **Pièce du carnet.** *Une approximation a un domaine d’emploi.*

### 11. Le croissant — Monte Carlo

- **Situation.** Le terrain d’arrivée comporte une zone dangereuse en croissant, dont personne ne sait calculer l’aire. On la simule.
- **Le sergent.** « Cinq cents tirages, ça suffit. »
- **L’adjudante.** « Prenons Tchebychev, ici un tirage ne coûte rien. » Cette fois, elle a raison.
- **Décision.** Fixer le nombre de tirages sans connaître $p$.
- **Pièce du carnet.** *Le prix d’une mesure change le bon outil.*

### Épilogue

Le convoi arrive. La colonelle relit le carnet : chaque pièce est une hypothèse que le joueur a vérifiée ou oubliée.

> **La colonelle.** Vous m’avez donné des nombres. Ce sont vos hypothèses qui ont fait passer le convoi.

**La nuit finale.** Le jeu rejoue mille nuits avec les premières décisions du joueur, avant toute correction, et compte les nuits sans incident.

| Mission | Décision rejouée | Incident | Risque avec la bonne décision |
|---|---|---|---:|
| 2 | Marge au barrage | Retard au barrage | 5 % |
| 3 | Longueur de route surveillée | Éclair hors de vue | 10 % |
| 4 | Zone de recherche | Véhicule manqué | 0 |
| 5 | Durée annoncée | Arrivée en retard | 5 % |
| 7 | Nombre de mesures | Distance du pont fausse | environ 0 |
| 9 | 320 ou 64 mesures | Itinéraire faussé | au plus 0,1 % avec 320 |
| 10 | Caisses de rechange | Caisses manquantes | 4,3 % |

Avec toutes les bonnes décisions, environ 777 nuits sur 1 000 se passent sans incident : de petits risques s’accumulent. Une décision trop prudente est ramenée à la bonne valeur, sinon annoncer des marges énormes suffirait à tout réussir. Les incidents sont supposés indépendants, et le jeu le dit. Aucun point n’est en jeu.
