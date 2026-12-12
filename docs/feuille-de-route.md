# Feuille de route

Chantiers prévus pour OpenYourMath (openyourmath-v2 et exobase). Ce document
décrit chaque chantier et ce qui le rend terminé ; le détail vit dans les
tickets, l'avancement dans les jalons de la forge. Les chantiers ne sont pas
ordonnés.

État au 5 décembre 2026, version 2.14.16.

| Chantier                             | Tickets                         |
| ------------------------------------ | ------------------------------- |
| En classe : copies et vidéoprojection | #9, #13                         |
| Pertinence de la recherche           | #14                             |
| Classification automatique           | #8, #6, #7, #3, #4, #12         |
| Console Python interactive           | #15, #10                        |
| Plusieurs auteurs et contributions IA | exobase#4, #16 (urgent)        |

## En classe : copies et vidéoprojection

Les deux touchent le même écran : le mode Présenter de la séance
(`src/lib/seance/`, `SeanceModeBar.svelte`).

- **Partager une copie, V1** (#9) : l'élève photographie sa copie, l'enseignant
  la projette, zoome, revient à l'énoncé. Design :
  [partager-une-copie.md](partager-une-copie.md).
- **Vidéoprojection** (#13) : lisibilité au fond de la salle (taille du texte et des
  formules, contraste), navigation entre diapos, affichage des figures. Points
  précis à relever pendant les séances.

**Terminé quand** : une séance de TD complète se déroule au vidéoprojecteur
sans retour au mode normal : énoncé, copies d'élèves, correction.

## Pertinence de la recherche

#14. La recherche est déjà hybride : BM25, vecteurs, fusion RRF et reranking
(voir `src/lib/db/HYBRID_SEARCH_PIPELINE.md`). Rien ne mesure pourtant sa
pertinence : chaque réglage se juge aujourd'hui à l'œil.

- Un jeu de requêtes de référence (une cinquantaine de requêtes réelles, avec
  les exercices attendus) et un script qui calcule un score.
- Des améliorations jugées sur ce score : poids BM25 / vecteurs, seuil du
  rerank, texte indexé, compréhension de la requête (`queryIntent.js`).

**Terminé quand** : le score du jeu de référence est suivi dans les tests et
a progressé.

## Classification automatique

Rattacher chaque exercice au bon endroit, à la création comme pour la base
existante.

- **CPGE** : #8 étiquetage L1-L2 avec Albert, #6 rattachements dans `/create`
  et vue de validation (avec les signalements CPGE, comme exobase#2), #7
  fiches par section de programme.
- **Référentiel modules / chapitres / sous-chapitres** : #3 brancher le
  référentiel, puis #4 s'en servir dans les suggestions et les listes de
  `/create` ; #12 revoir `metadata-mappings.js`. Les sources d'exobase le
  respectent déjà (constat du 5 décembre 2026) ; il s'agit d'empêcher les
  nouveaux exercices de réintroduire des variantes. Ce référentiel concerne
  amscc et exo7 : crouzet se classe par les programmes de CPGE, et apmep
  relève du secondaire (Terminale) ; ni l'un ni l'autre n'y est aligné
  (décision du 5 décembre 2026, #5).

**Terminé quand** : `/create` propose le module, le chapitre et les
rattachements CPGE, et les exercices L1-L2 sont rattachés et validés.

## Console Python interactive

#15. Exécuter dans le navigateur les blocs Python des exercices, pour les modifier
et les relancer. Une dizaine d'exercices contiennent du Python aujourd'hui
(`content/code/`).

- Console dans la page d'exercice et en mode Présenter.
- #10 Assistant `/create` : blocs Python (et figures TikZ).

**Terminé quand** : un bloc Python d'exercice s'exécute et se modifie dans la
page, sans serveur.

## Plusieurs auteurs et contributions IA

Urgent. Un exercice peut avoir plusieurs auteurs, et une IA peut en avoir
rédigé ou relu la correction : la source doit le dire, en nommant le modèle
(par exemple Claude Opus 5.5 ou Mistral via Albert).

- **Format** (exobase#4, validé le 5 décembre 2026) : co-auteurs dans
  `\auteur{Maxime Nguyen ; Quentin Liard}`, et un champ distinct, répétable,
  pour l'IA : `\ia{Claude Opus 5.5 (Anthropic) ; correction ; 2026-12-05}`
  (modèle et version, rôle, date). Une IA n'est pas un auteur : elle n'entre
  pas dans `authors.json` et ne change pas la licence.
- **Site** (#16) : affichage des auteurs et de la mention IA, filtre par
  co-auteur, export LaTeX, et `/create` qui renseigne le champ IA avec le
  modèle utilisé par son assistant.

**Terminé quand** : un exercice humain corrigé par une IA affiche ses auteurs
et le nom du modèle, de la source jusqu'à la page.

**État (12 décembre 2026)** : `\ia{}` est accepté par les deux validateurs
(exobase et `test:tex`), lu par `scripts/parse-latex.js` (liste
`ai_contributions` : modèle, rôle, date), stocké en base (colonne JSON
`exercises.ai_contributions`, ajoutée par migration dans `build-db.js`),
affiché dans les métadonnées de la fiche (ligne « IA ») et l'en-tête, repris
en commentaire dans l'export LaTeX et conservé à l'aller-retour de
l'éditeur (`exerciseTex.js`). Module commun : `src/lib/iaContributions.js`.
Restent : filtre par co-auteur, et `/create` qui ajoute lui-même `\ia{}` avec
le modèle de son assistant. Premiers exercices concernés : 40 exercices de
la source exobase `llgpc`.

## Idées en attente

- #11 Autres filières CPGE (TSI, TPC, TB, ECG)
- #8, partie L3-M1 avec un modèle payant : sur décision, coût annoncé avant
- Partager une copie, V2 : aperçu sur le téléphone de l'enseignant

## Organisation sur la forge

- **Ticket** : une unité livrable, avec sa checklist.
- **Jalon de groupe** (`automath`) : un chantier ci-dessus ; il regroupe des
  tickets d'exobase et de v2. Les epics ne sont pas disponibles sur la forge.
- **Tableau de groupe** « Development » : une colonne par priorité.
- **Signalements** (exobase, créés depuis le site) : flux continu, hors jalon.

## Rituel

- Quand un chantier est terminé : fermer son jalon, mettre à jour ce document.
- Régulièrement : trier les signalements.
- Une idée nouvelle devient d'abord un ticket `priorité::basse`, dans les
  idées en attente.
