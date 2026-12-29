// Plan de la base : bâtiments, obstacles, relief et allées. La marche et le
// rendu lisent les mêmes données, sans dépendre de Three.js.
// Repère : x vers l'est, z vers le sud. Le joueur part face au nord (−z).

// Clôture et zone où l'on peut marcher, en retrait de la clôture.
export const fence = { minX: -48, maxX: 48, minZ: -46, maxZ: 30 };
export const radius = 0.35;
const inside = { minX: -47.2, maxX: 47.2, minZ: -45.2, maxZ: 29.2 };

// Colline de la station radar : sommet plat, pente douce jusqu'au pied.
export const hill = { x: 32, z: -33, top: 7, foot: 18, height: 4 };
export function ground(x, z) {
  const d = Math.hypot(x - hill.x, z - hill.z);
  if (d >= hill.foot) return 0;
  if (d <= hill.top) return hill.height;
  const t = (hill.foot - d) / (hill.foot - hill.top);
  return hill.height * t * t * (3 - 2 * t);
}

// Bâtiments : centre, emprise (w selon x, d selon z), hauteur, façade de la
// porte (n, s, e, o) et enseigne. Le P.C. reprend la position de la cour.
export const buildings = [
  { id: "pc", x: 0, z: 16.6, w: 9, d: 4.4, h: 3.9, face: "n", color: 0x4f5f55, door: 2.2 },
  { id: "etat-major-ouest", x: -9.4, z: 16.8, w: 9.8, d: 4, h: 3.2, face: "n", color: 0x56655b, label: "ÉTAT-MAJOR" },
  { id: "etat-major-est", x: 9.4, z: 16.8, w: 9.8, d: 4, h: 3.2, face: "n", color: 0x56655b, label: "TRANSMISSIONS" },
  ...[1, 2, 3].map((n) => ({
    id: "compagnie-" + n,
    x: (n - 2) * 12,
    z: -13,
    w: 9,
    d: 6,
    h: 6.6,
    floors: 2,
    face: "s",
    color: [0x7b4b3d, 0x74483c, 0x7f5142][n - 1],
    label: "COMPAGNIE " + n,
    light: true,
  })),
  { id: "magasin", x: -28, z: -14.5, w: 12, d: 5, h: 4.4, face: "s", color: 0x5d6660, label: "MAGASIN · BÂT. 14", skip: [-3, 3] },
  { id: "ordinaire", x: -28, z: 20, w: 16, d: 8, h: 4.6, face: "n", color: 0x857661, label: "ORDINAIRE" },
  { id: "infirmerie", x: -41, z: 17.5, w: 6, d: 6, h: 3.4, face: "n", color: 0xa9a293, label: "INFIRMERIE" },
  { id: "poste-de-garde", x: 42, z: -0.2, w: 2.8, d: 2.4, h: 2.6, face: "s", color: 0x425469, label: "POSTE DE GARDE", glass: true },
  { id: "abri-radar", x: 29.6, z: -35.4, w: 3.6, d: 2.6, h: 2.6, face: "e", color: 0x4c5d5f, y: hill.height },
];

// Obstacles supplémentaires [x0, z0, x1, z1] : murs du hangar, véhicules,
// mobilier. Les détenteurs des dossiers gardent leur propre distance (patrol.js).
const box = (x, z, w, d) => [x - w / 2, z - d / 2, x + w / 2, z + d / 2];
export const trucks = [
  { x: -39.5, z: -4.5 },
  { x: -39.5, z: 2 },
  { x: -30, z: 2 },
  { x: -27, z: 2 },
  { x: -24, z: 2 },
];
export const trees = [
  ...[20, 26, 32, 38].map((x) => [x, 8.6]),
  ...[-12, -4, 4, 12].map((x) => [x, -24.4]),
  [-15.5, 10],
  [15.5, 10],
  [-36, 13],
  [-20, 25],
  [-44, 24],
];
export const lamps = [
  [-16.6, -8.6],
  [16.6, -8.6],
  [-16.6, 12.6],
  [16.6, 12.6],
  [24, 1.3],
  [34, 1.3],
  [-26, -18.2],
  [-8, -18.2],
  [8, -18.2],
  [-22.4, 8],
  [25, -18.6],
];
export const towers = [
  [-45.5, -43.5],
  [45.5, 27.5],
  [-45.5, 27.5],
];
export const range = { x0: -38, x1: -22, front: -33, back: -38, end: -134 };
export const compound = { x0: 27.5, z0: -37.5, x1: 36.5, z1: -28.5, gate: [30.5, 33.5] };

