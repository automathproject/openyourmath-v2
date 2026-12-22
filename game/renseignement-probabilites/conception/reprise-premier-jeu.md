# Jeu de probabilités — Ce qui se reprend du premier jeu

Inventaire du 22 décembre 2026, fait par lecture du code de [L’Enquête de la base](../../enquete-statistique/README.md) dans la copie de travail. Le même jour, le code partagé a été extrait dans le [socle commun](../../commun/README.md), déjà utilisé par l’enquête et par l’[exemple d’algèbre](../../exemples/algebre/README.md).

## Reprendre tel quel, depuis le socle commun

| Élément | Emplacement dans `commun/` | Usage |
|---|---|---|
| Séances, joueurs, reprise, journal, SQLite, serveur HTTP | `engine/platform/`, `engine/teacher.js` | Toutes les missions |
| Brouillons et découvertes | `engine/platform/progress.js`, `public/platform/progress.js` | Brouillons par étape, pièces du carnet |
| Tirages reproductibles | `engine/random.js` | Capteurs et données par joueur |
| Contrat d’activité et correction | `engine/activities/activity.js`, `engine/answers.js` | Nombres, choix et critères |
| Question des hypothèses | `conditions` dans `activity.js` et `public/forms.js` | Cocher les hypothèses d’un théorème, le cœur du jeu |
| Cumul et classement | `engine/platform/scores.js` | `totalScore` accepte déjà un plancher négatif |
| Accès, parties, tableau de bord, export | `public/platform/`, `public/controllers/live.js` | Élève et enseignant |
| Moteur 3D, sons, modales, commandes, styles de base | `public/engine/`, `public/components/`, `public/base.css` | Styles dès le prototype, 3D si une scène est retenue |

La question des hypothèses fait partie de modifications du premier jeu non commitées à cette date. Il faut les commiter avant de s’appuyer dessus.

## Reprendre en adaptant

| Élément | Adaptation |
|---|---|
| Examen à quatre choix (`engine/exam.js`, `public/views/exams.js`) | Expliquer l’erreur propre à chaque distracteur. Aujourd’hui, une seule explication par question |
| Ouverture des dossiers (`engine/scenario/teacher.js`) | Passer de trois dossiers numérotés à onze missions à identifiant stable |
| Achat de mesures (`purchase` dans `rules.js`) | S’en inspirer pour les missions 7 et 9. La fonction est liée au dossier du lot |
| Fiche et tableaux (`public/views/worksheet.js`) | Présenter les étapes une à une, avec des choix à cocher au lieu de listes déroulantes |
| Colonelle, sergent, bureau (`characters.js`, `office.js`) | Ajouter l’adjudante et un décor de salle de veille |
| Voix (`tools/voices/`) | Écrire de nouvelles répliques et leur distribution |
| Lois (`commun/engine/maths/distributions.js`) | Garder le tirage gaussien, ajouter Φ et son quantile, puis exponentielle, Cauchy, Poisson et binomiale |

## Écrire à neuf

- Les onze activités, leurs exercices TeX et leurs tests.
- Le barème et l’enchaînement : `scenario/rules.js` et `scenario/player.js` nomment les trois dossiers du premier jeu.
- Les textes, indices et pistes, et l’assemblage de l’interface (`public/ui.js`).
- Les graphiques : histogrammes, nuages de points, moyennes cumulées. Le premier jeu n’en a pas.
- La carte du convoi. La base 3D (`base.js`, `layout.js`, `patrol.js`) est propre à l’enquête.

## À ne pas reprendre

La saisie libre du nom de la méthode (`engine/method.js`) : elle contredit la décision D03, sans texte libre.

## Points à régler avant ou pendant le prototype

1. **Formules.** Le jeu échappe tout le texte et n’affiche pas de formule. Or les distracteurs sont surtout des formules. KaTeX est déjà une dépendance d’openyourmath. Le serveur des jeux ne sert pas le format `woff2` : prendre les polices `ttf` ou une sortie MathML. **Réglé le 22 décembre** : `kit/math.js`.
2. **Étapes successives.** Une activité envoie et corrige toute sa fiche d’un coup. Le libellé d’une étape peut donc révéler la réponse de la précédente. Faire de chaque étape une activité, ouverte par le serveur après la précédente. **Réglé dans le prototype** : `engine/etapes.js` et `engine/game.js`.
3. **Score négatif.** `totalScore` accepte un plancher plus bas, mais `adjustScore` refuse un score corrigé négatif. Il faudra aussi vérifier l’affichage et les grades.
4. **Déploiement.** L’image se construit depuis `game/`, avec le socle et le jeu. Reprendre le Dockerfile de l’enquête.

## Recommandation

**Importer le socle commun, sans rien prendre dans le dossier de l’enquête.** L’examen, l’écran d’accès et l’ouverture des missions y restent pour l’instant. Les extraire quand ce jeu aura montré ce qui est réellement partagé.

**Prototype conseillé.** La mission 2, en solo, sans 3D ni voix : cinq étapes, des formules lisibles et la reprise. Elle éprouve les points 1 et 2, qui conditionnent toutes les autres missions.
