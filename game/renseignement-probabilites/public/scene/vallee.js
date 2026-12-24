// La vallée du convoi : terrain, route, rivière, onze lieux et le poste isolé.
// La scène ne reçoit que l’état public de chaque mission : terminée, ouverte, fermée.
import { REACTIONS } from "./reactions.js";
import * as T from "../kit/three.module.min.js";
import { primitives } from "../kit/engine/graphics/primitives.js";
import { ciel as creerCiel } from "./ciel.js";
import { eau, torrent } from "./eau.js";
import { creerHalte } from "./halte.js";
import { calendrier, DUREE, marques } from "./nuits.js";
import { modeles } from "./modeles.js";
import { CENTRE, KM_ROUTE, KM_ZONE, reperes } from "./reperes.js";

const LIEUX = [[-13, 6.4], [-7.6, 7.4], [-1.8, 6.2], [4.2, 7], [10.4, 6], [13.6, 0.8], [7.6, -0.8], [1.6, 0.2], [-4.6, -0.9], [-10.8, -1.4], [-7.4, -7.6]];
const DEPART = [-19, 5.4], POSTE = [2.4, -9];
// Dépôt d’où sort le convoi, à gauche du début de la route.
const DEPOT = [-23.7, -1.4];
const N = LIEUX.length;
const FIN = N + 1;
const COULEURS = { n0: "#7fd6a4", n1: "#ffca61", n2: "#ff9d8a", ici: "#f7f6ef", ouverte: "#bbc9dd", fermee: "#5b6b82" };

export const vueEnsemble = { position: [0, 20, 25.5], lookAt: [0, 0, -1.2] };
export const pose = () => ({
  position: [...vueEnsemble.position],
  lookAt: [...vueEnsemble.lookAt],
  hfov: [60, 26, 74],
  panWidth: 1.1,
  far: 170,
});

