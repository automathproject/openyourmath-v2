import * as T from "../../kit/three.module.min.js";
import { render3d } from "../../kit/engine/rendering/renderer3d.js";
import { primitives } from "../../kit/engine/graphics/primitives.js";
import { mergeStatic } from "../../kit/engine/graphics/merge.js";
import { props } from "../objects/props.js";
import { characters } from "../objects/characters.js";
import { lighting } from "./environment.js";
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
  const pose = { position, lookAt, panWidth: 0, hfov: walkFov, interval: 0, far: 200 };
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
      const { sky } = buildWorld(context, { site: i, sergeant: i, view, sound });
      sky.position.set(camera.position[0], 0, camera.position[2]);
    },
  };
}

function follow(context, { sky, halos, halo }, p, tick, pose, ready) {
  const { position, lookAt } = pose;
  context.clock.push((t) => {
    sky.position.set(p.x, 0, p.z);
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
  const dynamic = primitives(context);
  const world = dynamic.group(0, 0, 0);
  const g = primitives({ ...context, scene: world });
  const k = { ...g, ...props(g), assets };
  const d = { ...dynamic, ...props(dynamic), assets };
  const { box, cyl, mesh, geo, sign, ink, steel, wood, white, gold } = k;
  const { person } = characters(d, {}, context.reduce);
  const H = hill.height;
  // Cible du dossier en cours : à son lieu, l'objet reste à part et cliquable ;
  // ailleurs, il rejoint le décor fusionné, ou le décor animé (moving).
  const holder = (id, place, moving = false) => {
    if (site !== place) return moving ? d : k;
    const at = dynamic.target(id, dynamic.group(0, 0, 0));
    const b = primitives({ ...context, scene: at });
    return { ...b, ...props(b), assets };
  };
  const tag = (id, place, o) => (site === place ? dynamic.target(id, o) : o);

  lighting(dynamic, false);
  scene.fog.near = 22;
  scene.fog.far = 95;
  // Matériaux partagés, pour que la fusion les regroupe.
  const own = (key, make) => {
    if (!assets.mats.has(key)) assets.mats.set(key, make());
    return assets.mats.get(key);
  };
  const lit = k.light;
  const lamp = own("lampe", () => g.glow(0xffe2b0));
  const pool = own("halo-lampe", () => g.glow(0xffcf8a, 0.11));
  const far = (color) =>
    own("lointain:" + color, () => new T.MeshBasicMaterial({ color, fog: false }));
  const brick = 0x7b4b3d,
    concrete = 0x485465,
    asphalt = 0x30363e,
    earth = 0x4a4434,
    pane = 0x1a2a3a;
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

  // --- Ciel et lointain -----------------------------------------------------
  // Étoiles, lune et collines de l'horizon suivent le joueur, à distance fixe.
  const sky = dynamic.group(0, 0, 0);
  const stars = new T.BufferGeometry();
  const dome = [];
  for (let i = 0; i < 420; i++) {
    const a = hash(i, 1) * Math.PI * 2,
      e = 0.12 + hash(i, 2) * 1.3;
    dome.push(125 * Math.cos(e) * Math.cos(a), 125 * Math.sin(e), 125 * Math.cos(e) * Math.sin(a));
  }
  stars.setAttribute("position", new T.Float32BufferAttribute(dome, 3));
  keep(stars);
  sky.add(
    new T.Points(
      stars,
      own("etoiles", () =>
        new T.PointsMaterial({ color: 0xdfe8ff, size: 1.6, sizeAttenuation: false, fog: false }),
      ),
    ),
  );
  cyl(-42, 40, -112, 4.2, 4.2, 0.1, far(0xffedc4), sky, 32).rotation.x = Math.PI / 2;
  // Collines à l'horizon, en silhouette au-delà du brouillard.
  for (let j = 0; j < 36; j++) {
    const a = (j / 36) * Math.PI * 2,
      r = 112 + 10 * hash(j, 3),
      h = 14 + 16 * hash(j, 4);
    cyl(Math.cos(a) * r, h / 2 - 2, Math.sin(a) * r, 0.01, 16 + 8 * hash(j, 5), h, far(0x1b3459), sky, 6);
  }
  // Lumières du village, à l'est, et de la route qui y mène.
  for (let i = 0; i < 22; i++)
    box(96 + 26 * hash(i, 6), 0.6 + 3 * hash(i, 7), -24 + 50 * hash(i, 8), 0.35, 0.35, 0.35, far(0xffc070));
  for (let x = 62; x <= 128; x += 11) box(x, 5, 1.6, 0.3, 0.2, 0.3, far(0xffe2b0));

  // --- Sol, colline, allées ---------------------------------------------------
  box(0, -0.12, 0, 320, 0.24, 320, 0x2c3d33);
  {
    const size = 2 * hill.foot + 2;
    const hg = new T.PlaneGeometry(size, size, 40, 40);
    hg.rotateX(-Math.PI / 2);
    const v = hg.attributes.position;
    for (let i = 0; i < v.count; i++)
      v.setY(i, ground(v.getX(i) + hill.x, v.getZ(i) + hill.z) - 0.01);
    hg.computeVertexNormals();
    mesh(keep(hg), 0x34483a, hill.x, 0, hill.z);
  }
  function strip(x0, z0, x1, z1, w, color, lift = 0.03) {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const sg = new T.PlaneGeometry(len, w, Math.max(1, Math.ceil(len / 2)), 1);
    sg.rotateX(-Math.PI / 2);
    sg.rotateY(-Math.atan2(z1 - z0, x1 - x0));
    sg.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
    const v = sg.attributes.position;
    for (let i = 0; i < v.count; i++)
      v.setY(i, ground(v.getX(i), v.getZ(i)) + lift);
    sg.computeVertexNormals();
    return mesh(keep(sg), color, 0, 0, 0);
  }
  for (const [x0, z0, x1, z1, w] of roads) strip(x0, z0, x1, z1, w, asphalt);
  for (let x = 18; x < 62; x += 3) box(x, 0.035, 4, 1.2, 0.012, 0.12, white);
  // Place d'armes : dalle, bordures, lignes d'alignement.
  box(0, 0.0225, 2.5, 32, 0.045, 21, concrete);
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
  box(-32.5, 0.015, -0.5, 23, 0.03, 21, 0x4d4b46);
  box(-30, 0.015, (range.front + range.end) / 2, range.x1 - range.x0, 0.03, range.front - range.end, 0x51493b);
  box(-30, 0.02, -30.5, 18, 0.04, 5, 0x4f4a40);
  box(32, 0.015, 20, 24, 0.03, 16, 0x37553a);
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
  for (const x of [23, 26.5, 30]) box(x, 0.6, 25, 1.6, 1.2, 0.4, 0x6e5a44);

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
  function label(b, face, text, y, w, h, bg, fg, B = k) {
    const [x, z] = at(b, face, 0, 0.09);
    B.sign(text, x, y, z, w, h, bg, fg).rotation.y = faces[face][2];
  }
  function building(b, B = k) {
    const { x, z, w, d: depth, h, face = "s", color, floors = 1 } = b;
    const { box } = B;
    const y = b.y ?? 0;
    box(x, y + h / 2, z, w, h, depth, color);
    box(x, y + h + 0.12, z, w + 0.45, 0.24, depth + 0.45, ink);
    box(x, y + 0.18, z, w + 0.12, 0.36, depth + 0.12, 0x3a3f46);
    if (floors > 1) box(x, y + h / floors, z, w + 0.1, 0.14, depth + 0.1, 0x3a3f46);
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
          flat(b, side, off, 0, wy, 1, 1.2, 0.1, ink, B);
          flat(b, side, off, 0.1, wy, 0.84, 1.02, 0.05, on ? lit : pane, B);
          flat(b, side, off, 0.15, wy, 0.05, 1.02, 0.03, steel, B);
        }
      }
    }
    flat(b, face, 0, 0, y + 1.25, door, 2.5, 0.14, ink, B);
    flat(b, face, 0, 0, y + 2.68, door + 0.8, 0.12, 0.9, 0x3a3f46, B);
    flat(b, face, 0, 0, y + 0.075, door + 0.6, 0.15, 0.7, 0x5d6673, B);
    if (b.label) {
      const lw = Math.min(6, Math.max(2.2, b.label.length * 0.27));
      const ly = floors > 1 ? y + h - 0.75 : Math.max(y + 3.05, y + h - 0.55);
      label(b, face, b.label, ly, lw, lw / 6, "#d7e1d7", "#1b2b3c", B);
    }
  }
  // Les casernements portent les panneaux des compagnies (dossier 1) ; l'abri
  // de la station radar est le bâtiment de veille (dossier 3).
  const owner = { "compagnie-1": 1, "compagnie-2": 1, "compagnie-3": 1, "abri-radar": 3 };
  const clue = { 1: "quarters", 3: "cabin" };
  for (const b of buildings) building(b, owner[b.id] ? holder(clue[owner[b.id]], owner[b.id]) : k);
  const pc = buildings[0];
  label(pc, "n", "BUREAU DE LA COLONELLE", 2.84, 4.4, 0.42);
  label(pc, "n", "P.C.   /   BASE  07", 4.55, 3.4, 0.6);
  // Toits techniques et cheminées.
  for (const b of buildings.slice(3, 6)) {
    for (const dx of [-2.6, 2.6]) box(b.x + dx, b.h + 0.75, b.z - 1.4, 0.6, 1.1, 0.6, 0x5a3a30);
  }
  box(-31, 5.4, 20, 1.2, 1.4, 1.2, 0x5b5f62);
  box(-25, 5.2, 21.5, 2, 1, 1.4, 0x5b5f62);

  // --- Parc auto et magasin ---------------------------------------------------
  const hangar = 0x59605c;
  box(-42.9, 2.6, -1, 0.5, 5.2, 16.6, hangar);
  for (const z of [-9.1, 7.1]) box(-39.1, 2.6, z, 8.2, 5.2, 0.4, hangar);
  box(-39, 5.35, -1, 8.9, 0.25, 17.4, 0x3d4447);
  for (let z = -9.2; z <= 7.2; z += 1.2) box(-39, 5.5, z, 8.9, 0.08, 0.3, 0x464e52);
  box(-34.8, 4.8, -1, 0.25, 0.9, 16.6, ink);
  sign("PARC AUTO", -34.64, 4.8, -1, 3.6, 0.6).rotation.y = Math.PI / 2;
  box(-39, 0.025, -1, 8, 0.05, 16, 0x4a4f55);
  for (const z of [-6, 0, 5]) box(-39, 5.1, z, 1.2, 0.08, 0.3, lamp);
  function truck(x, z, B = k) {
    const { box, cyl } = B;
    const t = B.group(x, 0, z);
    box(0, 0.69, 0, 1.85, 0.64, 3.45, k.grass, t);
    box(0, 1.28, 1.19, 1.78, 1.06, 1.13, k.grass, t);
    box(0, 1.45, 1.77, 1.55, 0.46, 0.05, ink, t);
    box(0, 1.47, -0.57, 1.84, 1.42, 2.34, 0x525b47, t);
    for (const a of [-1, 1]) {
      for (const tz of [-1.12, 1.16])
        cyl(a * 0.89, 0.44, tz, 0.42, 0.42, 0.32, ink, t).rotation.z = Math.PI / 2;
      box(a * 0.62, 0.78, 1.77, 0.32, 0.18, 0.1, lit, t);
    }
    return t;
  }
  for (const { x, z } of trucks) truck(x, z);
  box(-28, 0.55, -11.4, 8, 1.1, 1.2, 0x6b6f72);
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
    const c = C.group(cx, 0, cz);
    c.rotation.y = turn;
    for (const a of [-1, 1]) {
      C.box(a * 0.86, 0.41, 0, 0.12, 0.82, 1.11, wood, c);
      C.box(0, 0.41, a * 0.54, 1.83, 0.82, 0.09, wood, c);
    }
    C.box(0, 0.1, 0, 1.61, 0.12, 0.96, ink, c);
    C.box(0, 1.29, -0.68, 1.83, 1.1, 0.1, wood, c).rotation.x = -0.26;
    const G = holder("guard", 1);
    G.box(bx, 1.2, bz, 1.5, 2.4, 1.5, 0x425469);
    G.box(bx, 2.48, bz, 1.8, 0.16, 1.8, ink);
    G.box(bx, 1.5, bz + 0.76, 1.1, 0.8, 0.04, lit);
    G.box(bx, 1.06, bz + 0.79, 1.2, 0.06, 0.08, ink);
    G.sign("GARDE", bx, 2.12, bz + 0.77, 1.1, 0.26);
    d.bulb(bx, 1.9, bz + 1.2, 3, 4);
    for (const [x, z, r] of parked) truck(x, z, holder("trucks", 1)).rotation.y = r;
    d.bulb(lx, ly, lz, 7, 12);
  }
  box(-9, 0.2, 6, 1.4, 0.4, 1, 0x8a8f96);
  box(-9, 1.5, 6, 0.6, 2.2, 0.3, 0x9aa0a6);
  box(-9, 2.7, 6, 0.8, 0.2, 0.4, 0x8a8f96);
  for (const dx of [-1.8, 1.8]) box(-9 + dx, 0.15, 6, 1.6, 0.3, 0.8, 0x3f5a3a);
  function signpost(x, z, lines) {
    cyl(x, 1.45, z, 0.05, 0.05, 2.9, steel);
    lines.forEach((text, i) =>
      sign(text, x, 2.55 - i * 0.44, z + 0.06, 2.6, 0.38, "#e9e4d4", "#1d2b3a"),
    );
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
  for (const z of [0.9, 7.1]) box(48, 2.3, z, 0.6, 4.6, 0.6, 0x6b6f72);
  box(48, 4.8, 4, 0.5, 0.7, 6.8, ink);
  sign("BASE 07", 47.7, 4.8, 4, 3, 0.5).rotation.y = -Math.PI / 2;

  // --- Stand de tir ------------------------------------------------------------
  const mid = (range.front + range.end) / 2,
    long = range.front - range.end;
  for (const x of [range.x0 - 2, range.x1 + 2]) {
    box(x, 1.2, mid - 6.5, 3, 2.4, long + 13, earth);
    box(x, 2.5, mid - 6.5, 1.6, 0.3, long + 13, 0x3d4a33);
  }
  box(-30, 3, range.end - 3, 22, 6, 5, earth);
  box(-30, 3.05, (range.front + range.back) / 2, 17, 0.2, 5.6, 0x3b3f3a);
  box(-30, 2.62, range.front + 0.14, 17, 0.62, 0.12, ink);
  sign("02   STAND DE MESURE", -30, 2.62, range.front + 0.22, 4.8, 0.62);
  for (const x of [range.x0 + 0.2, -30, range.x1 - 0.2])
    for (const z of [range.front - 0.2, range.back + 0.2]) cyl(x, 1.5, z, 0.12, 0.12, 3, steel);
  for (const x of [-35, -25]) {
    box(x, 0.8, -35.6, 2, 0.08, 0.9, wood);
    for (const a of [-0.9, 0.9]) box(x + a, 0.4, -35.6, 0.08, 0.8, 0.8, wood);
  }
  for (let x = range.x0 + 0.6; x < range.x1; x += 0.9) box(x, 0.25, range.back - 0.6, 0.85, 0.5, 0.5, 0x6d6a4e);
  for (const [m, z] of [[25, range.back - 25], [50, range.back - 50], [100, range.end]]) {
    cyl(range.x0 + 0.5, 0.9, z, 0.05, 0.05, 1.8, white);
    sign(m + " M", range.x0 + 0.5, 1.75, z + 0.05, 1, 0.3, "#e9e4d4", "#1d2b3a");
  }
  for (const x of [-35, -31.7, -28.3, -25]) {
    for (const a of [-0.65, 0.65]) cyl(x + a, 0.9, range.end + 0.6, 0.05, 0.05, 1.8, wood);
    box(x, 1.4, range.end + 0.6, 1.2, 1.2, 0.05, white);
    cyl(x, 1.4, range.end + 0.64, 0.3, 0.3, 0.02, ink, world, 16).rotation.x = Math.PI / 2;
  }
  for (let z = range.back - 12; z > range.end; z -= 14) box(range.x0 - 2, 2.8, z, 0.25, 0.25, 0.25, lamp);
  sign("DANGER · ZONE DE TIR", range.x0 - 2.4, 1.6, -44.6, 3.6, 0.6, "#b23a2e", "#ffffff");
  // Le lieu du dossier 2 : la caisse Dumont devant l'abri, le compteur de
  // mesures, le graphique des écarts et la jauge de puissance ; la camionnette
  // du fournisseur à côté.
  {
    const dumont = posts.find((s) => s.id === 2);
    const L = holder("lot", 2);
    L.box(dumont.x, 0.53, dumont.z, 1.9, 1.06, 1.15, 0x926335);
    for (const dx of [-0.78, 0.78]) L.box(dumont.x + dx, 0.53, dumont.z, 0.14, 1.12, 1.2, ink);
    L.sign("DUMONT ARMEMENT", dumont.x, 0.62, dumont.z + 0.586, 1.5, 0.3);
    stand();
  }
  box(-15.5, 1.25, -30, 3.8, 1.9, 1.95, 0xd9d6cc);
  box(-12.9, 0.95, -30, 1.4, 1.3, 1.9, 0xd9d6cc);
  box(-12.25, 1.35, -30, 0.06, 0.55, 1.7, ink);
  for (const x of [-16.6, -13])
    for (const z of [-30.95, -29.05]) cyl(x, 0.38, z, 0.38, 0.38, 0.26, ink).rotation.x = Math.PI / 2;
  sign("DUMONT ARMEMENT", -15.5, 1.45, -29.01, 3.2, 0.5, "#d9d6cc", "#7a2a22");

  // --- Colline radar -----------------------------------------------------------
  {
    const { x0, z0, x1, z1, gate } = compound;
    const rail = (ax, az, bx, bz) => {
      const len = Math.hypot(bx - ax, bz - az),
        n = Math.max(1, Math.round(len / 1.5));
      for (let i = 0; i <= n; i++)
        cyl(ax + ((bx - ax) * i) / n, H + 1.1, az + ((bz - az) * i) / n, 0.04, 0.04, 2.2, steel);
      for (const y of [0.4, 1.1, 1.8, 2.15]) {
        box((ax + bx) / 2, H + y, (az + bz) / 2, Math.abs(bx - ax) || 0.03, 0.03, Math.abs(bz - az) || 0.03, 0x7d878c);
      }
    };
    rail(x0, z0, x1, z0);
    rail(x0, z0, x0, z1);
    rail(x1, z0, x1, z1);
    rail(x0, z1, gate[0], z1);
    rail(gate[1], z1, x1, z1);
    for (const x of gate) box(x, H + 1.5, z1, 0.25, 3, 0.25, 0x6b6f72);
    box((gate[0] + gate[1]) / 2, H + 2.9, z1, gate[1] - gate[0] + 0.3, 0.2, 0.2, ink);
    sign("03   STATION RADAR", (gate[0] + gate[1]) / 2, H + 2.5, z1 + 0.14, 3.4, 0.56);
  }
  const [gx, gz] = sites[3].generator;
  box(gx, H + 0.6, gz, 1.6, 1.2, 1, 0x5c6b4f);
  cyl(gx + 0.6, H + 1.6, gz, 0.06, 0.06, 0.9, ink);
  cyl(29, H + 4.2, -35.4, 0.03, 0.05, 3.2, steel);
  box(29, H + 5.85, -35.4, 0.12, 0.12, 0.12, far(0xff3b30));
  // La parabole sur son mât (dossier 3) et la console de veille.
  const P = holder("dish", 3, true);
  P.cyl(34.5, H + 2.5, -35, 0.35, 0.6, 5, steel);
  P.box(34.5, H + 5, -35, 1.6, 0.15, 1.6, ink);
  const dish = P.group(34.5, H + 5.6, -35);
  const bowl = P.group(0, 0, 0, dish);
  bowl.rotation.z = 0.87;
  P.cyl(0, 0.24, 0, 2, 0.5, 0.5, white, bowl, 24);
  P.cyl(0, 0.51, 0, 1.84, 1.84, 0.04, steel, bowl, 24);
  P.cyl(0, 1, 0, 0.06, 0.08, 1.1, ink, bowl);
  P.cyl(0, 1.6, 0, 0.14, 0.14, 0.2, lit, bowl);
  console3();

  // --- Château d'eau, clôture, miradors, arbres, lampadaires ------------------
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cyl(42 + a * 1.3, 5.5, -12 + b * 1.3, 0.12, 0.16, 11, 0x6b6f72);
  cyl(42, 12.6, -12, 2.8, 2.2, 3.2, 0x7d8580, world, 16);
  cyl(42, 14.7, -12, 0.2, 2.9, 1, 0x5b6268, world, 16);
  box(42, 15.3, -12, 0.15, 0.15, 0.15, far(0xff3b30));
  {
    const { minX, maxX, minZ, maxZ } = fence;
    const panel = own("grillage", () => g.glow(0x8c979c, 0.16));
    const line = (ax, az, bx, bz) => {
      const len = Math.hypot(bx - ax, bz - az),
        n = Math.max(1, Math.round(len / 3)),
        along = ax === bx;
      for (let i = 0; i <= n; i++)
        cyl(ax + ((bx - ax) * i) / n, 1.3, az + ((bz - az) * i) / n, 0.05, 0.05, 2.6, steel);
      const cx = (ax + bx) / 2,
        cz = (az + bz) / 2,
        w = along ? 0.03 : len,
        dd = along ? len : 0.03;
      box(cx, 1.15, cz, w, 2.3, dd, panel);
      for (const y of [2.35, 2.55]) box(cx, y, cz, w, 0.03, dd, 0x7d878c);
    };
    line(minX, minZ, range.x0 - 3.5, minZ);
    line(range.x1 + 3.5, minZ, maxX, minZ);
    line(minX, maxZ, maxX, maxZ);
    line(minX, minZ, minX, maxZ);
    line(maxX, minZ, maxX, 0.6);
    line(maxX, 7.4, maxX, maxZ);
  }
  for (const [x, z] of towers) {
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cyl(x + a, 2.6, z + b, 0.08, 0.1, 5.2, wood);
    box(x, 5.8, z, 2.6, 1.2, 2.6, 0x4f5a52);
    box(x, 6.05, z, 2.66, 0.45, 2.66, lit);
    box(x, 6.6, z, 3.2, 0.2, 3.2, ink);
  }
  for (const [x, z] of trees) {
    cyl(x, 1.2, z, 0.16, 0.22, 2.4, 0x4a3a2c);
    mesh(geo(T.IcosahedronGeometry, 1.7, 0), 0x2b4530, x, 3.7, z).rotation.y = hash(x, z) * 3;
  }
  // Forêt de résineux autour de la clôture, en laissant libres la route et le stand.
  for (let i = 0; i < 260; i++) {
    const t = hash(i, 9),
      out = 3 + 24 * hash(i, 10) ** 1.5;
    const side = i % 4;
    let x, z;
    if (side === 0) (x = -60 + 120 * t), (z = fence.minZ - out);
    else if (side === 1) (x = -60 + 120 * t), (z = fence.maxZ + out);
    else if (side === 2) (x = fence.minX - out), (z = -60 + 100 * t);
    else (x = fence.maxX + out), (z = -60 + 100 * t);
    if (side === 3 && z > -3 && z < 11) continue;
    if (side === 0 && x > range.x0 - 6 && x < range.x1 + 6) continue;
    const h = 5 + 5 * hash(i, 11);
    cyl(x, h / 2, z, 0, 1.4 + hash(i, 12), h, 0x1d3a33, world, 7);
  }
  for (const [x, z] of lamps) {
    const y = ground(x, z);
    cyl(x, y + 2.6, z, 0.05, 0.08, 5.2, steel);
    box(x + 0.35, y + 5.15, z, 0.8, 0.1, 0.22, ink);
    box(x + 0.55, y + 5.08, z, 0.4, 0.04, 0.18, lamp);
    const spot = mesh(geo(T.CircleGeometry, 3.4, 20), pool, x + 0.55, y + 0.07, z);
    spot.rotation.x = -Math.PI / 2;
  }
  const { bulb } = d;
  bulb(0, 3.1, 13.4, 6, 9);
  bulb(42, 2.6, 1.6, 5, 8);
  bulb(-28, 3.6, -10.4, 6, 10);
  bulb(31.4, H + 2.6, -33.6, 5, 8);

  // --- Personnages -------------------------------------------------------------
  // La colonelle attend devant sa porte, tournée vers la place.
  person(0, posts.find((s) => s.id === 0).z - 0.1, 0x253444, 0xd39872, true).rotation.y = Math.PI;
  const figure = (x, z, hat, skin, turn = 0) => {
    const f = person(x, z, hat, skin);
    f.rotation.y = turn;
    f.position.y = ground(x, z);
    return f;
  };
  const settle = (f) => mergeStatic(f, assets);
  // Le sergent attend au lieu du dossier en cours ; le caporal et le radio
  // restent sur la place d'armes, l'analyste au portail de la station radar.
  {
    const [x, z, turn] = sites[sergeant].sergeant;
    settle(tag("sergeant", sergeant, figure(x, z, 0x6a1725, 0xd19a73, turn)));
    const [cx, cz, ct] = sites[1].corporal;
    settle(tag("corporal", 1, figure(cx, cz, 0x245535, 0xe2a273, ct)));
    const [rx, rz, rt] = sites[1].radio;
    settle(tag("radio", 1, figure(rx, rz, 0x243a69, 0xaa6647, rt)));
  }
  const radar = posts.find((s) => s.id === 3);
  const analyst = tag("analyst", 3, figure(radar.x, radar.z, 0x243761, 0xa96d48));
  dynamic.box(0, 1.12, 0.315, 0.45, 0.32, 0.045, 0x192331, analyst);
  dynamic.box(0, 1.12, 0.345, 0.38, 0.26, 0.02, own("tablette", () => g.glow(0x77efe0)), analyst);
  settle(analyst);
  settle(figure(40.4, 1.6, 0x2b3d2b, 0xc89070, Math.PI / 2));
  settle(figure(-36.6, -1, 0x54644a, 0xb97f5e, Math.PI / 2));
  settle(figure(-22, 15.3, 0xe8e2d0, 0xd8a27c, Math.PI));
  // Une patrouille fait des allers-retours dans l'allée nord.
  const patrol = dynamic.group(-24, 0, -21.4);
  for (const dx of [-0.45, 0.45]) {
    const f = person(0, 0, 0x2b3d2b, dx < 0 ? 0xc08a66 : 0x9c6a4a);
    // person() pose son ombre à part dans la scène : elle suit la patrouille.
    const shadow = scene.children.at(-1);
    patrol.add(f, shadow);
    f.position.set(0, 0, dx);
    shadow.position.set(0, 0.014, dx);
    settle(f);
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

  mergeStatic(world, assets);
  mergeStatic(sky, assets);
  const lane = [-26, 18];
  context.clock.push((t) => {
    dish.rotation.y = t * 0.52;
    if (!context.reduce) {
      // Aller-retour à 1,3 m/s, demi-tour au bout de l'allée.
      const span = lane[1] - lane[0],
        s = (t * 1.3) % (2 * span),
        back = s > span;
      patrol.position.x = lane[0] + (back ? 2 * span - s : s);
      patrol.rotation.y = back ? -Math.PI / 2 : Math.PI / 2;
    }
  });
  return { sky, halos, halo };

  // Stand de mesure (dossier 2) : compteur, graphique et jauge ne montrent les
  // mesures que dans le dossier ; dans la patrouille, ils restent au repos.
  function stand() {
    const { display: [mx, mz], chart: [cx, cz, size], gauge: [gx, gz, gh], light: [lx, ly, lz] } = sites[2];
    const live = site === 2;
    const { values = [], remaining = 0, power = 0 } = live ? view : {};
    const M = holder("display", 2);
    M.box(mx, 0.5, mz, 0.12, 1, 0.12, steel);
    M.box(mx, 1.45, mz, 1.98, 0.93, 0.1, ink);
    M.sign(live ? values.length + " MESURES" : "CONTRÔLE DU LOT", mx, 1.61, mz + 0.07, 1.8, 0.32);
    if (live) M.sign("RÉSERVE   " + remaining + " PTS", mx, 1.25, mz + 0.07, 1.8, 0.32);
    // Graphique des écarts : une cible de contrôle sur deux poteaux. Les
    // anneaux sont espacés comme dans le premier décor (cible de 4,32 m).
    const C = holder("chart", 2);
    const cy = size / 2 + 0.35,
      scale = size / 4.32;
    for (const a of [-1, 1]) C.box(cx + a * (size / 2 - 0.2), cy - 0.1, cz - 0.14, 0.14, size + 0.5, 0.14, wood);
    C.box(cx, cy, cz - 0.05, size + 0.16, size + 0.16, 0.08, wood);
    const face = C.canvas(768, 768, (c, w, h) => {
      c.fillStyle = "#fff4da";
      c.fillRect(0, 0, w, h);
      for (let j = 1; j <= 6; j++) {
        c.beginPath();
        c.arc(384, 384, j * 60, 0, 7);
        c.strokeStyle = "#633425";
        c.lineWidth = 4;
        c.stroke();
        if (j === 1) {
          c.fillStyle = "#b54229";
          c.fill();
        }
      }
    });
    C.mesh(C.geo(T.PlaneGeometry, size, size), face, cx, cy, cz);
    const dot = own("impact", () => g.glow(0x1d1b19));
    const marks = values.map((v, j) => {
      const a = j * 2.39996 + v * 0.54,
        r = v * 0.096 * scale;
      return C.mesh(C.geo(T.CircleGeometry, 0.045, 10), dot, cx + r * Math.cos(a), cy + r * Math.sin(a), cz + 0.02);
    });
    // Jauge de puissance : colonne, barre qui monte avec les mesures, titre.
    const J = holder("gauge", 2);
    J.box(gx, gh / 2 + 0.35, gz, 0.5, gh, 0.25, ink);
    J.sign(live ? "PUISSANCE   " + Math.round(power * 100) + " %" : "PUISSANCE", gx, gh + 0.72, gz + 0.13, 2, 0.34);
    d.bulb(lx, ly, lz, 8, 12);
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
    S.box(0, 0.55, 0, 1.7, 1.1, 0.85, 0x102436, desk);
    S.box(0, 1.06, 0, 1.92, 0.1, 1.04, 0x456372, desk);
    S.box(0, 1.6, 0, 1.87, 1.15, 0.12, ink, desk);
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
    d.bulb(lx, ly, lz, 5, 9);
  }
}
