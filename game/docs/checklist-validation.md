# Validation d’un jeu

Pour chaque version, consigner le jeu, les versions du schéma et du scénario, la date, la commande, le résultat et les écarts acceptés. Adapter les vérifications aux fonctionnalités retenues. Utiliser une base temporaire et des profils de test séparés.

## Mathématiques

- [ ] Relire le TeX et vérifier l’accord entre le corrigé, un calcul indépendant et l’activité.
- [ ] Tester solution, erreur, saisie invalide, unités et bornes de tolérance.
- [ ] Pour un tirage, comparer à une référence antérieure à graine et paramètres identiques.
- [ ] Si publication scolaire, relire les PDF avec et sans corrigés.

## Parcours

- [ ] Terminer une partie avec la représentation la plus simple puis avec la représentation enrichie.
- [ ] Vérifier clavier, écran étroit, tactile et fonctionnement sans son. Tester le repli sans WebGL si nécessaire.
- [ ] Vérifier les points après nouvel envoi, achat, correction et annulation applicables.
- [ ] Fermer en cours de saisie. Reprendre sur le même navigateur puis sur un profil vierge. Comparer tirages, brouillons, découvertes, temps et score.
- [ ] Vérifier un conflit de brouillons, une connexion interrompue, un poste partagé, une révocation, une expiration et un code perdu.

## Séances et mise à jour

- [ ] Avec deux élèves, tenter une commande enseignant depuis un poste joueur. Contrôler la confidentialité des vues, des exports et du journal.
- [ ] Démarrer, envoyer simultanément deux réponses, clôturer, reprendre en lecture seule.
- [ ] Avant modification, produire les sauvegardes et captures témoins. Après chaque étape, lancer les tests, rouvrir les mêmes parties et comparer les vues par rôle.
- [ ] Redémarrer avec la même base. Vérifier une ancienne partie et le refus sans écriture d’un format inconnu.
- [ ] Vérifier le catalogue, les chemins publics, la séparation du serveur et les liens de documentation.
- [ ] Pour une livraison, [publier la même révision](livraison.md#5-publier-la-révision) sur GitHub et la forge, effectuer le pull sur le VPS et comparer les trois identifiants de commit.
- [ ] Pour une livraison, suivre le [guide](livraison.md) : construire l’image depuis le commit, l’essayer en lecture seule, vérifier qu’aucune classe ne joue et documenter le retour arrière. Consigner séparément la décision de déployer.

Les [commandes du guide](../README.md#vérifier-le-parcours-complet) couvrent les tests automatisés de l’enquête. La [comparaison visuelle](../README.md#comparer-le-rendu-avant-et-après-une-modification) complète le contrôle des interactions.
