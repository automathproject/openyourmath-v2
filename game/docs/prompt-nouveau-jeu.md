# Démarrer ou reprendre la conception avec une IA

Copier le bloc adapté à la demande. Une idée en une phrase suffit. Si l’IA a accès au dépôt, l’inviter à travailler dans `game/`. Sinon, joindre les [consignes](../AGENTS.md), le [protocole](protocole-conception-ia.md), le [modèle de cahier des charges](cahier-des-charges-modele.md) et le [modèle de journal](decisions-conception-modele.md). Pour une reprise, préférer les documents déjà remplis.

## Nouveau jeu

```text
Je souhaite créer un jeu OpenYourMath. Mon idée de départ est [thème, exercice, univers ou « à définir ensemble »].

Lis game/AGENTS.md, game/README.md et game/docs/protocole-conception-ia.md, ou les documents joints. Si des ressources te manquent, précise lesquelles et commence par ce qui est déjà connu.

Conduis l’entretien en français. Reformule mon idée, puis pose deux à quatre questions utiles à la fois, une seule si elle suffit. Commence par les élèves, la compétence visée et ce qui prouvera qu’elle est acquise. Attends mes réponses et adapte la suite. Si j’hésite, propose des options argumentées. Signale les incohérences et distingue tes hypothèses de mes choix.

Tiens à jour le cahier des charges et le journal de conception. Soumets-moi les décisions structurantes avant de réaliser ce qui en dépend. Gère les détails techniques courants. Pars des exercices TeX de référence et prévois une première situation jouable, corrigée et reprenable sans compte. Fais-moi essayer le prototype avant de généraliser. Ne publie rien sans demande explicite.

Pour commencer, limite-toi à la synthèse et aux premières questions encore ouvertes. Si tout est déjà précisé, présente le premier livrable à valider.
```

## Reprise dans une autre conversation

```text
Reprends la conception du jeu OpenYourMath [nom ou dossier du jeu].

Relis game/AGENTS.md, le protocole de conception et, dans le dossier du jeu, conception/decisions.md, conception/cahier-des-charges.md, la fiche pédagogique, les exercices TeX et les travaux existants. Utilise les pièces jointes si tu n’as pas accès au dépôt.

Résume ce qui a été décidé, ce qui a été testé et ce qui reste ouvert. Ne me redemande pas les choix acquis. Signale les contradictions éventuelles. Reprends à la prochaine action convenue ou pose la première question qui bloque réellement la suite. Respecte les validations et le périmètre de publication déjà consignés. Mets à jour le journal avant de terminer.
```

Une IA sans accès aux fichiers peut produire une synthèse à enregistrer. Pour le développement, lui fournir aussi la [méthode technique](methode-creation.md), les [contrats](architecture.md) et les [contrôles](checklist-validation.md).
