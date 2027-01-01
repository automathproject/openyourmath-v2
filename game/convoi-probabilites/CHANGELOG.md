# Historique des versions du Convoi

Chaque version correspond à une image `convoi-probabilites:<version>` installée sur le serveur, de la plus récente à la plus ancienne. Pour une nouvelle version, ajouter une entrée en tête et mettre à jour la date de l’accueil dans [public/ui.js](public/ui.js). Suivre le [guide de livraison](../docs/livraison.md#mettre-à-jour-un-jeu).

## 2027.01.01-1, 1er janvier 2027

**Personnages dans le socle commun.** Les dessins, le tirage et la boîte pour les composer servent maintenant à d’autres jeux. Rien ne change à l’écran.

**Vue 3D.** Les matières sont préparées avant la première image, avec le moteur commun.

**Compatibilité.** Aucun changement de données.

**Retour arrière.** Revenir à l’image 2026.12.29-1 et recharger les onglets suffit.

## 2026.12.29-1, 29 décembre 2026

**Retrouver sa partie.** Qui rejoint un défi sans mémoriser sa partie reçoit aussitôt son code de reprise, à copier ou à noter. Le lien du défi propose « J’ai déjà une partie ». Quitter une partie non mémorisée, même en solo ou en classe, rappelle le code et demande confirmation. Une partie peut être mémorisée après coup.

**Compatibilité.** Aucun changement de données. Un joueur déjà entré sans mémoriser sa partie voit son code au prochain chargement de la page, si son onglet est resté ouvert.

**Retour arrière.** Revenir à l’image 2026.12.28-1 et recharger les onglets suffit.

## 2026.12.28-1, 28 décembre 2026

**Des défis de six mois.** Un défi peut durer jusqu’à 180 jours, contre 7 auparavant. L’organisateur prolonge un défi d’au moins un jour par 1, 7 ou 30 jours.

**Compatibilité.** Aucun changement de données : les défis en cours peuvent être prolongés jusqu’à la nouvelle limite.

**Retour arrière.** Un défi déjà prolongé au-delà de 7 jours garde sa date de fin, mais ne peut plus être prolongé.

## 2026.12.25-2, 25 décembre 2026

**Suivre les joueurs d’un défi.** Un bouton à côté du temps restant donne à l’organisateur l’avancée de chacun, mission par mission, même s’il joue. La même fenêtre mène au bilan des réponses et à l’export CSV à la fin du défi.

**Compatibilité.** Aucun changement de données : les défis en cours gardent leurs parties et gagnent le suivi.

**Retour arrière.** Revenir à l’image 2026.12.25-1 et recharger les onglets suffit.

## 2026.12.25-1, 25 décembre 2026

**Première mise en ligne.** Onze missions, huit désaccords, nuit finale et carnet. En solo, en classe avec un écran enseignant, ou en défi. Vue 3D et vue 2D, voix des personnages, appels radio, personnage à composer.

**Retour arrière.** Aucune version antérieure. Pour retirer le jeu, enlever sa fiche du catalogue, puis son routage, et arrêter son conteneur sans supprimer son volume.
