import * as T from "../../kit/three.module.min.js";
import { mergeStatic } from "../../kit/engine/graphics/merge.js";
import { GLTFLoader } from "../../kit/engine/vendor/GLTFLoader.js";

// Modèle 3D de la colonelle (squelette et animations « repos », « geste », « salut »),
// produit hors du jeu : voir conception/prototypes/personnages/README.md.
const COLONELLE = new URL("../../models/colonelle.gltf", import.meta.url).href;
const HAUTEUR = 2.06; // hauteur de tous les personnages, du sol au sommet du couvre-chef

export function characters(
  { clock, group, box, mesh, geo, glow, gold, shade, assets, paint },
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

  // Un militaire, en volumes doux : treillis à poches, ceinturon, rangers, visage
  // modelé. role : couvre-chef, grade, coiffure et geste. Rend la tête, à incliner.
  const UP = new T.Vector3(0, 1, 0);
  const soft = (color) => paint(color, "", { flatShading: false });
  const tone = (color, u) => new T.Color(color).multiplyScalar(u).getHex();
  const ball = (r, n = 10) => geo(T.SphereGeometry, r, n, Math.round(n * 0.7));
  function soldier(p, hat, skin, role) {
    const {
      cover = "beret", rank = 0, moustache, glasses, leader,
      hair = 0x2b1d16, pose = "rest", jacket = leader ? 0x7a6d5f : 0x62704f,
    } = role;
    const trousers = tone(jacket, 0.86),
      seam = tone(jacket, 0.72),
      black = 0x1b1c1f;
    const part = (g, color, x, y, z, parent = p, scale) => {
      const o = mesh(g, typeof color === "object" ? color : soft(color), x, y, z, parent);
      if (scale) o.scale.set(...scale);
      return o;
    };
    // Membre : tronc de cône entre deux articulations, arrondi au départ.
    const limb = (a, b, r0, r1, color, parent = p) => {
      const u = new T.Vector3(...a),
        w = new T.Vector3(...b).sub(u),
        len = +w.length().toFixed(3);
      const o = part(geo(T.CylinderGeometry, r1, r0, len, 9), color, ...u.addScaledVector(w, 0.5).toArray(), parent);
      o.quaternion.setFromUnitVectors(UP, w.normalize());
      part(ball(r0, 9), color, ...a, parent);
      return o;
    };
    for (const a of [-1, 1]) {
      // Rangers : semelle, bout rond, tige lacée ; pantalon resserré dessus.
      box(a * 0.115, 0.02, 0.05, 0.13, 0.04, 0.32, 0x0d0e10, p);
      part(ball(0.08), black, a * 0.115, 0.075, 0.115, p, [0.82, 0.72, 1.25]);
      part(ball(0.07), black, a * 0.115, 0.075, -0.03, p, [0.88, 0.8, 1]);
      part(geo(T.CylinderGeometry, 0.07, 0.062, 0.2, 12), black, a * 0.113, 0.19, -0.01);
      for (let j = 0; j < 3; j++) box(a * 0.113, 0.15 + j * 0.05, 0.057, 0.06, 0.012, 0.012, 0x54524c, p);
      part(geo(T.CylinderGeometry, 0.083, 0.076, 0.07, 12), trousers, a * 0.112, 0.31, -0.01);
      limb([a * 0.108, 0.56, 0.01], [a * 0.112, 0.31, -0.01], 0.084, 0.078, trousers);
      limb([a * 0.095, 0.95, 0], [a * 0.108, 0.56, 0.01], 0.118, 0.086, trousers);
      box(a * 0.2, 0.7, 0, 0.03, 0.17, 0.13, tone(trousers, 0.92), p);
      box(a * 0.205, 0.78, 0, 0.034, 0.04, 0.14, seam, p);
    }
    part(ball(0.19), trousers, 0, 0.97, 0, p, [1.05, 0.62, 0.72]);
    // Veste, d'un seul tenant : basque, taille, poitrine, épaules.
    const key = "veste:" + (leader ? 1 : 0);
    if (!assets.geos.has(key)) {
      const profile = [[0, 0.88], [0.222, 0.88], [0.22, 0.96], [0.2, 1.06], [0.218, 1.2], [0.242, 1.36], [0.236, 1.46], [0.17, 1.54], [0.08, 1.58], [0, 1.59]];
      assets.geos.set(key, new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r * (leader ? 0.93 : 1), y)), 20));
    }
    part(assets.geos.get(key), jacket, 0, 0, 0, p, [1, 1, 0.64]);
    part(geo(T.CylinderGeometry, 0.213, 0.217, 0.065, 20), 0x25282b, 0, 1.06, 0, p, [1, 1, 0.66]);
    box(0, 1.06, 0.146, 0.075, 0.055, 0.02, 0xb9a25c, p);
    box(0, 1.27, 0.15, 0.014, 0.4, 0.014, seam, p).rotation.x = -0.05;
    for (const a of [-1, 1]) {
      box(a * 0.108, 1.31, 0.14, 0.115, 0.12, 0.025, tone(jacket, 1.06), p).rotation.set(-0.06, a * 0.28, 0);
      box(a * 0.108, 1.375, 0.146, 0.125, 0.035, 0.028, seam, p).rotation.set(-0.06, a * 0.28, 0);
      box(a * 0.115, 0.965, 0.122, 0.12, 0.1, 0.025, tone(jacket, 0.96), p).rotation.y = a * 0.3;
      box(a * 0.045, 1.545, 0.082, 0.075, 0.075, 0.02, tone(jacket, 1.08), p).rotation.set(-0.5, 0, a * 0.55);
      // Patte d'épaule et galons.
      box(a * 0.175, 1.545, 0, 0.13, 0.022, 0.085, leader ? 0x1c1c1e : seam, p).rotation.z = -a * 0.4;
      if (leader) for (let j = 0; j < 5; j++) box(a * (0.135 + j * 0.019), 1.572 - j * 0.0075, 0, 0.009, 0.01, 0.084, gold, p).rotation.z = -a * 0.4;
    }
    box(0, 1.41, 0.158, 0.07, 0.075, 0.012, 0x23271f, p);
    for (let j = 0; j < rank; j++)
      for (const a of [-1, 1]) box(a * 0.014, 1.42 - j * 0.022, 0.167, 0.034, 0.01, 0.006, gold, p).rotation.z = a * 0.6;
    [0x2f55a8, 0xf1ead8, 0xc53a30].forEach((c, j) => box(0.085 + j * 0.018, 1.405, 0.168 - j * 0.004, 0.017, 0.024, 0.008, c, p));

    // Bras : épaule, coude, poignet. Repère du personnage, sa droite en -x.
    const poses = {
      rest: { [-1]: [[-0.3, 1.19, -0.02], [-0.3, 0.95, 0.05]], 1: [[0.3, 1.19, -0.02], [0.3, 0.95, 0.05]] },
      belt: { [-1]: [[-0.36, 1.2, -0.05], [-0.2, 1.05, 0.14]], 1: [[0.36, 1.2, -0.05], [0.2, 1.05, 0.14]] },
      board: { [-1]: [[-0.31, 1.18, 0.02], [-0.12, 1.16, 0.25]], 1: [[0.31, 1.18, 0], [0.13, 1.1, 0.24]] },
      radio: { [-1]: [[-0.37, 1.24, 0.1], [-0.165, 1.55, 0.14]], 1: [[0.31, 1.18, 0], [0.16, 1.08, 0.2]] },
    };
    poses.tablet = poses.board;
    for (const a of [-1, 1]) {
      const [elbow, wrist] = (poses[pose] ?? poses.rest)[a];
      const shoulder = [a * 0.225, 1.45, 0];
      limb(shoulder, elbow, 0.083, 0.066, jacket);
      limb(elbow, wrist, 0.066, 0.052, jacket);
      const dir = new T.Vector3(...wrist).sub(new T.Vector3(...elbow)).normalize();
      const end = new T.Vector3(...wrist);
      const cuff = part(geo(T.CylinderGeometry, 0.055, 0.057, 0.04, 12), seam, ...end.toArray());
      cuff.quaternion.setFromUnitVectors(UP, dir);
      const palm = part(ball(0.05), skin, ...end.clone().addScaledVector(dir, 0.062).toArray(), p, [0.72, 1.15, 0.95]);
      palm.quaternion.setFromUnitVectors(UP, dir);
      const tips = part(ball(0.042), skin, ...end.clone().addScaledVector(dir, 0.108).toArray(), p, [0.7, 1, 0.95]);
      tips.quaternion.copy(palm.quaternion);
      part(ball(0.02, 8), skin, wrist[0] - a * 0.035 + dir.x * 0.06, wrist[1] + dir.y * 0.06, wrist[2] + dir.z * 0.06 + 0.025);
      if (a > 0) {
        // Écusson tricolore sur la manche.
        const mid = shoulder.map((v, i) => v + (elbow[i] - v) * 0.42);
        [0x2f55a8, 0xf1ead8, 0xc53a30].forEach((c, j) => box(mid[0] + 0.07, mid[1], mid[2] + 0.018 - j * 0.018, 0.014, 0.05, 0.018, c, p));
      }
    }
    if (pose === "board" || pose === "tablet") {
      const b = group(0, 1.2, 0.33, p);
      b.rotation.x = -0.62;
      if (pose === "tablet") {
        box(0, 0, 0, 0.34, 0.25, 0.022, 0x1c232c, b);
        box(0, 0, 0.013, 0.3, 0.21, 0.004, glowing(0x77efe0), b);
        for (let j = 0; j < 4; j++) box(-0.1 + j * 0.065, -0.05 + 0.02 * (j % 3), 0.017, 0.03, 0.05 + 0.03 * (j % 3), 0.003, glowing(0x0d5a5c), b);
      } else {
        box(0, 0, 0, 0.25, 0.33, 0.016, 0x7d5a3a, b);
        box(0, -0.01, 0.011, 0.22, 0.28, 0.006, 0xf5efdc, b);
        for (let j = 0; j < 6; j++) box(-0.01, 0.08 - j * 0.035, 0.016, 0.17 - 0.05 * (j % 2), 0.008, 0.002, 0x5a6470, b);
        box(0, 0.145, 0.018, 0.1, 0.03, 0.016, 0x9aa3a8, b);
      }
    }
    if (pose === "radio") {
      // Poste dorsal, antenne fouet, combiné à l'oreille.
      box(0, 1.27, -0.23, 0.32, 0.4, 0.15, 0x4a5638, p);
      box(0, 1.48, -0.23, 0.33, 0.05, 0.16, 0x33402a, p);
      limb([0.12, 1.5, -0.25], [0.15, 2.3, -0.3], 0.01, 0.004, 0x22262a);
      const handset = limb([-0.15, 1.6, 0.13], [-0.155, 1.79, 0.03], 0.02, 0.02, 0x22262a);
      part(ball(0.034, 10), 0x22262a, -0.155, 1.79, 0.03);
      handset.updateMatrix();
      for (const a of [-1, 1]) box(a * 0.13, 1.42, 0.135, 0.045, 0.3, 0.02, 0x33402a, p).rotation.x = -0.1;
    }

    // Tête.
    part(geo(T.CylinderGeometry, 0.062, 0.072, 0.13, 12), skin, 0, 1.6, 0.002);
    const head = group(0, 1.65, 0.005, p);
    const shadow = tone(skin, 0.74);
    part(ball(0.13, 18), skin, 0, 0.125, 0, head, [0.88, 1.06, 0.98]);
    part(ball(0.095, 14), skin, 0, 0.055, 0.03, head, [0.9, 0.82, 0.98]);
    for (const a of [-1, 1]) {
      part(ball(0.03, 10), skin, a * 0.115, 0.1, -0.002, head, [0.5, 1.1, 0.75]);
      part(ball(0.021, 10), 0xf3eee2, a * 0.044, 0.118, 0.108, head, [1.05, 0.72, 0.6]);
      part(ball(0.0115, 8), 0x23180f, a * 0.043, 0.118, 0.1195, head, [1, 1.05, 0.5]);
      box(a * 0.045, 0.133, 0.119, 0.05, 0.008, 0.012, shadow, head).rotation.z = -a * 0.06;
      box(a * 0.047, 0.15, 0.119, 0.056, 0.012, 0.014, hair, head).rotation.set(0, a * 0.25, -a * 0.12);
      part(ball(0.03, 12), skin, a * 0.055, 0.082, 0.088, head, [1.1, 0.8, 0.7]);
      box(a * 0.107, 0.13, 0.03, 0.016, 0.075, 0.05, hair, head);
    }
    part(ball(0.02, 10), skin, 0, 0.085, 0.13, head, [0.95, 0.85, 1.05]);
    limb([0, 0.128, 0.118], [0, 0.09, 0.132], 0.011, 0.013, skin, head);
    box(0, 0.043, 0.121, 0.052, 0.008, 0.008, 0x8a4438, head);
    box(0, 0.034, 0.119, 0.038, 0.007, 0.008, tone(skin, 0.88), head);
    if (moustache) for (const a of [-1, 1]) part(ball(0.02, 10), hair, a * 0.018, 0.06, 0.124, head, [1.25, 0.5, 0.6]).rotation.z = -a * 0.3;
    if (glasses) {
      for (const a of [-1, 1]) {
        part(geo(T.TorusGeometry, 0.029, 0.0035, 6, 18), 0x1a1c20, a * 0.044, 0.117, 0.129, head);
        box(a * 0.098, 0.12, 0.07, 0.005, 0.007, 0.12, 0x1a1c20, head).rotation.y = a * 0.35;
      }
      box(0, 0.121, 0.131, 0.03, 0.005, 0.005, 0x1a1c20, head);
    }
    // Cheveux courts, sous le couvre-chef.
    const dome = geo(T.SphereGeometry, 0.136, 18, 9, 0, Math.PI * 2, 0, Math.PI * 0.55);
    part(dome, hair, 0, 0.13, -0.008, head, [0.9, 1.05, 0.98]).rotation.x = -0.42;
    if (leader) part(ball(0.06, 12), hair, 0, 0.09, -0.135, head);
    const badge = (x, y, z) => part(ball(0.016, 8), gold, x, y, z, head, [1, 1.2, 0.5]);
    if (cover === "beret") {
      part(geo(T.CylinderGeometry, 0.127, 0.127, 0.03, 20), 0x1b1c1f, 0, 0.185, -0.005, head, [0.94, 1, 1.02]).rotation.x = -0.1;
      const crown = part(ball(0.15, 20), hat, -0.028, 0.222, -0.012, head, [1.06, 0.42, 1.04]);
      crown.rotation.set(-0.08, 0, 0.26);
      part(ball(0.07, 12), hat, -0.125, 0.185, 0.0, head, [0.7, 0.85, 1.25]).rotation.z = 0.3;
      badge(0.055, 0.222, 0.117);
    } else if (cover === "cap") {
      part(geo(T.CylinderGeometry, 0.128, 0.13, 0.05, 20), tone(hat, 0.7), 0, 0.19, -0.004, head, [0.95, 1, 1.02]);
      part(geo(T.CylinderGeometry, 0.142, 0.13, 0.075, 20), hat, 0, 0.25, -0.004, head, [0.96, 1, 1.03]);
      part(ball(0.142, 18), hat, 0, 0.285, -0.004, head, [0.96, 0.18, 1.03]);
      const visor = part(geo(T.CylinderGeometry, 0.115, 0.125, 0.012, 20), 0x191b1f, 0, 0.176, 0.085, head, [0.95, 1, 0.85]);
      visor.rotation.x = 0.2;
      badge(0, 0.243, 0.137);
    } else if (cover === "helmet") {
      part(geo(T.SphereGeometry, 0.168, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), hat, 0, 0.158, -0.012, head, [0.93, 1.02, 1.04]);
      part(geo(T.TorusGeometry, 0.163, 0.01, 6, 24), tone(hat, 0.72), 0, 0.13, -0.012, head, [0.94, 1.05, 1]).rotation.x = Math.PI / 2;
      for (const a of [-1, 1]) limb([a * 0.118, 0.13, 0.02], [a * 0.05, -0.005, 0.075], 0.007, 0.007, 0x26291f, head);
    } else if (cover === "cook") {
      part(geo(T.CylinderGeometry, 0.132, 0.128, 0.09, 20), hat, 0, 0.215, -0.004, head);
      for (let j = 0; j < 6; j++) part(ball(0.075, 12), hat, 0.075 * Math.cos(j * 1.05), 0.305, 0.075 * Math.sin(j * 1.05), head);
      part(ball(0.09, 12), hat, 0, 0.33, 0, head);
    }
    return head;
  }
  function glowing(color) {
    const key = "lumineux:" + color;
    if (!assets.mats.has(key)) assets.mats.set(key, glow(color));
    return assets.mats.get(key);
  }

  // La colonelle : figure simple tant que le modèle n'est pas chargé (ou s'il manque),
  // puis modèle animé. Un volume invisible, posé dès la construction, reste la cible du clic :
  // le relevé des surfaces cliquables est fait une seule fois, avant la fin du chargement.
  function colonel(p, hat, skin) {
    const fallback = group(0, 0, 0, p);
    const head = soldier(fallback, hat, skin, { leader: true, cover: "none", hair: 0x3d2619 });
    mergeStatic(head, assets);
    head.removeFromParent();
    mergeStatic(fallback, assets);
    fallback.add(head);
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
          if (!o.isMesh) return void (o.isBone && o.name === "tete" && (bone = o));
          // Hors champ, ses 74 000 triangles ne sont pas dessinés. La sphère est
          // prise au repos, avec de la marge pour les gestes.
          o.computeBoundingSphere?.();
          if (o.boundingSphere) o.boundingSphere.radius *= 1.6;
          else o.frustumCulled = false;
        });
        // Masquée et non retirée : le relevé du clic garde ses pièces, qu'il ignore une fois cachées.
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

  function person(x, z, hat, skin, role = {}) {
    const p = group(x, 0, z);
    shade(x, z, 0.46, 0.34);
    if (role.leader) return colonel(p, hat, skin);
    soldier(p, hat, skin, role);
    return p;
  }
  return { person, nod, gesture: (id) => id === "colonel" && gesture() };
}
