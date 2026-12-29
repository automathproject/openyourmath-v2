import * as T from "../../kit/three.module.min.js";
import { render3d } from "../../kit/engine/rendering/renderer3d.js";
import { primitives } from "../../kit/engine/graphics/primitives.js";
import { mergeStatic } from "../../kit/engine/graphics/merge.js";
import { props } from "../objects/props.js";
import { characters } from "../objects/characters.js";
import { equipment } from "../objects/equipment.js";
import { surfaces } from "../objects/surfaces.js";
import { nightfall, castShadows, covered, lighten } from "./environment.js";
import { buildSky } from "./sky.js";
import { posts, height } from "../patrol.js";
import {
  buildings,
  trucks,
  trees,
  lamps,
  towers,
  roads,
  range,
  compound,
  fence,
  hill,
  ground,
  sites,
  free,
  shot,
  walkFov,
} from "../layout.js";

// La patrouille : marche fluide, plan lointain à 200 m (la base est grande et
// le ciel suit le joueur). p.shot impose un autre plan de caméra, le temps
// d'un glissement vers le lieu d'un dossier (views/patrol.js). sergeant dit où
// attend le sergent. ready() donne le numéro du poste à portée d'interaction
// (0 pour le P.C.), null sinon.
export function mountBase(host, p, tick, ready, { sergeant = 1 } = {}) {
  const position = [p.x, height(p), p.z],
    lookAt = [p.x, height(p), p.z - 1];
  const pose = { position, lookAt, panWidth: 0, hfov: walkFov, interval: 0, far: 200, covered };
  return render3d(host, pose, (context) => buildPatrol(context, p, tick, pose, ready, { sergeant }));
}
export function buildPatrol(context, p, tick, pose, ready = () => null, { sergeant = 1 } = {}) {
  follow(context, buildWorld(context, { sergeant }), p, tick, pose, ready);
}

// Le lieu d'un dossier : la même base, cadrée sur ses témoins et ses objets,
// qui deviennent des cibles à examiner (scene.js, exploration.js).
export function site(i) {
  const camera = shot(i);
  return {
    world: true,
    camera,
    build(context, view, sound) {
      buildWorld(context, { site: i, sergeant: i, view, sound });
    },
  };
}

function follow(context, { mood, halos, halo }, p, tick, pose, ready) {
  const { position, lookAt } = pose;
  context.clock.push((t) => {
    mood.at(p.x, p.z);
    tick();
    const id = p.shot ? null : ready();
    for (const { id: post, ring } of halos) ring.visible = post === id;
    halo.opacity = context.reduce ? 0.6 : 0.45 + 0.25 * Math.sin(t * 4);
    if (p.shot) {
      for (let i = 0; i < 3; i++) {
        position[i] = p.shot.position[i];
        lookAt[i] = p.shot.lookAt[i];
      }
      pose.hfov = p.shot.hfov;
      return;
    }
    pose.hfov = walkFov;
    position[0] = p.x;
    position[1] = height(p);
    position[2] = p.z;
    lookAt[0] = p.x + Math.sin(p.yaw);
    lookAt[1] = position[1] + Math.tan(p.pitch);
    lookAt[2] = p.z - Math.cos(p.yaw);
  });
}