// Lieux des dossiers : l'enquête se joue dans la base, autour du détenteur de
// chaque dossier (patrol.js). Chaque lieu donne la place de ses témoins et de
// ses objets, et le cadrage de la caméra quand on y enquête. Le sergent suit
// l'enquête d'un lieu à l'autre : il attend au lieu du dossier en cours.
// Angle horizontal du cadrage, le même dans la patrouille et dans le dossier,
// pour que le passage de l'un à l'autre ne change pas l'image.
export const shotFov = [70, 32, 64];
// Angle horizontal de la marche : large et stable du portrait au grand écran.
export const walkFov = [100, 55, 80];
export const sites = {
  1: {
    sergeant: [0, 0, 0],
    corporal: [1.9, -0.5, -0.25],
    radio: [4.4, -1.1, -0.45],
    crate: [-2.3, 1.3, -0.28],
    booth: [6.6, -2.9],
    trucks: [[-7.4, -3, 0.5], [-9.4, -5.4, 0.5]],
    mast: [2.6, -2.6, 7.4],
    light: [1.6, 4.2, 0.6],
    camera: { position: [0.8, 3, 11.6], lookAt: [0.8, 2.5, -2.6] },
  },
  2: {
    sergeant: [-32.05, -30.8, 0.2],
    display: [-27.3, -30.2],
    chart: [-34.4, -32.55, 3],
    gauge: [-36.55, -32.55, 3],
    light: [-31.5, 3.6, -29],
    camera: { position: [-30.4, 3.1, -20.6], lookAt: [-30.4, 1.9, -33] },
  },
  3: {
    sergeant: [30.9, -30.3, 0.25],
    console: [34.6, -31.1, -0.35],
    generator: [35.6, -32.6],
    light: [32.6, hill.height + 2.2, -30.4],
    camera: {
      position: [31.4, ground(31.4, -20.8) + 3.6, -20.8],
      lookAt: [31.6, hill.height + 2.6, -33.5],
    },
  },
};
// Cadrage de la caméra d'un lieu, prêt pour le rendu (renderer3d).
export const shot = (i) => ({
  position: [...sites[i].camera.position],
  lookAt: [...sites[i].camera.lookAt],
  hfov: shotFov,
  panWidth: 1.2,
  far: 200,
});
export const solids = [
  ...buildings.map((b) => box(b.x, b.z, b.w, b.d)),
  // Hangar ouvert à l'est : fond et côtés.
  [-43.2, -9.3, -42.6, 7.3],
  [-43.2, -9.3, -35, -8.9],
  [-43.2, 6.9, -35, 7.3],
  ...trucks.map(({ x, z }) => box(x, z + 0.3, 2, 4.8)),
  box(-28, -11.4, 8, 1.2), // quai du magasin
  box(2.6, -2.6, 1.1, 1.1), // socle du mât
  // Témoins et objets des dossiers (sites, plus bas).
  ...siteSolids(),
  box(-9, 6, 1.4, 1), // monument
  box(42, -12, 3.6, 3.6), // château d'eau
  box(34.5, -35, 2, 2), // casemate de la parabole
  box(-15, -30, 5.2, 2.1), // camionnette Dumont
  // Abri de tir : poteaux et tables, merlons de part et d'autre de l'allée.
  ...[range.x0 + 0.2, -30, range.x1 - 0.2].flatMap((x) => [
    box(x, range.front - 0.2, 0.3, 0.3),
    box(x, range.back + 0.2, 0.3, 0.3),
  ]),
  box(-35, -35.6, 2, 0.9),
  box(-25, -35.6, 2, 0.9),
  [range.x0 - 3.5, -46, range.x0 - 0.5, range.front],
  [range.x1 + 0.5, -46, range.x1 + 3.5, range.front],
  // Enceinte de la station radar, portail au sud.
  [compound.x0, compound.z0 - 0.1, compound.x1, compound.z0 + 0.1],
  [compound.x0 - 0.1, compound.z0, compound.x0 + 0.1, compound.z1],
  [compound.x1 - 0.1, compound.z0, compound.x1 + 0.1, compound.z1],
  [compound.x0, compound.z1 - 0.1, compound.gate[0], compound.z1 + 0.1],
  [compound.gate[1], compound.z1 - 0.1, compound.x1, compound.z1 + 0.1],
  // Parcours du combattant, arbres, lampadaires, miradors, sentinelle.
  ...[23, 26.5, 30].map((x) => box(x, 25, 1.6, 0.4)),
  ...trees.map(([x, z]) => box(x, z, 0.6, 0.6)),
  ...lamps.map(([x, z]) => box(x, z, 0.3, 0.3)),
  ...towers.map(([x, z]) => box(x, z, 2.4, 2.4)),
  box(40.4, 1.6, 0.6, 0.6),
];

function siteSolids() {
  const { 1: yard, 2: stand, 3: radar } = sites;
  const at = ([x, z], w, d = w) => box(x, z, w, d);
  return [
    at(yard.corporal, 0.6),
    at(yard.radio, 0.6),
    at(yard.crate, 1.9, 1.4),
    at(yard.booth, 1.7),
    ...yard.trucks.map((t) => at(t, 2.6, 3.6)),
    at(stand.sergeant, 0.6),
    at(stand.display, 2.1, 0.5),
    at(stand.chart, stand.chart[2], 0.3),
    at(stand.gauge, 0.5, 0.4),
    at(radar.sergeant, 0.6),
    at(radar.console, 2, 1.1),
    at(radar.generator, 1.6, 1),
  ];
}

