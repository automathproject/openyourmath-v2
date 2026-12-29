import * as T from "../../kit/three.module.min.js";
import { hill, sites } from "../layout.js";

// Lumière d'intérieur, pour le bureau de la colonelle : pénombre bleutée de la
// fenêtre et lumière chaude venue de la pièce.
// Rend la fonction qui pose les ombres, une fois le décor construit.
export function lighting({ scene, put }, context) {
  scene.background = new T.Color(0x14202c);
  scene.add(new T.HemisphereLight(0xb9cdea, 0x5a4334, 1.2));
  put(scene, new T.DirectionalLight(0x7fb0ff, 0.9), -7, 4, 2);
  const key = put(scene, new T.DirectionalLight(0xffdcb0, 1.9), 4, 7.5, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.normalBias = 0.03;
  key.shadow.bias = -0.0008;
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6, near: 1, far: 24 });
  return () => {
    castShadows(scene);
    context.stillShadows();
  };
}

// Tout ce qui est opaque reçoit les ombres ; seul ce qui ne bouge pas en porte.
export function castShadows(o, except, still = true) {
  if (o === except) return;
  still &&= !o.userData.moving;
  if (o.isMesh && !o.material.transparent && o.material.colorWrite) {
    o.castShadow = still;
    o.receiveShadow = true;
  }
  for (const child of o.children) castShadows(child, except, still);
}

// Teintes de la nuit, d'après l'illustration de chaque dossier : bleu sur la
// place d'armes, dernières lueurs du couchant au stand, vert-bleu au radar.
const moods = {
  1: {
    haut: 0x040b26, milieu: 0x0c2c68, bas: 0x21639c, nuage: 0x2f60a4, roche: 0x7fa9ea,
    ciel: 0xa8c6ff, sol: 0x39455f, force: 1.3, lune: 0xb9d6ff, eclat: 2.3,
  },
  2: {
    haut: 0x17143c, milieu: 0x6a3a68, bas: 0xe0764a, nuage: 0xe0875a, roche: 0xe0a094,
    ciel: 0xe7bfc6, sol: 0x5a4148, force: 1.4, lune: 0xffb988, eclat: 2.3,
  },
  3: {
    haut: 0x021019, milieu: 0x07434a, bas: 0x1f8580, nuage: 0x237f78, roche: 0x74cbb9,
    ciel: 0xa5e2da, sol: 0x2c4a4c, force: 1.3, lune: 0xb4f0e4, eclat: 2.1,
  },
};
const tints = ["haut", "milieu", "bas", "nuage", "roche", "ciel", "sol", "lune"];

// Lumière de la base. La teinte glisse d'un lieu à l'autre avec la marche : la
// patrouille et le lieu du dossier montrent ainsi la même image au même endroit.
export function nightfall(context, { sky, colors, rock }, mirror) {
  const { scene } = context;
  scene.fog = new T.Fog(0x000000, 26, 120);
  const fog = (scene.background = scene.fog.color);
  const ambient = new T.HemisphereLight(0xffffff, 0xffffff, 1);
  const moon = new T.DirectionalLight(0xffffff, 1);
  moon.position.set(-62, 74, 34);
  scene.add(ambient, moon, moon.target);
  // Le décor ne bouge pas : une seule carte d'ombres, calculée au montage.
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  moon.shadow.bias = -0.0006;
  moon.shadow.normalBias = 0.05;
  const box = moon.shadow.camera;
  box.near = 10;
  box.far = 200;
  // focus : [x, z, demi-largeur] de la zone à ombrer.
  function shadows([x, z, half]) {
    moon.position.x += x;
    moon.position.z += z;
    moon.target.position.set(x, 0, z);
    box.left = box.bottom = -half;
    box.right = box.top = half;
    box.updateProjectionMatrix();
    context.stillShadows();
  }

  const palette = Object.fromEntries(
    Object.entries(moods).map(([id, m]) => [id, Object.fromEntries(tints.map((k) => [k, new T.Color(m[k])]))]),
  );
  const mixed = Object.fromEntries(tints.map((k) => [k, new T.Color()]));
  const near = (x, z, [cx, cz]) => {
    const u = Math.min(1, Math.max(0, (30 - Math.hypot(x - cx, z - cz)) / 17));
    return u * u * (3 - 2 * u);
  };
  let last = null;
  function at(x, z) {
    sky.position.set(x, 0, z);
    const stand = near(x, z, sites[2].display),
      radar = near(x, z, [hill.x, hill.z]);
    const key = stand.toFixed(3) + radar.toFixed(3);
    if (key === last) return;
    last = key;
    const value = (k) => moods[1][k] + stand * (moods[2][k] - moods[1][k]) + radar * (moods[3][k] - moods[1][k]);
    for (const k of tints)
      mixed[k].copy(palette[1][k]).lerp(palette[2][k], stand).lerp(palette[3][k], radar);
    for (const k of ["haut", "milieu", "bas", "nuage"]) colors[k].value.copy(mixed[k]);
    rock.copy(mixed.roche);
    fog.copy(mixed.bas).lerp(mixed.milieu, 0.55);
    mirror.value.copy(mixed.bas);
    ambient.color.copy(mixed.ciel);
    ambient.groundColor.copy(mixed.sol);
    ambient.intensity = value("force");
    moon.color.copy(mixed.lune);
    moon.intensity = value("eclat");
  }
  return { at, shadows };
}

// Une fenêtre modale recouvre la scène (aide, défi, code de reprise).
export const covered = () => !!document.querySelector("dialog:modal");

// Poste trop lent, sans carte graphique par exemple : l'image perd en finesse,
// par paliers, jusqu'à tenir la durée voulue (ms par image). Les textes des
// panneaux restent lisibles au dernier palier.
export function lighten({ clock, reduce, sharpness }, target) {
  if (reduce) return;
  const steps = [1, 0.8, 0.6];
  let last = null,
    from = 1, // la première seconde, celle de l'ouverture, ne compte pas
    frames = 0;
  clock.push((t) => {
    const paused = last !== null && t - last > 3; // onglet resté en arrière-plan
    last = t;
    if (paused) return void ((from = t + 0.5), (frames = 0));
    if (!steps.length || t < from) return;
    if (!frames++) return void (from = t);
    if (t - from < 1.2) return;
    const time = ((t - from) * 1000) / (frames - 1);
    // Très loin du compte : directement au dernier palier.
    if (time > 2.5 * target) steps.splice(0, steps.length - 1);
    if (time > target && !covered()) sharpness(steps.shift());
    from = t + 0.3;
    frames = 0;
  });
}
