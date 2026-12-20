# La balance · cahier des charges du prototype

**Périmètre.** Une seule situation fixe pour la [classe de quatrième](../pedagogie/README.md). Le joueur observe deux plateaux, propose la masse commune des boîtes et utilise le sens du déséquilibre pour réviser son choix. Une courte correction conclut la partie. Le dessin SVG, le texte et la touche Entrée suffisent, sans son ni WebGL.

**Activité.** L’étape `equation-01` présente les coefficients de [zBqK](../exercices/dossiers/zBqK.tex). La valeur `x` est une masse entière positive ou nulle en kg, comparée exactement. Le serveur garde la solution. Le dessin est schématique, l’inclinaison indique uniquement le sens de l’écart.

| Essai | Retour | Points |
|---|---|---|
| Champ vide, saisie non numérique, fraction non entière ou nombre négatif | Saisie à corriger | Aucun essai décompté |
| 3 ou 5 | Trop léger ou trop lourd, rappel de la soustraction | 2 points de moins à la réussite |
| 4 au premier essai | Équilibre et vérification | 10 |
| 4 après une erreur | Même bilan mathématique | 8 |
| 4 après au moins quatre erreurs | Même bilan mathématique | 2 |
| Nouvel envoi après réussite | Refusé | Inchangés |

**Séances.** Le solo démarre immédiatement. En classe, le professeur ouvre la question, suit pseudonymes, erreurs et points puis clôture. Le temps ne départage personne. Un code personnel retrouve le brouillon de `x`, le dernier retour et les points. Une réussite efface le brouillon. Une séance clôturée reste consultable pendant 30 jours, une partie solo pendant 30 jours après la dernière écriture. Sans accès mémorisé ni code, la reprise est impossible depuis cette interface.

**Limites.** Jeu `exemple-algebre`, schéma 1, scénario 1, préfixe `/algebre/`. Utiliser le [parcours de validation](../README.md#faire-une-partie). L’exemple se limite à l’usage local. La publication, le QR, l’export des résultats, le dépannage par l’enseignant et la génération de variantes restent hors périmètre.
