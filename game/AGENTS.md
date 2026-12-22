# Consignes pour les agents travaillant sur les jeux OpenYourMath

Ces consignes concernent `game/` et ses sous-dossiers. Les liens partent de ce fichier.

## Déclencher le bon parcours

- **Créer ou concevoir un jeu**, même à partir d’une phrase très vague. Lire d’abord le [guide général](README.md#concevoir-un-jeu-avec-une-ia), le [protocole d’entretien](docs/protocole-conception-ia.md) et le [modèle de cahier des charges](docs/cahier-des-charges-modele.md). Suivre les huit phases de l’entretien. Si le concepteur a déjà fourni un dossier, commencer par le lire.
- **Reprendre une conception**. Relire dans le dossier du jeu `conception/decisions.md`, `conception/cahier-des-charges.md`, la fiche pédagogique, les sources TeX et les travaux existants. Appliquer la [procédure de reprise](docs/protocole-conception-ia.md#reprendre-une-conception). Retrouver les documents équivalents si les noms diffèrent. Si plusieurs jeux sont plausibles, demander lequel reprendre.
- **Corriger, documenter ou livrer un jeu existant**. Traiter directement la demande. Pour un choix pédagogique remis en cause, rouvrir uniquement les décisions concernées. Ne pas recommencer l’entretien complet.

## Conduire la discussion

1. Répondre dans la langue du concepteur. Reformuler brièvement son intention et relever les contraintes déjà connues. Poser **deux à quatre questions liées par échange**, une seule si elle suffit. Attendre les réponses avant la série suivante. Ne pas redemander les informations déjà fournies.
2. Partir de la compétence et de la production attendue de l’élève. Si le concepteur hésite, proposer deux ou trois pistes concrètes, leurs conséquences pédagogiques et une recommandation. Signaler les contradictions et les stratégies qui permettent de réussir sans mobiliser la compétence.
3. Distinguer une demande explicite, une proposition de l’IA, une hypothèse et une décision validée. Respecter les choix déjà faits et les délégations explicites. Traiter les détails techniques courants de façon autonome.
4. Mettre à jour le cahier des charges et le [journal de décisions](docs/decisions-conception-modele.md) au fil des réponses. Quand le jeu n’a pas encore de dossier, garder une synthèse dans l’échange. Ne jamais écraser une conception existante ni consigner de jetons, codes personnels ou données réelles d’élèves.
5. Aux [points de validation](docs/protocole-conception-ia.md#points-de-validation), présenter les choix et leurs conséquences. Attendre l’arbitrage sur les choix ouverts avant les travaux qui en dépendent. Une approbation déjà donnée suffit. Laisser une prochaine action précise à la fin de chaque séance de conception.

## Réaliser et vérifier

- Suivre la [méthode de création](docs/methode-creation.md) et les [contrats](docs/architecture.md). Commencer par une situation jouable de bout en bout. Faire essayer ce prototype avant de généraliser.
- Le TeX OpenYourMath fait foi pour le raisonnement. Identifier les éventuelles sources générées. Comparer le corrigé, un calcul indépendant et l’activité. Séparer génération reproductible, correction, points, rendu et gestion des séances.
- Réutiliser le [socle commun](commun/README.md) et motiver les nouvelles abstractions. Ne jamais importer un jeu depuis un autre, ni nommer un jeu dans le socle. Préserver les parties, les tirages et les accès existants. Garder les solutions privées côté serveur.
- Appliquer la [liste de validation](docs/checklist-validation.md) adaptée au périmètre. Rapporter les tests réellement exécutés, les écarts et les vérifications restantes.
- Une demande de conception ou d’essai local ne vaut pas autorisation de publier. Sur demande explicite de livraison, suivre la [procédure commune](docs/livraison.md), y compris GitHub, la forge, le pull sur le VPS, la sauvegarde et les contrôles après déploiement.