// La base de nuit, d'après le plan de layout.js. Le décor fixe est construit
// dans un groupe fusionné par matériau à la fin ; les éléments animés (drapeau,
// parabole, patrouille, halos) et la colonelle restent à part. site : lieu
// du dossier où l'on enquête (0 dans la patrouille) ; ses témoins et objets
// restent à part, cliquables. view et sound : état et sons du dossier.
function buildWorld(context, { site = 0, sergeant = 1, view = {}, sound = () => {} } = {}) {
  const { scene, assets } = context;
  // Matières peintes : chaque couleur du décor reçoit au moins un grain.
  const { paint, mirror } = surfaces(assets);
  const base = { ...context, material: (color) => paint(color, "grain") };
  const dynamic = primitives(base);
  const world = dynamic.group(0, 0, 0);
  const g = primitives({ ...base, scene: world });
  const k = { ...g, ...props(g), assets };
  const d = { ...dynamic, ...props(dynamic), assets, paint };
  const { box, cyl, mesh, geo, sign, ink, steel, wood, white, gold } = k;
  const { person } = characters(d, {}, context.reduce);
  const H = hill.height;
  // Cible du dossier en cours : à son lieu, l'objet reste à part et cliquable ;
  // ailleurs, il rejoint le décor fusionné, ou le décor animé (moving).
  const apart = [];
  const holder = (id, place, moving = false) => {
    if (site !== place) return moving ? d : k;
    const at = dynamic.target(id, dynamic.group(0, 0, 0));
    if (!moving) apart.push(at);
    const b = primitives({ ...base, scene: at });
    return { ...b, ...props(b), assets };
  };
  const tag = (id, place, o) => (site === place ? dynamic.target(id, o) : o);

  // Lampes qui éclairent vraiment : seules comptent celles que la vue peut atteindre.
  const bulb = (x, y, z, ...rest) => {
    if (site && Math.hypot(x - sites[site].camera.position[0], z - sites[site].camera.position[2]) > 42) return;
    d.bulb(x, y, z, ...rest);
  };
  // Matériaux partagés, pour que la fusion les regroupe.
  const own = (key, make) => {
    if (!assets.mats.has(key)) assets.mats.set(key, make());
    return assets.mats.get(key);
  };
  const lit = k.light;
  const lamp = own("lampe", () => g.glow(0xffe2b0));
  const far = (color) =>
    own("lointain:" + color, () => new T.MeshBasicMaterial({ color, fog: false }));
  const concrete = 0x56657a,
    asphalt = paint(0x3a424d, "route"),
    earth = paint(0x5c5a3a, "herbe"),
    night = own("vitre", () => new T.MeshPhongMaterial({ color: 0x1b2c42, specular: 0x9fc4ff, shininess: 90 })),
    red = own("feu", () => new T.MeshBasicMaterial({ color: 0xff3b30, fog: false }));
  let pieces = 0;
  const keep = (geometry) => {
    assets.geos.set("base:" + pieces++, geometry);
    return geometry;
  };
  // Valeur pseudo-aléatoire stable dans [0, 1[, pour varier sans tirage.
  const hash = (a, b = 0) => {
    const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };

  // Lueurs : un point lumineux flou devant chaque source, en un seul tracé.
  const glares = { warm: [], red: [] };
  const glare = (x, y, z, kind = "warm") => glares[kind].push(x, y, z);
  // Lumière additive : l'image donne l'éclat, le noir reste invisible.
  const beam = (key, w, h, draw) =>
    own(key, () => {
      const { map } = dynamic.canvas(w, h, draw);
      return new T.MeshBasicMaterial({
        map, transparent: true, depthWrite: false, fog: false, side: T.DoubleSide, blending: T.AdditiveBlending,
      });
    });
  const fade = (stops) => (c, w, h) => {
    const l = c.createLinearGradient(0, 0, 0, h);
    stops.forEach(([at, color]) => l.addColorStop(at, color));
    c.fillStyle = l;
    c.fillRect(0, 0, w, h);
  };
  // Faisceau : vif à la source, éteint au bout et sur les bords du cône, comme
  // une lumière prise dans la brume. Invisible de l'intérieur.
  const shaft = (key, color, power) =>
    own(key, () =>
      new T.ShaderMaterial({
        transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false,
        uniforms: { color: { value: new T.Color(color) }, power: { value: power } },
        vertexShader: `varying vec3 cote; varying vec3 oeil; varying float loin;
          void main() {
            vec4 p = modelViewMatrix * vec4(position, 1.0);
            cote = normalMatrix * normal; oeil = -p.xyz; loin = 1.0 - uv.y;
            gl_Position = projectionMatrix * p;
          }`,
        fragmentShader: `varying vec3 cote; varying vec3 oeil; varying float loin;
          uniform vec3 color; uniform float power;
          void main() {
            float bord = pow(abs(dot(normalize(cote), normalize(oeil))), 1.6);
            float source = 0.35 * exp(-7.0 * loin) + 0.65 * (1.0 - loin) * (1.0 - loin);
            gl_FragColor = vec4(color * power * bord * source, 1.0);
            #include <colorspace_fragment>
          }`,
      }),
    );
  const cone = shaft("cone-lampe", 0xffb862, 0.34),
    search = shaft("faisceau", 0x7fe0f5, 0.3);
  const glowCone = (x, y, z, a, b, h) => mesh(geo(T.CylinderGeometry, a, b, h, 20, 1, true), cone, x, y, z);
  const pool = beam("nappe", 128, 128, (c, w, h) => {
    const r = c.createRadialGradient(64, 64, 2, 64, 64, 63);
    [[0, "#8a6838"], [0.45, "#48351c"], [1, "#000"]].forEach(([at, color]) => r.addColorStop(at, color));
    c.fillStyle = r;
    c.fillRect(0, 0, w, h);
  });
  // Reflet d'une fenêtre au sol : clair au pied du mur, éteint au loin et sur les bords.
  const spill = beam("reflet-fenetre", 64, 64, (c, w, h) => {
    fade([[0, "#7c5626"], [0.35, "#4a3216"], [1, "#000"]])(c, w, h);
    const l = c.createLinearGradient(0, 0, w, 0);
    [[0, "rgba(0,0,0,1)"], [0.3, "rgba(0,0,0,0)"], [0.7, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,1)"]].forEach(([at, color]) => l.addColorStop(at, color));
    c.fillStyle = l;
    c.fillRect(0, 0, w, h);
  });
  // Fenêtres : petits bois, rideaux et lampe au plafond ; ou reflet du ciel.
  const pane = (key, sky, paintRoom) =>
    own(key, () =>
      dynamic.canvas(64, 80, (c, w, h) => {
        fade(sky)(c, w, h);
        paintRoom(c, w, h);
        c.fillStyle = "#1a2029";
        for (const x of [0, 30, 60]) c.fillRect(x, 0, 4, h);
        for (const y of [0, 25, 51, 76]) c.fillRect(0, y, w, 4);
      }),
    );
  const litPane = pane("fenetre-allumee", [[0, "#ffe9a8"], [0.35, "#ffc561"], [1, "#e8842f"]], (c) => {
    c.fillStyle = "rgba(150,66,24,.42)";
    c.fillRect(4, 4, 9, 72);
    c.fillRect(51, 4, 9, 72);
    c.fillStyle = "rgba(120,52,20,.35)";
    c.fillRect(18, 54, 28, 22);
  });
  const darkPane = pane("fenetre-eteinte", [[0, "#3a5f92"], [0.5, "#1c3558"], [1, "#101f37"]], (c) => {
    c.fillStyle = "rgba(190,220,255,.16)";
    c.beginPath();
    c.moveTo(8, 80);
    c.lineTo(40, 0);
    c.lineTo(56, 0);
    c.lineTo(24, 80);
    c.fill();
  });

  // --- Ciel et lointain -----------------------------------------------------
  const horizon = buildSky(scene, assets, hash);
  const mood = nightfall(context, horizon, mirror);
  const kit = equipment({ paint, keep, hash, lit, night, red, glare });
  const { strut } = kit;
  // Lumières du village, à l'est, et de la route qui y mène.
  for (let i = 0; i < 22; i++)
    box(96 + 26 * hash(i, 6), 0.6 + 3 * hash(i, 7), -24 + 50 * hash(i, 8), 0.35, 0.35, 0.35, far(0xffb45a));
  for (let x = 62; x <= 128; x += 11) box(x, 5, 1.6, 0.3, 0.2, 0.3, far(0xffe2b0));

  // --- Sol, colline, allées ---------------------------------------------------
  box(0, -0.12, 0, 320, 0.24, 320, paint(0x3d5644, "herbe"));
  {
    const size = 2 * hill.foot + 2;
    const hg = new T.PlaneGeometry(size, size, 40, 40);
    hg.rotateX(-Math.PI / 2);
    const v = hg.attributes.position;
    for (let i = 0; i < v.count; i++)
      v.setY(i, ground(v.getX(i) + hill.x, v.getZ(i) + hill.z) - 0.01);
    hg.computeVertexNormals();
    mesh(keep(hg), paint(0x3d5644, "herbe"), hill.x, 0, hill.z);
  }
  function strip(x0, z0, x1, z1, w, color, lift = 0.03) {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const sg = new T.PlaneGeometry(len, w, Math.ceil(len), 4);
    sg.rotateX(-Math.PI / 2);
    sg.rotateY(-Math.atan2(z1 - z0, x1 - x0));
    sg.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
    const v = sg.attributes.position;
    for (let i = 0; i < v.count; i++)
      v.setY(i, ground(v.getX(i), v.getZ(i)) + lift + 0.04 * Math.min(1, ground(v.getX(i), v.getZ(i)) * 4));
    sg.computeVertexNormals();
    return mesh(keep(sg), color, 0, 0, 0);
  }
  for (const [x0, z0, x1, z1, w] of roads) strip(x0, z0, x1, z1, w, asphalt);
  for (let x = 18; x < 62; x += 3) box(x, 0.035, 4, 1.2, 0.012, 0.12, white);
  // Place d'armes : dalle, bordures, lignes d'alignement.
  box(0, 0.0225, 2.5, 32, 0.045, 21, paint(concrete, "dalle"));
  for (const [x, z, w, dd] of [
    [0, -8, 32.3, 0.25],
    [0, 13, 32.3, 0.25],
    [-16, 2.5, 0.25, 21],
    [16, 2.5, 0.25, 21],
  ])
    box(x, 0.07, z, w, 0.14, dd, 0x5d6673);
  for (const z of [5, -5])
    for (let x = -13; x <= 13; x += 2) box(x, 0.05, z, 1, 0.012, 0.09, white);
  for (const side of [-1, 1]) box(side * 1.7, 0.05, 12, 0.07, 0.012, 4, gold);
  // Parc auto en gravier, aire du stand, terrain de sport.
  box(-32.5, 0.015, -0.5, 23, 0.03, 21, paint(0x5e5b54, "terre"));
  box(-30, 0.015, (range.front + range.end) / 2, range.x1 - range.x0, 0.03, range.front - range.end, paint(0x6b6440, "herbe"));
  box(-30, 0.02, -30.5, 18, 0.04, 5, paint(0x6e6250, "terre"));
  box(32, 0.015, 20, 24, 0.03, 16, paint(0x44694a, "herbe"));
  for (const [x, z, w, dd] of [
    [32, 12.4, 23, 0.1],
    [32, 27.6, 23, 0.1],
    [20.6, 20, 0.1, 15.2],
    [43.4, 20, 0.1, 15.2],
    [32, 20, 0.1, 15.2],
  ])
    box(x, 0.035, z, w, 0.01, dd, white);
  for (const x of [20.9, 43.1]) {
    for (const dz of [-1.6, 1.6]) cyl(x, 1, 20 + dz, 0.05, 0.05, 2, white);
    box(x, 2, 20, 0.1, 0.1, 3.3, white);
  }
  for (const x of [23, 26.5, 30]) box(x, 0.6, 25, 1.6, 1.2, 0.4, paint(0x7d6549, "planches"));

  // --- Bâtiments -------------------------------------------------------------
  // Point d'une façade : décalage le long du mur, distance devant le mur.
  const faces = { s: [0, 1, 0], n: [0, -1, Math.PI], e: [1, 0, Math.PI / 2], o: [-1, 0, -Math.PI / 2] };
  function at(b, face, offset, out) {
    const [ax, az] = faces[face];
    return ax
      ? [b.x + ax * (b.w / 2 + out), b.z - ax * offset]
      : [b.x + az * offset, b.z + az * (b.d / 2 + out)];
  }
  // Boîte orientée selon la façade : largeur le long du mur, épaisseur devant.
  // B : primitives où construire (le décor fusionné, ou une cible à part).
  function flat(b, face, offset, out, y, w, h, t, color, B = k) {
    const [x, z] = at(b, face, offset, out + t / 2);
    return faces[face][0] ? B.box(x, y, z, t, h, w, color) : B.box(x, y, z, w, h, t, color);
  }
  function label(b, face, text, y, w, h, bg, fg, B = k, out = 0.09) {
    const [x, z] = at(b, face, 0, out);
    B.sign(text, x, y, z, w, h, bg, fg).rotation.y = faces[face][2];
  }
  function building(b, B = k) {
    const { x, z, w, d: depth, h, face = "s", color, floors = 1 } = b;
    const { box, cyl, mesh } = B;
    const y = b.y ?? 0;
    const brick = b.id?.startsWith("compagnie"),
      flatRoof = !b.roof;
    const wall = paint(color, brick ? "brique" : b.wall ?? "enduit"),
      stone = 0x8b8f92,
      dressing = brick ? 0xa39a8c : 0x79847f;
    box(x, y + h / 2, z, w, h, depth, wall);
    box(x, y + 0.2, z, w + 0.14, 0.4, depth + 0.14, paint(0x5c636b, "beton"));
    if (floors > 1) box(x, y + h / floors, z, w + 0.12, 0.16, depth + 0.12, dressing);
    if (flatRoof) {
      // Toit plat : corniche, acrotère et bloc technique.
      box(x, y + h - 0.02, z, w + 0.5, 0.16, depth + 0.5, 0x39424c);
      for (const s of [-1, 1]) {
        box(x, y + h + 0.17, z + s * (depth / 2 + 0.12), w + 0.42, 0.28, 0.16, 0x515c66);
        box(x + s * (w / 2 + 0.12), y + h + 0.17, z, 0.16, 0.28, depth + 0.42, 0x515c66);
      }
    } else {
      // Toit à deux pans : tuiles, rives, faîtière, gouttières et descentes.
      box(x, y + h, z, w + 0.3, 0.14, depth + 0.3, dressing);
      mesh(kit.gable(w + 0.1, depth + 0.1, b.roof * 0.98), wall, x, y + h, z);
      mesh(kit.gable(w + 0.8, depth + 0.9, b.roof + 0.16), paint(b.tiles ?? 0x47525f, "tuiles"), x, y + h + 0.05, z);
      box(x, y + h + b.roof + 0.2, z, w + 0.84, 0.1, 0.2, 0x2f3842);
      for (const s of [-1, 1]) {
        cyl(x, y + h + 0.06, z + s * (depth / 2 + 0.48), 0.07, 0.07, w + 0.8, 0x2f3842, undefined, 6).rotation.z = Math.PI / 2;
        for (const e of [-1, 1]) {
          cyl(x + e * (w / 2 - 0.12), y + h / 2, z + s * (depth / 2 + 0.07), 0.045, 0.045, h, 0x3c4650, undefined, 6);
          strut(B, [x + e * (w / 2 + 0.41), y + h + 0.02, z + s * (depth / 2 + 0.46)], [x + e * (w / 2 + 0.41), y + h + b.roof + 0.2, z], 0.07, 0x3a444e, undefined, 4);
        }
      }
    }
    const door = b.door ?? 1.6;
    for (const side of Object.keys(faces)) {
      const along = faces[side][0] ? depth : w;
      const n = Math.max(1, Math.floor((along - 1) / 2.1));
      for (let f = 0; f < floors; f++) {
        const wy = y + 1.75 + (f * h) / floors;
        for (let i = 0; i < n; i++) {
          const off = (i - (n - 1) / 2) * 2.1;
          if (side === face && f === 0 && Math.abs(off) < door / 2 + 0.7) continue;
          if (side === face && f === 0 && b.skip?.some((o) => Math.abs(off - o) < 1.9)) continue;
          const on = b.glass || hash(x + off, z + wy + side.charCodeAt(0)) < (b.light ? 0.55 : 0.35);
          flat(b, side, off, 0, wy, 1.12, 1.34, 0.06, dressing, B);
          flat(b, side, off, 0.06, wy, 0.92, 1.14, 0.03, on ? litPane : darkPane, B);
          flat(b, side, off, 0, wy - 0.68, 1.26, 0.1, 0.2, stone, B);
          flat(b, side, off, 0, wy + 0.7, 1.2, 0.14, 0.12, stone, B);
          if (on && f === 0 && !b.y) {
            const [sx, sz] = at(b, side, off, 1.35);
            const s = mesh(geo(T.PlaneGeometry, 1.9, 2.6), spill, sx, 0.075, sz);
            s.rotation.order = "YXZ";
            s.rotation.set(-Math.PI / 2, faces[side][2], 0);
          }
        }
      }
    }
    // Entrée : encadrement, deux vantaux vitrés, auvent sur équerres, applique, marches.
    flat(b, face, 0, 0, y + 1.3, door + 0.36, 2.6, 0.1, dressing, B);
    for (const s of [-1, 1]) {
      flat(b, face, (s * door) / 4, 0.1, y + 1.24, door / 2 - 0.04, 2.36, 0.05, 0x2e3f4d, B);
      flat(b, face, (s * door) / 4, 0.15, y + 1.72, door / 2 - 0.3, 0.86, 0.02, b.light || b.id === "pc" ? litPane : darkPane, B);
      flat(b, face, (s * door) / 4, 0.15, y + 0.62, door / 2 - 0.3, 0.7, 0.02, 0x263541, B);
      flat(b, face, s * 0.07, 0.15, y + 1.15, 0.04, 0.3, 0.06, 0xb9a25c, B);
      flat(b, face, s * (door / 2 + 0.3), 0, y + 2.6, 0.08, 0.36, 0.5, 0x323c46, B);
    }
    flat(b, face, 0, 0, y + 2.8, door + 0.9, 0.1, 1, 0x39434d, B);
    flat(b, face, 0, 0.94, y + 2.76, door + 0.94, 0.2, 0.06, 0x4c5863, B);
    flat(b, face, 0, 0.3, y + 2.72, 0.5, 0.06, 0.22, lamp, B);
    {
      const [gx, gz] = at(b, face, 0, 0.5);
      glare(gx, y + 2.6, gz);
      const [px, pz] = at(b, face, 0, 1.1);
      if (!b.y) mesh(geo(T.PlaneGeometry, 5, 5), pool, px, 0.08, pz).rotation.x = -Math.PI / 2;
    }
    flat(b, face, 0, 0, y + 0.075, door + 0.8, 0.15, 0.7, paint(0x79828a, "beton"), B);
    flat(b, face, 0, 0, y + 0.19, door + 0.5, 0.12, 0.34, paint(0x79828a, "beton"), B);
    if (b.label) {
      const lw = Math.min(6, Math.max(2.2, b.label.length * 0.27));
      // Sur un toit plat, l'enseigne se pose sur le bandeau de l'acrotère.
      const ly = flatRoof ? y + h + 0.14 : floors > 1 ? y + h - 0.4 : Math.max(y + 3.05, y + h - 0.55);
      label(b, face, b.label, ly, lw, lw / 6, "#d7e1d7", "#1b2b3c", B, flatRoof ? 0.3 : 0.09);
    }
  }
  // Les casernements portent les panneaux des compagnies (dossier 1) ; l'abri
  // de la station radar est le bâtiment de veille (dossier 3).
  const owner = { "compagnie-1": 1, "compagnie-2": 1, "compagnie-3": 1, "abri-radar": 3 };
  const clue = { 1: "quarters", 3: "cabin" };
  const roofs = { "compagnie-1": 1.9, "compagnie-2": 1.9, "compagnie-3": 1.9, magasin: 1.4, ordinaire: 2, infirmerie: 1.5 };
  for (const { id, ...rest } of buildings) {
    const b = { id, ...rest, roof: roofs[id], tiles: id === "ordinaire" ? 0x6d4a3c : undefined, wall: id === "abri-radar" ? "beton" : undefined };
    building(b, owner[b.id] ? holder(clue[owner[b.id]], owner[b.id]) : k);
  }
  const pc = buildings[0];
  label(pc, "n", "BUREAU DE LA COLONELLE", 3.3, 4.4, 0.42);
  // Enseigne du P.C. sur l'acrotère, portée par un cadre.
  label(pc, "n", "P.C.   /   BASE  07", 4.62, 3.4, 0.6);
  flat(pc, "n", 0, 0, 4.62, 3.6, 0.76, 0.07, 0x2b3947);
  for (const o of [-1.5, 1.5]) strut(k, [o, 4.2, pc.z - pc.d / 2 + 0.05], [o, 4.8, pc.z - pc.d / 2 + 0.05], 0.05, steel);
  // Cheminées de brique et lucarnes des casernements.
  for (const b of buildings.slice(3, 6)) {
    for (const dx of [-2.9, 2.9]) {
      box(b.x + dx, b.h + 1.75, b.z - 1.1, 0.7, 1.9, 0.6, paint(0x7a4c3e, "brique"));
      box(b.x + dx, b.h + 2.72, b.z - 1.1, 0.84, 0.14, 0.74, 0x4a5058);
      for (const s of [-0.16, 0.16]) cyl(b.x + dx + s, b.h + 2.94, b.z - 1.1, 0.09, 0.11, 0.34, 0x8a5540);
    }
    for (const dx of [-1.7, 1.7]) {
      box(b.x + dx, b.h + 0.95, b.z + 1.75, 1.05, 1, 1.5, paint(0x59646f, "enduit"));
      box(b.x + dx, b.h + 0.92, b.z + 2.52, 0.7, 0.72, 0.04, hash(b.x, dx) < 0.55 ? litPane : darkPane);
      mesh(kit.gable(1.5, 1.35, 0.42), paint(0x47525f, "tuiles"), b.x + dx, b.h + 1.43, b.z + 1.75).rotation.y = Math.PI / 2;
    }
  }
  for (const x of [-31, -25]) {
    box(x, 6.3, 21.4, 0.9, 1.9, 0.9, paint(0x6d5a4c, "brique"));
    box(x, 7.3, 21.4, 1.06, 0.14, 1.06, 0x4a5058);
  }
  // Toits plats : aérateurs et mâts des transmissions, antenne du P.C.
  for (const x of [-11.5, -7.5, 7.8]) {
    box(x, 3.75, 16.6, 1.1, 0.7, 0.9, paint(0x6b747a, "tole"));
    cyl(x + 1.2, 3.8, 17.2, 0.16, 0.16, 0.6, 0x7a848a);
  }
  const mast = (x, y0, z, top, half) => {
    const leg = (i, y) => {
      const s = half * (1 - (0.75 * (y - y0)) / (top - y0));
      const a = (i / 3) * Math.PI * 2;
      return [x + s * Math.cos(a), y, z + s * Math.sin(a)];
    };
    const step = Math.max(0.6, half * 2.2);
    for (let i = 0; i < 3; i++) {
      strut(k, leg(i, y0), leg(i, top), 0.03, 0x6a5a58, undefined, 4);
      for (let y = y0; y + step <= top; y += step) {
        strut(k, leg(i, y), leg(i + 1, y + step), 0.016, 0x6a5a58, undefined, 3);
        strut(k, leg(i, y + step), leg(i + 1, y + step), 0.016, 0x6a5a58, undefined, 3);
      }
    }
    for (const u of [0.55, 1]) {
      mesh(geo(T.SphereGeometry, 0.1, 8, 6), red, x, y0 + u * (top - y0) + 0.08, z);
      glare(x, y0 + u * (top - y0) + 0.08, z, "red");
    }
  };
  mast(11.6, 3.3, 17.4, 12.5, 0.4);
  strut(k, [-2.6, 4, 17], [-2.6, 8.4, 17], 0.03, steel);
  strut(k, [-2.2, 4, 17.3], [-2.2, 7.2, 17.3], 0.02, steel);

  // --- Parc auto et magasin ---------------------------------------------------
  const hangar = paint(0x6a7472, "tole");
  box(-42.9, 1.8, -1, 0.4, 3.6, 16.6, hangar);
  for (const z of [-9.1, 7.1]) box(-39.1, 1.8, z, 8.2, 3.6, 0.4, hangar);
  // Voûte de tôle nervurée, pignon du fond et arc de façade.
  {
    const arch = (u, r = 1) => [3.6 + 2.9 * r * Math.sin(u), -1 - 8.45 * r * Math.cos(u)];
    const line = (x, r) => Array.from({ length: 19 }, (_, i) => {
      const [y, z] = arch((i / 18) * Math.PI, r);
      return [x, y, z];
    });
    const shell = [];
    for (let i = 0; i <= 14; i++) shell.push(line(-43.2 + i * 0.63, i % 2 ? 1 : 1.012));
    mesh(kit.skin(shell, false), paint(0x55626b, "grain", { side: T.DoubleSide }), 0, 0, 0);
    mesh(kit.skin([line(-43, 0.98), line(-42.8, 0.98)]), hangar, 0, 0, 0);
    for (let i = 1; i <= 18; i++) {
      const a = arch(((i - 1) / 18) * Math.PI, 1.02), b = arch((i / 18) * Math.PI, 1.02);
      strut(k, [-34.4, ...a], [-34.4, ...b], 0.16, 0x3a454e);
      if (i > 3 && i < 17 && i % 2) strut(k, [-34.4, 4.45, a[1]], [-34.4, ...a], 0.045, 0x3a454e, undefined, 4);
    }
    // Fermes apparentes et suspensions, comme dans l'illustration.
    for (const x of [-41, -38.5]) {
      for (let i = 1; i <= 12; i++) {
        const a = arch(((i - 1) / 12) * Math.PI, 0.96), b = arch((i / 12) * Math.PI, 0.96);
        strut(k, [x, ...a], [x, ...b], 0.05, 0x7d5a3a);
        if (i > 1) strut(k, [x, 3.7, a[1]], [x, ...a], 0.03, 0x7d5a3a, undefined, 4);
      }
      box(x, 3.7, -1, 0.12, 0.14, 16.4, 0x7d5a3a);
    }
    for (const z of [-6, -1, 4]) {
      strut(k, [-37.5, 6.1, z], [-37.5, 4.6, z], 0.015, ink);
      cyl(-37.5, 4.5, z, 0.08, 0.42, 0.24, 0x3a5a4a, undefined, 12);
      cyl(-37.5, 4.38, z, 0.3, 0.3, 0.05, lamp, undefined, 12);
      glare(-37.5, 4.3, z);
      glowCone(-37.5, 2.35, z, 0.3, 2.3, 4.1);
      mesh(geo(T.PlaneGeometry, 7, 7), pool, -37.5, 0.07, z).rotation.x = -Math.PI / 2;
    }
    // Établi, étagères et fûts au fond.
    for (const z of [-7, 5]) {
      box(-42.3, 1, z, 0.8, 0.08, 2.8, paint(0x8a5c38, "planches"));
      box(-42.5, 0.5, z, 0.5, 1, 2.6, 0x4a5a5c);
      for (let i = 0; i < 4; i++) box(-42.3, 1.2, z - 1.1 + i * 0.7, 0.4, 0.3, 0.45, [0x8a3a2c, 0x4e5a35, 0x9a7a3c, 0x3a5a6a][i]);
    }
    for (const [x, z] of [[-42.2, -2.4], [-41.5, -2.7], [-42.2, -1.6]]) cyl(x, 0.45, z, 0.3, 0.3, 0.9, 0x3f5a63, undefined, 12);
  }
  box(-34.6, 4.45, -1, 0.3, 0.3, 16.4, 0x3a454e);
  box(-34.7, 4.8, -1, 0.1, 0.8, 4, ink);
  sign("PARC AUTO", -34.64, 4.8, -1, 3.6, 0.6).rotation.y = Math.PI / 2;
  box(-39, 0.025, -1, 8, 0.05, 16, paint(0x59606a, "beton"));
  bulb(-38, 3.9, -1, 26, 15);
  const truck = (x, z, B = k) => kit.truck(B, x, z);
  for (const { x, z } of trucks) truck(x, z);
  box(-28, 0.55, -11.4, 8, 1.1, 1.2, paint(0x7d8387, "beton"));
  for (const [x, w, dd, turn] of [[-31.2, 0.9, 0.7, 0.1], [-24.9, 0.8, 0.7, -0.2]])
    kit.crate(k, { x, y: 1.1, z: -11.45, w, h: 0.62, d: dd, turn });
  box(-28, 0.2, -10.6, 2, 0.4, 0.5, 0x6b6f72);
  for (const dx of [-3, 3]) {
    box(-28 + dx, 2.3, -11.96, 2.6, 2.4, 0.1, 0x5b6268);
    for (let j = 0; j < 6; j++) box(-28 + dx, 1.3 + j * 0.4, -11.9, 2.6, 0.04, 0.04, ink);
  }
  // --- Place d'armes ---------------------------------------------------------
  // Le lieu du dossier 1 : le mât des couleurs, la caisse ouverte où le
  // matériel a disparu, la guérite et sa fiche de service, deux camions.
  {
    const { mast: [mx, mz, mh], crate: [cx, cz, turn], booth: [bx, bz], trucks: parked, light: [lx, ly, lz] } = sites[1];
    const F = holder("flag", 1, true);
    F.box(mx, 0.15, mz, 1.1, 0.3, 1.1, 0x8a8f96);
    F.box(mx, 0.36, mz, 0.7, 0.12, 0.7, 0x9aa0a6);
    F.flag(mx, mz, mh);
    const C = holder("crate", 1);
    kit.crate(C, { x: cx, z: cz, w: 1.83, h: 0.86, d: 1.12, turn, open: true });
    const G = holder("guard", 1);
    const plank = paint(0x4d6580, "planches");
    G.box(bx, 1.2, bz, 1.44, 2.4, 1.44, plank);
    G.box(bx, 0.08, bz, 1.66, 0.16, 1.66, paint(0x79828a, "beton"));
    for (const a of [-1, 1]) for (const b of [-1, 1]) G.box(bx + a * 0.7, 1.22, bz + b * 0.7, 0.12, 2.44, 0.12, 0x31445a);
    G.box(bx, 2.48, bz, 1.9, 0.12, 1.9, 0x31445a);
    G.mesh(geo(T.CylinderGeometry, 0.05, 1.42, 0.62, 4), paint(0x3a4653, "tuiles"), bx, 2.84, bz).rotation.y = Math.PI / 4;
    G.box(bx, 1.5, bz + 0.74, 1.12, 0.84, 0.05, 0x223244);
    G.box(bx, 1.5, bz + 0.76, 1, 0.72, 0.04, lit);
    for (const o of [-0.25, 0.25]) G.box(bx + o, 1.5, bz + 0.785, 0.03, 0.72, 0.02, 0x223244);
    G.box(bx + 0.22, 1.36, bz + 0.79, 0.24, 0.34, 0.01, 0xf5efdc);
    G.box(bx, 1.04, bz + 0.84, 1.24, 0.06, 0.24, paint(0x7d5a3a, "planches"));
    G.box(bx, 2.32, bz + 0.86, 0.34, 0.08, 0.2, lamp);
    glare(bx, 2.26, bz + 0.95);
    G.sign("GARDE", bx, 2.12, bz + 0.775, 1.1, 0.26);
    bulb(bx, 1.9, bz + 1.2, 3, 4);
    for (const [x, z, r] of parked) truck(x, z, holder("trucks", 1)).rotation.y = r;
    bulb(lx, ly, lz, 7, 12);
  }
  // Monument : degrés, stèle à épaulement, palme et jardinières fleuries.
  {
    const granite = paint(0x9aa1a8, "enduit");
    box(-9, 0.1, 6, 1.4, 0.2, 1, granite);
    box(-9, 0.28, 6, 1.1, 0.2, 0.76, granite);
    box(-9, 1.4, 6, 0.62, 2.2, 0.34, granite);
    mesh(geo(T.CylinderGeometry, 0.1, 0.46, 0.42, 4), granite, -9, 2.7, 6).rotation.y = Math.PI / 4;
    box(-9, 1.75, 6.18, 0.4, 0.5, 0.02, 0x2c3640);
    for (let i = 0; i < 4; i++) box(-9, 1.92 - i * 0.11, 6.195, 0.3, 0.025, 0.01, gold);
    for (const a of [-1, 1]) {
      const leaf = box(-9 + a * 0.1, 1.05, 6.19, 0.07, 0.42, 0.03, 0xb49a4e);
      leaf.rotation.z = a * 0.35;
      box(-9 + a * 1.8, 0.16, 6, 1.6, 0.32, 0.8, paint(0x7d8387, "beton"));
      box(-9 + a * 1.8, 0.33, 6, 1.46, 0.04, 0.66, 0x3b3026);
      for (let i = 0; i < 9; i++) {
        const fx = -9 + a * 1.8 - 0.6 + i * 0.15, fz = 5.82 + 0.36 * hash(i, a);
        mesh(geo(T.IcosahedronGeometry, 0.13, 0), 0x4d7a4a, fx, 0.42, fz);
        mesh(geo(T.IcosahedronGeometry, 0.06, 0), [0x4a78d8, 0xf5ecd6, 0xe0473a][i % 3], fx, 0.55, fz);
      }
    }
  }
  function signpost(x, z, lines) {
    for (const a of [-1.1, 1.1]) cyl(x + a, 1.45, z, 0.045, 0.045, 2.9, steel);
    lines.forEach((text, i) => {
      box(x, 2.55 - i * 0.44, z + 0.02, 2.7, 0.42, 0.05, 0x2b3947);
      sign(text, x, 2.55 - i * 0.44, z + 0.055, 2.6, 0.34, "#e9e4d4", "#1d2b3a");
    });
  }
  signpost(-15.2, -7.4, ["← STAND DE TIR", "← PARC AUTO"]);
  signpost(15.2, -7.4, ["STATION RADAR →"]);
  signpost(15.4, 7.4, ["ENTRÉE →"]);
  signpost(-14.6, 12.2, ["← ORDINAIRE"]);

  // --- Entrée et poste de garde ----------------------------------------------
  box(44.5, 0.5, 1.3, 0.4, 1, 0.4, white);
  {
    const arm = g.group(44.5, 1.02, 1.3);
    arm.rotation.x = -1.2;
    for (let j = 0; j < 8; j++) box(0, 0, 0.25 + j * 0.5, 0.1, 0.1, 0.5, j % 2 ? white : 0xb53c32, arm);
  }
  for (const z of [0.9, 7.1]) {
    box(48, 2.3, z, 0.7, 4.6, 0.7, paint(0x8d8378, "brique"));
    box(48, 0.3, z, 0.9, 0.6, 0.9, paint(0x79828a, "beton"));
    box(48, 5.36, z, 0.9, 0.14, 0.9, 0x4a545e);
    box(47.7, 5.55, z, 0.3, 0.26, 0.3, lamp);
    glare(47.5, 5.55, z);
  }
  box(48, 4.8, 4, 0.5, 0.8, 6.8, 0x2b3947);
  for (const y of [4.38, 5.22]) box(48, y, 4, 0.62, 0.08, 7, 0x53606b);
  sign("BASE 07", 47.7, 4.8, 4, 3, 0.5).rotation.y = -Math.PI / 2;

  // --- Stand de tir ------------------------------------------------------------
  const mid = (range.front + range.end) / 2,
    long = range.front - range.end;
  for (const x of [range.x0 - 2, range.x1 + 2]) {
    box(x, 1.2, mid - 6.5, 3, 2.4, long + 13, earth);
    box(x, 2.5, mid - 6.5, 1.8, 0.3, long + 13, paint(0x6f7440, "herbe"));
    // Parement de rondins côté pas de tir.
    const side = x < -30 ? 1 : -1;
    for (let i = 0; i < 9; i++) {
      const o = cyl(x + side * 1.52, 0.15 + i * 0.27, range.front - 5, 0.14, 0.14, 10, paint(0x6f4a2e, "grain"), undefined, 7);
      o.rotation.x = Math.PI / 2;
    }
    for (let z = range.front - 0.4; z > range.front - 10; z -= 2.3) box(x + side * 1.68, 1.25, z, 0.16, 2.5, 0.16, 0x4a3323);
  }
  box(-30, 3, range.end - 3, 22, 6, 5, earth);
  {
    // Abri de tir : charpente apparente, toit de tôle, lampes sous abat-jour.
    const zc = (range.front + range.back) / 2, beamWood = paint(0x7a4d2c, "grain");
    const roof = box(-30, 3.22, zc - 0.3, 17.4, 0.1, 5.5, paint(0x5f6c74, "tole"));
    roof.rotation.x = 0.035;
    for (let x = range.x0 + 0.2; x <= range.x1; x += 1.95) box(x, 3.02, zc - 0.25, 0.12, 0.2, 5.3, beamWood);
    for (const z of [range.front - 0.2, range.back + 0.2]) box(-30, 2.86, z, 17, 0.18, 0.18, beamWood);
    box(-30, 2.62, range.front + 0.14, 5.2, 0.76, 0.1, 0x4a3323);
    sign("02   STAND DE MESURE", -30, 2.62, range.front + 0.22, 4.8, 0.62);
    for (const x of [range.x0 + 0.2, -30, range.x1 - 0.2])
      for (const z of [range.front - 0.2, range.back + 0.2]) {
        box(x, 1.45, z, 0.22, 2.9, 0.22, beamWood);
        box(x, 0.12, z, 0.36, 0.24, 0.36, paint(0x79828a, "beton"));
        for (const a of [-1, 1]) if (Math.abs(x + a * 0.7 + 30) < 8.2) strut(k, [x, 2.1, z], [x + a * 0.7, 2.8, z], 0.07, beamWood, undefined, 4);
      }
    for (const x of [-34, -26]) {
      cyl(x, 2.62, -34.4, 0.07, 0.36, 0.2, 0x3a5a4a, undefined, 12);
      cyl(x, 2.51, -34.4, 0.26, 0.26, 0.04, lamp, undefined, 12);
      glare(x, 2.44, -34.4);
      glowCone(x, 1.27, -34.4, 0.25, 1.4, 2.5);
      mesh(geo(T.PlaneGeometry, 5, 5), pool, x, 0.07, -34.4).rotation.x = -Math.PI / 2;
    }
  }
  for (const x of [-35, -25]) {
    const bench = paint(0x8a5c38, "planches");
    box(x, 0.8, -35.6, 2, 0.08, 0.9, bench);
    for (const a of [-0.9, 0.9]) box(x + a, 0.4, -35.6, 0.08, 0.8, 0.8, bench);
    box(x, 0.4, -35.6, 1.8, 0.08, 0.1, bench);
    // Lunette d'observation et registre du tireur.
    strut(k, [x + 0.5, 0.84, -35.6], [x + 0.5, 1.06, -35.6], 0.03, ink);
    cyl(x + 0.5, 1.1, -35.65, 0.05, 0.07, 0.42, 0x3c4a3c, undefined, 10).rotation.x = -Math.PI / 2;
    box(x - 0.3, 0.86, -35.5, 0.34, 0.03, 0.46, 0xf0e6cc);
  }
  // Sacs de sable en deux rangs décalés.
  for (let r = 0; r < 2; r++)
    for (let x = range.x0 + 0.5 + r * 0.3; x < range.x1 - 0.2; x += 0.62) {
      const bag = mesh(geo(T.SphereGeometry, 0.5, 8, 6), paint(r ? 0x9a8f68 : 0x8c8260, "grain"), x, 0.14 + r * 0.22, range.back - 0.6);
      bag.scale.set(0.66, 0.28, 0.46);
      bag.rotation.y = 0.3 * (hash(x, r) - 0.5);
    }
  for (const [m, z] of [[25, range.back - 25], [50, range.back - 50], [100, range.end]]) {
    cyl(range.x0 + 0.5, 0.9, z, 0.05, 0.05, 1.8, white);
    sign(m + " M", range.x0 + 0.5, 1.75, z + 0.05, 1, 0.3, "#e9e4d4", "#1d2b3a");
  }
  // Cibles sur chevalet, au bout du champ et sur les côtés à mi-distance.
  const paper = own("cible", () => dynamic.canvas(256, 256, targetFace));
  for (const x of [-35, -31.7, -28.3, -25]) kit.easel(k, x, range.end + 1, paper, 1.6);
  for (const [x, z] of [[-36, -62], [-24.4, -62], [-35.4, -88], [-24.8, -88]]) kit.easel(k, x, z, paper, 1.3);
  for (let z = range.back - 12; z > range.end; z -= 14) box(range.x0 - 2, 2.8, z, 0.25, 0.25, 0.25, lamp);
  sign("DANGER · ZONE DE TIR", range.x0 - 2.4, 1.6, -44.6, 3.6, 0.6, "#b23a2e", "#ffffff");
  // Le lieu du dossier 2 : la caisse Dumont devant l'abri, le compteur de
  // mesures, le graphique des écarts et la jauge de puissance ; la camionnette
  // du fournisseur à côté.
  {
    const dumont = posts.find((s) => s.id === 2);
    const L = holder("lot", 2);
    kit.crate(L, { x: dumont.x, z: dumont.z, w: 1.9, h: 1.02, d: 1.15, body: 0x9a6a3c, frame: 0xb98850, stripes: false });
    L.sign("DUMONT ARMEMENT", dumont.x, 0.56, dumont.z + 0.66, 1.5, 0.3);
    stand();
  }
  kit.van(k, -14.8, -30);
  sign("DUMONT ARMEMENT", -15.4, 1.45, -29.03, 3, 0.47, "#d9d6cc", "#7a2a22");

  // --- Colline radar -----------------------------------------------------------
  {
    const { x0, z0, x1, z1, gate } = compound;
    const rail = (ax, az, bx, bz) => {
      const len = Math.hypot(bx - ax, bz - az),
        n = Math.max(1, Math.round(len / 1.5));
      for (let i = 0; i <= n; i++)
        cyl(ax + ((bx - ax) * i) / n, H + 1.1, az + ((bz - az) * i) / n, 0.04, 0.04, 2.2, steel);
      for (const y of [0.12, 2.15])
        box((ax + bx) / 2, H + y, (az + bz) / 2, Math.abs(bx - ax) || 0.03, 0.03, Math.abs(bz - az) || 0.03, 0x7d878c);
      wire(ax, az, bx, bz, H, 2.15);
    };
    rail(x0, z0, x1, z0);
    rail(x0, z0, x0, z1);
    rail(x1, z0, x1, z1);
    rail(x0, z1, gate[0], z1);
    rail(gate[1], z1, x1, z1);
    for (const x of gate) box(x, H + 1.5, z1, 0.16, 3, 0.16, 0x7d878c);
    box((gate[0] + gate[1]) / 2, H + 2.9, z1, gate[1] - gate[0] + 0.3, 0.14, 0.14, 0x53606b);
    box((gate[0] + gate[1]) / 2, H + 2.5, z1 + 0.09, 3.5, 0.66, 0.06, 0x2b3947);
    sign("03   STATION RADAR", (gate[0] + gate[1]) / 2, H + 2.5, z1 + 0.14, 3.4, 0.56);
  }
  const [gx, gz] = sites[3].generator;
  // Groupe électrogène : capot ventilé, échappement, câble vers l'abri.
  box(gx, H + 0.12, gz, 1.7, 0.24, 1.06, 0x2c343b);
  box(gx, H + 0.7, gz, 1.56, 0.94, 0.94, paint(0x6f7f55, "grain"));
  for (let j = 0; j < 6; j++) box(gx - 0.36 + j * 0.1, H + 0.76, gz + 0.48, 0.05, 0.5, 0.02, 0x2c343b);
  box(gx + 0.46, H + 0.86, gz + 0.48, 0.34, 0.3, 0.03, 0x26313a);
  box(gx + 0.38, H + 0.92, gz + 0.5, 0.06, 0.06, 0.02, own("voyant", () => g.glow(0x7dff9a)));
  cyl(gx + 0.6, H + 1.45, gz, 0.05, 0.05, 0.6, ink);
  cyl(gx + 0.6, H + 1.24, gz, 0.1, 0.1, 0.3, 0x59636a);
  mast(29, H + 2.7, -35.6, H + 6.6, 0.22);
  // La parabole (dossier 3) : casemate, monture à fourche, coupe à treillis.
  const P = holder("dish", 3, true);
  // Le pied est fixe : fusionné au décor, ou à part quand on peut l'examiner.
  const foot = site === 3 ? primitives({ ...base, scene: P.group(0, 0, 0) }) : k;
  const [px, pz] = [34.5, -35];
  foot.cyl(px, H + 0.65, pz, 0.95, 1.12, 1.3, paint(0x6b7f82, "beton"), undefined, 8);
  foot.cyl(px, H + 1.36, pz, 1.12, 1.12, 0.12, 0x45565a, undefined, 8);
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * Math.PI * 2;
    if (i % 2) continue;
    const slit = foot.box(px + 0.96 * Math.cos(a), H + 0.86, pz + 0.96 * Math.sin(a), 0.44, 0.16, 0.06, lit);
    slit.rotation.y = Math.PI / 2 - a;
  }
  kit.railing(foot, Array.from({ length: 9 }, (_, i) => [px + 1.06 * Math.cos((i / 8) * 6.2832), H + 1.42, pz + 1.06 * Math.sin((i / 8) * 6.2832)]), 0.5);
  foot.cyl(px, H + 2.9, pz, 0.34, 0.5, 3.1, 0x55666c, undefined, 12);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    strut(foot, [px + 0.88 * Math.cos(a), H + 1.4, pz + 0.88 * Math.sin(a)], [px + 0.36 * Math.cos(a), H + 3.5, pz + 0.36 * Math.sin(a)], 0.05, 0x55666c);
  }
  foot.cyl(px, H + 4.5, pz, 0.56, 0.44, 0.26, 0x39454a, undefined, 14);
  if (site === 3) mergeStatic(foot.scene, assets);
  const dish = P.group(px, H + 5.5, pz);
  dish.userData.moving = true;
  for (const a of [-1, 1]) P.box(0, -0.42, a * 0.5, 0.42, 1.1, 0.14, 0x4f5f65, dish);
  P.cyl(0, 0, 0, 0.13, 0.13, 1.24, 0x39454a, dish, 10).rotation.x = Math.PI / 2;
  const bowl = P.group(0, 0, 0, dish);
  bowl.rotation.z = 0.87;
  kit.bowl(P, P.group(0, 0.42, 0, bowl));
  mergeStatic(bowl, assets);
  console3();

  // --- Château d'eau, clôture, miradors, arbres, lampadaires ------------------
  {
    const leg = (i, y) => {
      const [a, b] = [[-1, -1], [1, -1], [1, 1], [-1, 1]][i % 4], q = 1.55 - 0.035 * y;
      return [42 + a * q, y, -12 + b * q];
    };
    for (let i = 0; i < 4; i++) {
      strut(k, leg(i, 0), leg(i, 11), 0.13, 0x6b757a, undefined, 7);
      for (let y = 0; y < 10; y += 3.6) {
        strut(k, leg(i, y), leg(i + 1, y + 3.6), 0.035, 0x6b757a, undefined, 4);
        strut(k, leg(i + 1, y), leg(i, y + 3.6), 0.035, 0x6b757a, undefined, 4);
        strut(k, leg(i, y + 3.6), leg(i + 1, y + 3.6), 0.05, 0x6b757a, undefined, 4);
      }
    }
    const tank = paint(0x8f9a96, "beton");
    cyl(42, 11.2, -12, 2.75, 1.5, 0.7, tank, undefined, 20);
    cyl(42, 12.95, -12, 2.75, 2.75, 2.8, tank, undefined, 20);
    for (const y of [11.6, 12.95, 14.3]) cyl(42, y, -12, 2.8, 2.8, 0.1, 0x5b666c, undefined, 20);
    cyl(42, 14.85, -12, 0.25, 2.95, 1, paint(0x4e5a64, "tole"), undefined, 20);
    cyl(42, 5.5, -12, 0.16, 0.16, 11, 0x59636a, undefined, 8);
    sign("07", 42, 13, -9.2, 1.7, 0.9, "#8f9a96", "#2b3947");
    mesh(geo(T.SphereGeometry, 0.12, 8, 6), red, 42, 15.45, -12);
    glare(42, 15.45, -12, "red");
  }
  {
    const { minX, maxX, minZ, maxZ } = fence;
    const line = (ax, az, bx, bz) => {
      const len = Math.hypot(bx - ax, bz - az),
        n = Math.max(1, Math.round(len / 3)),
        along = ax === bx;
      for (let i = 0; i <= n; i++)
        cyl(ax + ((bx - ax) * i) / n, 1.3, az + ((bz - az) * i) / n, 0.05, 0.05, 2.6, steel);
      // Bavolets et fils barbelés tournés vers l'extérieur.
      const [ox, oz] = along ? [Math.sign(ax), 0] : [0, Math.sign(az)];
      for (let i = 0; i <= n; i++) {
        const px = ax + ((bx - ax) * i) / n, pz = az + ((bz - az) * i) / n;
        strut(k, [px, 2.55, pz], [px + 0.34 * ox, 2.95, pz + 0.34 * oz], 0.03, steel, undefined, 4);
      }
      wire(ax, az, bx, bz, 0, 2.5);
      const cx = (ax + bx) / 2,
        cz = (az + bz) / 2;
      box(cx, 2.52, cz, along ? 0.04 : len, 0.04, along ? len : 0.04, 0x7d878c);
      for (const u of [0.35, 0.68, 1])
        box(cx + 0.34 * u * ox, 2.55 + 0.4 * u, cz + 0.34 * u * oz, along ? 0.018 : len, 0.018, along ? len : 0.018, 0x8d979c);
    };
    line(minX, minZ, range.x0 - 3.5, minZ);
    line(range.x1 + 3.5, minZ, maxX, minZ);
    line(minX, maxZ, maxX, maxZ);
    line(minX, minZ, minX, maxZ);
    line(maxX, minZ, maxX, 0.6);
    line(maxX, 7.4, maxX, maxZ);
  }
  // Miradors, et leur projecteur qui balaie la base.
  const beams = towers.map(([x, z], i) => {
    const [bx, by, bz] = kit.tower(k, x, z);
    const o = dynamic.group(bx, by, bz);
    o.userData.moving = true;
    const heading = Math.atan2(-x, -z);
    dynamic.cyl(0, 0, 0.02, 0.24, 0.16, 0.36, 0x2c343b, o, 12).rotation.x = Math.PI / 2;
    dynamic.cyl(0, 0, 0.21, 0.2, 0.2, 0.02, own("projecteur", () => g.glow(0xcff6ff)), o, 12).rotation.x = Math.PI / 2;
    const ray = keep(new T.CylinderGeometry(0.2, 4.2, 52, 20, 1, true));
    ray.translate(0, -26, 0);
    ray.rotateX(-Math.PI / 2);
    dynamic.mesh(ray, search, 0, 0, 0.2, o);
    o.rotation.order = "YXZ";
    o.rotation.set(0.075, heading, 0);
    return { o, heading, phase: i * 2.1 };
  });
  // Arbres de l'enceinte : tronc, branches et houppier en plusieurs masses.
  for (const [x, z] of trees) {
    const bark = paint(0x5a4534, "grain"), leaf = paint(0x466b45, "herbe"), high = paint(0x5a8150, "herbe");
    cyl(x, 1.2, z, 0.13, 0.24, 2.4, bark, undefined, 7);
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4 + 6 * hash(x, z), r = i === 4 ? 0 : 0.85, y = i === 4 ? 4.7 : 3.1 + 0.7 * hash(i, x);
      const [bx, bz] = [x + r * Math.cos(a), z + r * Math.sin(a)];
      strut(k, [x, 2, z], [bx, y, bz], 0.06, bark);
      const o = mesh(geo(T.IcosahedronGeometry, 1, 1), i === 4 ? high : leaf, bx, y, bz);
      o.scale.set(1.15 + 0.3 * hash(i, z), 0.95, 1.1 + 0.3 * hash(x, i));
      o.rotation.y = a;
    }
  }
  // Forêt de résineux autour de la clôture, en laissant libres la route et le stand.
  for (let i = 0; i < 300; i++) {
    const t = hash(i, 9),
      out = 3 + 26 * hash(i, 10) ** 1.4;
    const side = i % 4;
    let x, z;
    if (side === 0) (x = -62 + 124 * t), (z = fence.minZ - out);
    else if (side === 1) (x = -62 + 124 * t), (z = fence.maxZ + out);
    else if (side === 2) (x = fence.minX - out), (z = -62 + 104 * t);
    else (x = fence.maxX + out), (z = -62 + 104 * t);
    if (side === 3 && z > -3 && z < 11) continue;
    if (side === 0 && x > range.x0 - 6 && x < range.x1 + 6) continue;
    kit.pine(k, x, z, 6 + 7 * hash(i, 11));
  }
  // Lisière du champ de tir, jusqu'à la butte.
  for (let i = 0; i < 46; i++) {
    const right = i % 2, z = -50 - 88 * hash(i, 31);
    kit.pine(k, right ? range.x1 + 7 + 10 * hash(i, 32) : range.x0 - 7 - 10 * hash(i, 32), z, 6 + 6 * hash(i, 33));
  }
  for (const [x, z] of lamps) {
    const y = ground(x, z);
    cyl(x, y + 0.2, z, 0.14, 0.18, 0.4, 0x3a444d, undefined, 8);
    cyl(x, y + 2.6, z, 0.045, 0.08, 5.2, 0x53606b, undefined, 8);
    strut(k, [x, y + 5, z], [x + 0.6, y + 5.24, z], 0.035, 0x53606b);
    cyl(x + 0.62, y + 5.2, z, 0.08, 0.3, 0.16, 0x2f3a44, undefined, 12);
    cyl(x + 0.62, y + 5.11, z, 0.22, 0.22, 0.03, lamp, undefined, 12);
    glare(x + 0.62, y + 5.05, z);
    glowCone(x + 0.62, y + 2.6, z, 0.22, 2.1, 5);
    mesh(geo(T.PlaneGeometry, 8, 8), pool, x + 0.62, y + 0.08, z).rotation.x = -Math.PI / 2;
  }
  bulb(0, 3.1, 13.2, 7, 9);
  bulb(42, 2.6, 1.6, 6, 8);
  bulb(-28, 3.6, -10.4, 7, 10);
  bulb(31.4, H + 2.6, -33.6, 6, 8);

  // --- Herbes et rochers -------------------------------------------------------
  // Rien sur les surfaces revêtues ni au milieu d'un passage.
  const paved = (x, z) =>
    (Math.abs(x) < 16.8 && z > -8.6 && z < 13.6) ||
    (x > -44.5 && x < -20.5 && z > -11.5 && z < 10.5) ||
    (x > range.x0 - 4 && x < range.x1 + 4 && z < -27.5) ||
    (x > 19.5 && x < 44.5 && z > 11.5 && z < 28.5) ||
    roads.some(([x0, z0, x1, z1, w]) => {
      const vx = x1 - x0, vz = z1 - z0;
      const u = Math.min(1, Math.max(0, ((x - x0) * vx + (z - z0) * vz) / (vx * vx + vz * vz)));
      return Math.hypot(x - x0 - u * vx, z - z0 - u * vz) < w / 2 + 0.35;
    });
  const blades = [], ears = [];
  const tuft = (x, z, h, list) => {
    const y = ground(x, z);
    for (let j = 0; j < 4; j++) {
      const a = 6.2832 * hash(x + j, z), b = a + 1.6, r = 0.05 + 0.07 * hash(z, x + j), t = h * (0.65 + 0.5 * hash(x * 3, z + j));
      const bx = x + r * Math.cos(a), bz = z + r * Math.sin(a), w = 0.028 + 0.02 * h;
      const l = [bx - w * Math.cos(b), y, bz - w * Math.sin(b)], q = [bx + w * Math.cos(b), y, bz + w * Math.sin(b)];
      const p = [bx + (0.3 * h + r) * Math.cos(a), y + t, bz + (0.3 * h + r) * Math.sin(a)];
      list.push(...l, ...q, ...p, ...q, ...l, ...p);
    }
  };
  for (let i = 0; i < 1500; i++) {
    const x = -52 + 104 * hash(i, 21), z = -50 + 84 * hash(i, 22);
    if (Object.values(sites).some(({ camera: { position: q } }) => Math.hypot(x - q[0], z - q[2]) < 9)) continue;
    if (!paved(x, z) && (Math.abs(x) > 47 || free(x, z))) tuft(x, z, 0.14 + 0.2 * hash(i, 23), blades);
  }
  for (let i = 0; i < 1100; i++) {
    const edge = hash(i, 26) < 0.45, u = hash(i, 24);
    const x = edge ? (u < 0.5 ? range.x0 + 1.6 * u * 2 : range.x1 - 1.6 * (u - 0.5) * 2) : range.x0 + 0.4 + (range.x1 - range.x0 - 0.8) * u;
    tuft(x, -41 - 75 * hash(i, 25) ** 1.5, 0.3 + 0.4 * hash(i, 27), ears);
  }
  for (const [list, color] of [[blades, 0x4d7849], [ears, 0xb79a4a]]) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(list, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(list.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    mesh(keep(g), paint(color, "", { flatShading: false }), 0, 0, 0);
  }
  for (let i = 0; i < 70; i++) {
    const x = -50 + 100 * hash(i, 28), z = -49 + 82 * hash(i, 29), r = 0.18 + 0.3 * hash(i, 30);
    if (paved(x, z) || (Math.abs(x) < 47 && z > -45 && z < 29) ) continue;
    kit.rock(k, x, z, 2 * r, ground(x, z));
  }
  for (const [x, z, r] of [[range.x0 + 0.9, -47, 0.9], [range.x0 + 1.9, -49, 0.6], [range.x1 - 1, -52, 0.8], [range.x1 - 2, -46.6, 0.5], [range.x0 + 1.4, -70, 1.1]])
    kit.rock(k, x, z, r);

  // --- Personnages -------------------------------------------------------------
  // La colonelle attend devant sa porte, tournée vers la place.
  person(0, posts.find((s) => s.id === 0).z - 0.1, 0x253444, 0xd39872, { leader: true }).rotation.y = Math.PI;
  const figure = (x, z, hat, skin, turn = 0, role) => {
    const f = person(x, z, hat, skin, role);
    f.rotation.y = turn;
    f.position.y = ground(x, z);
    return f;
  };
  // Un figurant rejoint le décor ; un témoin à interroger reste à part.
  const settle = (f) => (f.userData.interaction ? mergeStatic(f, assets) : world.add(f));
  // Le sergent attend au lieu du dossier en cours ; le caporal et le radio
  // restent sur la place d'armes, l'analyste au portail de la station radar.
  {
    const [x, z, turn] = sites[sergeant].sergeant;
    settle(tag("sergeant", sergeant, figure(x, z, 0x8a2433, 0xd19a73, turn, { cover: "beret", rank: 2, moustache: true, pose: "belt" })));
    const [cx, cz, ct] = sites[1].corporal;
    settle(tag("corporal", 1, figure(cx, cz, 0x2f6b45, 0xe2a273, ct, { cover: "beret", rank: 1, hair: 0x7a5230, pose: "board" })));
    const [rx, rz, rt] = sites[1].radio;
    settle(tag("radio", 1, figure(rx, rz, 0x56684a, 0xaa6647, rt, { cover: "cap", hair: 0x17110e, pose: "radio" })));
  }
  const radar = posts.find((s) => s.id === 3);
  settle(tag("analyst", 3, figure(radar.x, radar.z, 0x2c4a86, 0xa96d48, 0, { cover: "cap", hair: 0x1d1512, glasses: true, pose: "tablet" })));
  settle(figure(40.4, 1.6, 0x4f5f42, 0xc89070, Math.PI / 2, { cover: "helmet" }));
  settle(figure(-36.6, -1, 0x54644a, 0xb97f5e, Math.PI / 2, { cover: "cap", pose: "belt" }));
  settle(figure(-22, 15.3, 0xf2ecdc, 0xd8a27c, Math.PI, { cover: "cook", jacket: 0xe9e3d3, moustache: true, pose: "belt" }));
  // Une patrouille fait des allers-retours dans l'allée nord.
  const patrol = dynamic.group(-24, 0, -21.4);
  patrol.userData.moving = true;
  for (const dx of [-0.45, 0.45]) {
    const f = person(0, 0, 0x4f5f42, dx < 0 ? 0xc08a66 : 0x9c6a4a, { cover: "helmet" });
    // person() pose son ombre à part dans la scène : elle suit la patrouille.
    const shadow = scene.children.at(-1);
    patrol.add(f, shadow);
    f.position.set(0, 0, dx);
    shadow.position.set(0, 0.014, dx);
    mergeStatic(f, assets);
  }

  // Halo au sol sous le détenteur à portée : le repère d'interaction de la
  // patrouille.
  const halo = own("halo-poste", () => g.glow(0xffc65a, 0.5));
  const halos = site
    ? []
    : posts.map(({ x, z, id }) => {
        const ring = dynamic.mesh(geo(T.RingGeometry, 0.78, 1, 40), halo, x, ground(x, z) + 0.07, z);
        ring.rotation.x = -Math.PI / 2;
        ring.visible = false;
        return { id, ring };
      });

  // Lueurs des lampes et des feux de position.
  const spot = dynamic.canvas(64, 64, (c) => {
    const r = c.createRadialGradient(32, 32, 1, 32, 32, 31);
    [[0, "#ffffff"], [0.12, "#c9c9c9"], [0.35, "#3c3c3c"], [1, "#000000"]].forEach(([at, color]) => r.addColorStop(at, color));
    c.fillStyle = r;
    c.fillRect(0, 0, 64, 64);
  }).map;
  for (const [kind, color, size] of [["warm", 0xffb765, 2.6], ["red", 0xff4030, 2.2]]) {
    const at = new T.BufferGeometry();
    at.setAttribute("position", new T.Float32BufferAttribute(glares[kind], 3));
    const look = own("lueur:" + kind, () =>
      new T.PointsMaterial({ map: spot, color, size, transparent: true, depthWrite: false, fog: false, blending: T.AdditiveBlending }));
    scene.add(new T.Points(keep(at), look));
  }

  // Le décor est fusionné par secteurs de 30 m, pour ne pas dessiner ce qui est
  // hors champ. Le sol et les herbes, d'une pièce, restent dans l'ensemble.
  const sectors = new Map();
  for (const o of [...world.children]) {
    const { x, z } = o.position;
    if (!x && !z) continue;
    const key = Math.round(x / 30) + ":" + Math.round(z / 30);
    if (!sectors.has(key)) sectors.set(key, dynamic.group(0, 0, 0));
    sectors.get(key).add(o);
  }
  for (const part of [world, ...sectors.values()]) mergeStatic(part, assets);
  // Les objets à examiner sont fusionnés chacun pour soi ; au stand, la jauge et
  // le graphique gardent leurs pièces, qui s'animent avec les mesures.
  for (const at of apart)
    if (!(site === 2 && ["chart", "gauge"].includes(at.userData.interaction))) mergeStatic(at, assets);
  castShadows(scene, horizon.sky);
  // Au lieu d'un dossier, les ombres se concentrent sur le champ de la caméra.
  if (site) {
    const { position, lookAt } = sites[site].camera;
    mood.shadows([lookAt[0], (position[2] + lookAt[2]) / 2 - 3, 24]);
    mood.at(position[0], position[2]);
  } else mood.shadows([0, -8, 58]);
  const lane = [-26, 18];
  context.clock.push((t) => {
    dish.rotation.y = Math.PI + t * 0.52;
    if (!context.reduce) {
      for (const { o, heading, phase } of beams) o.rotation.y = heading + 0.6 * Math.sin(0.16 * t + phase);
      // Aller-retour à 1,3 m/s, demi-tour au bout de l'allée.
      const span = lane[1] - lane[0],
        s = (t * 1.3) % (2 * span),
        back = s > span;
      patrol.position.x = lane[0] + (back ? 2 * span - s : s);
      patrol.rotation.y = back ? -Math.PI / 2 : Math.PI / 2;
    }
  });
  lighten(context, site ? 75 : 36);
  return { mood, halos, halo };

  // Grillage à mailles losange entre deux points, sans gêner le clic.
  function wire(ax, az, bx, bz, y, h) {
    const net = own("grillage", () => {
      const { map } = dynamic.canvas(64, 64, (c) => {
        c.strokeStyle = "rgba(176,192,200,.85)";
        c.lineWidth = 3.5;
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(64, 64);
        c.moveTo(64, 0);
        c.lineTo(0, 64);
        c.stroke();
      });
      map.wrapS = map.wrapT = T.RepeatWrapping;
      map.anisotropy = 4;
      return new T.MeshBasicMaterial({ map, transparent: true, opacity: 0.38, depthWrite: false, side: T.DoubleSide });
    });
    const len = Math.hypot(bx - ax, bz - az);
    const p = new T.PlaneGeometry(len, h);
    const uv = p.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * len) / 0.2, (uv.getY(i) * h) / 0.2);
    p.rotateY(-Math.atan2(bz - az, bx - ax));
    mesh(keep(p), net, (ax + bx) / 2, y + h / 2, (az + bz) / 2);
  }

  // Papier de cible : anneaux, centre rouge, bords roussis et clous.
  function targetFace(c, w, h) {
    const u = w / 768;
    c.save();
    c.scale(u, u);
    c.fillStyle = "#f6e7c4";
    c.fillRect(0, 0, 768, 768);
    for (let i = 0; i < 260; i++) {
      c.fillStyle = hash(i, 51) < 0.5 ? "rgba(150,104,52,.10)" : "rgba(255,252,236,.22)";
      const r = 4 + 26 * hash(i, 52) ** 3;
      c.beginPath();
      c.ellipse(768 * hash(i, 53), 768 * hash(i, 54), r * 1.7, r, 3 * hash(i, 55), 0, 7);
      c.fill();
    }
    const edge = c.createRadialGradient(384, 384, 380, 384, 384, 560);
    edge.addColorStop(0, "rgba(140,84,34,0)");
    edge.addColorStop(1, "rgba(120,66,26,.6)");
    c.fillStyle = edge;
    c.fillRect(0, 0, 768, 768);
    for (let j = 6; j >= 1; j--) {
      c.beginPath();
      c.arc(384, 384, j * 60, 0, 7);
      if (j === 2) {
        c.fillStyle = "#3a322c";
        c.fill();
      }
      if (j === 1) {
        c.fillStyle = "#c23a2e";
        c.fill();
      }
      c.strokeStyle = j < 3 ? "#f0dcb4" : "#4c3a30";
      c.lineWidth = j < 3 ? 3 : 5;
      c.stroke();
    }
    c.fillStyle = "#3a322c";
    for (const x of [30, 738]) for (const y of [30, 738]) {
      c.beginPath();
      c.arc(x, y, 9, 0, 7);
      c.fill();
    }
    c.restore();
  }

  // Stand de mesure (dossier 2) : compteur, graphique et jauge ne montrent les
  // mesures que dans le dossier ; dans la patrouille, ils restent au repos.
  function stand() {
    const { display: [mx, mz], chart: [cx, cz, size], gauge: [gx, gz, gh], light: [lx, ly, lz] } = sites[2];
    const live = site === 2;
    const { values = [], remaining = 0, power = 0 } = live ? view : {};
    const M = holder("display", 2);
    for (const a of [-0.8, 0.8]) {
      strut(M, [mx + a, 0, mz - 0.02], [mx + a * 0.94, 2, mz - 0.09], 0.045, paint(0x7a4d2c, "grain"), undefined, 4);
      strut(M, [mx + a, 0, mz - 0.6], [mx + a * 0.94, 1.7, mz - 0.1], 0.035, paint(0x7a4d2c, "grain"), undefined, 4);
    }
    M.box(mx, 1.45, mz - 0.01, 2.1, 1.02, 0.06, paint(0x7a4d2c, "planches"));
    M.box(mx, 1.45, mz + 0.02, 1.96, 0.88, 0.06, ink);
    M.sign(live ? values.length + " MESURES" : "CONTRÔLE DU LOT", mx, 1.61, mz + 0.07, 1.8, 0.32);
    if (live) M.sign("RÉSERVE   " + remaining + " PTS", mx, 1.25, mz + 0.07, 1.8, 0.32);
    // Graphique des écarts : une cible de contrôle sur deux poteaux. Les
    // anneaux sont espacés comme dans le premier décor (cible de 4,32 m).
    const C = holder("chart", 2);
    const cy = size / 2 + 0.35,
      scale = size / 4.32;
    const timber = paint(0x8a5730, "grain");
    for (const a of [-1, 1]) {
      C.box(cx + a * (size / 2 - 0.2), cy - 0.1, cz - 0.16, 0.16, size + 0.5, 0.14, timber);
      strut(C, [cx + a * (size / 2 - 0.2), 0, cz - 1.1], [cx + a * (size / 2 - 0.2), size, cz - 0.2], 0.07, timber, undefined, 4);
      C.box(cx + a * (size / 2 + 0.05), cy, cz + 0.02, 0.14, size + 0.24, 0.12, timber);
      C.box(cx, cy + a * (size / 2 + 0.05), cz + 0.03, size + 0.24, 0.14, 0.12, timber);
    }
    C.box(cx, cy, cz - 0.06, size + 0.1, size + 0.1, 0.08, paint(0x7a4d2c, "planches"));
    const face = own("cible-ecarts", () => C.canvas(768, 768, targetFace));
    C.mesh(C.geo(T.PlaneGeometry, size, size), face, cx, cy, cz);
    // Impact : trou noir bordé de papier déchiré, lisible aussi sur le noir de la cible.
    const dot = own("impact", () => {
      const m = C.canvas(64, 64, (c) => {
        for (const [r, fill] of [[29, "#fffaf0"], [20, "#14110f"]]) {
          c.fillStyle = fill;
          c.beginPath();
          for (let i = 0; i < 18; i++) {
            const a = (i / 18) * Math.PI * 2, q = r * (i % 2 ? 1 : 0.86);
            c.lineTo(32 + q * Math.cos(a), 32 + q * Math.sin(a));
          }
          c.fill();
        }
      });
      m.transparent = true;
      m.depthWrite = false;
      return m;
    });
    const marks = values.map((v, j) => {
      const a = j * 2.39996 + v * 0.54,
        r = v * 0.096 * scale;
      return C.mesh(C.geo(T.PlaneGeometry, 0.15, 0.15), dot, cx + r * Math.cos(a), cy + r * Math.sin(a), cz + 0.02);
    });
    // Jauge de puissance : colonne, barre qui monte avec les mesures, titre.
    const J = holder("gauge", 2);
    J.box(gx, gh / 2 + 0.35, gz, 0.5, gh, 0.22, ink);
    J.box(gx, 0.18, gz, 0.8, 0.36, 0.5, paint(0x79828a, "beton"));
    for (const a of [-1, 1]) J.box(gx + a * 0.25, gh / 2 + 0.35, gz + 0.02, 0.06, gh, 0.28, 0x6b757a);
    for (let j = 0; j <= 10; j++) J.box(gx + 0.33, 0.4 + ((gh - 0.1) * j) / 10, gz + 0.1, j % 5 ? 0.08 : 0.15, 0.022, 0.03, 0xe9e4d4);
    J.sign(live ? "PUISSANCE   " + Math.round(power * 100) + " %" : "PUISSANCE", gx, gh + 0.72, gz + 0.13, 2, 0.34);
    bulb(lx, ly, lz, 8, 12);
    if (!live) return;
    const bar = J.box(gx, 0.4, gz + 0.14, 0.34, 1, 0.06, lit);
    let last = 0;
    context.clock.push((t) => {
      const n = Math.min(values.length, Math.floor(t * 8));
      marks.forEach((m, j) => (m.visible = j < n));
      bar.scale.y = Math.max(0.001, ((gh - 0.1) * power * n) / Math.max(1, values.length));
      bar.position.y = 0.4 + bar.scale.y / 2;
      if (n > last) sound("mark");
      last = n;
    });
  }

  // Console de veille (dossier 3), devant l'abri, écran tourné vers le portail.
  function console3() {
    const { console: [x, z, turn], light: [lx, ly, lz] } = sites[3];
    const S = holder("screen", 3);
    const desk = S.group(x, H, z);
    desk.rotation.y = turn;
    const ice = own("glace", () => g.glow(0x84f8f2)),
      amber = own("ambre", () => g.glow(0xffad5b));
    S.box(0, 0.08, 0, 1.76, 0.16, 0.9, 0x1a242c, desk);
    S.box(0, 0.6, -0.04, 1.66, 0.92, 0.76, 0x35505f, desk);
    for (const a of [-1, 1]) {
      S.box(a * 0.41, 0.58, 0.35, 0.74, 0.74, 0.03, 0x41606f, desk);
      S.box(a * 0.41, 0.8, 0.375, 0.26, 0.04, 0.03, 0x1a242c, desk);
      for (let j = 0; j < 4; j++) S.box(a * 0.41, 0.36 + j * 0.06, 0.37, 0.5, 0.02, 0.01, 0x1a242c, desk);
      S.box(a * 0.92, 1.5, -0.02, 0.08, 1.34, 0.3, 0x35505f, desk);
    }
    const top = S.box(0, 1.08, 0.12, 1.92, 0.08, 0.94, 0x57798a, desk);
    top.rotation.x = 0.05;
    S.box(0, 1.6, 0, 1.87, 1.15, 0.12, ink, desk);
    S.box(0, 1.6, -0.14, 1.6, 0.9, 0.2, 0x26343d, desk);
    S.box(0, 2.2, 0.06, 1.98, 0.07, 0.42, 0x57798a, desk);
    const screen = S.canvas(512, 300, (c, w, h) => {
      c.fillStyle = "#002226";
      c.fillRect(0, 0, w, h);
      c.translate(w / 2, h / 2);
      c.strokeStyle = "#38a99a";
      c.lineWidth = 2;
      for (let j = 0; j < 4; j++) {
        c.beginPath();
        c.arc(0, 0, 34 + j * 35, 0, Math.PI * 2);
        c.stroke();
      }
      for (let j = 0; j < 8; j++) {
        c.rotate(Math.PI / 4);
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(140, 0);
        c.stroke();
      }
      c.fillStyle = "#22ac8c";
      c.beginPath();
      c.moveTo(0, 0);
      c.arc(0, 0, 139, -1.23, -0.64);
      c.fill();
      c.fillStyle = "#adffad";
      for (const [px, py] of [[48, -56], [-70, 28], [78, 40]]) {
        c.beginPath();
        c.arc(px, py, 6, 0, Math.PI * 2);
        c.fill();
      }
    });
    S.mesh(S.geo(T.PlaneGeometry, 1.71, 1), screen, 0, 1.6, 0.071, desk);
    for (let j = 0; j < 7; j++) S.box(-0.59 + j * 0.19, 1.13, 0.34, 0.12, 0.04, 0.12, j % 3 ? ice : amber, desk);
    dynamic.put(scene, new T.PointLight(0x3ceae6, 3, 3.5), x, H + 1.7, z + 0.6);
    bulb(lx, ly, lz, 5, 9);
  }
}
