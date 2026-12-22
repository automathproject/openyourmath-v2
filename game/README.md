# Jeux OpenYourMath

[Catalogue des jeux](https://jeu.openyourmath.org/) · [Fiche pédagogique de L’Enquête de la base](enquete-statistique/pedagogie/README.md)

**Pour créer un jeu avec une IA**, ouvrir le [message de démarrage ou de reprise](docs/prompt-nouveau-jeu.md). L’[entretien de conception](docs/protocole-conception-ia.md) guide les choix pédagogiques et les premiers essais. Pour préparer un cours, consulter les [documents pédagogiques](#documents-pédagogiques-dun-jeu).

**Pour réaliser le jeu**, suivre la [méthode en huit phases](docs/methode-creation.md), consulter les [contrats et les versions de sauvegarde](docs/architecture.md) puis appliquer la [liste de validation](docs/checklist-validation.md).

**Pour essayer la méthode**, lancer `npm run exemple` depuis `game/` puis ouvrir [La balance en local](http://127.0.0.1:3220/algebre/). Ce [prototype d’algèbre](exemples/algebre/README.md) contient une question, un [cahier des charges rempli](exemples/algebre/conception/cahier-des-charges.md), une fiche TeX, un dessin SVG, la reprise sans compte et une séance enseignant. Il reste hors du catalogue public.

## Concevoir un jeu avec une IA

On peut partir d’une phrase comme « Je souhaite créer un jeu sur les probabilités conditionnelles ». L’IA commence par identifier le public, la compétence visée et la manière de l’observer. Elle pose quelques questions à la fois et propose des pistes argumentées si un choix reste ouvert.

| Pour… | Utiliser… |
|---|---|
| Indiquer à un agent du dépôt comment démarrer | Les [consignes pour les agents](AGENTS.md) |
| Commencer ou reprendre dans une conversation | Les [deux messages prêts à copier](docs/prompt-nouveau-jeu.md) |
| Conduire l’entretien, choisir les questions et faire valider les décisions | Le [protocole de conception assistée par IA](docs/protocole-conception-ia.md) |
| Décrire le jeu retenu | Le [modèle de cahier des charges](docs/cahier-des-charges-modele.md) |
| Conserver les arbitrages et la prochaine action | Le [modèle de journal de conception](docs/decisions-conception-modele.md) |

**Premier échange.** Depuis le dossier des jeux, un agent qui charge les consignes locales dispose du parcours à suivre. Depuis la racine du dépôt ou avec un autre outil, demander explicitement la lecture de `game/AGENTS.md`. Sans accès au dépôt, joindre les documents indiqués dans le message de démarrage.

**Au fil des échanges.** Dans le dossier du jeu, conserver les règles actuelles dans `conception/cahier-des-charges.md` et les arbitrages dans `conception/decisions.md`. Le concepteur peut déléguer des choix. L’IA distingue ce qui est validé, provisoire ou encore ouvert. À la reprise, elle relit les documents et vérifie l’état des travaux avant de poser une nouvelle question.

### De l’entretien à la réalisation

Les huit phases de l’entretien suivent les décisions du concepteur. Les huit phases de la méthode technique suivent l’ordre de construction. Par exemple, on discute du rendu et de la reprise avant de coder le premier écran. On peut alors vérifier le correcteur indépendamment de la scène.

| Entretien avec le concepteur | Résultat attendu | Phases de la [méthode technique](docs/methode-creation.md) |
|---|---|---|
| 1. Cadrage pédagogique | Compétence, preuve et contexte de classe | 1. Apprentissage |
| 2. Conception du jeu | Décision du joueur et conséquences | 2. Actions du joueur |
| 3. Conception mathématique | Exercice TeX, corrigé et critères | 3 et 4. Référence et activité |
| 4. Règles et progression | Scénario, aides et exemples de scores | 2 et 5. Règles et partie jouable |
| 5. Direction artistique et interactions | Maquette et geste accessible | 6. Représentation |
| 6. Séances et espace enseignant | Droits, suivi et reprise sans compte | 7. Reprise et classe |
| 7. Prototype fonctionnel | Une situation complète à faire essayer | 4 à 7. Première réalisation |
| 8. Réalisation, vérifications et livraison | Extension validée, contrôles et limites | 8. Qualification de la version |

Aux [points de validation](docs/protocole-conception-ia.md#points-de-validation), le concepteur vérifie les choix qui engagent la suite. L’essai du prototype précède l’extension aux autres situations. La publication demande une instruction explicite.

## Trouver une ressource

| Jeu | Pour les élèves | Pour préparer le cours | Pour faire évoluer le jeu |
|---|---|---|---|
| L’Enquête de la base | [Trois exercices au format openyourmath](enquete-statistique/exercices/README.md#imprimer-une-feuille), à imprimer sans solutions | [Corrigés raisonnés et vérifiés](enquete-statistique/exercices/README.md) | [Scénario, points et QCM](enquete-statistique/conception/scenario-et-bareme.md) · [Exploitation technique](enquete-statistique/README.md) · [Historique des versions](enquete-statistique/CHANGELOG.md) |

## Concevoir un jeu modulaire

On doit pouvoir vérifier une question sans lancer de partie, changer le barème sans réécrire le corrigé et remplacer une scène par un formulaire sans changer les réponses attendues. Commencer par une seule question jouable de bout en bout. Les exemples statistiques ci-dessous viennent de [L’Enquête de la base](enquete-statistique/README.md#modèle-et-vérifications). Un jeu d’algèbre peut reprendre cette organisation sans dossiers, achats, grades ni 3D.

### Où placer chaque décision ?

Les chemins de ce tableau sont relatifs au dossier du jeu. Le serveur garde les tirages privés et le correcteur dans `engine/`. Le navigateur charge les outils graphiques depuis `public/engine/`. Tout fichier servi sous `public/` est consultable par les élèves.

| Question | Où intervenir ? | Exemple |
|---|---|---|
| Que doit savoir faire l’élève et comment le justifier ? | `exercices/dossiers/<uuid>.tex` et `exercices/references.json` | [Énoncé et corrigé de Dumont](enquete-statistique/exercices/dossiers/jmUz.tex) et [correspondance avec le jeu](enquete-statistique/exercices/references.json) |
| Comment calculer le résultat ? | `engine/maths/<domaine>/` pour les fonctions et le vocabulaire du domaine | [Calcul du test de Student](enquete-statistique/engine/maths/statistique/tests.js) |
| Quelles données montrer et quelles réponses accepter ? | `engine/activities/` pour le tirage, la fiche, le corrigé numérique et les critères. `engine/answers.js` pour les types de réponse. | [Activité Dumont](enquete-statistique/engine/activities/batch.js) et [tolérances numériques](enquete-statistique/engine/answers.js) |
| Que gagne le joueur et que peut-il faire ensuite ? | `engine/scenario/` pour la progression, les coûts et le barème | [Achats et attribution des points](enquete-statistique/engine/scenario/rules.js) |
| Qui peut agir, voir le corrigé ou reprendre une partie ? | Moteur de séance et serveur pour les droits, la sauvegarde et les données transmises à chaque rôle | [Séance](enquete-statistique/engine/game.js) et [serveur](enquete-statistique/server.js) |
| Comment présenter la situation et recueillir la saisie ? | `public/` pour le rendu, les interactions, le récit et le son | [Formulaires](enquete-statistique/public/forms.js), [indices](enquete-statistique/public/clues.js) et [récit](enquete-statistique/public/story.js) |

**Sens des dépendances.** Le moteur appelle l’activité et les règles du scénario. L’activité utilise les mathématiques, les types de réponse et, si nécessaire, un générateur à graine. Elle doit pouvoir s’exécuter sans importer le scénario, la base de données ou le navigateur. Le navigateur de l’élève reçoit une fiche publique et envoie ses réponses au serveur.

**Pour travailler en parallèle**, convenir des clés de réponse, d’un exemple de fiche publique et des critères de réussite. La personne qui prépare le cours peut alors vérifier le raisonnement et le correcteur dans l’atelier. La personne qui construit le jeu peut afficher la fiche d’exemple et simuler les critères pour essayer le scénario. À l’intégration, rejouer ce même exemple avec l’activité réelle et comparer le résultat.

### 1. Partir de la question sur papier

Rédiger un [exercice autonome](#trame-dun-exercice) au format OpenYourMath. Le `.tex` fait foi pour l’énoncé, les hypothèses, les indications et le raisonnement. Pour une activité à données variables, conserver au moins un exemple à données fixes par issue importante. Le code calcule les réponses pour les autres tirages.

Dans `exercices/references.json`, associer à l’identifiant stable de l’activité l’UUID du fichier, les paramètres de reproduction et, pour chaque question, un repère textuel et les champs attendus ou son rôle pédagogique. Une discussion en classe peut rester sans champ à noter. Dans l’enquête, la question 2 de `jmUz` correspond aux bornes `lo` et `hi`, la question 6 au bilan. Si un repère change, relire la correspondance avant de le mettre à jour.

**Vérification.** Recalculer les résultats à partir des données du fichier, indépendamment du moteur. Comparer ce calcul au corrigé écrit et à la solution produite par l’activité. Le [test des exercices](enquete-statistique/tests/exercices.test.js) illustre ce contrôle. Relire séparément les hypothèses et l’interprétation.

**Cas des QCM de l’enquête.** La [banque JSON](enquete-statistique/engine/activities/qcm.json) fait foi. Après modification, lancer `node tools/exporter-qcm.js` depuis le dossier de l’enquête pour régénérer les `.tex` de `exercices/qcm/`. Documenter le sens de génération de chaque ressource pour éviter deux versions concurrentes.

### 2. Construire une activité autonome

Le [contrat d’activité](enquete-statistique/engine/activities/activity.js) de l’enquête permet de tester trois opérations sans créer de joueur.

| Appel | Résultat et responsabilité |
|---|---|
| `generate(parametres)` | Produit les données privées. Avec les mêmes paramètres et la même graine, un tirage doit pouvoir être rejoué. |
| `describe(data, observation)` | Sélectionne les données visibles et les paramètres publics, puis construit `sheet` avec la consigne, les champs, les choix et les éventuels tableaux. |
| `evaluate(data, observation, saisie)` | Appelle `solve`, valide la saisie, signale les erreurs numériques dans `failed` et renvoie les critères produits par `assess` dans `criteria`. Le scénario décide de leurs conséquences. |

Utiliser les mêmes clés dans la fiche, la saisie, le corrigé et le registre. Distinguer une saisie irrecevable (champ absent, probabilité supérieure à 1), un calcul faux et une conclusion incorrecte. Un nouveau type de réponse, par exemple une fraction exacte, appelle une règle de validation et de comparaison ainsi qu’un mode de saisie adapté. Le barème peut rester identique.

**Exemple exécutable avec Node depuis `game/`.** Cette adaptation du [test d’algèbre](enquete-statistique/tests/activities.test.js) utilise le code existant pour résoudre une équation. Le deuxième argument de `evaluate` vaut `undefined` car toutes les données sont visibles dès le départ.

```sh
node --input-type=module <<'JS'
import assert from "node:assert/strict";
import { activity } from "./enquete-statistique/engine/activities/activity.js";
import { integer } from "./enquete-statistique/engine/answers.js";

const equation = activity({
  id: "equation",
  generate: ({ root }) => ({ a: 2, b: 3, c: 2 * root + 3 }),
  visible: ({ a, b, c }) => ({ a, b, c }),
  fields: { x: integer() },
  layout: ({ a, b, c }) => ({
    instruction: `Résoudre ${a}x + ${b} = ${c}`,
    labels: { x: "Solution entière" },
    groups: [{ fields: ["x"] }],
  }),
  solve: ({ a, b, c }) => ({ numbers: { x: (c - b) / a }, choices: {} }),
  assess: () => ({}),
});

const data = equation.generate({ root: 4 });
assert.equal(equation.describe(data).sheet.instruction, "Résoudre 2x + 3 = 11");
const verifier = x => equation.evaluate(data, undefined, { x });
assert.deepEqual(verifier(4).failed, []);
assert.deepEqual(verifier(3).failed, ["x"]);
assert.throws(() => verifier(null));
JS
```

Pour une activité à données variables, voir [Générer des valeurs reproductibles](#générer-des-valeurs-reproductibles).

**Vérification.** Tester la bonne réponse, une erreur, une saisie invalide et les limites des tolérances. Examiner aussi la fiche publique. Modifier une donnée cachée doit laisser la fiche inchangée tant que cette donnée reste inaccessible.

#### Générer des valeurs reproductibles

Choisir l’activité explicitement, puis lui passer la graine entière comme une chaîne de caractères. Une graine peut s’appeler `série-A` ou `scenario/1`. Sa dernière partie ne sélectionne aucun dossier. Pour reproduire un exercice, conserver ensemble l’identifiant de l’activité, la graine, les paramètres imposés et, si nécessaire, la quantité de données visibles. Dans le [registre de l’enquête](enquete-statistique/exercices/references.json), un même tirage de Dumont sert aux trois tailles d’échantillon.

Les fonctions suivantes sont regroupées dans [engine/random.js](enquete-statistique/engine/random.js). Elles restent dans l’enquête jusqu’à leur réutilisation par un deuxième jeu.

| Fonction | Usage |
|---|---|
| [`random(seed)`](enquete-statistique/engine/random/generator.js) | Crée une source locale `r`. Chaque appel `r()` donne un nombre entre 0 inclus et 1 exclu. Créer la source une fois par tirage, avant les tentatives. |
| [`integerBetween(r, min, max)`](enquete-statistique/engine/random/sampling.js) | Tire un entier entre deux bornes incluses. La source fournit 32 bits par appel, soit au plus 2³² valeurs possibles. |
| `pick(r, liste)` et `shuffled(r, liste)` | Choisir un élément dans une liste non vide ou mélanger une copie de la liste sans modifier l’original. |
| [`drawUntil(draw, accept, options)`](enquete-statistique/engine/random/constraints.js) | Renvoie le premier candidat accepté. Après `maxAttempts` échecs (10 000 par défaut), lève une erreur avec le message choisi. |

**Exemple d’algèbre à exécuter depuis `game/`.** Pour proposer une équation avec une solution entière, tirer la solution puis construire le second membre. Seul le coefficient de l’inconnue doit être tiré à nouveau s’il vaut zéro.

```sh
node --input-type=module <<'JS'
import assert from "node:assert/strict";
import { random, integerBetween, drawUntil } from "./enquete-statistique/engine/random.js";

function generate({ seed }) {
  const r = random(seed);
  const entier = () => integerBetween(r, -10, 10);
  const a = drawUntil(entier, x => x !== 0, { maxAttempts: 100 });
  const b = entier(), root = entier();
  return { a, b, c: a * root + b };
}

const seed = "algèbre/série-A";
const data = generate({ seed });
assert.deepEqual(generate({ seed }), data);
assert.notEqual(data.a, 0);
assert(Number.isInteger((data.c - data.b) / data.a));
JS
```

**Décider ce qui reste fixe.** Au [radar](enquete-statistique/engine/activities/radar.js), la présence d’une anomalie et la tranche cible sont fixées avant les tentatives. Seul le journal est régénéré. Changer aussi de scénario à chaque échec favoriserait les cas les plus faciles à accepter. Un échantillon sélectionné pour son intérêt pédagogique ne permet pas d’estimer la fréquence naturelle des événements.

**Isoler les tirages indépendants.** Ajouter un appel à `r()` décale toutes les valeurs qui suivent. Pour une nouvelle option indépendante, utiliser une graine dérivée stable, comme [`seed + "/seuil"`](enquete-statistique/engine/activities/statistics.js). Le seuil ne consomme alors aucune valeur du flux des observations. Il peut néanmoins changer le résultat s’il intervient dans les critères de rejet. Garder les lois mathématiques dans leur domaine et les contraintes pédagogiques dans l’activité. Pour les codes et jetons d’accès, utiliser une source cryptographique. Dans l’enquête, la sélection des QCM et l’ordre des réponses sont enregistrés séparément dans la séance.

**Vérifier une modification du générateur.** Avant la modification, enregistrer les données et les corrigés obtenus avec des graines fixes, y compris celles des exercices TeX. Après la modification, comparer les résultats aux références, avec le paramètre automatique puis avec chaque valeur imposée. Deux exécutions identiques du nouveau code ne suffisent pas à prouver la compatibilité avec l’ancien. Les [tests du générateur](enquete-statistique/tests/random.test.js) conservent une suite de référence et les empreintes de 900 tirages historiques. En cas d’écart, retrouver le premier tirage différent avant de modifier une référence.

### 3. Relier la question aux règles du jeu

Le scénario détermine quelles observations sont autorisées. Le serveur passe la même valeur à `describe` et à `evaluate`. Il la déduit de l’état de la partie, même si le navigateur demande davantage de données.

Dans l’enquête, l’activité Dumont génère 40 mesures. Le joueur en voit d’abord 20. Si le scénario autorise un achat, il débite les points et porte le nombre visible à 30, puis éventuellement à 40. L’activité calcule toujours l’intervalle sur les 20 premières mesures et le test sur les mesures acquises. Modifier le prix du bloc touche uniquement les règles du scénario. Modifier la méthode de calcul demande de revoir le corrigé, l’activité et ses tests.

**Vérification.** Rejouer le même tirage avec deux barèmes à observations identiques. Les réponses et les critères doivent rester les mêmes. Vérifier les actions interdites, la reprise après rechargement et la visibilité du corrigé pour chaque rôle. Préserver les identifiants et les clés déjà enregistrés, ou prévoir une migration des sauvegardes.

### 4. Intégrer le rendu et vérifier une partie

Afficher d’abord la fiche dans un formulaire simple. Réutiliser les mêmes composants pour l’atelier et le jeu, puis ajouter les dialogues, les scènes et les aides. Un indice exploite les données déjà visibles. Une action dans une scène et son équivalent au clavier doivent conduire à la même opération.

#### Créer une scène interactive

Commencer par décrire les actions disponibles. Un bouton « Examiner la balance » et un clic sur sa représentation en 3D doivent appeler `inspect("balance")`. Le jeu décide ensuite s’il faut ouvrir un dialogue, noter une découverte ou demander une action au serveur. Cette organisation permet de travailler sur la scène et sur les règles en parallèle.

| Responsabilité | Exemple dans l’enquête |
|---|---|
| Déclarer le lieu, son illustration, les entrées interactives, son ambiance et le chargement du décor | [Registre des lieux](enquete-statistique/public/game/places.js) |
| Décrire les témoins, les objets, les répliques et les aides | [Indices](enquete-statistique/public/clues.js) et [pistes](enquete-statistique/public/hints.js) |
| Préparer le décor, le cadrage et les objets propres au jeu | [Cour](enquete-statistique/public/game/scenes/yard.js), [personnages](enquete-statistique/public/game/objects/characters.js) et [véhicules](enquete-statistique/public/game/objects/trucks.js) |
| Fournir les formes, les matériaux, la caméra et la boucle de rendu | [Primitives](enquete-statistique/public/engine/graphics/primitives.js), [caméra](enquete-statistique/public/engine/rendering/camera.js) et [rendu 3D](enquete-statistique/public/engine/rendering/renderer3d.js) |
| Identifier une cible à la souris ou au toucher et offrir les mêmes choix au clavier | [Sélection 3D](enquete-statistique/public/engine/interactions/picking.js) et [liste 2D](enquete-statistique/public/engine/rendering/renderer2d.js) |
| Interpréter la sélection et retrouver les découvertes lors d’une nouvelle visite | [Inspection](enquete-statistique/public/engine/interactions/inspection.js), [carnet](enquete-statistique/public/components/notebook.js) et [vue d’exploration](enquete-statistique/public/views/exploration.js) |
| Jouer les effets et lire les dialogues | [Lecteur audio](enquete-statistique/public/engine/audio/player.js), [synthèse vocale](enquete-statistique/public/engine/audio/speech.js) et [sons de l’enquête](enquete-statistique/public/game/sounds.js) |

**Exemple de module de décor.** Dans un jeu qui reprend le contrat de l’enquête, une scène exporte un cadrage et une fonction de construction. Cet exemple représente un instrument de laboratoire par un boîtier et un plateau. Les deux pièces partagent la même cible.

```js
export const camera = {
  position: [0, 3, 8],
  lookAt: [0, 1, 0],
  panWidth: 0.8,
};

export function build({ assemble, box, cyl, clock }) {
  assemble("balance", () => {
    box(0, 0.6, 0, 2, 0.8, 1.4, 0x36536b);
    const plateau = cyl(0, 1.2, 0, 0.75, 0.75, 0.1, 0xd4e2eb);
    clock.push(t => { plateau.position.y = 1.2 + 0.03 * Math.sin(t); });
  });
}
```

1. **Définir les cibles.** Donner à chaque objet un identifiant stable. Déclarer dans les entrées du lieu une clé `balance` avec son nom et son texte. Utiliser `target(id, objet)` pour un objet ou un groupe, et `assemble(id, construire)` pour plusieurs éléments ajoutés directement à la scène. Garder les identifiants utilisés dans les carnets existants.
2. **Enregistrer le lieu.** Ajouter son titre, son image, ses entrées, son ambiance et une fonction de chargement telle que `load: () => import("./scenes/laboratoire.js")`. Garder les imports de Three.js dans les modules chargés à la demande. L’enquête associe un lieu à chaque dossier et réserve le lieu 0 au bureau. Un autre jeu peut utiliser des clés de lieu indépendantes de la progression.
3. **Limiter les données du décor.** La fonction facultative `view` prépare les seules valeurs nécessaires à l’affichage. La signature complète est `build(graphics, view, sound)`. Au [stand de mesure](enquete-statistique/public/game/scenes/shooting-range.js), la hauteur de la jauge dépend de la puissance publique de l’activité pour la taille achetée. Une formule ou une table pédagogique recopiée dans le décor risquerait de diverger du corrigé.
4. **Prévoir le mode accessible.** Les deux rendus utilisent `describe(id)` pour le libellé et `inspect(id)` pour l’action. La 2D de l’enquête est une liste de boutons HTML utilisables au clavier. Une mécanique nécessitant une position, une distance ou un déplacement demandera une représentation accessible de cette information. La synthèse vocale et les sons restent facultatifs.
5. **Fermer proprement.** Le [gestionnaire de scènes](enquete-statistique/public/engine/scenes/manager.js) ignore une importation terminée après fermeture ou changement de lieu. Le montage renvoie une fonction de nettoyage. Y rattacher les nouveaux écouteurs ou minuteries et enregistrer les ressources graphiques créées hors des primitives dans [les collections de la scène](enquete-statistique/public/engine/rendering/resources.js). Tester aussi une fermeture pendant le chargement.

#### Comparer le rendu avant et après une modification

Dans l’enquête, [le test visuel](enquete-statistique/tests/visual.js) utilise les données du registre TeX, un écran de taille fixe et les mouvements réduits. Depuis `game/`, créer une référence **avant** de modifier le rendu, puis relancer la comparaison **après chaque étape** sur le même poste, avec les mêmes polices et la même version de Chromium.

```sh
captures="$(mktemp -d)/reference"
npm --prefix enquete-statistique run test:visual -- "$captures" --record
# Après chaque modification, dans le même terminal
npm --prefix enquete-statistique run test:visual -- "$captures"
```

La création refuse de remplacer un répertoire existant. Les différences sont enregistrées à côté des originaux avec le suffixe `.actual.png`. Examiner chaque écart avant de refaire une référence. Les points de clic de la [carte de test](enquete-statistique/tests/spots.js) sont exprimés sur une vue de 978 × 489. Pour une nouvelle scène, couvrir chaque cible en 3D et dans la liste, la seconde visite, le carnet et le repli sans WebGL. Une capture fixe ne valide ni le mouvement ni le son.

#### Vérifier le parcours complet

L’[atelier de l’enquête](enquete-statistique/README.md#atelier-pédagogique-local) charge le correcteur dans le navigateur pour travailler hors séance. Le réserver au développement local. En classe, servir uniquement les ressources publiques et contrôler côté serveur les réponses, les droits et la révélation du corrigé.

**Vérifications avant intégration.** Lancer ces commandes depuis `game/` en adaptant les chemins et les scripts au nouveau jeu. Dans l’enquête, les tests navigateur nécessitent Playwright et Chromium.

```sh
node ../scripts/quality/check-exercise-sources.js enquete-statistique/exercices
node ../scripts/quality/check-exercise-sources.js exemples/algebre/exercices
npm test
npm run test:exemple
npm --prefix enquete-statistique run test:browser
```

Contrôler aussi les deux exports PDF. La feuille élève doit préserver les choix à faire avant une révélation de données. Le corrigé doit conserver les justifications, les tableaux et les formules dans les marges. Enfin, construire l’image du jeu et tester une partie dans un conteneur local, y compris la reprise après redémarrage si le jeu conserve des séances.

## Gérer les séances et la reprise sans compte

Un élève peut commencer en classe et poursuivre sur un autre ordinateur. Le serveur doit retrouver le même joueur et ses tirages, même après un changement de pseudonyme. Le jeu reste maître des étapes accessibles et des conséquences d’une réponse. Un élève qui reprend une séance clôturée peut relire ses résultats.

### Répartir les responsabilités

L’enquête fournit deux répertoires de référence, [la plateforme serveur](enquete-statistique/engine/platform/) et [les composants du navigateur](enquete-statistique/public/platform/). Le prototype local utilise les mêmes modules par deux points d’entrée, [le moteur](exemples/kit.js) et [le serveur](exemples/serveur.js). Les modules restent physiquement dans l’enquête en attendant un deuxième jeu à livrer indépendamment.

| Fonction | Partie réutilisable | Décision du jeu |
|---|---|---|
| Séance | [Création, démarrage, clôture, journal et expiration](enquete-statistique/engine/platform/sessions.js) | Première activité ouverte, étapes et conditions de fin |
| Participant | [Identifiant stable, pseudonyme et jetons de poste](enquete-statistique/engine/platform/players.js) | Initialisation des tirages et de la progression à la première inscription |
| Accès | [Code individuel](enquete-statistique/engine/platform/recovery.js) et [accès enseignant](enquete-statistique/engine/teacher.js) | Éléments à exposer dans chaque vue autorisée |
| Sauvegarde | [Contrôle de révision](enquete-statistique/engine/platform/service.js), [SQLite](enquete-statistique/engine/platform/sqlite.js) et [brouillons](enquete-statistique/engine/platform/progress.js) | Champs autorisés, données devenues obsolètes et décisions définitives |
| Résultats | [Cumul et classement](enquete-statistique/engine/platform/scores.js), [temps](enquete-statistique/engine/platform/timing.js) | Récompenses, pénalités, critères de départage et fin du parcours |
| Enseignant | [Interventions](enquete-statistique/engine/platform/administration.js), [tableau de bord](enquete-statistique/public/platform/dashboard.js) et [CSV](enquete-statistique/public/platform/export.js) | Colonnes, contrôles spécifiques, détails des corrections et bilan |

Dans l’enquête, [la composition du jeu](enquete-statistique/engine/game.js) relie [les commandes du joueur](enquete-statistique/engine/scenario/player.js), [les décisions de l’enseignant](enquete-statistique/engine/scenario/teacher.js), [le calcul des résultats](enquete-statistique/engine/scenario/results.js) et [les vues par rôle](enquete-statistique/engine/scenario/view.js). Côté navigateur, [les contrôleurs](enquete-statistique/public/controllers/) séparent la connexion, les commandes et la synchronisation. Les écrans restent dans [les vues](enquete-statistique/public/views/).

Le [point d’entrée du service](enquete-statistique/engine/service.js) injecte la fonction `play` du jeu dans `executeSession(store, requête, play)`. La fonction reçoit l’état privé et la commande. Elle renvoie `{ state, response, write }`. Seul `response` est envoyé au navigateur. Une commande peut être rejouée après un conflit de révision. Éviter les effets externes dans ce traitement. Le stockage fournit `get`, `clean` et `save`. Une écriture doit échouer si la révision lue a changé ou si un code de création existe déjà.

### Exemple minimal sans dossier ni grade

Pour un jeu de calcul mental, chaque réponse validée produit un événement daté par le serveur. Dans cet exemple, le scénario fournit une collection `steps` et peut ajouter un indicateur de précision. Le module de classement reçoit les totaux et les critères de départage. Le navigateur reçoit un résumé par élève.

```js
// Serveur, dans le répertoire du jeu
import { join } from "./engine/platform/players.js";
import { totalScore } from "./engine/platform/scores.js";

function initialize(session, player) {
  player.steps = [];
  // Préparer ici les données propres au joueur, une seule fois.
}

function enter(session, request, now) {
  return join(session, request, now, initialize);
}

function points(session, player) {
  return totalScore([...player.steps, ...(player.adjustments ?? [])]);
}
```

Le [test de plateforme](enquete-statistique/tests/platform.test.js) fait tourner ce parcours avec deux participants, un ajustement justifié et un export. Il montre comment passer des colonnes de la forme `[libellé, fonctionDeLecture]` à `rankingTable`. Les valeurs sont échappées à l’affichage. Les vues de correction et les actions supplémentaires restent dans le jeu. Le serveur vérifie le rôle avant d’appeler `administer` et ne communique aucun corrigé privé au classement.

### Prévoir le retour du joueur

1. **Distinguer les accès.** Le code de séance invite la classe. L’identifiant du joueur relie ses résultats et ses tirages. Un jeton autorise un poste. Le code personnel délivre un nouveau jeton pour la même partie. Garder les droits enseignants séparés. Un pseudonyme et un délai d’absence ne prouvent jamais l’identité.
2. **Proposer deux parcours.** Sur un appareil personnel, [la bibliothèque](enquete-statistique/public/platform/library.js) retrouve les accès enregistrés. Sur un poste partagé, limiter la mémoire à l’onglet, proposer de conserver le code et permettre la déconnexion. Dans le catalogue statique, le lien `/<prefixe>/#parties` ouvre [Mes parties](enquete-statistique/public/platform/parties.js) dans le jeu concerné. Le catalogue ne lit aucun jeton.
3. **Protéger le code.** Le transmettre à la demande, hors projection et en HTTPS. Générer le QR localement. Le fragment de reprise est retiré de l’adresse et la validation reste explicite. Exclure les secrets des journaux, exports, classements et paramètres de requête. Limiter les essais. Prévoir le renouvellement et la révocation des anciens postes. Sans poste autorisé ni code, une partie solo est irrécupérable.
4. **Distinguer les données.** Conserver côté serveur les tirages, achats, réponses, tentatives et points. Garder son et préférences graphiques sur le poste. [Synchroniser](enquete-statistique/public/platform/progress.js) les saisies intermédiaires et les identifiants des découvertes. Fusionner les découvertes. Versionner les brouillons pour empêcher une écriture tardive de remplacer un calcul récent. Invalider les champs rendus faux par un achat ou une validation. Un brouillon ne rapporte jamais de points.
5. **Choisir le chronomètre.** Le mode `session` mesure la durée depuis le départ du participant. Le mode `active` estime le temps passé dans un onglet visible grâce à des signaux datés par le serveur. Il convient à l’entraînement individuel. Le mode `none` supprime le départage au temps. Figer la règle au démarrage. Conserver la politique historique pour les anciennes sauvegardes.
6. **Fixer les durées de conservation.** Dans l’enquête, une partie solo expire 30 jours après la dernière écriture. Une classe ouverte attend la clôture de l’enseignant, puis les résultats restent lisibles 30 jours. L’oubli sur un poste retire l’accès local et conserve le dossier serveur jusqu’à son expiration.

### Vérifier une évolution sans perdre de parties

Créer des parties de test avec la version précédente et une base temporaire. Conserver aussi les données d’un navigateur de test. Lancer la nouvelle version avec une copie de la base, sur la même origine, sans rejouer la génération. Comparer les identifiants, tirages, essais, choix verrouillés, achats, points, corrections et accès selon le rôle. Vérifier un ancien solo, une classe en attente, en cours puis clôturée. Tester ensuite la reprise par code sur un profil vierge et le redémarrage du serveur.

Exécuter les [tests de reprise](enquete-statistique/tests/recovery.test.js), le [test de classe concurrente](enquete-statistique/tests/server.test.js) et le [parcours Chromium](enquete-statistique/tests/reprise.js). Vérifier aussi un poste partagé, un code renouvelé, un conflit de brouillons et une partie expirée. Documenter les incompatibilités éventuelles de retour arrière avant toute livraison.

Les [tests de compatibilité](enquete-statistique/tests/versions.test.js) vérifient la lecture sans conversion prématurée et le refus des versions inconnues. Consulter les [règles de versionnement](docs/architecture.md#faire-évoluer-une-sauvegarde) avant de changer la forme des données ou le sens d’une étape.

### Quand partager du code entre jeux ?

Attendre un deuxième usage réel avant d’extraire un composant. Comparer les besoins des deux jeux, isoler la partie commune et exécuter les tests des deux jeux. Éviter qu’un jeu importe directement les fichiers privés d’un autre. Un premier candidat est `enquete-statistique/engine/maths/statistique/`. Si un autre jeu en a besoin, le déplacer vers `game/maths/statistique/`, adapter les imports et construire les images concernées depuis `game/` en ne copiant que les fichiers nécessaires. Chaque jeu garde son propre scénario et reste livrable séparément.

## Organisation du domaine

[jeu.openyourmath.org](https://jeu.openyourmath.org/) réunit plusieurs services indépendants derrière le Caddy d’openyourmath.org. Chaque jeu tourne dans son propre conteneur et occupe un préfixe. Tout le reste du domaine revient au catalogue.

| Adresse | Service | Source |
|---|---|---|
| `/` et tout chemin non attribué | `jeu-catalogue:3300`, pages statiques | [catalogue/](catalogue/) |
| `/enquete-statistique/` (et l’ancien `/enquete/`, redirigé) | `enquete-base:3200`, Node et SQLite | [enquete-statistique/](enquete-statistique/) |

Le routage est décrit dans le bloc jeu.openyourmath.org du [Caddyfile racine](../Caddyfile). Le fichier [dev.js](dev.js) le reproduit en local.

```sh
npm test    # catalogue et jeux
npm start   # catalogue et jeux sur http://127.0.0.1:3000/
```

Node 24 ou plus suffit, sans installation de paquets. Les tests de ce dossier ne font pas partie de `pnpm test` à la racine du dépôt. Les lancer avant chaque livraison d’un jeu ou du catalogue.

### Ajouter un jeu

1. Créer `game/<prefixe>/` avec un `server.js` qui sert ses pages sous `/<prefixe>/` avec des adresses relatives, et son API sous ce même préfixe. Le préfixe est en minuscules, sans accent. Le jeu ne doit pas utiliser la racine du domaine, réservée au catalogue. Préfixer aussi ses clés de stockage du navigateur. Pour fonctionner avec [dev.js](dev.js), respecter `HOST` et `PORT` (y compris `PORT=0`) et écrire l’URL effective sur la sortie standard dès que le serveur écoute.
2. Lui donner son conteneur, son utilisateur système, son volume éventuel et ses limites de ressources, sur le modèle de [enquete-statistique/deploy](enquete-statistique/deploy/).
3. Ajouter ses documents `pedagogie/` (voir [Documents pédagogiques d’un jeu](#documents-pédagogiques-dun-jeu)).
4. Déclarer le préfixe dans `games` de [dev.js](dev.js), puis ajouter une fiche dans [catalogue/site/index.html](catalogue/site/index.html), avec son illustration copiée dans `catalogue/site/`. Ajouter le lien « Mes parties » vers `/<prefixe>/#parties`. Placer son volet `<details class="prerequis">` après le lien du jeu, dans le même article, pour qu’il se déplie sans lancer la partie. Y décrire les prérequis sans révéler les méthodes que le jeu fait découvrir. Mettre à jour la liste attendue dans [le test du catalogue](catalogue/tests/catalogue.test.js), qui vérifie que chaque fiche mène à un jeu doté d’un serveur et d’une fiche pédagogique.
5. Ajouter les tests du nouveau jeu au script `test` de [package.json](package.json) et sa documentation au [tableau des ressources](#trouver-une-ressource). Vérifier depuis `game/` que `npm test` les exécute et que `npm start` permet d’ouvrir le jeu depuis le catalogue.
6. Ajouter au bloc jeu.openyourmath.org du Caddyfile racine un `handle` pour le préfixe, avant le `handle` final du catalogue.

### Publier une mise à jour des jeux

1. Vérifier les changements depuis la racine du dépôt. Exclure les données de séance, les sauvegardes et les travaux sans rapport avec la livraison. Mettre à jour la date affichée et le journal du jeu. Lancer les [tests](#vérifier-le-parcours-complet) et tester les images avec une étiquette de version neuve.
2. Enregistrer les fichiers de la livraison dans un commit sur `main`. Publier la même révision sur GitHub et sur la forge de l’Éducation nationale. Vérifier les deux identifiants avant de poursuivre.

```sh
git push origin main
git push gitlab main
git rev-parse main
git ls-remote origin refs/heads/main
git ls-remote gitlab refs/heads/main
```

3. Sur le VPS, vérifier la branche et l’absence de modifications locales dans le dépôt. Conserver une copie du Caddyfile en service avant le pull. Interrompre la mise à jour si les révisions divergent.

```sh
cd ~/automathproject/openyourmath-v2
git status --short --branch
git pull --ff-only origin main
git rev-parse HEAD
```

4. Comparer la révision aux deux dépôts distants. Le pull actualise les sources. Les conteneurs utilisent les images testées, transférées séparément. Vérifier que les fichiers Compose et les scripts de livraison installés correspondent au commit. Vérifier en lecture seule dans la base du jeu (`players[].seen`) qu’aucune séance de classe n’est active ; sinon, reporter la mise en service. [Sauvegarder la base](enquete-statistique/README.md#sauvegarde-et-retour-arrière) et comparer les parties avec les deux moteurs en lecture seule.
5. Pour un changement d’adresse, préparer et valider le routage avant la bascule. Un fichier monté individuellement peut rester attaché à l’ancienne copie après un pull. Lancer `./scripts/check-caddy.sh` sur le VPS, qui compare le Caddyfile du dépôt à la configuration active sans rien modifier. Pour recharger le fichier du dépôt, utiliser l’entrée standard depuis la racine du dépôt sur le VPS, après vérification des autres domaines.

```sh
docker exec -i openyourmath-v2-caddy-1 caddy validate --config - --adapter caddyfile < Caddyfile
# Lors de la bascule uniquement, après le démarrage du jeu
docker exec -i openyourmath-v2-caddy-1 caddy reload --config - --adapter caddyfile < Caddyfile
```

6. [Mettre le jeu en service](enquete-statistique/README.md#préparer-une-livraison-indépendante), activer le routage si nécessaire, vérifier les anciennes et nouvelles adresses puis mettre à jour le catalogue. Contrôler le HTTPS, le domaine principal, les accès de reprise, la conservation des parties et la santé des services. En cas d’échec, rétablir les versions précédentes et leur routage en conservant le volume de données.

### Déployer le catalogue

Le catalogue est servi par une image Caddy en lecture seule (UID 11221, 64 Mio, un quart de processeur), sans volume. Les commandes partent de `catalogue/`.

```sh
docker build -f deploy/Dockerfile -t jeu-catalogue:2026.12.20-1 .
docker run --rm -p 127.0.0.1:3300:3300 --read-only --tmpfs /tmp --cap-drop ALL --security-opt no-new-privileges jeu-catalogue:2026.12.20-1
docker save jeu-catalogue:2026.12.20-1 -o catalogue.tar
```

Sur le VPS, dans `~/jeu-catalogue` contenant `deploy/compose.yaml` et `deploy/release.sh`, charger l’image puis lancer `./deploy/release.sh 2026.12.20-1`. `./deploy/release.sh rollback` remet l’image précédente. Une modification du catalogue n’exige ni redémarrage des jeux ni rechargement de Caddy.

## Documents pédagogiques d’un jeu

Créer dans le dossier du jeu un répertoire `pedagogie/` pour la fiche et un répertoire `exercices/` pour les énigmes. Ces documents se lisent indépendamment de l’interface. Pour une classe, imprimer les exercices sans solutions. Un dépôt consultable par les élèves ne garantit pas la confidentialité du corrigé.

| Fichier | Question à laquelle il répond | Contenu à maintenir |
|---|---|---|
| `pedagogie/README.md` | Le jeu convient-il à ma classe ? | Situation, prérequis, objectifs distincts des prérequis, matériel, modalités, déroulement, barème synthétique et liens. |
| `exercices/dossiers/<uuid>.tex` | Que demande-t-on à l’élève, et qu’est-ce qui justifie la réponse ? | Une énigme par fichier, au format des exercices d’openyourmath. `\texte` porte la consigne autonome, les données avec unités et les hypothèses de modélisation. Chaque question a son `\indication` et son `\reponse`. La réponse donne tout le raisonnement : reconnaissance de la méthode, conditions de validité, calculs intermédiaires, application numérique, décision en contexte, limites, erreurs fréquentes et ce que vérifie le jeu. Préserver les choix de méthode qui font partie du jeu. |
| `exercices/qcm/<uuid>.tex` | Quelles questions de révision ? | Les QCM au format `content/qcm` d’openyourmath, exportés depuis la banque du jeu. |
| `tests/exercices.test.js` | Le corrigé est-il juste ? | Un test qui relit les données des `.tex`, recalcule chaque résultat sans le moteur du jeu, et exige l’accord entre ce recalcul, le moteur et les nombres écrits dans les corrigés. |

Le format openyourmath permet de publier les énigmes sur le site, de les ajouter à une liste et de les imprimer avec ou sans solutions. Tirer les identifiants dans l’espace commun aux exercices et aux qcm d’openyourmath et d’exobase. Documenter les dialogues, variantes, QCM et règles de points détaillées dans le répertoire `conception/` du jeu, relié à cette fiche. Pour l’enquête, il contient le cahier des charges, le scénario et barème, et la banque de QCM d’origine. Réserver le `README.md` à la racine du jeu à l’installation, aux tests et au déploiement.

## Trame d’un exercice

| Dans l’énoncé | Dans le corrigé |
|---|---|
| **Mission et question.** Quelle décision faut-il prendre ? | **Modèle.** Que représentent les variables et sous quelles conditions le raisonnement s’applique-t-il ? |
| **Données.** Quelles informations sont disponibles à cette étape ? | **Calcul.** Quelle méthode convient, comment l’appliquer et quels résultats obtient-on ? |
| **Justification.** Que doit contenir la réponse finale ? | **Interprétation.** Que peut-on affirmer, que reste-t-il à vérifier et quelle confusion faut-il éviter ? |

Lorsque les données sont générées, retenir un exemple reproductible pour chaque issue intéressante. Conserver les identifiants de tirage dans la documentation enseignante. Après une évolution, le test des exercices rejoue ces exemples et recalcule les résultats. Vérifier aussi les liens entre fiche, exercices et barème.
