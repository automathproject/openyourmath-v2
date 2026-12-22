import * as T from "../../kit/three.module.min.js";
import { GLTFLoader } from "../../kit/engine/vendor/GLTFLoader.js";

// Modèle 3D de la colonelle (squelette et animations « repos », « geste », « salut »),
// produit hors du jeu : voir conception/prototypes/personnages/README.md.
const COLONELLE = new URL("../../models/colonelle.gltf", import.meta.url).href;
const HAUTEUR = 2.06; // hauteur des personnages en blocs, du sol au sommet du couvre-chef

export function characters(
  { clock, group, box, cyl, ink, white, gold, shade, assets },
  { portrait, approved },
  reduce,
) {
  let nodAt = null;
  const nod = () => {
    nodAt = performance.now();
  };
  let gesture = () => {};
  // Inclinaison de tête : hochement d'approbation (portrait) ou une fois à l'arrivée (validé).
  const tilt = (t) => {
    if (approved) return 0.14 * (1 - Math.cos(4 * Math.min(t, 1.57)));
    if (!portrait || nodAt === null || reduce) return 0;
    const k = Math.min(1, (performance.now() - nodAt) / 950);
    return 0.16 * (1 - Math.cos(2 * Math.PI * k));
  };

  function blocks(p, hat, skin, leader) {
    const uniform = leader ? 0x283c4c : 0x54644a;
    for (const a of [-1, 1]) {
      box(a * 0.145, 0.44, 0, 0.24, 0.82, 0.29, uniform, p);
      box(a * 0.145, 0.12, 0.05, 0.255, 0.24, 0.39, ink, p);
      box(a * 0.39, 1.15, 0, 0.19, 0.61, 0.29, uniform, p).rotation.z =
        a * 0.09;
      box(a * 0.42, 0.8, 0.02, 0.16, 0.2, 0.2, skin, p);
      box(a * 0.32, 1.49, 0, 0.22, 0.04, 0.3, leader ? gold : uniform, p);
    }
    box(0, 1.15, 0, 0.61, 0.74, 0.36, uniform, p);
    box(0, 0.87, 0, 0.64, 0.105, 0.38, ink, p);
    box(0, 0.87, 0.2, 0.12, 0.08, 0.035, gold, p);
    for (let j = 0; j < 3; j++)
      box(
        0.1 + j * 0.052,
        1.32,
        0.19,
        0.044,
        0.078,
        0.02,
        [0xe8644b, white, gold][j],
        p,
      );
    const head = group(0, 1.52, 0, p);
    cyl(0, 0.23, 0, 0.295, 0.22, 0.49, skin, head, 8);
    cyl(0, 0.41, -0.04, 0.307, 0.292, 0.16, 0x382820, head);
    if (leader) cyl(0, 0.26, -0.21, 0.17, 0.13, 0.29, 0x372820, head);
    for (const a of [-1, 1]) {
      box(0.11 * a, 0.245, 0.242, 0.05, 0.045, 0.032, ink, head);
      box(
        0.11 * a,
        0.305,
        0.247,
        0.097,
        0.022,
        0.035,
        0x3c2c22,
        head,
      ).rotation.z = a * 0.08;
      box(0.27 * a, 0.195, 0, 0.06, 0.12, 0.068, skin, head);
    }
    box(0, 0.17, 0.25, 0.055, 0.083, 0.05, skin, head);
    box(0, 0.094, 0.222, 0.12, 0.012, 0.02, 0x824138, head);
    cyl(0, 0.49, 0, 0.36, 0.29, 0.16, hat, head).rotation.z = leader ? 0 : 0.19;
    if (leader) box(0, 0.41, 0.235, 0.51, 0.04, 0.28, ink, head);
    box(0, 0.48, 0.31, 0.07, 0.07, 0.025, gold, head);
    return head;
  }

  // La colonelle : figure en blocs tant que le modèle n'est pas chargé (ou s'il manque),
  // puis modèle animé. Un volume invisible, posé dès la construction, reste la cible du clic :
  // le relevé des surfaces cliquables est fait une seule fois, avant la fin du chargement.
  function colonel(p, hat, skin) {
    const fallback = group(0, 0, 0, p);
    const head = blocks(fallback, hat, skin, true);
    let bone = null,
      mixer = null,
      actions = {},
      current = null,
      last = 0;
    const hit = new T.Mesh(
      new T.CylinderGeometry(0.42, 0.42, HAUTEUR, 10),
      new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
    );
    hit.position.y = HAUTEUR / 2;
    p.add(hit);
    assets.geos.set("colonel:hit", hit.geometry);
    assets.mats.set("colonel:hit", hit.material);
    let gone = false,
      loaded = null;
    // Libéré avec les autres ressources de la scène, même si le chargement finit après.
    assets.textures.push({
      dispose() {
        gone = true;
        mixer?.stopAllAction();
        if (loaded) dispose(loaded);
      },
    });
    new GLTFLoader().load(
      COLONELLE,
      (gltf) => {
        if (gone) return dispose(gltf.scene);
        const model = (loaded = gltf.scene);
        const size = new T.Box3().setFromObject(model).getSize(new T.Vector3());
        model.scale.setScalar(HAUTEUR / size.y);
        model.traverse((o) => {
          if (o.isMesh) o.frustumCulled = false; // boîte englobante figée au repos
          if (o.isBone && o.name === "tete") bone = o;
        });
        // Masquée et non retirée : le relevé du clic garde ses blocs, qu'il ignore une fois cachés.
        fallback.traverse((o) => (o.visible = false));
        p.add(model);
        mixer = new T.AnimationMixer(model);
        for (const clip of gltf.animations)
          actions[clip.name] = mixer.clipAction(clip);
        for (const name of ["geste", "salut"])
          if (actions[name]) {
            actions[name].setLoop(T.LoopOnce, 1);
            actions[name].clampWhenFinished = true;
          }
        mixer.addEventListener("finished", (e) => {
          if (e.action !== actions.repos) play("repos", 0.4);
        });
        play(approved && !reduce ? "salut" : "repos", 0);
        if (reduce) mixer.update(0);
        gesture = () => {
          if (!reduce) play("geste", 0.3);
        };
      },
      undefined,
      () => {}, // modèle absent ou illisible : la figure en blocs reste
    );
    function play(name, fade) {
      const next = actions[name];
      if (!next) return;
      next.reset().setEffectiveWeight(1).play();
      if (current && current !== next) current.crossFadeTo(next, fade, false);
      current = next;
    }
    function dispose(root) {
      root.traverse((o) => {
        if (!o.isMesh) return;
        o.geometry.dispose();
        for (const m of [o.material].flat()) {
          m.map?.dispose();
          m.dispose();
        }
      });
    }
    clock.push((t) => {
      if (!mixer) return void (head.rotation.x = tilt(t));
      if (!reduce) mixer.update(Math.min(Math.max(t - last, 0), 0.1));
      last = t;
      // Le salut tient lieu d'approbation ; le hochement ne sert qu'au portrait.
      const a = approved ? 0 : tilt(t);
      if (bone && a) bone.rotateX(a);
    });
    return p;
  }

  function person(x, z, hat, skin, leader = false) {
    const p = group(x, 0, z);
    shade(x, z, 0.58, 0.34);
    if (leader) return colonel(p, hat, skin);
    blocks(p, hat, skin, false);
    return p;
  }
  return { person, nod, gesture: (id) => id === "colonel" && gesture() };
}
