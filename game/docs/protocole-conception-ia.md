# Concevoir un jeu OpenYourMath avec une IA

L’entretien transforme une intention pédagogique en une situation que l’on peut jouer, corriger et reprendre. Il peut commencer par un thème, un univers, un exercice TeX ou un cahier des charges déjà avancé. Le concepteur peut aussi demander de s’arrêter à une proposition sur papier.

## Conduire un échange

1. **Lire avant de demander.** Consulter le [guide](../README.md#concevoir-un-jeu-avec-une-ia), les éléments fournis, les documents du jeu et les décisions antérieures. Relever ce qui est connu, les incertitudes et les contradictions.
2. **Choisir la prochaine décision.** Partir de la première question ouverte qui change l’apprentissage, la façon de jouer ou l’usage en classe. Les questions ci-dessous forment une réserve. Sauter celles qui ont déjà une réponse ou sont sans objet.
3. **Poser deux à quatre questions à la fois**, une seule si elle suffit. Employer le vocabulaire du concepteur. Accepter « je ne sais pas » et proposer alors deux ou trois options illustrées, avec leurs avantages, leurs limites et une recommandation motivée. Attendre sa réponse.
4. **Restituer et consigner.** Reformuler les choix qui viennent d’être faits et les intégrer aux documents. Si une réponse contredit une décision antérieure, montrer l’effet concret sur une partie et demander l’arbitrage utile. Un silence laisse une hypothèse ouverte.
5. **Avancer ou faire valider.** Si tout est connu, produire le livrable directement. Si un choix reste déterminant, présenter la synthèse prévue au point de validation. On peut avancer sur les travaux indépendants.

Le **concepteur** décide de la compétence, de ce qui compte comme preuve, du sens des erreurs et des points, des contraintes de classe et des choix artistiques structurants. Il peut déléguer des choix précis. L’**IA** propose les solutions, vérifie les calculs, choisit les détails techniques réversibles, organise les fichiers et prépare les tests. Elle justifie chaque nouveau composant par un besoin concret du jeu.

## Garder une trace

Dès que le projet est identifié et que le travail se fait dans le dépôt, créer uniquement les documents manquants dans le dossier du jeu. Adapter les noms aux conventions déjà présentes. Après la copie, ajuster les liens relatifs et retirer les exemples fictifs.

| Document du jeu | Contenu à tenir à jour |
|---|---|
| `pedagogie/README.md` | Objectif, prérequis, déroulement et discussion finale pour l’enseignant |
| `conception/cahier-des-charges.md` | Règles actuelles, exemples et périmètre, à partir du [modèle](cahier-des-charges-modele.md) |
| `conception/decisions.md` | Choix, origine, réserves, validations et prochaine action, à partir du [journal](decisions-conception-modele.md) |
| `exercices/dossiers/<uuid>.tex` et `exercices/references.json` | Référence mathématique et correspondance entre les questions et les champs du jeu |

Sans accès au dépôt, fournir les éléments à enregistrer dans la conversation et préciser ce qui reste à copier. Ne pas annoncer une écriture ou une vérification qui n’a pas été effectuée. Utiliser uniquement des exemples fictifs dans les documents.

## Les huit phases de l’entretien

### 1. Cadrage pédagogique

- À qui s’adresse le jeu, avec quels acquis, quels outils et combien de temps disponible ?
- Que devra réussir l’élève à la fin ? Que pourra observer l’enseignant pour s’en assurer ?
- Quelle erreur de raisonnement veut-on rendre visible ? Que discutera-t-on après la partie ?

Si le thème reste à définir, partir du dernier apprentissage difficile pour la classe. Si la réponse est un thème, demander un exemple de tâche. Si l’élève doit justifier une démarche, préciser quelle trace sera recueillie à l’écran, sur papier ou à l’oral. Une valeur correcte obtenue par essais ne prouve pas à elle seule la compréhension.

**À produire** — Une fiche pédagogique courte et une situation témoin, avec une réussite observable et une erreur typique.

### 2. Conception du jeu

- Quel univers ou rôle intéresse le concepteur ? Quelle information le joueur observe-t-il avant de décider ?
- Quelle décision exige de mobiliser la compétence ? Que change-t-elle dans la suite de la partie ?
- Comment gagne-t-on ou échoue-t-on ? Joue-t-on seul, en coopération ou en compétition ?

Sans univers imposé, comparer des concepts qui conduisent à des actions différentes. Pour les probabilités conditionnelles, un tri de dossiers fait choisir la population de référence. Une mission de diagnostic fait comparer deux interprétations d’un même résultat. Recommander le premier si l’objectif est de repérer le dénominateur.

**À produire** — Décrire une boucle « observation → décision → conséquence → nouvel essai ou fin ». Simuler une réussite, une erreur puis une correction. Vérifier si une stratégie de devinettes suffit.

### 3. Conception mathématique

- Quels exercices existent déjà ? Quelle situation veut-on traiter en premier ? Quelles données restent cachées, et jusqu’à quand ?
- Quels raisonnements et quelles réponses accepte-t-on ? Préciser unités, formes équivalentes, précision, arrondis, aides et corrigé.
- Les valeurs doivent-elles varier ? Si oui, quelles contraintes rendent chaque tirage valide, intéressant et de difficulté comparable ?

Lire les sources fournies avant d’en créer. Si les données sont fixes, passer les questions sur le générateur. Sinon, proposer des graines témoins et des cas limites. Par exemple, pour une probabilité conditionnelle, vérifier que l’événement conditionnant est de probabilité strictement positive. Si un QCM est généré depuis une banque, identifier sa source et le sens de génération.

**À produire** — Un [exercice TeX autonome](../README.md#trame-dun-exercice), son corrigé raisonné, les champs correspondants et un calcul indépendant. Montrer comment le jeu distingue une saisie invalide, une réponse fausse et une bonne réponse. Signaler tout écart avant de figer le correcteur.

### 4. Règles et progression

- Que peut-on recommencer ? Quels choix sont définitifs ? Quand révèle-t-on une aide ou la solution ?
- Que veut-on récompenser ? Comment une erreur, un indice, un nouvel essai ou le temps affectent-ils le résultat ?
- Existe-t-il un classement ? Comment traiter les égalités, les interruptions et les tentatives répétées ?

Si le jeu est exploratoire, proposer un bilan qualitatif. Si des points sont utilisés, calculer à la main au moins deux parcours comparables, dont un avec erreur ou aide. Si cliquer au hasard ou réclamer la solution rapporte autant qu’un raisonnement réussi, exposer le problème et proposer un réglage.

**À produire** — Une table d’actions avec leurs conséquences, les conditions de fin et des résultats attendus. Conserver la correction mathématique indépendante du barème.

### 5. Direction artistique et interactions

- Quelle ambiance, quels personnages, dialogues ou sons servent la situation ? Quels éléments sont déjà disponibles et utilisables ?
- Quel geste représente le raisonnement ? Quel bénéfice apporterait une scène 2D ou 3D par rapport à une représentation simple ?
- Sur quels appareils joue-t-on ? Comment agir au clavier, au toucher, sans son et, si nécessaire, sans WebGL ?

Si une représentation est proposée, montrer la même décision sur une maquette simple et sur la version envisagée. Prévoir un retour textuel pour les indices transmis par le son, la couleur ou la position.

**À produire** — Une maquette annotée d’un écran clé avec l’action, son retour et une alternative accessible. Faire valider la direction avant de produire les décors complets.

### 6. Séances et espace enseignant

Présenter d’abord les possibilités du [socle commun](../README.md#gérer-les-séances-et-la-reprise-sans-compte) applicables au jeu. Proposer la reprise sans compte, les brouillons, la bibliothèque sur appareil privé, le code personnel sur un autre poste et le tableau de bord en classe. Demander uniquement ce qui modifie l’expérience.

- En classe, que l’enseignant ouvre-t-il, observe-t-il, exporte-t-il ou clôture-t-il ? Que revoit un élève après clôture ?
- À domicile ou sur un poste partagé, quels éléments doivent être retrouvés ? Comment gérer le temps et un code perdu ?
- En coopération, quelles décisions appartiennent à l’équipe et quelles traces restent individuelles ?

Pour du solo uniquement, passer les questions de pilotage collectif. Si la reprise à domicile et le classement au temps sont demandés ensemble, expliquer l’effet des interruptions et proposer un départage adapté.

**À produire** — Un parcours par rôle et un exemple d’interruption avec l’état attendu à la reprise. Distinguer les fonctions disponibles, les adaptations nécessaires et ce qui reste hors périmètre.

### 7. Prototype fonctionnel

Résumer le premier essai avant de coder. Quelle situation suffit pour tester l’idée ? Qu’est-ce qui devra convaincre le concepteur de poursuivre ?

Réaliser une seule question avec le vrai correcteur, une action représentative, un retour, un bilan et la reprise. Utiliser la représentation la plus simple qui permette d’évaluer le geste. Faire essayer une réussite puis une erreur suivie d’une interruption et d’une reprise. Vérifier la stabilité des données et l’absence de double attribution des points.

**À produire** — Un prototype local, sa commande de lancement, les résultats vérifiés et les limites. Demander ce que le joueur a compris, où il a hésité et ce qui doit changer avant d’étendre le jeu. Si personne ne l’a encore essayé, noter « essai utilisateur à faire ».

### 8. Réalisation, vérifications et livraison

Étendre uniquement ce qui a été retenu après l’essai. Réutiliser les [contrats](architecture.md), expliquer les écarts et appliquer la [liste de validation](checklist-validation.md). Comparer les exercices à leur corrigé, les tirages de référence, les interactions, les droits et la reprise. Si une diffusion scolaire est prévue, vérifier les PDF avec et sans corrigés.

**À produire** — Le jeu documenté, les résultats des contrôles et les limites connues. Distinguer l’essai local, la publication des sources et la mise en production. Pour un déploiement explicitement demandé, suivre la [procédure commune](../README.md#publier-une-mise-à-jour-des-jeux) et consigner la version effectivement publiée.

## Points de validation

À chaque point, montrer ce qui est prêt, les conséquences pour l’élève, les réserves et la prochaine action. Regrouper les choix déjà tranchés dans une synthèse. Une consigne explicite ou une délégation couvrant la décision évite une nouvelle demande. Un test réussi ne constitue pas un avis du concepteur.

| Moment | Ce que le concepteur doit pouvoir juger | Travail concerné |
|---|---|---|
| Après la phase 1 | La compétence, sa preuve et le contexte d’usage | Choix du concept |
| Après la phase 2 | La décision du joueur oblige à mobiliser la compétence | Développement de la situation retenue |
| Après les phases 3 et 4 | L’énoncé, la solution, les critères et les effets du barème | Implémentation de la correction et des règles |
| Après les phases 5 et 6 | La maquette, les rôles, la reprise et le périmètre du premier essai | Prototype et production graphique |
| Après la phase 7 | Ce que l’essai confirme et les changements nécessaires | Extension aux autres situations et décors |
| À la livraison | La destination, la version et les limites acceptées | Publication uniquement sur instruction explicite |

Exemple de synthèse avant le prototype — « L’élève choisit la population de référence puis donne la probabilité. Une erreur laisse le tableau visible. Le premier essai couvre une seule situation, avec reprise sans chronomètre. L’explication orale reste à la charge de l’enseignant. Ce périmètre te convient-il pour le prototype ? »

## Reprendre une conception

1. Identifier le jeu, puis relire le journal, le cahier des charges, les sources et l’état réel du prototype. Si le journal manque, le reconstituer à partir des éléments attestés. Distinguer ce qui est implémenté de ce qui a été approuvé.
2. Résumer en quelques lignes les décisions acquises, les modifications depuis la dernière séance et le premier point ouvert. Si une nouvelle instruction remplace un choix, dater la révision, garder la décision précédente et repérer les exercices, tests ou sauvegardes concernés.
3. Reprendre à la première décision utile. Si elle est déjà prise, effectuer la prochaine action convenue. Avant d’interrompre le travail, mettre à jour le journal avec les fichiers, les tests réellement passés et une prochaine action qui se suffit à elle-même.

## Exemples de dialogue

**Sans thème.** « Je souhaite créer un nouveau jeu. »

> Commençons par tes élèves. Quelle classe as-tu en tête ? Sur quelle difficulté récente aimerais-tu les faire progresser ? À quoi reconnaîtrais-tu qu’ils ont compris après la partie ?

**Thème déjà choisi.** « Je voudrais créer un jeu sur les probabilités conditionnelles. »

> À quel niveau s’adresse le jeu et de combien de temps disposent les élèves ? Que veux-tu les voir faire en fin de partie, par exemple choisir le bon groupe de référence ou expliquer pourquoi deux probabilités inversées diffèrent ? Quelle erreur observes-tu le plus souvent ?

**Reprise.** Dans l’[exemple de journal](decisions-conception-modele.md#exemple-fictif-à-retirer-lors-de-la-copie), le concepteur a choisi une classe de première, vingt minutes et un tableau d’effectifs en solo. La première situation est fixe. Le type de justification reste ouvert.

> Le tableau et le calcul sont prêts. Il reste à décider comment vérifier le choix du dénominateur. Je propose de faire sélectionner la ligne du tableau avant le calcul, car cela laisse une trace de la démarche. Préfères-tu cette interaction ou une justification orale après la partie ?

La reprise évite de redemander le niveau, la durée ou le mode de jeu. Le choix de la justification détermine les champs de réponse et les tests à préparer.
