# Livrer un jeu ou le catalogue

Ce guide donne les commandes dans l’ordre pour trois cas :

- [mettre à jour un jeu](#mettre-à-jour-un-jeu) ;
- [mettre à jour le catalogue](#mettre-à-jour-le-catalogue) ;
- [installer un nouveau jeu](#installer-un-nouveau-jeu).

Les jeux ne passent ni par `pnpm release:content` ni par `scripts/deploy-server.sh`, réservés à openyourmath.org. Chaque jeu a son image, son numéro de version et sa base. L’image est construite et testée sur le poste, puis envoyée au serveur par SSH, sans registre.

## Repères

| | Enquête | Convoi | Catalogue | Laboratoire |
|---|---|---|---|---|
| Source | `game/enquete-statistique/` | `game/convoi-probabilites/` | `game/catalogue/` | `game/prototypes/laboratoire-lois/` |
| Image | `enquete-base` | `convoi-probabilites` | `jeu-catalogue` | `laboratoire-lois` |
| Répertoire sur le serveur | `~/enquete-base/deploy/` | `~/convoi-probabilites/deploy/` | `~/jeu-catalogue/deploy/` | `~/laboratoire-lois/deploy/` |
| Conteneur | `enquete-base-jeu-1` | `convoi-probabilites-jeu-1` | `jeu-catalogue-catalogue-1` | `laboratoire-lois-jeu-1` |
| Port dans le conteneur | 3200 | 3230 | 3300 | 3240 |
| Utilisateur dans le conteneur | 11220 | 11222 | 11221 | 11223 |
| Données | volume `enquete-base_donnees` | volume `convoi-probabilites_donnees` | aucune | volume `laboratoire-lois_donnees` |

Le laboratoire n’est pas terminé : il s’ouvre par lien direct et n’a pas de fiche au catalogue.

Dans le répertoire `deploy/` du serveur, `.version` contient la version en service et `.previous` celle que `rollback` remettra. Le dépôt openyourmath se trouve dans `~/automathproject/openyourmath-v2`.

Les commandes utilisent l’alias SSH `oym-vps`, à déclarer une fois dans `~/.ssh/config` avec les accès fournis par l’administrateur du serveur. Ne pas écrire ces accès dans le dépôt.

```
Host oym-vps
    HostName <adresse du serveur>
    Port <port>
    User <utilisateur>
```

Le poste doit avoir Docker, Node 24 ou plus, et la même architecture que le serveur (x86_64).

## Mettre à jour un jeu

Exemple avec l’enquête. Les commandes partent de `game/`, dans un même terminal.

### 1. Choisir la version

Le numéro est la date suivie d’un rang dans la journée : `2026.12.21-1`. Le [journal du jeu](../enquete-statistique/CHANGELOG.md) peut décrire des versions jamais installées : c’est le serveur qui fait foi. Ne jamais réutiliser un numéro déjà employé.

```sh
ssh oym-vps 'cat enquete-base/deploy/.version; docker image ls enquete-base'
VERSION=2026.12.21-2   # à adapter
```

### 2. Tester et committer

Mettre à jour le journal du jeu et la date du pied de page. Lancer les tests et, si l’interface a changé, le [parcours complet](../README.md#vérifier-le-parcours-complet). Si la forme des données change, [vérifier d’abord les parties existantes](../README.md#vérifier-une-évolution-sans-perdre-de-parties).

```sh
npm test
```

Committer les seuls fichiers de la livraison sur `main`, sans données de séance ni sauvegarde.

### 3. Construire l’image depuis le commit

L’export du commit évite d’embarquer un travail en cours. La construction part de `game/`, car l’image contient le jeu et le [socle commun](../commun/README.md).

```sh
SRC=$(mktemp -d)
git -C .. archive HEAD game | tar -x -C "$SRC"
docker build -f "$SRC/game/enquete-statistique/deploy/Dockerfile" -t "enquete-base:$VERSION" "$SRC/game"
```

### 4. Essayer l’image comme en production

Lancer l’image avec les mêmes restrictions que sur le serveur, en particulier la racine en lecture seule : un défaut de droits sur les fichiers n’apparaît que là. Le port de gauche est un port libre du poste, celui de droite est fixe.

```sh
docker run -d --rm --name essai-jeu -p 127.0.0.1:3291:3200 \
  --read-only --tmpfs /data:uid=11220 --memory=256m --cpus=0.50 --pids-limit=64 \
  --cap-drop ALL --security-opt no-new-privileges "enquete-base:$VERSION"
```

Jouer une partie sur http://127.0.0.1:3291/enquete-statistique/. Faire les essais ici : une partie d’essai en production s’ajoute à la vraie base. Puis arrêter :

```sh
docker stop essai-jeu
```

### 5. Publier la révision

Pousser sur les deux dépôts. Les trois identifiants affichés doivent être identiques.

```sh
git push origin main
git push gitlab main
git rev-parse main
git ls-remote origin refs/heads/main
git ls-remote gitlab refs/heads/main
```

### 6. Vérifier qu’aucune classe ne joue

```sh
ssh oym-vps 'docker exec -i enquete-base-jeu-1 node -' < enquete-statistique/deploy/activite.cjs
```

[Cette commande](../enquete-statistique/deploy/activite.cjs) lit la base sans l’écrire et n’affiche ni nom ni code. Si une classe a été active depuis 30 minutes, reporter la livraison. Une classe non clôturée peut aussi reprendre plus tard : vérifier que la nouvelle version sait la relire.

### 7. Envoyer l’image

```sh
docker save "enquete-base:$VERSION" | gzip | ssh oym-vps 'gunzip | docker load'
```

L’identifiant de l’image peut différer entre le poste et le serveur. Comparer les couches : les deux empreintes doivent être identiques.

```sh
docker image inspect --format '{{json .RootFS.Layers}}' "enquete-base:$VERSION" | sha256sum
ssh oym-vps "docker image inspect --format '{{json .RootFS.Layers}}' enquete-base:$VERSION | sha256sum"
```

### 8. Actualiser le serveur

```sh
ssh oym-vps 'cd automathproject/openyourmath-v2 && git status --short --branch && git pull --ff-only origin main && git rev-parse HEAD'
```

S’arrêter si le dépôt du serveur a des modifications ou si le pull est refusé. Le pull n’actualise ni les conteneurs ni les scripts installés à côté. Comparer ces derniers à ceux du dépôt :

```sh
for f in compose.yaml release.sh backup.sh; do
  ssh oym-vps "cat enquete-base/deploy/$f" | diff - "enquete-statistique/deploy/$f" && echo "$f : identique"
done
```

En cas d’écart voulu, copier le fichier du dépôt avec `scp enquete-statistique/deploy/<fichier> oym-vps:enquete-base/deploy/`.

### 9. Mettre en service

```sh
ssh oym-vps "./enquete-base/deploy/release.sh $VERSION"
```

Le script sauvegarde la base dans `deploy/backups/`, change d’image et attend que le conteneur soit sain. En cas d’échec, il remet la version précédente.

### 10. Routage, seulement si le Caddyfile a changé

[Recharger Caddy](#recharger-caddy) après la mise en service du jeu et avant celle du catalogue.

### 11. Contrôler

```sh
ssh oym-vps 'cat enquete-base/deploy/.version; docker ps --format "{{.Names}} {{.Image}} {{.Status}}"'
for u in https://openyourmath.org/api/health https://jeu.openyourmath.org/ https://jeu.openyourmath.org/enquete-statistique/; do
  curl -s -o /dev/null -w "%{http_code} $u\n" "$u"
done
```

Attendre `healthy` et trois réponses `200`. Ouvrir ensuite le jeu dans un navigateur et vérifier la date du pied de page et la reprise d’une partie existante. Supprimer enfin l’export : `rm -rf "$SRC"`.

### Revenir en arrière

```sh
ssh oym-vps './enquete-base/deploy/release.sh rollback'
```

Le retour change l’image, jamais les données. Vérifier dans le journal que la version précédente sait lire les parties écrites entre-temps. Pour restaurer une sauvegarde, suivre [les consignes de l’enquête](../enquete-statistique/README.md#sauvegarde-et-retour-arrière).

## Mettre à jour le catalogue

Le catalogue n’a pas de données : ni sauvegarde ni contrôle des séances. Le livrer **après** le jeu qu’il présente. Suivre les étapes 1 à 11 en remplaçant les noms selon les [repères](#repères), en sautant l’étape 6 et avec ces deux différences.

Essai local, sur http://127.0.0.1:3391/ :

```sh
docker run -d --rm --name essai-catalogue -p 127.0.0.1:3391:3300 \
  --read-only --tmpfs /tmp --memory=64m --cap-drop ALL \
  --security-opt no-new-privileges "jeu-catalogue:$VERSION"
```

Scripts installés : seulement `compose.yaml` et `release.sh`.

Mise en service et retour arrière :

```sh
ssh oym-vps "./jeu-catalogue/deploy/release.sh $VERSION"
ssh oym-vps './jeu-catalogue/deploy/release.sh rollback'
```

## Installer un nouveau jeu

À faire une fois le jeu [ajouté au dépôt](../README.md#ajouter-un-jeu). Dans la suite, `<service>` est le nom choisi pour l’image, le projet Compose et le répertoire du serveur. Prendre de préférence le préfixe du jeu. L’enquête fait exception pour des raisons historiques.

1. **Adapter `deploy/`** à partir de [celui de l’enquête](../enquete-statistique/deploy/). Points à changer :
   - `compose.yaml` : `name`, `image` et l’alias réseau, qui est le nom que Caddy appellera ;
   - `release.sh` : le nom de l’image dans `docker image inspect` ;
   - `Dockerfile` : l’utilisateur, le port, le chemin de santé et les fichiers copiés. Les UID 11220 à 11223 sont pris ;
   - `backup.sh` et `activite.cjs` : le service Compose et le chemin de la base. Sans données, retirer les deux, l’appel à `backup.sh` dans `release.sh` et le volume ;
   - `Dockerfile.dockerignore` : n’autoriser que le socle `commun/` et les fichiers du jeu utiles à l’exécution.
2. **Ajouter le routage** dans le bloc jeu.openyourmath.org du [Caddyfile racine](../../Caddyfile), avant le `handle` final du catalogue :

   ```
   @mon_jeu path /<prefixe> /<prefixe>/*
   handle @mon_jeu {
       reverse_proxy <alias>:<port>
   }
   ```

   Le sous-domaine existe déjà : aucun DNS à modifier.
3. **Suivre les étapes 1 à 5** de la [mise à jour](#mettre-à-jour-un-jeu), puis l’envoi de l’image (étape 7) et le pull du serveur (étape 8).
4. **Créer le répertoire du serveur**, depuis `game/` :

   ```sh
   ssh oym-vps 'mkdir -p -m 700 <service>/deploy'
   scp <prefixe>/deploy/compose.yaml <prefixe>/deploy/release.sh <prefixe>/deploy/backup.sh oym-vps:<service>/deploy/
   ssh oym-vps 'chmod +x <service>/deploy/*.sh; docker network inspect openyourmath-v2_default --format "{{.Name}}"'
   ```

   La dernière commande vérifie que le réseau de Caddy porte bien le nom attendu par `compose.yaml`. Sinon, le préciser avec `PROXY_NETWORK=<réseau>` devant `release.sh`.
5. **Mettre en service** : `ssh oym-vps "./<service>/deploy/release.sh $VERSION"`. Pour cette première fois, il n’y a ni sauvegarde préalable ni version où revenir.
6. **[Recharger Caddy](#recharger-caddy)** et vérifier que `https://jeu.openyourmath.org/<prefixe>/` répond.
7. **[Livrer le catalogue](#mettre-à-jour-le-catalogue)**, dont la fiche rend le jeu visible.
8. **Compléter les [repères](#repères)** de ce guide.

Pour retirer un jeu qui échoue à l’installation, enlever sa fiche du catalogue, puis son routage, recharger Caddy et arrêter son conteneur. Ne pas supprimer son volume sans avoir vérifié la sauvegarde.

## Recharger Caddy

Le Caddyfile sert aussi openyourmath.org et l’atelier : une erreur toucherait tous les sites. Sur le serveur, depuis `~/automathproject/openyourmath-v2`, après le pull :

```sh
./scripts/check-caddy.sh   # compare sans rien modifier
docker compose exec -T caddy caddy validate --config - --adapter caddyfile < Caddyfile
docker compose exec -T caddy caddy reload --config - --adapter caddyfile < Caddyfile
./scripts/check-caddy.sh   # doit maintenant annoncer que tout correspond
```

Passer le fichier par l’entrée standard est nécessaire : après un pull, le conteneur peut encore voir l’ancienne copie. Le rechargement ne coupe pas les connexions. Pour revenir en arrière, recharger de la même façon la version précédente, obtenue avec `git show <commit>:Caddyfile`.

## Ménage

Chaque version laisse son image sur le serveur. Garder la version en service et la précédente. Supprimer les autres une par une avec `docker image rm enquete-base:<version>`, après avoir lu `.version` et `.previous`. Ne pas utiliser `docker system prune`, qui porte sur tous les services du serveur.