export function vallee(contexte, pose, pilote, etroit = false) {
  const { scene, clock, reduce, assets } = contexte;
  const liberer = (r) => assets.textures.push(r);
  const g = { ...primitives(contexte), liberer, assets, modeles: modeles(contexte, contexte.sources) };
  const { mesh, geo, glow, group, target } = g;
  const { placer: poser, semer, tache, bouffee } = g.modeles;

  const nuit = new T.Color(0x173f78), aube = new T.Color(0xc98f8c);
  scene.background = nuit.clone();
  scene.fog = new T.Fog(scene.background, 30, 120);
  const fond = creerCiel(scene, liberer);
  const ciel = new T.HemisphereLight(0x7fa6ea, 0x1a2c48, 1.15);
  const lune = new T.DirectionalLight(0xa9c8ff, 2);
  lune.position.set(14, 18, 4);
  // Une lumière chaude suit la caméra d’un lieu à l’autre : sans elle, les objets
  // sombres se perdent dans la nuit. Le barrage a déjà ses propres lampes.
  const veilleuse = new T.PointLight(0xffd3a1, 0, 11, 1.6);
  scene.add(ciel, lune, veilleuse);

  // La route : une courbe douce qui passe par chaque lieu.
  const courbe = new T.CatmullRomCurve3([DEPART, ...LIEUX, POSTE].map(([x, z]) => new T.Vector3(x, 0, z)));
  const pont = LIEUX[6];
  const route = (t) => {
    const p = courbe.getPoint(Math.min(1, Math.max(0, t)));
    p.y = 0.05 + 0.32 * Math.exp(-(((p.x - pont[0]) / 1.9) ** 4 + ((p.z - pont[1]) / 1.5) ** 2));
    return p;
  };
  // Au bout de la route, la piste traverse la cour et tourne vers la vue finale.
  const virage = new T.CatmullRomCurve3([[1.2, -8.93], [2.4, -9], [3.55, -8.55], [4, -7.45], [3.75, -6.2], [3.35, -5.1]].map(([x, z]) => new T.Vector3(x, 0.06, z)));
  const allonge = virage.getPoints(40).slice(8), PAR_T = 119;
  const longueurs = allonge.map((p, k) => (k ? p.distanceTo(allonge[k - 1]) : 0)).map(((s) => (l) => (s += l))(0));
  const BOUT = 1 + longueurs.at(-1) / PAR_T;
  // t : 0 au départ, 1 au poste ; au-delà, la distance parcourue dans la cour.
  // Avant la route, t est négatif : les camions sortent du dépôt et traversent sa cour.
  const cour0 = new T.CatmullRomCurve3([[-19, 5.4], [-20.6, 5.05], [-22, 4.3], [-22.85, 2.7], [-23, 0.8], [-23, -1.2]].map(([x, z]) => new T.Vector3(x, 0.05, z)));
  const LONGUEUR0 = cour0.getLength(), PAR_T0 = 73;
  function piste(t) {
    if (t < 0) return cour0.getPointAt(Math.min(1, (-t * PAR_T0) / LONGUEUR0));
    if (t <= 1) return route(t);
    const d = Math.min(longueurs.at(-1), (t - 1) * PAR_T), k = Math.max(1, longueurs.findIndex((l) => l >= d));
    return allonge[k - 1].clone().lerp(allonge[k], (d - longueurs[k - 1]) / (longueurs[k] - longueurs[k - 1]));
  }
  const jalons = Array.from({ length: 241 }, (_, k) => route(k / 240));
  const trace = torrent(), { cours, etang } = trace;
  const distance = (liste, x, z) => Math.sqrt(Math.min(...liste.map((p) => (p.x - x) ** 2 + (p.z - z) ** 2)));

  function ruban(points, largeur, couleur, extra = {}) {
    const s = [], idx = [];
    points.forEach((p, k) => {
      const a = points[Math.max(0, k - 1)], b = points[Math.min(points.length - 1, k + 1)];
      const n = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      const dx = (-(b.z - a.z) / n) * largeur / 2, dz = ((b.x - a.x) / n) * largeur / 2;
      s.push(p.x + dx, p.y, p.z + dz, p.x - dx, p.y, p.z - dz);
      if (k) idx.push(2 * k - 2, 2 * k, 2 * k - 1, 2 * k - 1, 2 * k, 2 * k + 1);
    });
    const f = new T.BufferGeometry();
    f.setAttribute("position", new T.Float32BufferAttribute(s, 3));
    f.setIndex(idx);
    f.computeVertexNormals();
    liberer(f);
    return mesh(f, new T.MeshStandardMaterial({ color: couleur, roughness: 0.9, side: T.DoubleSide, ...extra }), 0, 0, 0);
  }

  // Le terrain : plat au bord de la route, des collines autour.
  const bruit = (x, z) => Math.sin(x * 0.7 + 1.3) * Math.cos(z * 0.9) + 0.5 * Math.sin(x * 1.9 + z * 1.4);
  const relief = (x, z) => {
    const bord = Math.max(0, Math.abs(x) - 18, -z - 13, z - 11);
    // Le dépôt du départ est sur un replat.
    const replat = Math.min(1, Math.max(0, (Math.hypot(x - DEPOT[0], z - DEPOT[1] - 3) - 6) / 6));
    return -0.06 + replat * Math.min(7.5, 0.045 * bord ** 1.75) * (0.75 + 0.35 * bruit(x * 0.6, z * 0.6));
  };
  const sol = new T.PlaneGeometry(110, 90, 88, 72);
  sol.rotateX(-Math.PI / 2);
  sol.translate(0, 0, -12);
  const teintes = [], base = new T.Color(), pos = sol.attributes.position;
  for (let k = 0; k < pos.count; k++) {
    const x = pos.getX(k), z = pos.getZ(k), y = relief(x, z);
    pos.setY(k, y);
    base.setHSL(0.39 + Math.min(0.17, y * 0.03), 0.42, 0.125 + 0.022 * bruit(x, z) + Math.min(0.04, y * 0.006));
    teintes.push(base.r, base.g, base.b);
  }
  sol.setAttribute("color", new T.Float32BufferAttribute(teintes, 3));
  sol.computeVertexNormals();
  liberer(sol);
  mesh(sol, new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }), 0, 0, 0);
  // Hauteur du terrain tel qu’il est dessiné, triangle par triangle.
  const hauteur = (x, z) => {
    const u = Math.min(87.99, Math.max(0, (x + 55) / 1.25)), v = Math.min(71.99, Math.max(0, (z + 57) / 1.25)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
    const y = (k, l) => pos.getY(l * 89 + k);
    return a + b <= 1 ? y(i, j) * (1 - a - b) + y(i + 1, j) * a + y(i, j + 1) * b : y(i + 1, j + 1) * (a + b - 1) + y(i, j + 1) * (1 - a) + y(i + 1, j) * (1 - b);
  };
  eau({ scene, clock, reduce, liberer, semer, tache, hauteur, pont }, trace);
  ruban(jalons.map((p) => p.clone().setY(p.y - 0.012)), 1.62, 0x2b3a44);
  ruban(jalons, 1.36, 0x565b6e);
  // Lignes de rive, claires, de part et d’autre de la chaussée.
  const decaler = (e) => jalons.map((p, k) => {
    const a = jalons[Math.max(0, k - 1)], b = jalons[Math.min(240, k + 1)], n = Math.hypot(b.x - a.x, b.z - a.z);
    return new T.Vector3(p.x - ((b.z - a.z) / n) * e, p.y + 0.006, p.z + ((b.x - a.x) / n) * e);
  });
  for (const e of [-0.6, 0.6]) ruban(decaler(e), 0.05, 0xb9b3a6);
  const bornes = [-1, 1].flatMap((s) => decaler(s * 0.98).filter((_, k) => k % 7 === (s > 0 ? 2 : 5)))
    .filter((p) => LIEUX.every(([x, z]) => Math.hypot(p.x - x, p.z - z) > 1.9));
  semer("borne", bornes.map((p, k) => ({ x: p.x, y: 0, z: p.z, tour: k })));

  // Forêt et rochers, loin de la route, de l’eau et des lieux ; tirage fixe d’une visite à l’autre.
  let graine = 7;
  const alea = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);
  const lieux3 = LIEUX.map(([x, z]) => new T.Vector3(x, 0, z - 1.7));
  const libre = (x, z, marge) =>
    distance(jalons, x, z) > marge && distance(cours, x, z) > marge && distance(lieux3, x, z) > marge + 1.2 &&
    Math.hypot(x - POSTE[0] - 2.4, z - POSTE[1]) > 5 && Math.hypot(x - etang.x, z - etang.z) > 2.6 &&
    // Rien de haut entre la caméra et un lieu : la vue rapprochée doit rester libre.
    !(z < 11 && lieux3.some((p) => Math.abs(p.x - x) < 3 && z > p.z && z < p.z + 5));
  const arbres = [[], []], pierres = [[], []];
  for (let k = 0, n = 0; k < 1500 && n < 250; k++) {
    const x = alea() * 70 - 35, z = alea() * 48 - 36;
    if (!libre(x, z, 1.7)) continue;
    n++;
    arbres[n % 2].push({ x, y: relief(x, z) - 0.05, z, taille: 0.75 + alea() * 0.65, etire: 1 + alea() * 0.35, tour: alea() * 6, teinte: 0.75 + alea() * 0.45 });
  }
  for (let k = 0, n = 0; k < 400 && n < 46; k++) {
    const x = alea() * 46 - 23, z = alea() * 30 - 18;
    if (!libre(x, z, 1.35)) continue;
    n++;
    pierres[n % 2].push({ x, y: relief(x, z) - 0.03, z, taille: 0.25 + alea() * 0.55, tour: alea() * 6, teinte: 0.8 + alea() * 0.4 });
  }
  // Le poste d’arrivée est vu de près à la fin : rien ne pousse devant ni dans ses murs.
  const devantPoste = (e) => e.x > -7 && e.x < 9.5 && e.z > -14.5 && e.z < -3;
  const devantDepot = (e) => e.x > -28 && e.x < -13 && e.z > -4.5 && e.z < 15;
  for (const l of [...arbres, ...pierres]) l.splice(0, l.length, ...l.filter((e) => !devantPoste(e) && !devantDepot(e)));
  // Le dépôt du départ, sa cour et son lampadaire.
  const depot = group(DEPOT[0], 0, DEPOT[1]);
  poser("depot", depot);
  tache(depot, 0, 0.02, 0.2, 5, 3.6, 0, 0.6);
  tache(depot, 0.7, 0.09, 2.2, 3, 3.4, 0xffb45c, 0.6);
  poser("lampadaire", depot, 2.75, 0, 2.3).rotation.y = -0.5;
  tache(depot, 3.2, 0.08, 2.6, 3, 2.4, 0xffc070, 0.7);
  for (const [x, z, a] of [[-1.5, 2.1, 0.3], [-0.75, 2.0, -0.2], [3.5, 1.2, 0.5]]) poser("caisse", depot, x, 0, z).rotation.y = a;
  const aire = new T.ShapeGeometry(new T.Shape([[-2.5, 0.6], [-2.3, 3.6], [-0.6, 5.2], [1.6, 6.9], [4.1, 7.6], [5.3, 7.5], [5.3, 6.1], [4.4, 4.6], [4.3, 1.4], [3.4, 0.5]].map(([x, z]) => new T.Vector2(x, -z))));
  aire.rotateX(-Math.PI / 2);
  liberer(aire);
  mesh(aire, new T.MeshStandardMaterial({ color: 0x6d6257, roughness: 1 }), DEPOT[0], 0.03, DEPOT[1]);
  const semis = [...arbres.map((l, k) => semer(k ? "sapin-b" : "sapin-a", l)), ...pierres.map((l, k) => semer(k ? "rocher-b" : "rocher-a", l))];

  // Premier plan du départ : herbes sèches et rochers au bord de la route.
  semer("herbe", [[-22.6, 8.4, 0.9], [-21.9, 9.2, 0.7], [-20.9, 7.9, 0.6], [-18.4, 8.9, 0.8], [-17.4, 7.7, 0.7], [-16.6, 8.3, 1], [-23.6, 7.3, 0.8], [-19.7, 9.4, 0.6], [-15.6, 7.6, 0.8]].map(([x, z, taille], k) => ({ x, y: -0.05, z, taille, tour: k, teinte: 0.9 })));
  semer("rocher-a", [[-22.9, 9.1, 0.42], [-17.1, 8.8, 0.36], [-24.8, 7.6, 0.6]].map(([x, z, taille], k) => ({ x, y: -0.05, z, taille, tour: 2 * k, teinte: 1 })));

  // Étoiles, visibles la nuit seulement.
  const etoiles = new T.BufferGeometry();
  etoiles.setAttribute("position", new T.Float32BufferAttribute(Array.from({ length: 260 }, () => [alea() * 200 - 100, 18 + alea() * 50, -80 - alea() * 20]).flat(), 3));
  liberer(etoiles);
  const lueurs = new T.PointsMaterial({ color: 0xdfe9ff, size: 0.35, fog: false, transparent: true });
  liberer(lueurs);
  scene.add(new T.Points(etoiles, lueurs));

  // Les onze lieux, leur pastille numérotée et une cible de clic généreuse.
  const plans = reperes(g, reduce);
  const gestes = {}, groupes = [];
  const pastilles = LIEUX.map(([x, z], k) => {
    const p = target("m" + (k + 1), group(x, 0, z - 1.7));
    gestes[k] = plans[k](p);
    groupes[k] = p;
    const cible = new T.Mesh(geo(T.CylinderGeometry, 1.75, 1.75, 3.4, 10), invisible());
    cible.position.set(0, 1.7, 0.5);
    p.add(cible);
    const toile = document.createElement("canvas");
    toile.width = toile.height = 128;
    const texture = new T.CanvasTexture(toile);
    texture.colorSpace = T.SRGBColorSpace;
    liberer(texture);
    const matiere = new T.SpriteMaterial({ map: texture, depthTest: false, fog: false });
    liberer(matiere);
    const sprite = new T.Sprite(matiere);
    sprite.position.set(0, etroit ? 3.7 : 3.5, 0);
    sprite.scale.setScalar(etroit ? 2.5 : 1.55);
    sprite.renderOrder = 5;
    p.add(sprite);
    return { toile, texture, sprite, k };
  });
  function invisible() {
    if (!assets.mats.has("cible")) assets.mats.set("cible", new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    return assets.mats.get("cible");
  }
  function peindre({ toile, texture, k }, etat) {
    const c = toile.getContext("2d"), fini = etat[0] === "n", couleur = COULEURS[etat];
    c.clearRect(0, 0, 128, 128);
    c.beginPath();
    c.arc(64, 64, 52, 0, 7);
    c.fillStyle = fini ? couleur : "#0b1a33";
    c.fill();
    c.lineWidth = etat === "ici" ? 11 : 7;
    c.strokeStyle = couleur;
    c.stroke();
    c.fillStyle = fini ? "#0b1a33" : couleur;
    c.font = "700 60px Barlow, sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(k + 1, 64, 68);
    texture.needsUpdate = true;
  }
  const anneau = mesh(geo(T.RingGeometry, 1.95, 2.15, 40), glow(0xffca61, 0.8), 0, 0.07, 0);
  anneau.rotation.x = -Math.PI / 2;

  // Le poste isolé : hangar, tour de veille, sacs de protection et drapeau.
  const poste = group(POSTE[0] + 1.6, 0, POSTE[1] - 1.6);
  poser("hangar", poste, -0.1, 0, -1);
  poser("tour", poste, 2.75, 0, -0.5).rotation.y = -0.25;
  const drapeau = poser("drapeau", poste, -2.6, 0, 0).getObjectByName("toile");
  clock.push((t) => (drapeau.rotation.y = reduce ? 0 : 0.18 * Math.sin(t * 1.3) + 0.07 * Math.sin(t * 3.1)));
  for (const [x, z, a] of [[2.5, 1.35, 0.1], [4.1, 0.75, 0.75]]) poser("sacs", poste, x, 0, z).rotation.y = a;
  tache(poste, -0.1, 0.02, -1, 5, 4.2, 0, 0.6);
  tache(poste, 2.75, 0.02, -0.5, 2.6, 2.6, 0, 0.6);
  tache(poste, -0.1, 0.09, 0.95, 3.6, 2.2, 0xff9d3c, 0.6);
  // Autour : baraquement, pylône radio, guérite, caisses, rochers et herbes sèches.
  poser("baraque", poste, -4.6, 0, -2.2).rotation.y = 0.12;
  poser("antenne", poste, -2.5, 0, -3.4);
  poser("guerite", poste, 5.1, 0, 0.4).rotation.y = -0.5;
  for (const [x, y, z, a] of [[3.35, 0, 1.75, 0.2], [3.95, 0, 1.6, -0.1], [3.6, 0.5, 1.65, 0.5]]) poser("caisse", poste, x, y, z).rotation.y = a;
  tache(poste, -4.6, 0.02, -2.2, 4.4, 2.6, 0, 0.6);
  tache(poste, 3.6, 0.02, 1.7, 1.8, 1.3, 0, 0.6);
  // Cour de terre battue : la route y débouche.
  const cour = { x: POSTE[0] + 1.5, z: POSTE[1] + 0.05, l: 2.9, p: 1.25 }, bord = [];
  for (let k = 0; k < 18; k++) {
    const a = (k * Math.PI) / 9, q = 0.92 + 0.14 * alea();
    bord.push(new T.Vector2(q * cour.l * Math.cos(a), q * cour.p * Math.sin(a)));
  }
  const terre = new T.ShapeGeometry(new T.Shape(bord));
  terre.rotateX(-Math.PI / 2);
  liberer(terre);
  mesh(terre, new T.MeshStandardMaterial({ color: 0x6d6257, roughness: 1 }), cour.x, 0.052, cour.z);
  const autour = [[], [], []];
  for (let k = 0; k < 260; k++) {
    const x = -7 + 15.5 * alea(), z = -14 + 9.5 * alea(), herbe = k % 13;
    if (distance(jalons, x, z) < 1 || distance([...allonge, new T.Vector3(2.75, 0, -4)], x, z) < 1.05 || distance(cours, x, z) < 1.2 || (z < -9.9 && x > -3.4) || ((x - cour.x) / 3.4) ** 2 + ((z - cour.z) / 1.7) ** 2 < 1 || Math.hypot(x - LIEUX[10][0], z - LIEUX[10][1] + 1.7) < 2.2) continue;
    autour[herbe ? 0 : 1 + (k % 2)].push({ x, y: -0.05, z, taille: herbe ? 0.45 + 0.5 * alea() : 0.2 + 0.35 * alea(), tour: 6 * alea(), teinte: 0.8 + 0.35 * alea() });
  }
  autour.forEach((l, k) => semer(["herbe", "rocher-a", "rocher-b"][k], l));
  ruban(allonge.map((p) => p.clone().setY(0.048)), 1.35, 0x6d6257);
  // Dans la vue finale seulement, la piste continue jusqu’à sortir de l’image.
  const suite = new T.CatmullRomCurve3([allonge.at(-4), allonge.at(-1), ...[[2.75, -4], [1.9, -3.2], [0.9, -2.7], [-0.4, -2.5]].map(([x, z]) => new T.Vector3(x, 0.06, z))]).getPoints(30);
  const prolongement = ruban(suite.map((p) => p.clone().setY(0.049)), 1.35, 0x6d6257);
  prolongement.visible = false;
  const feu = new T.PointLight(0xffb74f, 14, 12);
  feu.position.set(0.5, 2.4, 2);
  poste.add(feu);

  // Le convoi : trois camions qui suivent vraiment la courbe de la route.
  const RAYON_ROUE = 0.1425;
  const camion = () => {
    const c = group(0, 0, 0), m = poser("camion", c);
    tache(c, 0, 0.02, 0, 1.15, 2.1, 0, 0.75);
    tache(c, 0, 0.04, 1.75, 1.5, 2.6, 0xffb45c, 0.55);
    tache(c, 0, 0.03, -1.05, 0.9, 0.7, 0xff3a22, 0.35);
    c.userData.roues = m.children.filter((o) => o.name.startsWith("roue"));
    return c;
  };
  // Les roues tournent de la distance parcourue.
  function avancerCamion(c, t) {
    const p = piste(t), q = piste(t + 0.004), d = c.userData.t === undefined ? 0 : Math.sign(t - c.userData.t) * p.distanceTo(c.position);
    c.userData.t = t;
    c.position.copy(p);
    if (q.distanceTo(p) > 1e-4) c.lookAt(q);
    for (const r of c.userData.roues) r.rotation.x += d / RAYON_ROUE;
  }
  const camions = [0, 1, 2].map(camion);
  let ou, but;
  const espace = 0.03;
  function ranger() {
    // En entrant dans la cour, les camions se rapprochent.
    const e = espace - 0.007 * Math.min(1, Math.max(0, (ou - 0.94) / (BOUT - 0.954)));
    camions.forEach((c, k) => avancerCamion(c, ou - k * e));
  }

  // Poussière derrière les camions, quand ils arrivent au poste.
  const poussiere = camions.flatMap((c) => [0, 1, 2, 3].map((k) => ({ c, k, s: bouffee(0xe7b98c) })));
  function soulever(t, force) {
    for (const { c, k, s } of poussiere) {
      const u = (t * 0.75 + k / 4) % 1;
      s.visible = force > 0.02 && c.visible;
      if (!s.visible) continue;
      s.position.set(0.22 * (k % 2 ? 1 : -1), 0.12 + 0.3 * u, -0.75 - 1.15 * u);
      c.localToWorld(s.position);
      s.scale.setScalar(0.45 + 1.1 * u);
      s.material.opacity = 0.5 * force * (1 - u) * Math.min(1, 6 * u);
    }
  }
  soulever(0, 0);

  // Brume de l’aube : de longs bancs dans les creux, derrière le poste et sur la rivière.
  // Elle monte avec le jour et glisse lentement.
  const brume = [
    [-17, -19, 17, 1.7], [-5, -22, 20, 1.9], [9, -20, 16, 1.6], [-26, -27, 26, 2.8], [-6, -30, 30, 3], [15, -29, 26, 2.8], [-14, -38, 36, 3.6], [10, -39, 36, 3.6],
  ].map(([x, z, l, h], k) => {
    const s = bouffee(k % 2 ? 0xe9b9c0 : 0xffd2ae);
    s.scale.set(l, 1.5 * h, 1);
    s.renderOrder = 1;
    // Posée sur le point le plus bas de sa largeur, pour rester dans le creux.
    const sol = Math.min(...[-0.3, -0.15, 0, 0.15, 0.3].map((e) => hauteur(x + e * l, z)));
    return { s, x, y: sol + 0.75 * h, z, k };
  });
  function voiler(t, j) {
    for (const { s, x, y, z, k } of brume) {
      s.visible = j > 0.05;
      s.position.set(x + 1.6 * Math.sin(t * 0.07 + k * 1.9), y, z);
      s.material.opacity = 0.95 * j * (0.85 + 0.15 * Math.sin(t * 0.2 + k));
    }
  }
  voiler(0, 0);

  // Au barrage, un camion d’essai rejoue le dernier convoi envoyé : il s’arrête devant
  // la barrière, attend (une seconde pour sept minutes, quatre secondes au plus), puis passe.
  const essai = camion(), DEPART_ESSAI = 0.105, SORTIE = 0.215;
  // Le pare-chocs s’arrête à une courte distance du bras.
  let ARRET = DEPART_ESSAI;
  while (route(ARRET).x < LIEUX[1][0] - 1.55) ARRET += 0.0005;
  essai.visible = false;
  // Envoi groupé : une file de camions avance d’un cran à la fois et marque un temps
  // d’autant plus long que l’attente du convoi est longue. Au-delà de 32 convois, un
  // camion en représente plusieurs ; le compteur et l’histogramme, eux, les comptent tous.
  const file = Array.from({ length: 8 }, camion);
  const cacherFile = () => file.forEach((c) => (c.visible = false));
  cacherFile();
  function preparerFile(e) {
    const lot = e.valeurs.slice(-e.lot), n = Math.min(32, lot.length);
    const rang = (k) => Math.round(((k + 1) * lot.length) / n);
    const attentes = Array.from({ length: n }, (_, k) => lot[rang(k) - 1]);
    const total = attentes.reduce((s, x) => s + x, 0), cran = n > 20 ? 0.11 : 0.14;
    let t = 0.35;
    const departs = attentes.map((x) => {
      const d = t + (total ? (1.3 * x) / total : 0);
      t = d + cran;
      return d;
    });
    return { debut: maintenant, e, lot: lot.length, n, rang, departs, cran, fin: t, vus: 0 };
  }
  function avancerFile(t) {
    const f = passage, s = t - f.debut;
    // Nombre de camions partis, et avancée du suivant entre deux crans.
    let k = 0;
    while (k < f.n && s >= f.departs[k] + f.cran) k++;
    const p = k + (k < f.n ? Math.max(0, (s - f.departs[k]) / f.cran) : 0);
    // Les suivants arrivent au début ; à la fin, les derniers partis s’éloignent.
    const entree = 0.09 * (1 - Math.min(1, s / 0.35)) ** 2, sortie = Math.max(0, s - f.fin) * (espace / f.cran);
    cacherFile();
    for (let j = Math.max(0, k - 4); j <= Math.min(f.n, k + 3); j++) {
      const c = file[j % file.length], ici = ARRET + (p - j) * espace - (j > 0 ? entree : 0) + (j < f.n ? sortie : 0);
      c.visible = ici > 0.02;
      avancerCamion(c, Math.max(0, ici));
    }
    if (k !== f.vus) {
      f.vus = k;
      pilote.bruit?.("file");
      const passes = f.rang(k - 1);
      afficherNombre(passes, f.lot);
      gestes[1].essayer({ ...f.e, attendu: f.lot - passes });
    }
    if (k === f.n && !f.fini) {
      f.fini = true;
      gestes[1].ouvrir(false);
      pilote.passe?.();
    }
    if (s > f.fin + 0.6) {
      passage = undefined;
      cacherFile();
      essai.visible = true;
    }
  }
  let passage, serie, essaye;
  // Chronomètre au-dessus du poste : les minutes d’attente défilent, puis restent.
  const ecran = document.createElement("canvas");
  ecran.width = 384;
  ecran.height = 128;
  const cadran = new T.CanvasTexture(ecran);
  cadran.colorSpace = T.SRGBColorSpace;
  const face = new T.SpriteMaterial({ map: cadran, depthTest: false, fog: false });
  liberer(cadran);
  liberer(face);
  const chrono = new T.Sprite(face);
  chrono.scale.set(2.1, 0.7, 1);
  chrono.position.set(-1.25, 2, 0);
  chrono.renderOrder = 6;
  chrono.visible = false;
  groupes[1].add(chrono);
  let affiche;
  // Une case par chiffre, comptées depuis l’unité : rien ne se décale quand le compteur
  // défile, ni l’unité ni les chiffres déjà affichés.
  function compteur(c, texte, unite, bord) {
    const large = c.measureText("0").width;
    let x = bord;
    c.textAlign = "center";
    for (const signe of [...texte].reverse()) {
      const l = /\d/.test(signe) ? large : c.measureText(signe).width;
      c.fillText(signe, x - l / 2, 50);
      x -= l;
    }
    c.textAlign = "left";
    c.fillText(unite, bord + 14, 50);
  }
  function cadranVide(couleur) {
    const c = ecran.getContext("2d");
    c.fillStyle = "#0b1a33";
    c.fillRect(0, 0, 384, 128);
    c.fillStyle = couleur;
    c.font = "700 58px Barlow, sans-serif";
    c.textBaseline = "middle";
    cadran.needsUpdate = true;
    return c;
  }
  function jauge(c, part) {
    c.fillStyle = "#34465f";
    c.fillRect(24, 96, 336, 14);
    c.fillStyle = part < 1 ? "#e0573f" : "#7fd6a4";
    c.fillRect(24, 96, 336 * part, 14);
  }
  function afficherNombre(k, total) {
    chrono.visible = true;
    affiche = undefined;
    const c = cadranVide("#f5f1e4");
    compteur(c, String(k), k > 1 ? "convois" : "convoi", 138);
    jauge(c, k / total);
  }
  // part : avancement de l’attente, de 0 à 1 ; le compteur se fige une fois à 1.
  function afficherAttente(minutes, part = 1) {
    const texte = minutes === 0 ? "sans attendre" : minutes.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    chrono.visible = true;
    const cle = texte + (part < 1 ? Math.floor(part * 40) : "fin");
    if (cle === affiche) return;
    affiche = cle;
    const c = cadranVide(minutes === 0 ? "#ffca61" : "#6fb7ff");
    if (minutes === 0) {
      c.textAlign = "center";
      c.fillText(texte, 192, 50);
    } else {
      compteur(c, texte, "min", 205);
      jauge(c, part);
    }
  }
  const garer = (t) => avancerCamion(essai, t);
  // Mission 9 : les mesures d’essai, tant que leur volet est ouvert.
  let mesure;
  function mesurer(e) {
    mesure = e;
    gestes[8].montrer(e, maintenant);
    voisins();
  }
  // Mission 3 : la halte. Le camion d’essai du barrage sert ici de convoi.
  const kmRoute = (k) => {
    let a = 0.2, b = 0.5;
    for (let i = 0; i < 18; i++) {
      const c = (a + b) / 2;
      if (route(c).x < LIEUX[2][0] + KM_ROUTE * k) a = c;
      else b = c;
    }
    return a;
  };
  const arret = creerHalte(g, { ou: (k) => route(kmRoute(k)), garer: (k) => avancerCamion(essai, kmRoute(k)), camion: essai, reduce });
  let halte;
  function halter(e) {
    const change = !e !== !halte;
    halte = e;
    arret.montrer(e, maintenant);
    if (!change) return;
    gestes[2].borner(!e);
    voisins();
    if (vise === 2) viser(2);
  }
  // La réaction du lieu, quand le bilan de sa mission est affiché.
  const faites = {};
  let reaction, avance = 0, loi, profil = 0;
  function reagir(r, rejouer) {
    if (r?.k !== reaction?.k || rejouer) {
      if (reaction) {
        if (loi !== undefined) reaction.jeu.montrer((loi = undefined));
        reaction.jeu.groupe.visible = false;
        reaction.jeu.finir?.();
        if (gestes[reaction.k]?.repos) gestes[reaction.k].repos.visible = true;
      }
      reaction = undefined;
      if (r) {
        const jeu = (faites[r.k] ??= REACTIONS[r.k](g, groupes[r.k], gestes[r.k]));
        reaction = { k: r.k, jeu };
        jeu.preparer(r.bilan);
        jeu.groupe.visible = true;
        if (gestes[r.k]?.repos) gestes[r.k].repos.visible = false;
        // Une courte attente : la caméra finit d’arriver.
        avance = reduce ? 1 : -1 / jeu.duree;
        jeu.avancer(Math.max(0, avance));
      }
      if (vise !== undefined && !rejouer) viser(vise);
    }
    voisins();
  }
  // Un histogramme de la réaction, vu de face ; rien pour revenir à l’ensemble.
  function detailler(i) {
    if (!reaction?.jeu.lois || i === loi) return;
    loi = i;
    avance = 1;
    profil = reduce ? 1 : 0;
    reaction.jeu.montrer(i, profil);
    viser(vise);
  }
  // L’histogramme sous le pointeur.
  function viseLoi(e, cadre, camera) {
    if (!reaction?.jeu.lois || loi !== undefined) return;
    rayon.setFromCamera(new T.Vector2((2 * (e.clientX - cadre.left)) / cadre.width - 1, 1 - (2 * (e.clientY - cadre.top)) / cadre.height), camera);
    const r = rayon.ray.clone().applyMatrix4(reaction.jeu.groupe.matrixWorld.clone().invert()), p = new T.Vector3();
    const touches = reaction.jeu.lois.map((l, i) => [r.intersectBox(l.boite, p) ? p.distanceTo(r.origin) : Infinity, i]).sort((a, b) => a[0] - b[0]);
    return touches[0][0] < Infinity ? touches[0][1] : undefined;
  }
  // Tout ce qui se trouve devant l’histogramme est coupé : camions, relief, arbres.
  let pres = 0.1;
  function couper(d) {
    pres = d;
    const c = pilote.camera;
    if (!c || c.near === d) return;
    c.near = d;
    c.updateProjectionMatrix();
  }
  function deFace(v, x, z) {
    const angle = 34, t = Math.tan((angle * Math.PI) / 360), d = Math.max(v.largeur / 2 / t, (v.hauteur / 2 / t) * (pilote.aspect?.() ?? 1.5));
    const [cx, cy, cz] = v.centre, [sx, sz] = v.recul, X = x + cx + v.decale * sz, Z = z + cz - v.decale * sx;
    return { position: [X + d * sx, cy, Z + d * sz], lookAt: [X, cy, Z], hfov: [angle, 3, 120], pres: d - v.avant - 0.02 };
  }
  // Le lieu voisin et le convoi gêneraient la lecture : ils s’effacent pendant l’expérience
  // ou la réaction.
  function voisins() {
    for (const c of camions) c.visible = essaye === undefined && !reaction && !mesure;
    const cache = { 1: 2, 2: 3, 3: 2 }[reaction?.k ?? essaye];
    groupes.forEach((p, j) => (p.visible = j !== cache && !(halte && j === 4)));
  }
  function essayer(e) {
    const k = { barrage: 1, faisceau: 2, cible: 3 }[e?.id];
    if (essaye !== undefined && essaye !== k) gestes[essaye].essayer();
    essaye = k;
    voisins();
    if (k !== 1) {
      passage = undefined;
      cacherFile();
      essai.visible = !!halte;
      chrono.visible = false;
    }
    if (k === undefined) return;
    gestes[k].essayer(e);
    if (k !== 1) return;
    if (serie === e.serie) return;
    const premier = serie === undefined;
    serie = e.serie;
    cacherFile();
    essai.visible = true;
    garer(ARRET);
    gestes[1].ouvrir(false);
    chrono.visible = false;
    if (reduce && e.dernier && e.valeurs.length) afficherAttente(e.valeurs.at(-1));
    if (!premier && e.attendu > 1) {
      passage = preparerFile(e);
      essai.visible = false;
      gestes[1].ouvrir(true);
      return;
    }
    passage = !premier && e.dernier && e.valeurs.length && !reduce ? { debut: maintenant, minutes: e.valeurs.at(-1), attente: Math.min(4, e.valeurs.at(-1) / 7) } : undefined;
  }
  function avancer(t) {
    if (passage.departs) return avancerFile(t);
    const s = t - passage.debut, arrivee = 0.7, u = s - arrivee - passage.attente;
    const entendre = (nom) => {
      if ((passage.bruits ??= new Set()).has(nom)) return;
      passage.bruits.add(nom);
      pilote.bruit?.(nom);
    };
    entendre("arrive");
    if (u > 0) entendre("part");
    if (u > 0 && passage.attente) entendre("barriere");
    if (s >= arrivee) {
      const part = u < 0 ? (s - arrivee) / passage.attente : 1;
      afficherAttente(part < 1 ? Math.max(0.1, passage.minutes * part) : passage.minutes, part);
    }
    if (u >= 0 && !passage.fini) {
      passage.fini = true;
      pilote.passe?.();
    }
    // Voie libre : le camion ne marque aucun arrêt.
    if (passage.attente === 0 || u > 0) gestes[1].ouvrir(true);
    if (s < arrivee) garer(DEPART_ESSAI + ((ARRET - DEPART_ESSAI) * s) / arrivee);
    else if (u < 0) garer(ARRET);
    else if (u < 1.8) garer(ARRET + ((SORTIE - ARRET) * u) / 1.8);
    else {
      passage = undefined;
      gestes[1].ouvrir(false);
      garer(ARRET);
    }
  }
  // Point du sol sous le pointeur, dans les unités de l’énoncé.
  const rayon = new T.Raycaster(), plan = new T.Plane(new T.Vector3(0, 1, 0), -0.1), sol0 = new T.Vector3();
  function pointer(e, cadre, camera) {
    rayon.setFromCamera(new T.Vector2((2 * (e.clientX - cadre.left)) / cadre.width - 1, 1 - (2 * (e.clientY - cadre.top)) / cadre.height), camera);
    if (essaye === undefined || !rayon.ray.intersectPlane(plan, sol0)) return;
    const x = sol0.x - LIEUX[essaye][0], z = sol0.z - (LIEUX[essaye][1] - 1.7);
    return { km: x / KM_ROUTE, x: x / KM_ZONE, y: (CENTRE - z) / KM_ZONE };
  }

  // Glissement de caméra entre la vue d’ensemble et un lieu.
  // auPoste : la vue rapprochée de l’arrivée, une fois les onze missions finies.
  // Son champ est plus ouvert en hauteur : sur un écran étroit, la tour et les trois
  // camions restent dans l’image.
  const vuePoste = { position: [5.75, 2, -2.1], lookAt: [3, 2.15, -10.5], hfov: [60, 26, 86] }, APPROCHE = 0.935;
  // auDepart : secondes écoulées depuis la sortie du dépôt, tant que la caméra y reste.
  const vueDepart = { position: [-19.4, 1.75, 11.8], lookAt: [-20.3, 1.65, 1], hfov: [60, 26, 86] }, SORTIE_DEPOT = -0.05;
  let auPoste = false, auDepart, duree = 1.5;
  let depart, arrivee, debut, jour = 0, lever = 0, dernier = 0, maintenant = 0;
  const CHAMP = pose.hfov;
  // Une vue de réaction est donnée autour de son lieu.
  const situer = (vue, x, z) => ({ position: [x + vue.position[0], vue.position[1], z + vue.position[2]], lookAt: [x + vue.lookAt[0], vue.lookAt[1], z + vue.lookAt[2]] });
  function cadrer(cible) {
    pose.position.splice(0, 3, ...cible.position);
    pose.lookAt.splice(0, 3, ...cible.lookAt);
    pose.hfov = cible.hfov ?? CHAMP;
  }
  // Première image du jeu : les camions quittent le dépôt, puis la caméra s’élève
  // jusqu’à montrer toute la vallée.
  function partir() {
    if (reduce) return;
    viser();
    auDepart = 0;
    ou = SORTIE_DEPOT;
    ranger();
    arrivee = undefined;
    cadrer(vueDepart);
    pose.panWidth = 0.5;
    numeroter(false);
    veilleuse.intensity = 15;
    veilleuse.position.set(-20.5, 2.6, 6);
    pilote.depart?.(true);
  }
  // La vue s’élève : à son tour, ou tout de suite si le joueur touche la scène.
  function numeroter(oui) {
    oui &&= !nuits;
    pastilles.forEach((p) => (p.sprite.visible = oui));
    anneau.visible = oui && anneau.userData.utile;
  }
  function lever0() {
    viser();
    duree = 3;
    numeroter(false);
  }
  // Les mille nuits : le convoi refait la route, puis le défilé s’accélère.
  const bornage = marques(g, LIEUX, etroit ? 1.45 : 1);
  let nuits, passe = 0, dit, escorte = false;
  // La première nuit, la caméra accompagne le convoi ; elle remonte ensuite.
  function escorter(dt) {
    const p = piste(ou - espace), h = etroit ? 1.25 : 1, s = 1 - Math.exp(-2.6 * dt);
    const but = [[p.x * 0.96, 6.4 * h, p.z + 8.6 * h], [p.x, 0.9, p.z - 0.8]];
    [pose.position, pose.lookAt].forEach((v, j) => but[j].forEach((c, i) => (v[i] += (c - v[i]) * s)));
    arrivee = undefined;
    escorte = true;
  }
  function rejouerNuits(d, bout) {
    if (!d) {
      if (!nuits) return;
      nuits = undefined;
      escorte = false;
      gestes[1].laisser(false);
      bornage.groupe.visible = false;
      cacherFile();
      camions.forEach((c) => (c.visible = true));
      ou = but;
      ranger();
      if (reduce) eclairer((jour = lever));
      return;
    }
    nuits = d;
    bornage.preparer(d);
    gestes[1].laisser(true);
    passe = reduce || bout ? DUREE : 0;
    dit = undefined;
    if (passe === 0) eclairer((jour = 0));
    numeroter(false);
    montrerNuits();
  }
  function montrerNuits(dt = 0) {
    const e = calendrier(passe, nuits.total), cle = e.vues + "/" + (e.nuit ?? "") + "/" + !!e.fini;
    if (e.nuit !== 0 && escorte) {
      escorte = false;
      viser();
    }
    cacherFile();
    if (e.nuit !== undefined) {
      ou = 0.004 + 0.996 * e.u;
      ranger();
      bornage.suivre(e.nuit, ou, e.nuit === 0);
      if (e.nuit === 0) escorter(dt);
    } else if (e.fini) {
      ou = but;
      ranger();
    } else {
      // Un flot de camions : à cette vitesse, on ne distingue plus une nuit d’une autre.
      const flot = [...camions, ...file.slice(0, 3)];
      flot.forEach((c, k) => {
        c.visible = true;
        avancerCamion(c, (e.defile * 0.2 + k / flot.length) % 1);
      });
    }
    if (cle === dit) return;
    dit = cle;
    if (e.nuit === undefined) bornage.empiler(e.vues);
    pilote.nuitee?.(e);
  }
  let vise;
  const viser = (k, final = false, rejouer = false) => {
    vise = k;
    if (final && (!auPoste || rejouer) && !reduce) {
      // Le convoi refait son dernier tronçon pendant que le jour se lève.
      ou = APPROCHE;
      jour = 0.2;
      ranger();
    }
    if (auDepart !== undefined) {
      auDepart = undefined;
      pilote.depart?.(false);
    }
    duree = 1.5;
    auPoste = final;
    prolongement.visible = final;
    const [x, z] = k === undefined ? [] : LIEUX[k];
    const cible = k === undefined
      ? final ? vuePoste : vueEnsemble
      : reaction?.k === k && loi !== undefined ? deFace(reaction.jeu.lois[loi].vue, x, z - 1.7)
      : reaction?.k === k && reaction.jeu.vue ? situer(reaction.jeu.vue, x, z - 1.7) : {
          1: { position: [x + 1.7, 3.1, z + 6.1], lookAt: [x + 0.75, 1.15, z - 1.9] },
          2: halte ? { position: [x + 6.5, etroit ? 8.5 : 6.2, z + (etroit ? 13 : 11)], lookAt: [x + 6.5, 0.9, z - 0.2] } : { position: [x + 3.8, 5.6, z + 7], lookAt: [x + 3.1, 0.8, z - 1.3] },
          3: { position: [x + (etroit ? 3.5 : 4.9), etroit ? 4.6 : 6.2, z + (etroit ? 3.1 : 4.7)], lookAt: [x + 0.2, 0.5, z - 0.8] },
        }[k] ?? { position: [x + 1.6, 4.4, z + 6.4], lookAt: [x, 1.15, z - 1.2] };
    if (reduce) {
      cadrer(cible);
      couper(cible.pres ?? 0.1);
    } else {
      depart = { position: [...pose.position], lookAt: [...pose.lookAt], hfov: pose.hfov, pres };
      arrivee = { hfov: CHAMP, pres: 0.1, ...cible };
      debut = maintenant;
    }
    veilleuse.intensity = k === undefined || k === 1 ? 0 : 15;
    if (k !== undefined) veilleuse.position.set(x + 1.3, 3.2, z + 1.6);
    pose.panWidth = final ? 0.5 : k === undefined ? 1.1 : k > 0 && k < 4 ? 0 : 0.4;
    numeroter(k === undefined && !final);
  };
  // etats : un mot par mission. ici : première mission non terminée, onze à la fin.
  function placer(etats, ici) {
    pastilles.forEach((p, k) => peindre(p, etats[k]));
    but = ici === N ? BOUT - 0.014 : (ici + 1 - 0.3) / FIN;
    if (ou === undefined || reduce) ou = but;
    ranger();
    const conseil = etats.indexOf("ici");
    anneau.userData.utile = conseil >= 0;
    anneau.visible = conseil >= 0 && pastilles[0].sprite.visible;
    if (conseil >= 0) anneau.position.set(LIEUX[conseil][0], 0.07, LIEUX[conseil][1] - 1.7);
    lever = ici === N ? 1 : 0;
    if (reduce) eclairer((jour = lever));
  }
  function eclairer(j) {
    fond.eclairer(j);
    scene.background.copy(nuit).lerp(aube, j);
    scene.fog.color.copy(scene.background);
    ciel.intensity = 1.15 + 0.9 * j;
    ciel.color.set(0x7fa6ea).lerp(new T.Color(0xf3c9c2), j);
    // La lumière principale passe de la lune au soleil, bas sur la gauche.
    lune.position.set(14 - 28 * j, 18 - 10 * j, 4 + 6 * j);
    lune.intensity = 2 + 1.6 * j;
    lune.color.set(0xa9c8ff).lerp(new T.Color(0xffb274), j);
    lueurs.opacity = 1 - j;
    voiler(maintenant, j);
  }
  // Mode allégé, pour un appareil trop lent : forêt moins dense, lumière plus simple,
  // image un peu moins fine. Rien de ce que le joueur lit ou manipule ne change.
  let leger = false, aAlleger = false;
  function alleger() {
    leger = true;
    contexte.sharpness(0.8);
    for (const s of semis) s.count = Math.ceil(s.count * 0.4);
    const simples = new Map();
    scene.traverse((o) => {
      const m = o.material;
      if (!m?.isMeshStandardMaterial) return;
      if (!simples.has(m)) {
        const s = new T.MeshLambertMaterial({ color: m.color, emissive: m.emissive, vertexColors: m.vertexColors, flatShading: m.flatShading, side: m.side, transparent: m.transparent, opacity: m.opacity });
        liberer(s);
        simples.set(m, s);
      }
      o.material = simples.get(m);
    });
  }
  clock.push((t) => {
    if (aAlleger && !leger) alleger();
    maintenant = t;
    const dt = Math.min(0.1, t - dernier);
    dernier = t;
    if (reduce || ou === undefined) return;
    if (reaction && avance < 1 && scene.visible) {
      avance = Math.min(1, avance + dt / reaction.jeu.duree);
      reaction.jeu.avancer(Math.max(0, avance));
    }
    // Sur téléphone, la scène peut être derrière un autre onglet : le départ et
    // l’arrivée attendent qu’on la regarde.
    if (!scene.visible && (auPoste || auDepart !== undefined)) return;
    if (auDepart !== undefined && (auDepart += dt) > 5.2) lever0();
    if (passage) avancer(t);
    if (mesure) gestes[8].avancer(t);
    if (halte) arret.avancer(t);
    if (nuits && passe < DUREE) {
      if (scene.visible) passe += dt;
      return void (glisserVue(t), montrerNuits(dt));
    }
    if (ou !== but) {
      // Au poste, le convoi arrive lentement et freine.
      const pas = dt * (auPoste ? Math.min(0.022, 0.003 + 0.6 * Math.abs(but - ou)) : ou < 0.05 && but < 0.1 ? 0.004 + 0.016 * Math.min(1, (ou - SORTIE_DEPOT) / 0.012) : 0.055);
      ou = Math.abs(but - ou) <= pas ? but : ou + Math.sign(but - ou) * pas;
      ranger();
    }
    // Le jour se lève quand le convoi arrive au poste.
    if (jour !== lever && (lever === 0 || auPoste || ou === but)) eclairer((jour = Math.max(0, Math.min(1, jour + Math.sign(lever - jour) * dt * (auPoste ? 0.13 : 0.25)))));
    soulever(t, auPoste ? Math.min(1, 25 * Math.abs(but - ou)) : 0);
    if (jour) voiler(t, jour);
    anneau.scale.setScalar(1 + 0.05 * Math.sin(t * 3));
    glisserVue(t);
  });
  function glisserVue(t) {
    if (arrivee) {
      const u = Math.min(1, (t - debut) / duree), s = u * u * (3 - 2 * u);
      for (const c of ["position", "lookAt"])
        for (let i = 0; i < 3; i++) pose[c][i] = depart[c][i] + (arrivee[c][i] - depart[c][i]) * s;
      if (depart.hfov !== arrivee.hfov) pose.hfov = u === 1 ? arrivee.hfov : depart.hfov.map((a, i) => a + (arrivee.hfov[i] - a) * s);
      // La coupe se fait en fin d’approche, et s’annule dès le départ.
      const a = depart.pres, b = arrivee.pres;
      if (a !== b) couper(a + (b - a) * (b > a ? s ** 6 : 1 - (1 - s) ** 6));
      if (loi !== undefined && profil < 1) reaction.jeu.montrer(loi, (profil = Math.max(profil, s)));
      if (u === 1) {
        arrivee = undefined;
        // Les numéros attendent que la caméra du départ soit en haut.
        if (duree === 3) numeroter(true);
      }
    }
  }
  Object.assign(pilote, { placer, viser, partir, passer: lever0, essayer, mesurer, halter, reagir, detailler, viseLoi, nuits: rejouerNuits, pointer, alleger: () => (aAlleger = true), montrer: (oui) => (scene.visible = oui) });
}
