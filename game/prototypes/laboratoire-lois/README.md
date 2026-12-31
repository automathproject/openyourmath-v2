# Laboratoire des lois

**Prototype local, ni publié ni inscrit au catalogue.** L’élève écrit une formule, tire des milliers de valeurs, compare l’histogramme à la loi visée, puis valide. Deux ateliers indépendants :

1. **Fabriquer une attente :** simuler la loi exponentielle de paramètre 2 par inversion.
2. **Moyennes d’attentes :** centrer et réduire, voir ce que la loi normale ignore pour $n$ petit, puis constater l’échec avec la loi de Cauchy.

Depuis `game/` :

```bash
npm run labo        # http://127.0.0.1:3240/laboratoire-lois/
npm test            # moteur et serveur, avec les autres jeux
npm run test:labo   # parcours dans Chromium
```

| Fichier | Rôle |
|---|---|
| `exercices/dossiers/Lb2x.tex`, `Mc2n.tex` | Énoncés et corrigés de référence, un par atelier |
| `engine/ateliers/` | Questions, erreurs prévues, corrections (privé) |
| `engine/etapes.js`, `engine/types.js` | Registre des ateliers ; barème des deux sortes d’étape (privé) |
| `engine/jugement.js` | Une formule a-t-elle la bonne loi ? (privé) |
| `engine/game.js` | Règles, vues élève et enseignant (privé) |
| `public/formule.js` | Lecture d’une formule, sans exécuter de code ; commun au navigateur et au serveur |
| `public/lois.js` | Loi normale, tirages exponentiels et de Cauchy |
| `public/vues.js`, `public/figures.js` | Expérience et graphiques de chaque étape |
| `public/ui.js` | Écrans élève et enseignant |

Une formule est jugée sur sa **loi**, pas sur son écriture : ses valeurs sur 10 000 points réguliers de $]0,1[$ sont comparées à la loi visée. Pour le théorème central limite, la comparaison se fait pour $n=2\,500$ et $n=250\,000$, avec un écart permis qui décroît en $1/\sqrt n$. Ce contrôle est sans hasard : une formule juste n’est jamais refusée par malchance. Seuls les essais de l’élève sont aléatoires.

Reprise : [cahier des charges](conception/cahier-des-charges.md), [décisions](conception/decisions.md), [fiche pédagogique](pedagogie/README.md).
