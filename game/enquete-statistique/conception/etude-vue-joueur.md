# Étude de la vue du joueur

21 décembre 2026, version `7cc5f2c9` (après la décision D18). Relevé fait à 1366 × 768 sur une partie solo, dossiers ouverts, puis comparé aux conventions des jeux d’enquête et d’aventure (journal ou carnet, inventaire, menu pause, suivi d’objectif, raccourcis clavier).

Constat de départ, signalé par le concepteur : l’accès aux notes et aux fiches reste compliqué.

**Suite donnée.** V1 à V4 appliquées le 21 décembre 2026 avec les choix recommandés (carnet par dossier, raccourcis C, P, M, F, en-tête du site inchangé) : décision D19 du [journal de conception](decisions.md). V5 à V8 restent à décider.

## 1. État actuel

### Commandes visibles par écran

| Écran | Commandes | Zones |
|---|---|---|
| Patrouille (3D) | 21 | en-tête 5, barre 2, scène 14 (dont 6 flèches tactiles) |
| Dossier, onglet Terrain | 19 | en-tête 5, barre 4, scène 9, sous la scène 1 |
| Dossier, onglet Analyse | 13 | en-tête 5, barre 4, page 4 |
| Carnet, Lexique (fenêtres) | 1 à 2 | la fenêtre masque tout le reste |

Les commandes sont réparties en quatre bandes qui n’ont pas le même rôle d’un écran à l’autre : l’en-tête du site, la barre du dossier, la scène, le dessous de la scène.

### Où se trouvent les notes, les relevés et la fiche

| Contenu | Points d’entrée | Remarques |
|---|---|---|
| **Carnet** (témoignages et objets) | un bouton « Carnet n/N » dans la scène | Un carnet **par lieu** : la cour (0/8) et le bureau (0/7) ont chacun le leur. Absent de la patrouille et de l’onglet Analyse. S’ouvre en fenêtre qui masque la scène et la fiche. |
| **Relevés** (tableaux, mesures) | 5 : « Porte-documents » (scène), « Consulter » (sous la remise d’un relevé), « Tous les documents » (sous la scène), onglet « Analyse », « Tout ouvrir sans explorer » (dans le porte-documents) | Trois noms pour la même chose : porte-documents, documents de l’enquête, tous les documents. Après le verdict, les relevés ne sont plus que dans le porte-documents. |
| **Fiche de verdict** | 2 : onglet « Analyse », bouton « Fiche de verdict » (scène) | Les deux noms diffèrent. En plein écran, « Fiche de verdict » quitte le plein écran. |
| **Mission** | bouton « Mission » (barre) | Fenêtre. Pas de suivi d’objectif dans les dossiers, alors que la patrouille en a un (« Trouvez le sergent près du drapeau »). |
| **Lexique** | en-tête, et un lien dans la fiche | Fenêtre qui masque la fiche pendant qu’on la remplit. |
| **Règles du jeu** | barre de la base, en-tête de l’accueil | Introuvables depuis un dossier. |
| **Son, 2D/3D, plein écran** | scène | Absents de l’onglet Analyse. |
| **Ma partie** (code de reprise) | icône de cadenas seule, dans la barre | Libellé visible seulement au survol. |
| **Retour à la base** | 2 : « Base » dans l’en-tête et dans la scène | Le titre du jeu, dans l’en-tête, mène à l’accueil : un troisième retour. |

### Clavier

Seuls existent ZQSD ou les flèches et E dans la patrouille, et Échap. Échap a cinq rôles selon le contexte : fermer la réplique, fermer le porte-documents, fermer le menu des lieux, fermer une fenêtre, quitter le plein écran. Aucune touche n’ouvre le carnet, les relevés ou la fiche, et aucune aide ne rappelle les touches hors de la patrouille.

### Parcours mesurés

| Tâche | Actions aujourd’hui | Problème |
|---|---|---|
| Relire un témoignage en remplissant la fiche | 4 : Terrain, Carnet, Retour au décor, Analyse | La fiche disparaît pendant la lecture. Si le témoignage vient du bureau, il faut en plus l’onglet Bureau et son propre carnet (6). |
| Relire un indice pendant la patrouille | impossible | Il faut entrer dans un dossier. |
| Comparer un relevé et un témoignage | impossible côte à côte | Le carnet est une fenêtre, les relevés sont dans l’autre onglet. |
| Chercher un mot du lexique en remplissant la fiche | 2, et la fiche est masquée | |
| Retrouver les règles depuis un dossier | 2 : Base, Règles du jeu | On quitte le dossier. |
| Savoir où l’on en est dans un dossier | à reconstituer : compteur du carnet, compteur du porte-documents, badge « Méthode identifiée » | Pas de suivi d’objectif. |

