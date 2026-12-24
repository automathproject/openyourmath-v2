# Essai avec quelques élèves

Feuille pour l’enseignant. But : savoir combien de temps prend une mission, où les élèves bloquent, et si le jeu tient sur un téléphone.

## Avant

- **Qui :** trois à six élèves, volontaires, ayant vu la loi exponentielle (2.II.2 du polycopié). Au moins un joue sur son téléphone.
- **Quoi :** les missions 2 (Le barrage), puis 1 (Les balises). La mission 4 (La cible) s’il reste du temps et si l’indépendance (2.III.7) a été vue.
- **Combien de temps :** prévoir une heure. La durée réelle est justement ce qu’on cherche.
- **Matériel :** votre ordinateur et les appareils des élèves sur le même réseau Wi-Fi, papier et crayon. Certains réseaux d’établissement empêchent les appareils de se voir : essayer avec un téléphone avant la séance. En secours, un partage de connexion.

Lancer le jeu depuis `game/`, avec une base réservée à l’essai :

```bash
HOST=0.0.0.0 PROBA_DB=renseignement-probabilites/var/essai.sqlite npm run proba
```

Trouver l’adresse de l’ordinateur (la première affichée) :

```bash
hostname -I
```

1. Sur l’ordinateur, ouvrir `http://ADRESSE:3230` en remplaçant `ADRESSE`. Ne pas utiliser `127.0.0.1` : le QR code projeté reprend l’adresse ouverte.
2. « Espace enseignant », puis « Créer une séance ». Noter le code enseignant.
3. Cliquer sur « Bonus de rapidité » pour le **désactiver** : des élèves pressés fausseraient les durées.
4. Ouvrir la mission 2, puis « Projeter l’accès ».

Le jeu est alors visible de tout le réseau, sans chiffrement. Demander un **pseudonyme, pas un nom**, et arrêter le jeu à la fin (`Ctrl+C`).

## Pendant

Dire seulement : « Vous êtes de quart en salle de veille. Jouez la mission 2, papier autorisé. Si vous bloquez, dites-le à voix haute. » Ne pas expliquer l’écran : ce qu’il faut expliquer est ce qu’il faut corriger.

Regarder sans aider, et noter :

| Moment | À observer |
|---|---|
| Première minute | Trouvent-ils quoi faire sans aide ? |
| « Essayer sur place » | L’ouvrent-ils ? Que disent-ils y voir ? |
| Après une erreur | Lisent-ils le commentaire ? Changent-ils de raisonnement ou de case ? |
| Réponse numérique | Le champ de calcul est-il compris ? |
| Blocage | Appellent-ils le sergent ? La piste suffit-elle, ou faut-il l’adjudante ? |
| Téléphone | Gestes dans la scène, lisibilité des formules, saccades, chauffe |

## Après

Trois questions, à l’oral :

1. Qu’est-ce que cette mission vous a fait comprendre, ou revoir ?
2. À quel moment avez-vous failli abandonner ?
3. Qu’est-ce que vous enlèveriez ?

Dans l’écran enseignant, « Voir les réponses » donne les erreurs fréquentes, le temps médian et les appels radio par étape. « Exporter en CSV » donne les minutes par élève et par mission.

**Lire les durées.** Le chronomètre part à l’ouverture de la mission et s’arrête à la dernière étape : le bilan et le désaccord ne sont pas compris. Un intervalle de plus d’un quart d’heure sans réponse passe pour une pause et n’est pas compté. Le temps de lecture d’une correction compte dans l’étape suivante.

## Décider

| Constat | Suite proposée |
|---|---|
| Mission finie en 10 à 20 minutes | Garder le découpage |
| Plus de 25 minutes | Repérer l’étape la plus longue, l’alléger ou couper la mission en deux |
| Durées connues pour une mission | Caler son bonus de rapidité sur le temps médian (aujourd’hui : une estimation tirée du corrigé, 17 minutes pour la mission 2 et 15 pour la 1, dans `engine/rythme.js`) |
| Moins de la moitié réussit une étape au second essai | Revoir l’énoncé ou le commentaire d’erreur avant la difficulté |
| La même question d’interface posée deux fois | Corriger l’écran |
| Saccades sur téléphone | Baisser le seuil du mode allégé, ou ouvrir en 2D sur téléphone |

Ces seuils sont des propositions, à ajuster. Reporter les résultats au [journal](decisions.md), sans nom ni pseudonyme.
