# Laboratoire des lois

En ligne depuis le [catalogue des jeux](https://jeu.openyourmath.org/) : https://jeu.openyourmath.org/laboratoire-lois/. Versions installées : [journal](CHANGELOG.md). L’élève écrit une formule dans un champ mathématique (fractions, racines, exposants), tire des milliers de valeurs, compare l’histogramme à la loi visée, puis valide. Sept ateliers indépendants :

1. **Premières lois :** uniforme sur un intervalle, Bernoulli, écart acceptable d’une proportion observée.
2. **Fabriquer une attente :** comprendre pourquoi inverser une fonction de répartition donne la bonne loi, puis simuler ainsi la loi exponentielle et la loi de Cauchy.
3. **Moyennes d’attentes :** centrer et réduire, voir ce que la loi normale ignore pour $n$ petit, puis constater l’échec avec la loi de Cauchy.
4. **Estimer une intégrale :** écrire une variable d’espérance $I$, construire un intervalle de confiance, comparer le calcul simple et le rejet.
5. **Choisir ses tirages :** estimer d’autres intégrales, repérer un intervalle de confiance trompeur.
6. **Viser juste :** probabilité de tomber à moins de $r$ mètres d’un but, méthode de Box-Müller, puis rôle de la loi du couple.
7. **Lire un programme :** huit questions à choix sur de courts programmes Python (graine, boucle, tableau, histogramme, fonction).

Chaque atelier se termine par un **défi facultatif**, plus difficile, sur 10 points comptés à part : dernier de deux convois, attente conditionnée, loi limite d’un maximum, variables antithétiques, deux colis sur trois, absence de mémoire.

Depuis `game/` :

```bash
npm run labo        # http://127.0.0.1:3240/laboratoire-lois/
npm test            # moteur et serveur, avec les autres jeux
npm run test:labo   # parcours dans Chromium
```

| Fichier | Rôle |
|---|---|
| `exercices/dossiers/Pr5u.tex`, `Lb2x.tex`, `Mc2n.tex`, `Ig7m.tex`, `Tc6v.tex`, `Bx3m.tex` | Formules et calculs des six premiers ateliers, défis compris : énoncés, indications et corrigés |
| `exercices/qcm/` | Les seize questions à choix, produites par `node tools/exporter-qcm.js` : ne pas les modifier à la main |
| `engine/ateliers/` | Questions, erreurs prévues, corrections (privé) |
| `conception/decors/` | Dessins d’origine du concepteur, 1536 × 1024. Ceux de l’accueil et de « Fabriquer une attente » sont dans le [Convoi](../../convoi-probabilites/conception/references-3d/README.md) |
| `public/decors/` | Deux recadrages par atelier : `<id>.webp` (bandeau, 1536 × 520) et `<id>-carte.webp` (carte d’accès, 720 × 480), moins de 150 Ko chacun. Les répliques, `ouverture` et `cloture`, sont dans le fichier de l’atelier |
| `engine/defis.js` | Le défi de chaque atelier, toujours en dernière étape (privé) |
| `engine/indications.js` | Indications de chaque question, de la plus légère à la plus précise (privé, envoyées une par une ; la première coûte 10 % des points, les autres rien ; dans un défi, 2 points chacune) |
| `engine/etapes.js`, `engine/types.js` | Registre des ateliers ; barème des deux sortes d’étape (privé) |
| `engine/jugement.js` | Une formule a-t-elle la bonne loi ? (privé) |
| `engine/game.js` | Règles, vues élève et enseignant (privé) |
| `public/vendor/` | Moteur de saisie du site et MathLive : **généré, ne pas modifier** |
| `public/formule.js` | Lettres permises et conseils ; la lecture est celle du moteur. Commun au navigateur et au serveur |
| `public/saisie.js` | Champ mathématique, ou champ de texte si MathLive ne se charge pas |
| `public/lois.js` | Loi normale, tirages exponentiels, normaux et de Cauchy, résumés de séries, intégrale de contrôle |
| `public/vues.js`, `public/figures.js` | Expérience et graphiques de chaque étape |
| `public/suivi.js` | Barre de suivi de l’élève et calcul de l’avancement |
| `public/ui.js` | Écrans élève et enseignant ; `CARTES` : titre et promesse de chaque atelier |

La borne $b(n)$ et la répartition de la distance sont comparées à la réponse par le moteur du site, quelle que soit l’écriture. Le simulateur et la variable centrée réduite sont jugés sur leur **loi** : leurs valeurs sur 10 000 points réguliers de $]0,1[$ sont comparées à la loi visée. Pour le théorème central limite, la comparaison se fait pour $n=2\,500$ et $n=250\,000$, avec un écart permis qui décroît en $1/\sqrt n$. Pour l’intégrale, seule compte l’**espérance** de la formule : toute variable d’espérance $I$ convient. La demi-largeur est jugée sur la probabilité que l’intervalle contienne $I$ pour $n$ grand ($0{,}95$ à $0{,}005$ près : $1{,}96$ et $2$ conviennent). L’écart de largage, fonction de deux tirages, est jugé sur 17 711 points réguliers du carré (réseau de Fibonacci). Ce contrôle est sans hasard : une formule juste n’est jamais refusée par malchance. Seuls les essais de l’élève sont aléatoires.

Une partie commencée avant l’ajout d’un atelier reste utilisable : ses étapes manquantes sont considérées comme vierges (`suiviDe`, dans `engine/game.js`). Une étape retirée garde ses points dans les parties où elle a été réussie (`RETIREES`).

Après une modification de `src/lib/maths`, régénérer le moteur depuis la racine du dépôt ([documentation](../../../docs/saisie-mathematiques.md)) :

```bash
node scripts/build-maths-jeu.js game/prototypes/laboratoire-lois/public/vendor --saisie
```

Mise en ligne : [guide de livraison](../../docs/livraison.md), image `laboratoire-lois`, fichiers dans [deploy/](deploy/). Ne pas ajouter de fiche au catalogue avant l’accord du concepteur.

Reprise : [cahier des charges](conception/cahier-des-charges.md), [décisions](conception/decisions.md), [fiche pédagogique](pedagogie/README.md).