## 2. Ce que font les jeux du genre

Les jeux d’enquête et d’aventure suivent quelques conventions que les joueurs connaissent :

1. **Un seul journal, accessible partout** par une touche et un bouton fixe. Il regroupe, en onglets, l’objectif, les indices (classés par lieu ou par personne), les documents et souvent un glossaire. On l’ouvre sans perdre sa place, et on le referme avec la même touche.
2. **Un inventaire unique** pour les pièces obtenues, sous un seul nom.
3. **Une barre d’accès rapide fixe**, toujours au même endroit, avec la touche de chaque outil affichée à côté.
4. **Un menu pause** (Échap) qui contient tout ce qui n’est pas du jeu : reprendre, règles, options (son, affichage, plein écran), sauvegarde, quitter. Le site disparaît derrière le jeu.
5. **Un suivi d’objectif** discret, en haut de l’écran, qui dit l’étape en cours, et ouvre la mission au clic.
6. **Des notifications** quand le joueur obtient quelque chose (« Nouvel indice · Carnet [J] ») et une pastille sur l’outil tant qu’il n’a pas consulté la nouveauté.
7. **Des panneaux latéraux** plutôt que des fenêtres modales pour la consultation, afin de garder la tâche en cours visible.

Le jeu suit déjà certaines de ces conventions : l’invite d’interaction (E), le bandeau de dialogue, le suivi d’objectif de la patrouille, le menu « Lieux », la remise d’un relevé annoncée dans le bandeau, la version 2D au clavier. Les écarts portent sur les points 1, 3, 4, 5, 6 et 7.

## 3. Écarts et propositions

Les propositions sont classées par effet sur la difficulté signalée. Aucune ne change les données, le scénario ou le barème.

### Prioritaires

**V1. Un carnet d’enquête par dossier, ouvert partout, sans fenêtre.**
- Un seul carnet par dossier, qui regroupe les indices du lieu du dossier et ceux du bureau, classés par lieu, du plus récent au plus ancien. Un onglet « Tous les dossiers » dans la patrouille.
- Il s’ouvre en **panneau latéral** à droite, dans la scène comme dans l’onglet Analyse, où il remplace temporairement la colonne des documents : on relit un témoignage sans quitter la fiche.
- Touche **C** (carnet) pour ouvrir et fermer. Pastille « nouveau » sur les entrées non lues.
- Parcours « relire un témoignage en remplissant la fiche » : de 4 actions à 1, fiche visible.

**V2. Un seul nom et un seul panneau pour les relevés : le porte-documents.**
- « Porte-documents » partout : le bouton de la scène, la colonne de gauche de l’onglet Analyse (titre « Porte-documents » au lieu de « Documents de l’enquête »), et la même liste de relevés.
- Supprimer « Tous les documents » sous la scène : « Tout ouvrir sans explorer » reste dans le porte-documents, comme seule porte de secours.
- Après le verdict, le porte-documents reste consultable dans l’onglet Analyse (troisième colonne repliable ou bouton du rapport), au lieu de renvoyer au décor.
- Touche **P** (porte-documents). D est déjà le pas à droite de ZQSD dans la patrouille.

**V3. Une barre d’outils fixe, identique sur tous les écrans de jeu.**
- Au même endroit dans la patrouille, le Terrain et l’Analyse (proposé : en haut à droite de la zone de jeu, comme aujourd’hui le porte-documents) : **Mission · Carnet · Porte-documents · Fiche · Menu**, chacun avec sa touche affichée sur ordinateur (M, C, P, F, Échap).
- « Fiche » bascule entre Terrain et Analyse (et remplace le bouton « Fiche de verdict » du bas de la scène). Le nom de l’onglet devient « Fiche » pour ne plus avoir deux noms.
- Pastille sur Carnet et Porte-documents quand une nouveauté n’a pas été consultée.

**V4. Un suivi d’objectif dans chaque dossier.**
- En haut à gauche de la scène, comme dans la patrouille, une ligne qui dit l’étape en cours, d’après l’état déjà connu du jeu : « Interrogez les témoins · 3/8 », puis « Relevés obtenus · 2/2 · Identifiez la méthode dans la fiche », puis « Rendez votre verdict ».
- Un clic ouvre la mission.

### Secondaires

