// Modèles préparés dans Blender (tools/modeles) : formes et couleurs par sommet, sans texture.
// Le fichier est chargé une fois, puis partagé entre les montages de la scène.
import * as T from "../kit/three.module.min.js";
import { GLTFLoader } from "../kit/engine/vendor/GLTFLoader.js";

let source;
export function charger() {
  source ??= new GLTFLoader()
    .loadAsync(new URL("../modeles/convoi.glb", import.meta.url).href)
    .then((g) => Object.fromEntries(g.scene.children.map((o) => {
      // Dans le fichier, chaque pièce porte le nom de son modèle en préfixe.
      for (const p of o.children) p.name = p.name.slice(o.name.length + 1);
      return [o.name, o];
    })))
    .catch((e) => {
      source = undefined;
      throw e;
    });
  return source;
}

export function modeles({ scene, assets }, sources) {
  const garder = (cle, creer) => {
    if (!assets.mats.has(cle)) assets.mats.set(cle, creer());
    return assets.mats.get(cle);
  };
  const matiere = (nom) =>
    nom === "mat"
      ? garder("modele:mat", () => new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85 }))
      : garder("modele:lumiere", () => new T.MeshBasicMaterial({ vertexColors: true }));
  const suivre = (geometrie) => assets.geos.set("modele:" + geometrie.uuid, geometrie);

  // Une copie du modèle ; ses pièces mobiles se retrouvent par leur nom.
  function placer(nom, parent = scene, x = 0, y = 0, z = 0) {
    const o = sources[nom].clone();
    o.position.set(x, y, z);
    o.traverse((m) => {
      if (!m.isMesh) return;
      suivre(m.geometry);
      m.material = matiere(m.material.name);
    });
    parent.add(o);
    return o;
  }
  // Beaucoup d’exemplaires en un seul appel de dessin : [{ x, y, z, taille, tour, teinte }].
  function semer(nom, liste) {
    const m = sources[nom].children[0], pose = new T.Object3D(), couleur = new T.Color();
    suivre(m.geometry);
    const groupe = new T.InstancedMesh(m.geometry, matiere("mat"), liste.length);
    liste.forEach((e, k) => {
      pose.position.set(e.x, e.y, e.z);
      pose.rotation.y = e.tour ?? 0;
      pose.scale.set(e.taille ?? 1, (e.taille ?? 1) * (e.etire ?? 1), e.taille ?? 1);
      pose.updateMatrix();
      groupe.setMatrixAt(k, pose.matrix);
      groupe.setColorAt(k, couleur.setScalar(e.teinte ?? 1));
    });
    assets.textures.push(groupe); // libère aussi les données d’instances
    scene.add(groupe);
    return groupe;
  }
  let degrade;
  function flou() {
    if (!degrade) {
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      const d = c.getContext("2d"), g = d.createRadialGradient(64, 64, 0, 64, 64, 64);
      for (const [r, a] of [[0, 1], [0.35, 0.62], [0.7, 0.16], [1, 0]]) g.addColorStop(r, `rgba(255,255,255,${a})`);
      d.fillStyle = g;
      d.fillRect(0, 0, 128, 128);
      degrade = new T.CanvasTexture(c);
      assets.textures.push(degrade);
    }
    return degrade;
  }
  // Bouffée de poussière, toujours face à la caméra ; son opacité se règle seule.
  function bouffee(couleur) {
    const m = new T.SpriteMaterial({ map: flou(), color: couleur, transparent: true, depthWrite: false, opacity: 0 });
    assets.textures.push(m);
    const s = new T.Sprite(m);
    s.renderOrder = 3;
    scene.add(s);
    return s;
  }
  // Tache de lumière ou d’ombre posée au sol.
  function tache(parent, x, y, z, l, p, couleur, force = 1) {
    const ombre = couleur === 0;
    const m = garder(`tache:${couleur}:${force}`, () => new T.MeshBasicMaterial({
      map: flou(), color: couleur, opacity: force, transparent: true, depthWrite: false, fog: false,
      blending: ombre ? T.NormalBlending : T.AdditiveBlending,
    }));
    const cle = "tache";
    if (!assets.geos.has(cle)) assets.geos.set(cle, new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
    const s = new T.Mesh(assets.geos.get(cle), m);
    s.position.set(x, y, z);
    s.scale.set(l, 1, p);
    s.renderOrder = ombre ? 1 : 2;
    parent.add(s);
    return s;
  }
  return { placer, semer, tache, bouffee };
}