export function free(x, z) {
  if (x < inside.minX || x > inside.maxX || z < inside.minZ || z > inside.maxZ)
    return false;
  for (const [x0, z0, x1, z1] of solids)
    if (x > x0 - radius && x < x1 + radius && z > z0 - radius && z < z1 + radius)
      return false;
  return true;
}
// Segment praticable à pied, échantillonné tous les 30 cm. avoid liste des
// cercles {x, z, r} à contourner en plus des murs (les détenteurs des dossiers).
export function clear(a, b, avoid = []) {
  const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.3);
  for (let i = 1; i < n; i++) {
    const t = i / n,
      x = a.x + (b.x - a.x) * t,
      z = a.z + (b.z - a.z) * t;
    if (!free(x, z)) return false;
    for (const c of avoid) if (Math.hypot(x - c.x, z - c.z) < c.r) return false;
  }
  return true;
}

// Allées : le guidage des boutons de lieu les suit d'un carrefour à l'autre.
export const roads = [
  // [x0, z0, x1, z1, largeur]
  [16, 4, 52, 4, 4],
  [-16, 4, -21, 4, 4],
  [-19, 4, -19, -20.5, 3],
  [-34, -20.5, 22, -20.5, 3],
  [-6, -8, -6, -20.5, 2.4],
  [6, -8, 6, -20.5, 2.4],
  [-30, -20.5, -30, range.front, 3],
  [22, -20.5, 32, -27.5, 3],
  [-16, 12.6, -44, 12.6, 3],
  [52, 4, 130, 4, 4],
];
const nodes = {
  sud: [0, 9],
  ouest: [-14, 4],
  est: [14, 4],
  nordOuest: [-6, -7],
  nordEst: [6, -7],
  passageOuest: [-6, -20.5],
  passageEst: [6, -20.5],
  routeOuest: [-19, 4],
  routeNord: [-19, -20.5],
  stand: [-30, -20.5],
  pied: [22, -20.5],
  rampe: [30, -25],
  parc: [-24, 4],
  entree: [38, 4],
  ordinaire: [-19, 12.6],
};
const links = [
  ["sud", "ouest"],
  ["sud", "est"],
  ["sud", "nordOuest"],
  ["sud", "nordEst"],
  ["ouest", "nordOuest"],
  ["est", "nordEst"],
  ["nordOuest", "passageOuest"],
  ["nordEst", "passageEst"],
  ["passageOuest", "passageEst"],
  ["passageOuest", "routeNord"],
  ["passageEst", "pied"],
  ["ouest", "routeOuest"],
  ["routeOuest", "parc"],
  ["routeOuest", "routeNord"],
  ["routeOuest", "ordinaire"],
  ["ouest", "ordinaire"],
  ["routeNord", "stand"],
  ["pied", "rampe"],
  ["est", "entree"],
];
const points = Object.values(nodes).map(([x, z]) => ({ x, z }));
const names = Object.keys(nodes);
const graph = points.map(() => []);
for (const [a, b] of links) {
  const i = names.indexOf(a),
    j = names.indexOf(b),
    d = Math.hypot(points[i].x - points[j].x, points[i].z - points[j].z);
  graph[i].push([j, d]);
  graph[j].push([i, d]);
}

// Chemin le plus court par les allées, du joueur jusqu'au point d'arrivée :
// liste de points de passage qui se termine par l'arrivée. Un trajet direct
// dégagé est préféré. Sans chemin connu, on vise directement l'arrivée.
export function route(from, to, avoid = []) {
  if (clear(from, to, avoid)) return [to];
  const n = points.length,
    cost = Array(n).fill(Infinity),
    previous = Array(n).fill(-1),
    done = Array(n).fill(false);
  points.forEach((q, i) => {
    if (clear(from, q, avoid)) cost[i] = Math.hypot(q.x - from.x, q.z - from.z);
  });
  let best = -1,
    total = Infinity;
  for (;;) {
    let i = -1;
    for (let k = 0; k < n; k++)
      if (!done[k] && cost[k] < Infinity && (i < 0 || cost[k] < cost[i])) i = k;
    if (i < 0 || cost[i] >= total) break;
    done[i] = true;
    if (clear(points[i], to, avoid)) {
      const t = cost[i] + Math.hypot(to.x - points[i].x, to.z - points[i].z);
      if (t < total) (total = t), (best = i);
    }
    for (const [j, d] of graph[i])
      if (cost[i] + d < cost[j]) (cost[j] = cost[i] + d), (previous[j] = i);
  }
  if (best < 0) return [to];
  const path = [to];
  for (let i = best; i >= 0; i = previous[i]) path.unshift(points[i]);
  return path;
}
export const length = (from, path) =>
  path.reduce(
    (sum, q, i) => sum + Math.hypot(q.x - (i ? path[i - 1] : from).x, q.z - (i ? path[i - 1] : from).z),
    0,
  );