**V5. Un menu de jeu (Échap ou bouton ≡).**
- Reprendre, Règles du jeu, Lexique, Options (son, 2D/3D, plein écran), Ma partie (code de reprise), Classement, Retour à la base, Quitter vers le catalogue.
- Pendant le jeu, l’en-tête du site se réduit à « Jeux » et au titre : « Base », « Lexique » et « Classement » passent dans la barre d’outils ou le menu. Un seul « Retour à la base ».
- Règle d’Échap unique : ferme le panneau ouvert le plus récent ; si rien n’est ouvert, ouvre le menu. En plein écran, le navigateur garde Échap pour en sortir : le bouton ≡ reste le moyen d’ouvrir le menu.

**V6. Notifications d’obtention.**
- Un message bref quand un indice entre au carnet ou un relevé au porte-documents, avec la touche : « Nouvel indice · Carnet (C) ». Le bandeau de dialogue garde la remise du relevé.

**V7. Lexique en panneau latéral**, comme le carnet, et ouvert sur le mot cliqué depuis la fiche, pour ne plus masquer la fiche.

**V8. Téléphone et tablette.** La barre d’outils devient une barre fixe en bas de l’écran (Mission, Carnet, Documents, Fiche, Menu), comme les applications mobiles ; les panneaux latéraux s’ouvrent en plein écran avec un bouton Retour.

### Maquette (ordinateur, onglet Fiche, carnet ouvert)

```
┌───────────────────────────────────────────────────────────────────────┐
│ ‹ Jeux │ L’Enquête de la base                                         │
├───────────────────────────────────────────────────────────────────────┤
│ DOSSIER 01 · Les pertes de matériel     [Terrain│Fiche]  Sous-lt 0 pts │
│ ▸ Relevés 2/2 · Identifiez la méthode   [Mission M][Carnet C•][Docs P][≡]│
├─────────────────────────────┬─────────────────────────────────────────┤
│ Carnet d’enquête        ✕   │ Fiche de verdict                        │
│ Cour de la base             │ Méthode  [______________] [Vérifier]    │
│  • Sergent  « J’ai compté…» │ T1  χ² [____] ddl [__] p [____]         │
│  • Caporal  « On relève…  » │ T2  χ² [____] ddl [__] p [____]         │
│ Bureau de la colonelle      │ Facteur explicatif [Choisir…      ▾]    │
│  • Colonelle « Trois…     » │                                         │
│  • Téléphone « Le seuil α…» │            [Rendre mon verdict]         │
└─────────────────────────────┴─────────────────────────────────────────┘
```

## 4. Effet attendu

| Tâche | Aujourd’hui | Après V1 à V4 |
|---|---|---|
| Relire un témoignage en remplissant la fiche | 4 actions (6 pour un indice du bureau), fiche masquée | 1 (C), fiche visible |
| Relire un indice pendant la patrouille | impossible | 1 (C) |
| Comparer un relevé et un témoignage | impossible côte à côte | côte à côte (fiche et carnet) |
| Ouvrir un relevé | 1, sous 3 noms | 1 (P), un seul nom |
| Savoir où l’on en est | 3 compteurs à recouper | 1 ligne d’objectif |
| Retrouver les règles depuis un dossier | 2, en quittant le dossier | 2 (Échap, Règles), sans quitter |

## 5. Points à trancher

- **Q-V1.** Carnet par dossier (proposé) ou carnet unique pour toute la partie, avec un filtre par dossier ?
- **Q-V2.** Lettres des raccourcis : M, C, P, F et Échap (retenu ; D, d’abord proposé, est le pas à droite de ZQSD) ou J, I, Tab, plus courants dans les jeux anglophones ?
- **Q-V3.** Pendant le jeu, garder l’en-tête du site complet (Base, Lexique, Classement) ou le réduire au profit du menu (proposé) ?
- **Q-V4.** Ordre de mise en œuvre : V1 à V4 d’abord (proposé), puis V5 à V8.

## 6. Conséquences techniques

- Le carnet repose aujourd’hui sur un compteur par lieu (`bookFor(p)` dans [exploration.js](../public/views/exploration.js)) : le regroupement par dossier se fait à l’affichage, sans changer les clés enregistrées sur le serveur.
- Le panneau latéral réutilise le mécanisme du porte-documents (panneau `aside`, fermeture par Échap).
- Le suivi d’objectif lit l’état déjà disponible : indices trouvés, relevés ouverts, méthode identifiée, verdict.
- Les tests navigateur (`tests/explore.js`, `tests/forms.js`, `tests/reprise.js`) suivront les nouveaux noms et la barre d’outils.
