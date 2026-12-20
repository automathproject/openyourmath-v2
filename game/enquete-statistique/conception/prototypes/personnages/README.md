# Personnages en 3D

## Fichiers

- `index.html` et `personnages.js` : prototype des styles procéduraux (animation stylisée, cel-shading, low-poly) comparés à la figure en blocs du jeu.
- `modele.html` : visionneuse des modèles générés, avec leurs animations. Elle lit la liste `modeles/essais.json`.
- Les trois planches PNG : dessins de référence de la colonelle Martin (en pied, rotation du visage, six vues du buste).
- `vendor/` : `GLTFLoader`, `OrbitControls` et `BufferGeometryUtils` de Three.js r180, sous licence MIT.

Servir le dossier du jeu en statique, par exemple avec `python3 -m http.server 5194` depuis `game/enquete-statistique`, puis ouvrir `/conception/prototypes/personnages/modele.html`.

## Fabrication de la colonelle du jeu

Les outils sont installés hors du dépôt, dans `~/outils` : Blender 5.3.1, et TRELLIS (Microsoft, licence MIT) dans l’environnement conda `trellis`. Une carte graphique de 16 Go suffit.

1. `TRELLIS/decouper_planche.py` détoure la planche en pied et la découpe en quatre vues.
2. `TRELLIS/gen_personnage.py` génère le corps à partir des quatre vues, puis la tête à partir des vues du buste.
3. `TRELLIS/greffer_tete.py` aligne la tête détaillée sur le corps.
4. `TRELLIS/fusionner.py` réunit les deux en un seul maillage fermé (remaillage par voxels), réduit la tête et le corps séparément, puis recuit une texture unique.
5. `TRELLIS/projeter_visage.py` projette le visage dessiné de face sur la texture, calé par 18 points de repère.
6. `TRELLIS/animer.py` pose le squelette (19 os), calcule les poids et crée les animations `repos`, `geste` et `salut`. Pour le jeu : `--texture 2048 --webp`, avec un chemin de sortie absolu, qui écrit un `.gltf`, un `.bin` et une texture WebP séparée. La politique de sécurité du jeu refuse les textures en `blob:` qu’un `.glb` produirait.

Copier ensuite les trois fichiers dans `public/models/`, en renommant la texture `colonelle.webp` et en corrigeant son `uri` dans le `.gltf`.

Un essai d’ajustement de la tête aux six vues du buste (`TRELLIS/ajuster_tete.py`) a été écarté : les raccords entre vues dégradaient le visage.
