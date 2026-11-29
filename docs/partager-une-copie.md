# Partager une copie (proposition de design)

> Statut : proposition, rien n'est implémenté. Ce document s'appuie sur les
> sessions en direct existantes ([qcm.md](qcm.md#sessions-en-direct)) et sur le
> mode Présenter de `/exercise/list`.

## Intention

En TD, les élèves rédigent sur papier. Quand une démarche mérite d'être
discutée, un élève photographie sa feuille depuis sa place, et l'enseignant
choisit quand la projeter, zoome sur une étape, puis revient à l'énoncé. La
photo ne sert que pendant la séance. Elle est effacée à la clôture, sauf si
l'enseignant l'a téléchargée.

Ce que la V1 retient :

- un seul code (et un seul QR code) valable pendant toute la séance ;
- une photo par élève et par exercice, remplaçable si elle est floue ;
- côté enseignant, trois commandes : **projeter**, **zoomer**, **télécharger** ;
- aucun compte, aucune écriture sur disque ni en base.

## Ce qui existe déjà et ce qui manque

| Existant | Réutilisé tel quel | À étendre |
|---|---|---|
| `src/lib/server/classe/sessions.js` : sessions en mémoire, codes à 6 caractères, plafonds par variables d'environnement, balayage | codes, cookies de rôle, flux SSE, plafonds, `closeSession` | une session n'est aujourd'hui qu'une suite de questions de QCM ; il faut un second **type de session** |
| `/classe` puis `/classe/<code>` : code ou QR code, puis pseudonyme | parcours d'entrée à l'identique | écran « séance de TD » côté téléphone |
| Mode **Présenter** de `/exercise/list` (diapositives par exercice, plein écran) | navigation, plein écran, indications et solutions | bouton d'ouverture de la séance, tiroir des copies, calque de projection |
| `BODY_SIZE_LIMIT=8M` (docker-compose) | suffisant pour une photo de 1 Mo | plafond plus strict dans la route d'envoi |

Deux pièges dans l'existant :

1. **L'inactivité ferme la session.** `lastActivity` n'avance qu'à l'entrée,
   à la réponse ou au pilotage. En TD, la classe peut chercher 45 minutes sans
   qu'aucun de ces événements ne survienne, et `CLASSE_INACTIVITE_MIN` (45)
   ferait tomber la séance au milieu de l'heure. Pour une séance de TD, un
   flux enseignant ouvert doit compter comme activité.
2. **Les listes mixtes écartent les exercices.** `loadQuestions()` ignore tout
   ce qui n'est pas un QCM et `createSession()` refuse une liste sans QCM. Une
   séance de TD doit au contraire partir des exercices.

## Parcours

### Enseignant (poste de projection)

1. En mode **Présenter**, un bouton **« Ouvrir aux copies »** dans la barre
   (même famille visuelle que `LiveSessionButton`) crée la séance. Le QR code
   et le code s'affichent en grand une première fois, puis restent
   accessibles dans un petit badge de coin (`ABC 23K` ; un clic le réaffiche
   en grand).
2. L'enseignant navigue normalement. À chaque changement d'exercice, la page
   envoie l'exercice courant au serveur (`pilotage`, action `exercice`,
   regroupé à 1 s près). Les téléphones présélectionnent cet exercice.
3. À l'arrivée d'une copie, **l'énoncé reste affiché**. Une pastille discrète
   apparaît sur le badge : « 1 copie reçue ». Aucune image n'est montrée
   d'office.
4. Le badge ouvre un **tiroir des copies** : une ligne par copie, groupée par
   exercice (pseudonyme, heure, « remplacée » le cas échéant). En V1 le tiroir
   **ne montre pas de vignette** : sur un écran dupliqué, la vignette serait
   projetée avant toute décision (voir [Modération](#modération)).
5. **Projeter** ouvre un calque plein écran au-dessus de la diapositive :
   - zoom à la molette, au pincement, aux touches `+` et `-`, ou par
     double-clic sur un point ; déplacement en glissant ;
   - rotation d'un quart de tour (`R`) si la photo est mal orientée ;
   - `←` et `→` passent à la copie suivante du même exercice, pour comparer
     deux méthodes ;
   - `Échap` (ou « Revenir à l'énoncé ») ferme le calque. La diapositive est
     retrouvée dans l'état laissé (indications, solution, défilement).
   - Le pseudonyme n'est pas affiché sur le calque par défaut : la copie est
     présentée comme « Copie 1, Copie 2 ». Un bouton l'affiche si l'enseignant
     le souhaite.
6. **Télécharger** enregistre la copie sous un nom explicite :
   `<liste>_ex<rang>_<pseudo>_<HHhMM>.jpg`. Voir [Nextcloud](#enregistrer-dans-le-dossier-nextcloud).
7. **Terminer la séance** (ou expiration) efface toutes les photos. Si des
   copies projetées n'ont pas été téléchargées, la confirmation le dit :
   « 2 copies projetées ne sont pas enregistrées. Terminer quand même ? »

### Élève (téléphone)

1. Code ou QR code, puis pseudonyme : le parcours actuel de `/classe`.
2. L'écran de séance affiche l'exercice en cours (« Exercice 3 — Intégrales
   de Wallis »), un sélecteur pour en choisir un autre, et deux boutons :
   **Photographier ma copie** (`<input type="file" accept="image/*" capture="environment">`)
   et **Choisir une photo**.
3. **Cadrage** : un rectangle à poignées sur la photo, la rotation d'un quart
   de tour, et un aperçu à taille réelle avec le message « Les indices et les
   exposants sont-ils lisibles ? ». Une option « Renforcer le crayon » (niveaux
   de gris et contraste) est à évaluer sur de vraies copies.
4. **Envoyer** : compression sur le téléphone, puis envoi. L'écran affiche la
   vignette de ce qui a été reçu, avec **Remplacer** et **Retirer**. Un statut
   indique « Reçue » puis « Projetée ».
5. Une mention fixe sous le bouton : « Seul l'enseignant voit votre photo.
   Elle est effacée à la fin de la séance. Photographiez seulement la feuille. »

## Architecture

### Un second type de session

```js
session.kind = 'qcm' | 'td'
```

Les deux types partagent le code, les cookies de rôle, le flux, les plafonds
et le balayage. `hostState()` et `participantState()` aiguillent sur `kind`.
Les parties propres à chaque type sortent de `sessions.js` :

```text
src/lib/server/classe/
  sessions.js   cœur commun : codes, rôles, flux, plafonds, balayage, fermeture
  qcm.js        déroulé des questions (le code actuel, déplacé)
  copies.js     stockage des photos, budget mémoire, droits
```

Une séance de TD garde :

```js
{
  kind: 'td',
  exercises: [{ uuid, rank, title }],   // titres lus en base à la création
  current: 0,                           // exercice affiché par l'enseignant
  copies: Map<copyId, {
    id, participantId, exercise, bytes: Buffer, type: 'image/jpeg',
    width, height, receivedAt, projected: false, downloaded: false,
  }>,
  accepting: true,                      // dépôt ouvert (bascule enseignant)
}
```

Clé d'unicité : `(participantId, exercise)`. Un nouvel envoi remplace le
précédent et libère sa mémoire.

**Pourquoi pas une seule séance mêlant TD et QCM dès la V1 ?** Ce serait le
bon aboutissement (un seul code pour toute l'heure, même quand l'enseignant
lance un QCM au milieu du TD). Le découpage en `qcm.js` et `copies.js`
le prépare : une séance pourrait plus tard porter les deux activités. La V1
s'en tient à deux types distincts pour ne pas toucher au déroulé des QCM, qui
fonctionne.

### Stockage : en mémoire, avec un budget

Les photos vivent dans le processus Node, comme le reste de l'état des
sessions. C'est cohérent avec l'existant (une seule instance), cela garantit
l'effacement à la clôture comme au redémarrage, et cela évite toute question
de nettoyage de fichiers.

Ordre de grandeur : à 500 Ko par photo, une séance où 30 copies sont
déposées occupe 15 Mo. Le pire cas (8 séances pleines) se borne par un
budget global :

| Variable | Défaut proposé | Effet |
|---|---|---|
| `CLASSE_COPIE_MAX_KO` | 1024 | taille maximale d'une photo à l'arrivée (le téléphone vise 500 Ko) |
| `CLASSE_COPIES_PAR_SEANCE` | 40 | copies conservées par séance |
| `CLASSE_COPIES_MO` | 96 | mémoire totale des photos, toutes séances confondues |

Au-delà d'un plafond, l'envoi est refusé avec un message clair (« La séance
a reçu trop de copies : l'enseignant peut en écarter »). On n'évince pas
silencieusement une copie : l'enseignant comptait peut-être la projeter.

Sur un VPS d'un cœur et 1 Go, 96 Mo restent raisonnables. C'est le premier
réglage à baisser si la machine est partagée.

### Compression sur le téléphone

```text
fichier ─► createImageBitmap (orientation EXIF appliquée)
        ─► recadrage + rotation sur un canvas
        ─► grand côté ramené à 2000 px au plus
        ─► canvas.toBlob('image/jpeg', q) avec q = 0,85, puis 0,75, 0,65…
           jusqu'à passer sous 500 Ko
```

- Le réencodage par le canvas **supprime les métadonnées EXIF**, dont la
  position GPS. Le serveur le vérifie quand même (ci-dessous).
- 2000 px sur le grand côté laissent lisibles des indices au crayon sur une
  demi-page. La valeur et la qualité de départ sont à **régler sur de vraies
  copies** : au crayon, sur papier quadrillé, sous l'éclairage d'une salle.
  Un jeu d'une dizaine de photos de référence servira aux tests.
- Les photos HEIC des iPhone sont décodées par Safari, qui les réencode en
  JPEG au passage.

### Routes

| Route | Rôle | Droits |
|---|---|---|
| `POST /api/classe` avec `kind: 'td'` | ouvrir une séance de TD à partir des UUID de la liste | — |
| `POST /api/classe/<code>/copie?exercice=<i>` | déposer ou remplacer sa copie (corps brut `image/jpeg`, pas de multipart) | participant |
| `DELETE /api/classe/<code>/copie?exercice=<i>` | retirer sa copie | participant |
| `GET /api/classe/<code>/copie/<id>` | image (`?telecharger=1` : `Content-Disposition: attachment`) | enseignant |
| `DELETE /api/classe/<code>/copie/<id>` | écarter une copie | enseignant |
| `POST /api/classe/<code>/pilotage` | nouvelles actions : `exercice` (index courant), `projeter` (id ou `null`), `depot` (ouvrir/fermer) | enseignant |

À l'arrivée d'une copie, le serveur :

1. lit le corps en flux et coupe au-delà de `CLASSE_COPIE_MAX_KO` ;
2. vérifie la signature JPEG (`FF D8 FF`) ;
3. retire les segments `APP1` à `APP15` (EXIF, XMP) par un simple parcours
   des marqueurs, sans dépendance de traitement d'image ;
4. applique une limite de débit par participant (un envoi toutes les 5 s) ;
5. signale la copie à l'enseignant par le flux, sans l'image.

Les réponses d'image portent `Cache-Control: no-store, private` : rien ne
reste dans un cache intermédiaire ni dans l'historique du navigateur.

### Flux temps réel

Le canal ne transporte jamais d'image, seulement des métadonnées :

- **enseignant** : `copies: [{ id, name, exercise, receivedAt, replaced, projected, downloaded }]`
  dans `hostState`, avec le regroupement existant (0,7 s) ;
- **élève** : `exercises`, `current`, `accepting`, et ses propres copies
  `mine: { [exercise]: { receivedAt, projected } }`. Jamais la liste des
  autres participants ni leurs copies.

Seul le poste de projection télécharge l'image choisie, au moment de
**Projeter**. Pour trois copies discutées, le serveur reçoit environ 1,5 Mo
et en renvoie autant.

### Enregistrer dans le dossier Nextcloud

Deux niveaux, selon le navigateur :

- **Partout** : le lien de téléchargement, avec le nom de fichier explicite.
  L'enseignant choisit le dossier Nextcloud synchronisé dans la boîte
  d'enregistrement (ou règle son navigateur pour toujours demander).
- **Chromium (Chrome, Edge)** : au premier téléchargement, « Choisir le
  dossier de la séance » (`showDirectoryPicker`). Les copies suivantes s'y
  écrivent directement, sans boîte de dialogue, jusqu'à la fin de la séance.
  Firefox et Safari retombent sur le lien ordinaire.

OpenYourMath ne parle pas à Nextcloud : c'est le client de synchronisation
du poste qui envoie le fichier. Aucun identifiant n'est demandé.

## Modération

Le risque principal est une photo déplacée projetée devant la classe.

- Rien ne s'affiche sans un geste de l'enseignant : ni la notification ni le
  tiroir ne montrent l'image en V1.
- `Échap` retire la projection immédiatement.
- **Écarter** supprime la copie. **Fermer le dépôt** (bascule `depot`)
  empêche tout nouvel envoi, par exemple pendant une correction.
- V2 : un **aperçu sur le téléphone de l'enseignant**. Un second lien d'hôte
  (QR code réservé, jeton distinct, affiché une fois) ouvrirait sur son
  téléphone la liste des copies avec vignettes, et un bouton « Projeter » qui
  pilote le poste. L'enseignant voit avant la classe, comme une télécommande.

## Données personnelles

Une photo de copie peut porter l'écriture d'un élève, voire son nom écrit en
haut de la feuille. Le design minimise ce qui est gardé :

- pas de compte, un pseudonyme choisi par l'élève ;
- aucune écriture sur disque ni en base, aucune journalisation du contenu ;
- effacement à la clôture, à l'expiration, au redémarrage, et à la demande
  de l'élève (**Retirer**) ;
- métadonnées EXIF supprimées sur le téléphone et vérifiées sur le serveur ;
- visibilité réservée au poste enseignant (cookie d'hôte), jamais aux
  autres élèves.

La page de mentions et de confidentialité devra décrire ce traitement.

## Hors V1

- Plusieurs copies côte à côte, ou une copie à côté de l'énoncé.
- Annotations au stylet sur la copie projetée.
- Aperçu sur le téléphone de l'enseignant (voir [Modération](#modération)).
- Une seule séance pour le TD et les QCM.
- Plusieurs photos par élève et par exercice (raisonnement sur deux pages).

## Découpage proposé

1. **Serveur** : extraire `qcm.js` du cœur de `sessions.js` sans changer le
   comportement (les tests `classe.test.js` doivent passer tels quels), puis
   ajouter `kind: 'td'`, `copies.js`, le budget et les routes. Corriger
   l'inactivité pour les séances de TD.
2. **Téléphone** : écran de séance de TD dans `/classe/<code>`, prise de vue,
   cadrage, compression, statut de la copie.
3. **Poste** : bouton d'ouverture dans Présenter, badge et tiroir, calque de
   projection avec zoom, téléchargement.
4. **Réglage** : calibrer la compression sur un jeu de photos réelles.

Tests à prévoir :

- `tests/build/classe.test.js` : remplacement d'une copie, plafonds par
  séance et global, droits (un élève ne lit pas l'image d'un autre, seul
  l'hôte lit une image), effacement à la clôture, retrait des segments EXIF,
  séance de TD maintenue malgré l'absence d'activité des élèves ;
- Playwright : dépôt d'une image de test par `setInputFiles`, arrivée dans le
  tiroir, projection, zoom au clavier, retour à l'énoncé.

## Questions ouvertes

1. Une séance de TD doit-elle pouvoir lancer un QCM sous le même code dès la
   V1, ou cela peut-il attendre ?
2. Le pseudonyme doit-il apparaître par défaut sur la copie projetée ?
3. Le tiroir sans vignette suffit-il, ou l'aperçu sur le téléphone de
   l'enseignant est-il nécessaire dès la V1 ?
