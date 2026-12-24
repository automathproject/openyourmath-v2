# Modèles 3D du convoi

Les modèles sont décrits par du code, d’après [les planches](../../conception/references-3d/README.md). Blender 5.3 les assemble et écrit `public/modeles/convoi.glb`, sans texture. Depuis le dossier du jeu :

```bash
blender --background --python tools/modeles/convoi.py
```

- `atelier.py` : formes à facettes, arêtes éclaircies, ombres de contact calculées par lancer de rayons et cuites dans les couleurs, export.
- `convoi.py` : le camion, la barrière, la guérite, les sapins, les rochers et la borne, en mètres, puis leur échelle dans la vallée. C’est lui qu’on lance.
- `lieux.py` : les objets des autres missions et le poste d’arrivée.

Le jeu retrouve les pièces par leur nom (`bras`, `verre`, `roue-…`), écrit dans le fichier avec celui du modèle en préfixe (`barriere-bras`) pour qu’il reste unique, et choisit la matière par le sien : `mat` est éclairée, `lumiere` ne l’est pas, `feu` prend la couleur du feu. [Le test](../../tests/modeles.test.js) contrôle ces noms et le poids du fichier.

Pour ajouter un modèle : écrire une fonction qui renvoie ses pièces, l’inscrire dans `modeles()` de `lieux.py` avec son échelle et dans le test, régénérer, puis le placer avec `placer` ou `semer` ([modeles.js](../../public/scene/modeles.js)).
