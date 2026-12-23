// La vallée du convoi : terrain, route, rivière, onze lieux et le poste isolé.
// La scène ne reçoit que l’état public de chaque mission : terminée, ouverte, fermée.
import * as T from "../kit/three.module.min.js";
import { primitives } from "../kit/engine/graphics/primitives.js";
import { mergeStatic } from "../kit/engine/graphics/merge.js";
import { CENTRE, KM_ROUTE, KM_ZONE, reperes } from "./reperes.js";

const LIEUX = [[-13, 6.4], [-7.6, 7.4], [-1.8, 6.2], [4.2, 7], [10.4, 6], [13.6, 0.8], [7.6, -0.8], [1.6, 0.2], [-4.6, -0.9], [-10.8, -1.4], [-7.4, -7.6]];
const DEPART = [-19, 5.4], POSTE = [2.4, -9];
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
  const g = { ...primitives(contexte), liberer };
  const { box, cyl, mesh, geo, glow, group, target } = g;

  const nuit = new T.Color(0x0b1a33), aube = new T.Color(0xd98f6a);
  scene.background = nuit.clone();
  scene.fog = new T.Fog(scene.background, 38, 105);
  const ciel = new T.HemisphereLight(0x8fb2ea, 0x1c2836, 0.95);
  const lune = new T.DirectionalLight(0xa9c8ff, 1.25);
  lune.position.set(-14, 20, 8);
  scene.add(ciel, lune);

  // La route : une courbe douce qui passe par chaque lieu.
  const courbe = new T.CatmullRomCurve3([DEPART, ...LIEUX, POSTE].map(([x, z]) => new T.Vector3(x, 0, z)));
  const pont = LIEUX[6];
  const route = (t) => {
    const p = courbe.getPoint(Math.min(1, Math.max(0, t)));
    p.y = 0.05 + 0.32 * Math.exp(-(((p.x - pont[0]) / 1.9) ** 4 + ((p.z - pont[1]) / 1.5) ** 2));
    return p;
  };
  const jalons = Array.from({ length: 241 }, (_, k) => route(k / 240));
  const riviere = new T.CatmullRomCurve3([[12, -24], [8.6, -14], [8.4, -7], [7.6, -0.8], [7.8, 2.6]].map(([x, z]) => new T.Vector3(x, 0.03, z)));
  const cours = Array.from({ length: 61 }, (_, k) => riviere.getPoint(k / 60));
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
    return -0.06 + Math.min(11, 0.055 * bord ** 1.9) * (0.75 + 0.35 * bruit(x * 0.6, z * 0.6));
  };
  const sol = new T.PlaneGeometry(110, 90, 88, 72);
  sol.rotateX(-Math.PI / 2);
  sol.translate(0, 0, -12);
  const teintes = [], base = new T.Color(), pos = sol.attributes.position;
  for (let k = 0; k < pos.count; k++) {
    const x = pos.getX(k), z = pos.getZ(k), y = relief(x, z);
    pos.setY(k, y);
    base.setHSL(0.36 - Math.min(0.06, y * 0.008), 0.2, 0.2 + 0.018 * bruit(x, z) + Math.min(0.12, y * 0.012));
    teintes.push(base.r, base.g, base.b);
  }
  sol.setAttribute("color", new T.Float32BufferAttribute(teintes, 3));
  sol.computeVertexNormals();
  liberer(sol);
  mesh(sol, new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }), 0, 0, 0);
  ruban(cours, 2, 0x2d5f8c, { roughness: 0.25, emissive: 0x0d2b48 });
  const lac = mesh(geo(T.CircleGeometry, 1, 28), 0x2d5f8c, 7.9, 0.031, 3.1);
  lac.rotation.x = -Math.PI / 2;
  lac.scale.set(2.3, 1.35, 1);
  ruban(jalons.map((p) => p.clone().setY(p.y - 0.012)), 1.5, 0x3f4a4c);
  ruban(jalons, 1.12, 0x7c7565);

  // Forêt, loin de la route, de l’eau et des lieux ; tirage fixe d’une visite à l’autre.
  const foret = group(0, 0, 0);
  let graine = 7;
  const alea = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);
  const lieux3 = LIEUX.map(([x, z]) => new T.Vector3(x, 0, z - 1.7));
  for (let k = 0, n = 0; k < 900 && n < 210; k++) {
    const x = alea() * 60 - 30, z = alea() * 44 - 30;
    if (distance(jalons, x, z) < 1.7 || distance(cours, x, z) < 1.7 || distance(lieux3, x, z) < 2.9 || Math.hypot(x - POSTE[0], z - POSTE[1]) < 4 || Math.hypot(x - 7.9, z - 3.1) < 3) continue;
    // Rien de haut entre la caméra et un lieu : la vue rapprochée doit rester libre.
    if (z < 11 && lieux3.some((p) => Math.abs(p.x - x) < 3 && z > p.z && z < p.z + 5)) continue;
    n++;
    const h = 0.9 + alea() * 1.1, y = relief(x, z);
    cyl(x, y + 0.15, z, 0.07, 0.09, 0.4, 0x3d3027, foret, 5);
    cyl(x, y + 0.3 + h * 0.5, z, 0, 0.32 + h * 0.2, h, alea() < 0.5 ? 0x23473a : 0x2c5443, foret, 6);
  }
  mergeStatic(foret, assets);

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

  // Le poste isolé : une tour, des sacs de sable et une lumière chaude.
  const poste = group(POSTE[0] + 1.6, 0, POSTE[1] - 1.6);
  box(0, 0.7, 0, 2.6, 1.4, 1.8, 0x6d6a5a, poste);
  box(0, 1.47, 0, 2.9, 0.14, 2.1, 0x2f3a45, poste);
  for (const x of [-0.7, 0.7]) box(x, 0.8, 0.92, 0.5, 0.45, 0.04, glow(0xffda87), poste);
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) cyl(2.4 + a * 0.45, 1.5, b * 0.45, 0.06, 0.08, 3, 0x7a5636, poste, 6);
  box(2.4, 3, 0, 1.4, 0.12, 1.4, 0x7a5636, poste);
  box(2.4, 3.9, 0, 1.5, 0.1, 1.5, 0x2f3a45, poste);
  mesh(geo(T.SphereGeometry, 0.2, 10, 8), glow(0xffda87), 2.4, 3.45, 0, poste);
  for (let j = 0; j < 7; j++) box(-1.9 + j * 0.55, 0.16, 1.7, 0.52, 0.32, 0.36, 0x9a8a66, poste);
  const feu = new T.PointLight(0xffb74f, 14, 12);
  feu.position.set(0.5, 2.4, 2);
  poste.add(feu);

  // Le convoi : trois camions qui suivent vraiment la courbe de la route.
  const camion = () => {
    const c = group(0, 0, 0);
    box(0, 0.42, -0.28, 0.62, 0.5, 1, 0x5d7050, c);
    box(0, 0.72, -0.28, 0.66, 0.12, 1.04, 0x44543c, c);
    box(0, 0.38, 0.46, 0.58, 0.42, 0.42, 0x6b7f5c, c);
    box(0, 0.5, 0.68, 0.5, 0.18, 0.03, 0x9cc4e8, c);
    for (const x of [-0.3, 0.3]) for (const z of [-0.55, 0, 0.45]) cyl(x, 0.14, z, 0.14, 0.14, 0.1, 0x141a20, c, 10).rotation.z = Math.PI / 2;
    for (const x of [-0.18, 0.18]) {
      mesh(geo(T.SphereGeometry, 0.06, 8, 6), glow(0xfff0b8), x, 0.32, 0.69, c);
      const f = mesh(geo(T.ConeGeometry, 0.32, 1.5, 10), glow(0xffe9a8, 0.13), x, 0.25, 1.45, c);
      f.rotation.x = -Math.PI / 2;
    }
    return c;
  };
  const camions = [0, 1, 2].map(camion);
  let ou, but;
  const espace = 0.0185;
  function ranger() {
    camions.forEach((c, k) => {
      const t = ou - k * espace, p = route(t), q = route(t + 0.004);
      c.position.copy(p);
      if (q.distanceTo(p) > 1e-4) c.lookAt(q);
    });
  }

  // Au barrage, un camion d’essai rejoue le dernier convoi envoyé : il s’arrête devant
  // la barrière, attend (une seconde pour sept minutes, quatre secondes au plus), puis passe.
  const essai = camion(), ARRET = 0.1415, SORTIE = 0.215;
  essai.visible = false;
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
  // part : avancement de l’attente, de 0 à 1 ; le compteur se fige une fois à 1.
  function afficherAttente(minutes, part = 1) {
    const texte = minutes === 0 ? "sans attendre" : minutes.toLocaleString("fr-FR", { maximumFractionDigits: 1 }) + " min";
    chrono.visible = true;
    const cle = texte + (part < 1 ? Math.floor(part * 40) : "fin");
    if (cle === affiche) return;
    affiche = cle;
    const c = ecran.getContext("2d");
    c.fillStyle = "#0b1a33";
    c.fillRect(0, 0, 384, 128);
    c.fillStyle = minutes === 0 ? "#ffca61" : "#6fb7ff";
    c.font = "700 58px Barlow, sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(texte, 192, 50);
    if (minutes > 0) {
      c.fillStyle = "#34465f";
      c.fillRect(24, 96, 336, 14);
      c.fillStyle = part < 1 ? "#e0573f" : "#7fd6a4";
      c.fillRect(24, 96, 336 * part, 14);
    }
    cadran.needsUpdate = true;
  }
  const garer = (t) => {
    essai.position.copy(route(t));
    essai.lookAt(route(t + 0.004));
  };
  function essayer(e) {
    const k = { barrage: 1, faisceau: 2, cible: 3 }[e?.id];
    if (essaye !== undefined && essaye !== k) gestes[essaye].essayer();
    essaye = k;
    for (const c of camions) c.visible = k === undefined;
    // Le lieu voisin gênerait la lecture : il s’efface pendant l’expérience.
    groupes.forEach((p, j) => (p.visible = j !== { 1: 2, 2: 3, 3: 2 }[k]));
    essai.visible = k === 1;
    if (k !== 1) chrono.visible = false;
    if (k === undefined) return;
    gestes[k].essayer(e);
    if (k !== 1) return;
    if (serie === e.serie) return;
    const premier = serie === undefined;
    serie = e.serie;
    garer(ARRET);
    gestes[1].ouvrir(false);
    chrono.visible = false;
    if (reduce && e.dernier && e.valeurs.length) afficherAttente(e.valeurs.at(-1));
    passage = !premier && e.dernier && e.valeurs.length && !reduce ? { debut: maintenant, minutes: e.valeurs.at(-1), attente: Math.min(4, e.valeurs.at(-1) / 7) } : undefined;
  }
  function avancer(t) {
    const s = t - passage.debut, arrivee = 0.7, u = s - arrivee - passage.attente;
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
    if (s < arrivee) garer(0.112 + ((ARRET - 0.112) * s) / arrivee);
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
  let depart, arrivee, debut, jour = 0, lever = 0, dernier = 0, maintenant = 0;
  const viser = (k) => {
    const [x, z] = k === undefined ? [] : LIEUX[k];
    const cible = k === undefined
      ? vueEnsemble
      : {
          1: { position: [x + 1.8, 4.8, z + 6.2], lookAt: [x + 1.4, 0.9, z - 1.9] },
          2: { position: [x + 3.8, 5.6, z + 7], lookAt: [x + 3.1, 0.8, z - 1.3] },
          3: { position: [x + (etroit ? 3.5 : 4.9), etroit ? 4.6 : 6.2, z + (etroit ? 3.1 : 4.7)], lookAt: [x + 0.2, 0.5, z - 0.8] },
        }[k] ?? { position: [x + 1.6, 4.4, z + 6.4], lookAt: [x, 1.15, z - 1.2] };
    if (reduce) {
      pose.position.splice(0, 3, ...cible.position);
      pose.lookAt.splice(0, 3, ...cible.lookAt);
    } else {
      depart = { position: [...pose.position], lookAt: [...pose.lookAt] };
      arrivee = cible;
      debut = maintenant;
    }
    pose.panWidth = k === undefined ? 1.1 : k > 0 && k < 4 ? 0 : 0.4;
    pastilles.forEach((p) => (p.sprite.visible = k === undefined));
    anneau.visible = k === undefined && anneau.userData.utile;
  };
  // etats : un mot par mission. ici : première mission non terminée, onze à la fin.
  function placer(etats, ici) {
    pastilles.forEach((p, k) => peindre(p, etats[k]));
    but = ici === N ? 1 - 0.022 : (ici + 1 - 0.3) / FIN;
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
    scene.background.copy(nuit).lerp(aube, j);
    scene.fog.color.copy(scene.background);
    ciel.intensity = 0.95 + 0.95 * j;
    ciel.color.set(0x8fb2ea).lerp(new T.Color(0xffdcc0), j);
    lune.intensity = 1.25 + 1.5 * j;
    lune.color.set(0xa9c8ff).lerp(new T.Color(0xffc48a), j);
    lueurs.opacity = 1 - j;
  }
  clock.push((t) => {
    maintenant = t;
    const dt = Math.min(0.1, t - dernier);
    dernier = t;
    if (reduce || ou === undefined) return;
    if (passage) avancer(t);
    if (ou !== but) {
      const pas = dt * 0.055;
      ou = Math.abs(but - ou) <= pas ? but : ou + Math.sign(but - ou) * pas;
      ranger();
    }
    // Le jour se lève quand le convoi arrive au poste.
    if (jour !== lever && (lever === 0 || ou === but)) eclairer((jour = Math.max(0, Math.min(1, jour + Math.sign(lever - jour) * dt * 0.25))));
    anneau.scale.setScalar(1 + 0.05 * Math.sin(t * 3));
    if (arrivee) {
      const u = Math.min(1, (t - debut) / 1.5), s = u * u * (3 - 2 * u);
      for (const c of ["position", "lookAt"])
        for (let i = 0; i < 3; i++) pose[c][i] = depart[c][i] + (arrivee[c][i] - depart[c][i]) * s;
      if (u === 1) arrivee = undefined;
    }
  });
  Object.assign(pilote, { placer, viser, essayer, pointer, montrer: (oui) => (scene.visible = oui) });
}
