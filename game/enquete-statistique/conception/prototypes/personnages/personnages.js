import * as T from "../../../public/three.module.min.js";
import { characters } from "../../../public/game/objects/characters.js";

// ---------- Scène ----------
const renderer = new T.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = T.SRGBColorSpace;
document.body.prepend(renderer.domElement);

const scene = new T.Scene();
scene.background = new T.Color(0xe9e4d8);
scene.fog = new T.Fog(0xe9e4d8, 20, 40);

scene.add(new T.HemisphereLight(0xe6eeff, 0xa89c86, 1.0));
const fill = new T.DirectionalLight(0xfff6ec, 0.9);
fill.position.set(0.5, 1.2, 8);
scene.add(fill);
const key = new T.DirectionalLight(0xfff1dc, 2.4);
key.position.set(3.5, 6, 5);
key.castShadow = true;
key.shadow.mapSize.set(4096, 4096);
key.shadow.camera.left = -16;
key.shadow.camera.right = 16;
key.shadow.camera.top = 12;
key.shadow.camera.bottom = -12;
key.shadow.bias = -0.0004;
key.shadow.normalBias = 0.02;
scene.add(key);
const rim = new T.DirectionalLight(0xbcd2ff, 1.3);
rim.position.set(-4, 3.5, -5);
scene.add(rim);

const ground = new T.Mesh(
  new T.CircleGeometry(40, 64),
  new T.MeshStandardMaterial({ color: 0xcfc6b2, roughness: 1 }),
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// ---------- Rôles ----------
const ROLES = {
  sergent: {
    jacket: 0x5b6b4c, trousers: 0x4b5a3f, skin: 0xbd8463, hair: 0x2b1d16,
    eyes: 0x3b2618, hat: "beret", hatColor: 0x993636, extra: ["moustache", "chevrons"],
    old: { hat: 0x993636, skin: 0xbd8463, leader: false },
  },
  // D'après l'illustration et la planche de référence : proportions réalistes,
  // tenue de sortie taupe, chemise beige, chignon bouclé, mèche blanche, dossier kraft.
  colonelle: {
    jacket: 0x7a6d5f, trousers: 0x776a5c, skin: 0xc58a68, hair: 0x3d2619,
    eyes: 0x4a3020, hat: "none", extra: ["galons"], slim: true, dress: true, stern: true, real: true,
    shirt: 0xd6cbad, name: "MARTIN", gesture: "give",
    old: { hat: 0x253444, skin: 0xd39872, leader: true },
  },
  analyste: {
    jacket: 0x5b6b4c, trousers: 0x4b5a3f, skin: 0xe4ae7d, hair: 0x7a5230,
    eyes: 0x3d6b45, hat: "cap", hatColor: 0x246e72, extra: ["glasses", "tablet"],
    old: { hat: 0x246e72, skin: 0xe4ae7d, leader: false },
  },
};

// ---------- Styles ----------
const ramp = new T.DataTexture(new Uint8Array([70, 150, 255]), 3, 1, T.RedFormat);
ramp.minFilter = ramp.magFilter = T.NearestFilter;
ramp.needsUpdate = true;
const outlineMat = new T.MeshBasicMaterial({ color: 0x1b1712, side: T.BackSide });
outlineMat.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace(
    "#include <begin_vertex>",
    "#include <begin_vertex>\ntransformed += normal * 0.011;",
  );
};

const STYLES = [
  { id: "actuel", name: "Actuel", sub: "Blocs Three.js du jeu" },
  {
    id: "anime", name: "Animation stylisée", sub: "Formes lisses, regard vivant",
    seg: 32, mat: (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: o.gloss ? 0.35 : 0.72, metalness: o.metal ? 0.6 : 0 }),
  },
  {
    id: "toon", name: "Cel-shading encré", sub: "Aplats et contour BD",
    seg: 22, outline: true, saturate: 1.15,
    mat: (c) => new T.MeshToonMaterial({ color: c, gradientMap: ramp }),
  },
  {
    id: "lowpoly", name: "Low-poly ciselé", sub: "Facettes, détails sculptés",
    seg: 7, mat: (c, o = {}) => new T.MeshStandardMaterial({ color: c, roughness: o.gloss ? 0.5 : 0.9, flatShading: true, metalness: o.metal ? 0.5 : 0 }),
  },
];

// ---------- Construction d'un soldat détaillé ----------
function soldier(style, role) {
  const S = style.seg;
  const cache = new Map();
  const M = (c, o) => {
    const k = c + JSON.stringify(o || {});
    if (!cache.has(k)) {
      let col = new T.Color(c);
      if (style.saturate) {
        const hsl = {};
        col.getHSL(hsl);
        col.setHSL(hsl.h, Math.min(1, hsl.s * style.saturate), hsl.l);
      }
      cache.set(k, style.mat(col, o));
    }
    return cache.get(k);
  };
  const part = (geo, color, parent, p = {}) => {
    const m = new T.Mesh(geo, p.basic ? new T.MeshBasicMaterial({ color }) : M(color, p));
    m.position.set(p.x || 0, p.y || 0, p.z || 0);
    m.rotation.set(p.rx || 0, p.ry || 0, p.rz || 0);
    if (p.s) m.scale.set(...p.s);
    m.castShadow = !p.basic;
    parent.add(m);
    if (style.outline && p.outline !== false && !p.basic) m.add(new T.Mesh(geo, outlineMat));
    return m;
  };
  const sphere = (r, a = 1) => new T.SphereGeometry(r, Math.max(6, Math.round(S * a)), Math.max(4, Math.round(S * a * 0.7)));
  const capsule = (r, l) => new T.CapsuleGeometry(r, l, Math.max(2, Math.round(S / 4)), Math.max(6, S));
  const cyl = (a, b, h) => new T.CylinderGeometry(a, b, h, Math.max(6, S));
  const box = (w, h, d) => new T.BoxGeometry(w, h, d);
  const R = role;
  const root = new T.Group();
  const rig = {};

  // Tenue de sortie : pantalon droit et souliers vernis
  const L = R.real ? 1.42 : 1;
  if (R.dress) for (const a of [-1, 1]) {
    const x = a * (R.real ? 0.108 : 0.1);
    part(sphere(0.09), 0x141210, root, { x, y: 0.05, z: 0.04, s: R.real ? [0.8, 0.56, 1.45] : [0.95, 0.62, 1.55], gloss: true });
    part(box(R.real ? 0.135 : 0.17, 0.025, R.real ? 0.27 : 0.3), 0x0b0a09, root, { x, y: 0.012, z: 0.035, outline: false });
    if (R.real) {
      const top = 0.84 * L - 0.05, bot = 0.085, hgt = top - bot, mid = (top + bot) / 2;
      part(cyl(0.095, 0.083, hgt), R.trousers, root, { x: a * 0.094, y: mid, rz: a * 0.024 });
      // Pli marqué du pantalon et cassure sur le soulier
      part(box(0.0045, hgt - 0.14, 0.0045), new T.Color(R.trousers).multiplyScalar(0.74).getHex(), root, { x: a * 0.094, y: mid - 0.03, z: 0.09, rz: a * 0.024, outline: false });
      part(cyl(0.086, 0.09, 0.05), R.trousers, root, { x, y: 0.105, z: 0.006, rx: 0.1 });
    } else {
      part(cyl(0.088, 0.096, 0.46), R.trousers, root, { x, y: 0.31 });
      part(capsule(0.1, 0.26), R.trousers, root, { x, y: 0.64, rz: a * 0.03 });
    }
  }
  // Jambes et rangers
  else for (const a of [-1, 1]) {
    const x = a * 0.105;
    part(cyl(0.088, 0.095, 0.2), 0x1e1b18, root, { x, y: 0.12, gloss: true });
    part(sphere(0.1), 0x1e1b18, root, { x, y: 0.065, z: 0.06, s: [0.95, 0.72, 1.45], gloss: true });
    part(box(0.2, 0.035, 0.33), 0x0e0d0c, root, { x, y: 0.018, z: 0.03, outline: false });
    part(cyl(0.104, 0.098, 0.07), R.trousers, root, { x, y: 0.245 });
    part(capsule(0.086, 0.2), R.trousers, root, { x, y: 0.38 });
    part(capsule(0.1, 0.26), R.trousers, root, { x: a * 0.1, y: 0.64, rz: a * 0.03 });
    part(box(0.03, 0.12, 0.09), R.trousers, root, { x: a * 0.19, y: 0.6, z: 0.02 });
  }
  if (!R.real) part(sphere(0.2), R.trousers, root, { y: 0.86, s: [1.1, 0.7, 0.76] });

  // Haut du corps, pivot à la taille pour la respiration
  const upper = new T.Group();
  upper.position.y = 0.84 * L;
  rig.upperY = upper.position.y;
  root.add(upper);
  rig.upper = upper;
  const w = R.real ? 0.86 : R.slim ? 0.92 : 1;
  // Veste réaliste d'un seul tenant : taille cintrée, basques évasées sur les hanches
  const P = R.real
    ? [[0, -0.235], [0.262, -0.235], [0.258, -0.15], [0.232, -0.04], [0.204, 0.08], [0.216, 0.2], [0.238, 0.32], [0.246, 0.44], [0.236, 0.51], [0.17, 0.575], [0.075, 0.6], [0, 0.6]]
    : null;
  const rAt = (y) => {
    for (let i = 1; i < P.length - 2; i++)
      if (y <= P[i + 1][1]) return w * (P[i][0] + (P[i + 1][0] - P[i][0]) * Math.max(0, (y - P[i][1]) / (P[i + 1][1] - P[i][1])));
    return w * P[P.length - 3][0];
  };
  const prof = (R.real ? P : R.dress
    ? [[0, 0], [0.212, 0], [0.198, 0.1], [0.226, 0.3], [0.248, 0.44], [0.238, 0.51], [0.17, 0.575], [0.075, 0.6], [0, 0.6]]
    : [[0, 0], [0.205, 0], [0.215, 0.12], [0.232, 0.3], [0.248, 0.44], [0.238, 0.51], [0.17, 0.575], [0.075, 0.6], [0, 0.6]]
  ).map(([r, y]) => new T.Vector2(r * w, y));
  const chest = part(new T.LatheGeometry(prof, Math.max(6, S)), R.jacket, upper, { s: [1, 1, 0.66] });
  rig.chest = chest;
  const zf = (y) => 0.66 * w * (0.215 + (0.248 - 0.215) * Math.min(1, (y - 0.12) / 0.32)) + 0.004;
  if (R.dress) dressJacket();
  else {
  part(cyl(0.224 * w, 0.226 * w, 0.075), 0x2a2620, upper, { y: 0.06, s: [1, 1, 0.68] });
  part(box(0.075, 0.055, 0.025), 0xc9a646, upper, { y: 0.06, z: 0.155, metal: true, outline: false });
  for (const a of [-1, 1]) {
    part(box(0.115, 0.11, 0.025), R.jacket, upper, { x: a * 0.1, y: 0.33, z: zf(0.33), rx: -0.08 });
    part(box(0.125, 0.04, 0.03), new T.Color(R.jacket).multiplyScalar(0.82).getHex(), upper, { x: a * 0.1, y: 0.395, z: zf(0.4), rx: -0.1 });
    part(box(0.15, 0.028, 0.11), R.jacket, upper, { x: a * 0.19, y: 0.575, rz: a * -0.32 });
  }
  part(box(0.012, 0.42, 0.012), new T.Color(R.jacket).multiplyScalar(0.7).getHex(), upper, { y: 0.32, z: zf(0.3) + 0.004, outline: false });
  part(new T.TorusGeometry(0.085, 0.032, 8, Math.max(8, S)), R.jacket, upper, { y: 0.585, rx: Math.PI / 2, s: [1, 0.8, 1] });
  }

  // Veste de tenue de sortie : basques, revers, chemise et cravate, boutons,
  // poches basses, bande nominative, barrette et écusson.
  function dressJacket() {
    const dark = new T.Color(R.jacket).multiplyScalar(0.8).getHex();
    const gold = 0xd7ad45;
    // Point de la surface de la poitrine et orientation vers l'extérieur.
    const onChest = (x, y, lift = 0.006) => {
      const rr = R.real ? rAt(y) : w * (0.215 + (0.248 - 0.215) * Math.min(1, Math.max(0, (y - 0.12) / 0.32)));
      const c = Math.sqrt(Math.max(0.05, 1 - (x / rr) ** 2));
      return { x, y, z: 0.66 * rr * c + lift, ry: Math.atan((0.66 * x) / (rr * c)) };
    };
    if (!R.real) part(cyl(0.2 * w, 0.236 * w, 0.2), R.jacket, upper, { y: -0.09, s: [1, 1, 0.72] });
    // Pattes d'épaule noires (les galons sont ajoutés avec les insignes)
    for (const a of [-1, 1]) {
      const ep = new T.Group();
      ep.position.set(a * 0.205 * w, 0.572 - (0.205 * w - 0.19) * 0.33, 0);
      ep.rotation.z = a * -0.32;
      upper.add(ep);
      part(box(0.16, 0.026, 0.11), 0x161616, ep);
      part(sphere(0.012, 0.4), gold, ep, { x: -a * 0.062, y: 0.016, metal: true, outline: false });
      if (R.real)
        for (let i = 0; i < 3; i++)
          part(box(0.011, 0.005, 0.104), 0xe3bd52, ep, { x: a * (0.03 + i * 0.019), y: 0.014, metal: true, outline: false });
    }
    for (const a of [-1, 1]) {
      const py = R.real ? -0.07 : -0.035;
      const p = onChest(a * 0.11, R.real ? py : 0.02, R.real ? 0.012 : 0.03);
      part(box(0.12, 0.035, 0.02), R.real ? R.jacket : dark, upper, { ...p, y: py, rx: 0.08 });
      part(sphere(0.011, 0.4), gold, upper, { ...onChest(a * 0.11, R.real ? py : 0, R.real ? 0.026 : 0.045), y: py - 0.01, metal: true, outline: false });
    }
    for (let i = 0; i < 4; i++)
      part(sphere(0.014, 0.45), gold, upper, { ...onChest(0.018, 0.1 + i * 0.1, 0.008), metal: true, outline: false });
    part(box(0.006, 0.4, 0.006), dark, upper, { ...onChest(0.002, 0.2, 0.004), outline: false });

    // L'encolure en V suit la pente du haut de la poitrine.
    const v = new T.Group();
    v.position.set(0, 0.5, R.real ? 0.66 * rAt(0.5) + 0.003 : 0.15);
    v.rotation.x = R.real ? -0.1 : -0.18;
    v.scale.x = w / 0.92;
    part(R.real ? cyl(0.055, 0.066, 0.05) : cyl(0.076, 0.083, 0.04), R.shirt, upper, { y: R.real ? 0.61 : 0.6, outline: false });
    upper.add(v);
    // Cintrage : en largeur sur la poitrine, et vers l'arrière au-dessus (montée vers le cou)
    const KY = R.real ? 2.6 : 0;
    const dz = (x, y) => -1.6 * x * x - KY * Math.max(0, y) ** 2;
    const bend = (g, kx = 1) => {
      const q = g.attributes.position;
      for (let i = 0; i < q.count; i++) q.setZ(i, q.getZ(i) - 1.6 * kx * q.getX(i) ** 2 - KY * Math.max(0, q.getY(i)) ** 2);
      g.computeVertexNormals();
      return g;
    };
    const shirt = new T.Shape([new T.Vector2(-0.075, 0.1), new T.Vector2(0.075, 0.1), new T.Vector2(0, -0.1)]);
    part(bend(new T.ShapeGeometry(shirt, 6), 0), R.shirt, v, { z: 0.004, outline: false });
    part(bend(new T.BoxGeometry(0.03, 0.19, 0.008, 1, 8, 1), 0), 0x121212, v, { y: 0.0, z: 0.01, outline: false });
    part(cyl(0.022, 0.013, 0.035), 0x121212, v, { y: 0.1, z: 0.014 + dz(0, 0.1), s: [1, 1, 0.5], outline: false });
    for (const a of [-1, 1]) {
      part(box(0.035, 0.05, 0.01), R.shirt, v, { x: a * 0.03, y: 0.085, z: 0.024 + dz(0, 0.085), rz: a * 0.6, outline: false });
      // Revers cranté : col, cran, revers jusqu'au premier bouton, cintré sur la poitrine
      const outline = [[0.045, 0.11], [0.0, -0.105], [0.035, -0.11], [0.125, 0.0], [0.108, 0.034], [0.136, 0.058], [0.1, 0.122]];
      const lapel = new T.ExtrudeGeometry(new T.Shape(outline.map(([x, y]) => new T.Vector2(a * x, y))), { depth: 0.01, bevelEnabled: false, curveSegments: 1 });
      const lm = part(bend(lapel), new T.Color(R.jacket).multiplyScalar(0.95).getHex(), v, { z: 0.012, outline: !R.real });
      // Trait d'encre fin sur les arêtes du revers (la coque de contour se déchire sur une pièce plate)
      if (R.real && style.outline) lm.add(new T.LineSegments(new T.EdgesGeometry(lapel, 40), new T.LineBasicMaterial({ color: 0x1b1712 })));
      // Grenades dorées du col
      const gz = 0.03 + dz(0.105, 0.068);
      part(sphere(R.real ? 0.008 : 0.011, 0.4), gold, v, { x: a * 0.105, y: 0.062, z: gz, metal: true, outline: false });
      part(new T.ConeGeometry(R.real ? 0.007 : 0.009, R.real ? 0.016 : 0.022, 6), gold, v, { x: a * 0.105, y: R.real ? 0.074 : 0.08, z: gz, metal: true, outline: false });
    }

    if (!R.real) for (const a of [-1, 1]) {
      part(box(0.095, 0.03, 0.014), new T.Color(R.jacket).multiplyScalar(0.92).getHex(), upper, onChest(a * 0.12, 0.372, 0.008));
      part(sphere(0.009, 0.4), gold, upper, { ...onChest(a * 0.12, 0.366, 0.018), metal: true, outline: false });
    }
    if (R.real) {
      const seam = new T.Color(R.jacket).multiplyScalar(0.72).getHex();
      const onBack = (x, y, lift) => { const q = onChest(x, y, lift); return { x, y, z: -q.z, ry: -q.ry }; };
      for (const a of [-1, 1]) {
        part(box(0.004, 0.24, 0.004), seam, upper, { ...onChest(a * 0.1, 0.15, 0.002), outline: false });
        part(box(0.004, 0.5, 0.004), seam, upper, { ...onBack(a * 0.085, 0.27, 0.002), rz: a * 0.08, outline: false });
      }
      part(box(0.004, 0.56, 0.004), seam, upper, { ...onBack(0, 0.3, 0.003), outline: false });
    }
    const tex = (W, H, draw) => {
      const c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      draw(c.getContext("2d"), W, H);
      const t = new T.CanvasTexture(c);
      t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = 4;
      return t;
    };
    const decal = (map, wd, ht, p) => {
      const m = new T.Mesh(new T.PlaneGeometry(wd, ht), new T.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.1 }));
      m.position.set(p.x, p.y, p.z);
      m.rotation.y = p.ry;
      upper.add(m);
    };
    decal(tex(256, 64, (g, W, H) => {
      g.fillStyle = "#151515";
      g.fillRect(0, 0, W, H);
      g.strokeStyle = "#9a9a9a";
      g.lineWidth = 4;
      g.strokeRect(3, 3, W - 6, H - 6);
      g.fillStyle = "#f0f0f0";
      g.font = "bold 40px sans-serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(R.name, W / 2, H / 2 + 2);
    }), R.real ? 0.1 : 0.09, R.real ? 0.026 : 0.024, onChest(R.real ? -0.105 : -0.125, R.real ? 0.43 : 0.414, 0.012));
    decal(tex(256, 64, (g, W, H) => {
      const bands = [["#1f3f8a", "#1f3f8a"], ["#1f3f8a", "#ffffff", "#c8102e"], ["#2e7d32", "#f2c230", "#2e7d32"], ["#c8102e", "#ffffff"]];
      const bw = W / bands.length;
      bands.forEach((b, i) => b.forEach((c, j) => {
        g.fillStyle = c;
        g.fillRect(i * bw + (j * bw) / b.length, 0, bw / b.length + 1, H);
      }));
      g.fillStyle = "#f2c230";
      g.beginPath();
      for (let k = 0; k < 10; k++) {
        const r = k % 2 ? 9 : 22, t = (k * Math.PI) / 5 - Math.PI / 2;
        g.lineTo(bw / 2 + r * Math.cos(t), H / 2 + r * Math.sin(t));
      }
      g.fill();
      g.strokeStyle = "#111";
      g.lineWidth = 3;
      g.strokeRect(0, 0, W, H);
    }), R.real ? 0.095 : 0.1, R.real ? 0.03 : 0.028, onChest(R.real ? 0.105 : 0.122, R.real ? 0.43 : 0.424, 0.01));
    decal(tex(128, 160, (g, W, H) => {
      g.beginPath();
      g.moveTo(8, 8); g.lineTo(W - 8, 8); g.lineTo(W - 8, 90); g.quadraticCurveTo(W - 10, 140, W / 2, 154); g.quadraticCurveTo(10, 140, 8, 90); g.closePath();
      g.fillStyle = "#6b1f1f"; g.fill();
      g.lineWidth = 8; g.strokeStyle = "#d7ad45"; g.stroke();
      g.save(); g.clip();
      g.fillStyle = "#1f3f8a"; g.fillRect(8, 8, W / 2 - 8, 70);
      g.fillStyle = "#c8102e"; g.fillRect(W / 2, 8, W / 2 - 8, 70);
      g.fillStyle = "#ffffff"; g.beginPath(); g.moveTo(W / 2, 26); g.lineTo(W / 2 + 22, 66); g.lineTo(W / 2 - 22, 66); g.fill();
      g.fillStyle = "#d7ad45"; g.beginPath(); g.moveTo(W / 2, 84); g.lineTo(W / 2 + 14, 112); g.lineTo(W / 2, 140); g.lineTo(W / 2 - 14, 112); g.fill();
      g.restore();
    }), 0.05, 0.062, onChest(R.real ? -0.105 : -0.12, R.real ? 0.345 : 0.305, 0.012));
  }

  // Insignes
  if (R.extra.includes("chevrons")) {
    part(box(0.085, 0.085, 0.012), 0x2a2620, upper, { x: 0, y: 0.47, z: zf(0.47) + 0.006, outline: false });
    for (let i = 0; i < 2; i++)
      for (const a of [-1, 1])
        part(box(0.048, 0.012, 0.01), 0xd9b44a, upper, { x: a * 0.018, y: 0.48 - i * 0.025, z: zf(0.47) + 0.014, rz: a * 0.6, outline: false, metal: true });
  }
  if (R.extra.includes("galons") && !R.real)
    for (const a of [-1, 1])
      for (let i = 0; i < (R.real ? 3 : 5); i++) {
        const gx = (R.real ? 0.205 * w + 0.015 : 0.15) + i * 0.02;
        part(box(0.01, 0.026, 0.112), 0xe3bd52, upper, { x: a * gx, y: 0.586 - (gx - 0.15) * 0.33, rz: a * -0.32, metal: true, outline: false });
      }
  if (R.extra.includes("medals")) {
    [0xc0392b, 0x2e86c1, 0xf1c40f].forEach((c, i) =>
      part(box(0.035, 0.022, 0.012), c, upper, { x: 0.06 + i * 0.037, y: 0.45, z: zf(0.45) + 0.008, outline: false }));
    for (let i = 0; i < 4; i++)
      part(sphere(0.012, 0.4), 0xe3bd52, upper, { y: 0.14 + i * 0.1, z: zf(0.14 + i * 0.1) + 0.008, metal: true, outline: false });
  }

  // Bras
  for (const a of [-1, 1]) {
    const sh = new T.Group();
    sh.position.set(a * 0.255 * w, 0.5, 0);
    upper.add(sh);
    part(sphere(R.real ? 0.066 : R.slim ? 0.08 : 0.09), R.jacket, sh, R.slim ? { s: [1, 0.9, 0.92] } : {});
    const k = R.real ? 1.22 : 1;
    part(capsule(R.real ? 0.05 : R.slim ? 0.066 : 0.074, 0.22 * k), R.jacket, sh, { y: -0.15 * k });
    const el = new T.Group();
    el.position.y = -0.3 * k;
    sh.add(el);
    part(capsule(R.real ? 0.045 : R.slim ? 0.06 : 0.066, 0.18 * k), R.jacket, el, { y: -0.12 * k });
    if (R.real) {
      part(cyl(0.048, 0.05, 0.04), R.jacket, el, { y: -0.235 * k });
      part(cyl(0.04, 0.04, 0.03), R.shirt, el, { y: -0.27 * k, outline: false });
      for (const d of [0, 1])
        part(sphere(0.0065, 0.4), 0xd7ad45, el, { x: a * 0.034, y: -0.25 * k + d * 0.02, z: -0.03, metal: true, outline: false });
      // Main : paume plate tournée vers la cuisse, quatre doigts et le pouce
      const hg = new T.Group();
      hg.position.y = -0.285 * k;
      el.add(hg);
      part(sphere(0.04, 0.7), R.skin, hg, { y: -0.035, s: [0.48, 1.1, 0.95] });
      [0.04, 0.047, 0.044, 0.035].forEach((len, i) =>
        part(capsule(0.0082, len), R.skin, hg, { x: -a * 0.002, y: -0.072 - len / 2, z: 0.024 - i * 0.016, rx: 0.08 - i * 0.04, outline: false }));
      part(capsule(0.0092, 0.03), R.skin, hg, { x: -a * 0.012, y: -0.045, z: 0.036, rx: 0.55, rz: -a * 0.2, outline: false });
    } else {
    part(cyl(R.slim ? 0.064 : 0.07, R.slim ? 0.066 : 0.072, 0.045), new T.Color(R.jacket).multiplyScalar(0.85).getHex(), el, { y: -0.235 });
    const hand = part(sphere(0.062), R.skin, el, { y: -0.3, s: [0.85, 1.1, 0.75] });
    part(sphere(0.026), R.skin, hand, { x: -a * 0.05, y: 0.02, z: 0.03, outline: false });
    }
    sh.rotation.z = a * 0.1;
    el.rotation.x = -0.12;
    rig[a < 0 ? "right" : "left"] = { sh, el };
  }
  if (R.extra.includes("tablet")) {
    const { sh, el } = rig.left;
    sh.rotation.set(-0.2, 0, 0.15);
    el.rotation.set(-1.35, 0, -0.35);
    const tab = new T.Group();
    tab.position.set(-0.03, -0.3, 0.06);
    tab.rotation.set(-0.3, 0.2, 0.25);
    el.add(tab);
    part(box(0.2, 0.012, 0.27), 0x26292e, tab, { gloss: true });
    part(new T.PlaneGeometry(0.17, 0.23), 0x8fe3d8, tab, { y: 0.007, rx: -Math.PI / 2, basic: true });
    rig.leftRest = { sh: sh.rotation.clone(), el: el.rotation.clone() };
  }
  if (R.gesture === "give") {
    // Dossier kraft tenu par le bord ; il pivote vers le joueur quand elle le tend.
    const f = new T.Group();
    f.position.set(0, R.real ? -0.4 : -0.33, 0.02);
    rig.right.el.add(f);
    const inner = new T.Group();
    inner.position.y = -0.15;
    f.add(inner);
    part(box(0.012, 0.34, 0.25), 0xd9a446, inner);
    part(box(0.004, 0.32, 0.235), 0xf4efe2, inner, { x: 0.008, outline: false });
    part(box(0.01, 0.05, 0.06), 0xc8933a, inner, { y: -0.185, z: 0.06, outline: false });
    f.rotation.y = 0.5;
    rig.folder = f;
  }

  // Cou et tête
  part(R.real ? cyl(0.047, 0.054, 0.13) : cyl(0.068, 0.075, 0.12), R.skin, upper, { y: R.real ? 0.64 : 0.63 });
  const head = new T.Group();
  head.position.y = R.real ? 0.655 : 0.66;
  if (R.real) head.scale.setScalar(0.68);
  upper.add(head);
  rig.head = head;
  if (R.stern) {
    // Visage plus long, pommettes hautes, menton étroit
    const face = [[0, -0.03], [0.06, -0.026], [0.11, 0.02], [0.155, 0.09], [0.178, 0.17], [0.184, 0.24], [0.17, 0.32], [0.13, 0.37], [0, 0.395]]
      .map(([r, y]) => new T.Vector2(r, y));
    part(new T.LatheGeometry(face, Math.max(8, S)), R.skin, head, { s: [0.95, 1, 1] });
  } else
  part(sphere(0.2), R.skin, head, { y: 0.19, s: [0.93, 1.1, 0.97] });
  for (const a of [-1, 1]) part(sphere(0.045, 0.5), R.skin, head, { x: a * 0.188, y: 0.19, s: [0.55, 1, 0.6] });
  if (R.stern) {
    const shade = new T.Color(R.skin).multiplyScalar(0.72).getHex();
    part(capsule(0.011, 0.055), R.skin, head, { y: 0.19, z: 0.186, rx: -0.32, outline: false });
    part(sphere(0.019, 0.6), R.skin, head, { y: 0.157, z: 0.197, s: [1.05, 0.9, 1], outline: false });
    for (const a of [-1, 1]) part(sphere(0.011, 0.5), R.skin, head, { x: a * 0.016, y: 0.152, z: 0.189, outline: false });
    part(box(0.03, 0.004, 0.004), shade, head, { y: 0.141, z: 0.192, outline: false });
  } else
  part(sphere(0.034, 0.6), R.skin, head, { y: 0.165, z: 0.19, s: [0.9, 1.15, 1.2] });
  rig.eyes = [];
  for (const a of [-1, 1]) {
    const eye = new T.Group();
    eye.position.set(a * 0.072, 0.212, R.real ? 0.156 : 0.163);
    head.add(eye);
    const ec = new T.Group();
    if (R.stern) ec.scale.setScalar(0.82);
    eye.add(ec);
    part(sphere(0.036, 0.7), R.stern ? 0xeee8dc : 0xf7f3ea, ec, { s: [1, 1, 0.55], outline: false });
    part(sphere(0.022, 0.6), R.eyes, ec, { y: R.stern ? 0.003 : 0, z: 0.014, s: [1, 1, 0.5], outline: false, gloss: true });
    part(sphere(0.011, 0.4), 0x0d0b0a, ec, { y: R.stern ? 0.003 : 0, z: 0.022, s: [1, 1, 0.4], outline: false });
    part(sphere(0.006, 0.3), 0xffffff, ec, { x: 0.008, y: 0.011, z: 0.027, basic: true });
    rig.eyes.push(eye);
    if (R.stern) {
      // Paupières lourdes et sourcils froncés : le regard dur de l'illustration
      const lid = new T.SphereGeometry(0.039, Math.max(6, S), Math.max(4, Math.round(S * 0.5)), 0, Math.PI * 2, 0, Math.PI * 0.5);
      eye.position.y = 0.205;
      part(lid, new T.Color(R.skin).multiplyScalar(0.9).getHex(), ec, { rx: -0.3, s: [1.08, 0.7, 0.64], outline: false });
      part(new T.TorusGeometry(0.034, 0.0036, 4, 14, Math.PI * 0.8), 0x2a1c14, ec, { y: -0.004, z: 0.021, rz: Math.PI * 0.1, s: [1.02, 0.5, 1], outline: false });
      // Pli de la paupière et cerne léger : l'âge et la fatigue des nuits de garde
      part(capsule(0.0028, 0.04), new T.Color(R.skin).multiplyScalar(0.7).getHex(), head, { x: a * 0.072, y: 0.229, z: 0.183, rz: Math.PI / 2 + a * 0.12, outline: false });
      part(capsule(0.0025, 0.032), new T.Color(R.skin).multiplyScalar(0.8).getHex(), head, { x: a * 0.074, y: 0.181, z: 0.18, rz: Math.PI / 2 - a * 0.2, outline: false });
      part(capsule(0.009, 0.056), 0x2a1c14, head, { x: a * 0.074, y: 0.246, z: R.real ? 0.179 : 0.185, rz: Math.PI / 2 + a * (R.real ? 0.16 : 0.3), s: [1, 1, 0.8], outline: false });
      part(box(0.004, 0.03, 0.004), new T.Color(R.skin).multiplyScalar(0.7).getHex(), head, { x: a * 0.011, y: 0.25, z: 0.184, rz: a * 0.2, s: [1, 0.7, 1], outline: false });
    } else
    part(capsule(0.011, 0.055), R.hair, head, { x: a * 0.075, y: 0.268, z: 0.178, rz: Math.PI / 2 + a * 0.12, outline: false });
  }
  if (R.stern) {
    part(capsule(0.0055, 0.046), 0x8a5547, head, { y: 0.112, z: 0.167, rz: Math.PI / 2, s: [1, 1, 0.6], outline: false });
    part(capsule(0.0065, 0.026), 0xa06a5a, head, { y: 0.102, z: 0.163, rz: Math.PI / 2, s: [1, 1, 0.6], outline: false });
    for (const a of [-1, 1])
      part(capsule(0.003, 0.012), 0x7a4a3e, head, { x: a * 0.03, y: 0.107, z: 0.163, rz: a * 0.7, outline: false });
    for (const a of [-1, 1]) {
      part(box(0.004, 0.05, 0.004), new T.Color(R.skin).multiplyScalar(0.78).getHex(), head, { x: a * 0.047, y: 0.135, z: 0.165, rz: a * -0.35, outline: false });
    }
  } else
  part(new T.TorusGeometry(0.032, 0.007, 6, 14, Math.PI), 0x8a3c34, head, { y: 0.112, z: 0.188, rz: Math.PI, rx: 0.15, outline: false });
  if (R.extra.includes("moustache"))
    for (const a of [-1, 1])
      part(capsule(0.014, 0.04), R.hair, head, { x: a * 0.024, y: 0.133, z: 0.193, rz: Math.PI / 2 + a * 0.35, outline: false });
  if (R.extra.includes("glasses")) {
    for (const a of [-1, 1]) part(new T.TorusGeometry(0.044, 0.006, 6, 18), 0x22201d, head, { x: a * 0.072, y: 0.212, z: 0.2, outline: false, gloss: true });
    part(box(0.05, 0.008, 0.008), 0x22201d, head, { y: 0.222, z: 0.205, outline: false });
  }

  // Cheveux
  if (R.dress) wavyBun();
  else {
  part(new T.SphereGeometry(0.207, Math.max(6, S), Math.max(4, Math.round(S * 0.6)), 0, Math.PI * 2, 0, Math.PI * 0.45), R.hair, head, { y: 0.21, rx: -0.45, s: [0.97, 1.06, 0.98] });
  for (const a of [-1, 1]) part(box(0.03, 0.08, 0.06), R.hair, head, { x: a * 0.178, y: 0.24, z: 0.04, outline: false });
  if (R.extra.includes("bun")) {
    part(sphere(0.085), R.hair, head, { y: 0.19, z: -0.2 });
    for (const a of [-1, 1]) {
      part(capsule(0.035, 0.12), R.hair, head, { x: a * 0.172, y: 0.17, z: 0.03, rz: a * 0.12 });
      for (const d of [-1, 1])
        part(box(0.022, 0.006, 0.006), 0x1a120d, head, { x: a * 0.072 + d * 0.02, y: 0.248, z: 0.18, rz: a * d * 0.5, outline: false });
    }
  }
  }

  // Cheveux ondulés tirés en arrière jusqu'au chignon bas, mèche blanche côté droit.
  function wavyBun() {
    const deep = new T.Color(R.hair).multiplyScalar(0.55).getHex();
    const sheen = new T.Color(R.hair).lerp(new T.Color(0x9a7556), 0.4).getHex();
    const white = 0xcdc8bf, grey = 0x9c968d;
    const cap = part(new T.SphereGeometry(0.214, Math.max(10, S), Math.max(6, Math.round(S * 0.6)), 0, Math.PI * 2, 0, Math.PI * 0.5), R.hair, head, { y: 0.21, rx: -0.6, s: [1.03, 1.26, 1.06] });
    cap.updateMatrix();
    // Point de la calotte : x latéral dans [-1, 1], t de la lisière (0) à la nuque (π).
    const wave = (x, t) => x + 0.06 * Math.sin(2.6 * t + x * 4) * Math.min(1, t * 2);
    const onCap = (x, t, lift = 0) => {
      const c = Math.sqrt(Math.max(0, 1 - x * x));
      return new T.Vector3(x, c * Math.sin(t), c * Math.cos(t)).multiplyScalar(0.214 + lift).applyMatrix4(cap.matrix);
    };
    const tube = (pts, r, color, outline = false, closed = false) =>
      part(new T.TubeGeometry(new T.CatmullRomCurve3(pts, closed), Math.max(12, pts.length * 5), r, Math.max(4, Math.round(S / 3)), closed), color, head, { outline });
    // Boucle libre : une hélice qui pend
    const curl = (b, len, r, turns, color) => {
      const pts = [];
      for (let k = 0; k <= 28; k++) {
        const u = k / 28, g = u * turns * Math.PI * 2;
        pts.push(new T.Vector3(b[0] + r * Math.cos(g) * (1 - u * 0.3), b[1] - u * len, b[2] + r * Math.sin(g)));
      }
      tube(pts, 0.0055, color);
    };
    const line = (x, t0, t1, lift) => {
      const pts = [];
      for (let t = t0; t <= t1 + 1e-6; t += (t1 - t0) / 10) pts.push(onCap(wave(x, t), t, lift));
      return pts;
    };
        // Sillons des ondulations, et reflets sur le dessus
    // Boucles en relief sur toute la chevelure, blanches dans la mèche de la tempe droite
    if (R.real) {
      let seed = 7;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      const bump = (x, t, r, color) => {
        const p0 = onCap(x, t, 0), n = onCap(x, t, 0.05).sub(p0).normalize();
        const m = part(sphere(r, 0.6), color, head);
        m.position.copy(p0).addScaledVector(n, -r * 0.25);
        m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), n);
        m.scale.set(1.15, 0.62, 1);
      };
      for (const [t, n, r] of [[0.12, 9, 0.042], [0.45, 9, 0.048], [0.85, 8, 0.05], [1.3, 7, 0.05], [1.8, 7, 0.048], [2.3, 6, 0.045]])
        for (let i = 0; i < n; i++) {
          const x = -0.9 + (1.8 * (i + 0.5)) / n + (rnd() - 0.5) * 0.08;
          const tt = t + (rnd() - 0.5) * 0.12;
          const inWhite = x < -0.58 + 0.1 * tt && tt < 1.4;
          bump(x, tt, r * (0.85 + rnd() * 0.3), inWhite ? (rnd() < 0.3 ? grey : white) : R.hair);
        }
    }
    else for (const [x, r] of [[-0.3, 0.03], [0.1, 0.034], [0.48, 0.032], [0.84, 0.028]]) {
      const pts = [];
      for (let k = 0; k <= 12; k++) {
        const t = 0.02 + (2.33 * k) / 12;
        pts.push(onCap(wave(x, t), t, -r * 0.55 - r * 0.9 * Math.max(0, 1 - t / 0.7)));
      }
      tube(pts, r, R.hair, true);
    }
    if (!R.real) for (const [x, t0, t1] of [[-0.1, 0.15, 2.6], [0.29, 0.1, 2.6], [0.66, 0.15, 2.5], [-0.46, 0.5, 2.6]]) tube(line(x, t0, t1, 0.001), 0.0032, deep);
    if (!R.real) for (const x of [-0.28, 0.12, 0.5]) tube(line(x, 0.35, 1.3, 0.012), 0.003, sheen);
    // Mèche blanche : un ruban posé sur la calotte, qui s'affine vers la nuque
    {
      const cols = 5, rows = 18, pos = [], idx = [];
      for (let i = 0; i <= rows; i++) {
        const t = 0.01 + (2.0 * i) / rows, half = 0.13 * (1 - 0.75 * (i / rows)) * (1 + 0.2 * Math.sin(5 * t));
        for (let j = 0; j < cols; j++) {
          const x = -0.7 + 0.12 * (i / rows) + half * (j / (cols - 1) * 2 - 1);
          pos.push(...onCap(wave(x, t), t, 0.0035 + 0.003 * Math.sin((Math.PI * j) / (cols - 1))).toArray());
        }
      }
      for (let i = 0; i < rows; i++)
        for (let j = 0; j < cols - 1; j++) {
          const k = i * cols + j;
          idx.push(k, k + 1, k + cols, k + 1, k + cols + 1, k + cols);
        }
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      const m = part(g, white, head, { outline: false });
      m.material = m.material.clone();
      m.material.side = T.DoubleSide;
      for (const dx of [-0.05, 0.04]) tube(line(-0.68 + dx, 0.12, 1.6, 0.008), 0.0022, grey);
    }
    // Côtés tirés au-dessus des oreilles vers le chignon
    for (const a of [-1, 1]) {
      tube([new T.Vector3(a * 0.19, 0.25, 0.09), new T.Vector3(a * 0.2, 0.195, 0.0), new T.Vector3(a * 0.175, 0.14, -0.1), new T.Vector3(a * 0.09, 0.09, -0.18)], 0.022, R.hair, true);
      tube([new T.Vector3(a * 0.195, 0.23, 0.06), new T.Vector3(a * 0.205, 0.17, -0.03), new T.Vector3(a * 0.165, 0.115, -0.12), new T.Vector3(a * 0.07, 0.07, -0.19)], 0.018, R.hair, true);
      tube([new T.Vector3(a * 0.214, 0.2, 0.02), new T.Vector3(a * 0.196, 0.15, -0.08), new T.Vector3(a * 0.12, 0.1, -0.17)], 0.003, deep);
      // Vagues souples au-dessus de l'oreille
      for (const [y, z, r, i] of [[0.255, 0.07, 0.042, 0], [0.2, -0.03, 0.048, 1], [0.15, -0.12, 0.044, 2]])
        part(sphere(r, 0.7), a < 0 && i < 2 ? (i ? grey : white) : R.hair, head, { x: a * (0.2 - (0.255 - y) * 0.15), y, z, s: [0.66, 0.88, 1.25], ry: a * 0.25 });
      // Petite mèche échappée près de la tempe
      curl([a * 0.186, 0.25, 0.1], 0.15, 0.013, 2.2, a < 0 ? white : R.hair);
      curl([a * 0.2, 0.2, 0.04], 0.12, 0.012, 1.8, R.hair);
    }
    part(sphere(0.18), R.hair, head, { y: 0.2, z: -0.065, s: [0.96, 1.05, 1] });
    // Chignon enroulé sur la nuque
    const bun = new T.Group();
    bun.position.set(0, 0.1, -0.2);
    bun.rotation.x = 0.25;
    bun.scale.setScalar(1.3);
    head.add(bun);
    part(sphere(0.06), R.hair, bun, { z: -0.01, s: [1.15, 0.95, 0.8] });
    part(new T.TorusGeometry(0.062, 0.036, Math.max(6, Math.round(S / 2)), Math.max(10, S)), R.hair, bun, { s: [1.15, 0.95, 1] });
    part(new T.TorusGeometry(0.062, 0.004, 4, Math.max(10, S)), deep, bun, { z: -0.036, s: [1.15, 0.95, 1], outline: false });
    part(new T.TorusGeometry(0.03, 0.004, 4, Math.max(10, S)), deep, bun, { z: -0.05, s: [1.15, 0.95, 1], outline: false });
    for (let i = 0; i < 7; i++) {
      const g = (i / 7) * Math.PI * 2 + 0.3;
      part(sphere(0.026, 0.6), R.hair, bun, { x: Math.cos(g) * 0.088, y: Math.sin(g) * 0.072, z: -0.01, s: [1, 1, 0.8] });
    }
    curl([0.07, 0.055, -0.235], 0.1, 0.011, 1.6, R.hair);
    curl([-0.05, 0.05, -0.23], 0.08, 0.01, 1.4, R.hair);
  }

  // Couvre-chefs
  if (R.hat === "beret") {
    part(sphere(0.225), R.hatColor, head, { x: 0.035, y: 0.37, z: -0.01, rz: -0.26, rx: -0.06, s: [1.06, 0.3, 1.02] });
    part(new T.TorusGeometry(0.19, 0.018, 8, Math.max(10, S)), 0x2a1d17, head, { y: 0.335, rx: Math.PI / 2, s: [1, 1.05, 1] });
    part(cyl(0.032, 0.032, 0.012), 0xd9b44a, head, { x: -0.11, y: 0.38, z: 0.155, rx: Math.PI / 2 - 0.25, ry: -0.5, metal: true });
  } else if (R.hat === "kepi") {
    part(cyl(0.185, 0.2, 0.17), R.hatColor, head, { y: 0.41, rx: -0.08 });
    part(cyl(0.2, 0.2, 0.05), 0x1a1a1a, head, { y: 0.35, rx: -0.08 });
    for (let i = 0; i < 3; i++)
      part(new T.TorusGeometry(0.192 + i * 0.002, 0.005, 6, Math.max(10, S)), 0xe3bd52, head, { y: 0.39 + i * 0.03, z: -0.004 * i, rx: Math.PI / 2 - 0.08, metal: true, outline: false });
    part(sphere(0.17, 0.8), 0x111111, head, { y: 0.335, z: 0.17, rx: 0.25, s: [1, 0.12, 0.65], gloss: true });
  } else if (R.hat === "cap") {
    part(new T.SphereGeometry(0.215, Math.max(6, S), Math.max(4, Math.round(S * 0.5)), 0, Math.PI * 2, 0, Math.PI * 0.5), R.hatColor, head, { y: 0.27, s: [1, 0.75, 1.02] });
    part(cyl(0.15, 0.15, 0.015), R.hatColor, head, { y: 0.29, z: 0.2, rx: 0.12, s: [1, 1, 0.75] });
    part(cyl(0.02, 0.02, 0.02), 0xd9b44a, head, { y: 0.43, metal: true, outline: false });
  }

  rig.rest = { right: { sh: rig.right.sh.rotation.clone(), el: rig.right.el.rotation.clone() } };
  rig.gesture = R.gesture || "salute";
  rig.lookAmp = R.stern ? 0.12 : 0.35;
  return { root, rig };
}

// ---------- Personnage actuel (moteur du jeu) ----------
function legacy(role) {
  const root = new T.Group();
  const geos = new Map(), mats = new Map();
  const clock = [];
  const put = (parent, o, x, y, z) => (parent.add(o), o.position.set(x, y, z), o);
  const mesh = (g, col, x, y, z, parent) => {
    if (!mats.has(col)) mats.set(col, new T.MeshStandardMaterial({ color: col, flatShading: true, roughness: 0.83 }));
    const o = put(parent, new T.Mesh(g, mats.get(col)), x, y, z);
    o.castShadow = true;
    return o;
  };
  const geo = (type, ...args) => {
    const k = type.name + args.join(":");
    if (!geos.has(k)) geos.set(k, new type(...args));
    return geos.get(k);
  };
  const tools = {
    clock,
    group: (x, y, z, parent = root) => put(parent, new T.Group(), x, y, z),
    box: (x, y, z, w, h, d, c, p) => mesh(geo(T.BoxGeometry, w, h, d), c, x, y, z, p),
    cyl: (x, y, z, a, b, h, c, p, n = 10) => mesh(geo(T.CylinderGeometry, a, b, h, n), c, x, y, z, p),
    ink: 0x1c2430, white: 0xf2efe6, gold: 0xd9b44a,
    shade: () => {},
  };
  const { person } = characters(tools, { portrait: false, approved: false }, true);
  const o = ROLES[role].old;
  person(0, 0, o.hat, o.skin, o.leader);
  return { root, rig: null };
}

// ---------- Mise en place ----------
const slots = STYLES.map((st, i) => {
  const g = new T.Group();
  g.position.x = (i - 1.5) * 8;
  scene.add(g);
  const disc = new T.Mesh(new T.CylinderGeometry(0.62, 0.66, 0.05, 48), new T.MeshStandardMaterial({ color: 0xbdb29a, roughness: 0.95 }));
  disc.position.y = 0.025;
  disc.receiveShadow = true;
  g.add(disc);
  const holder = new T.Group();
  holder.position.y = 0.05;
  g.add(holder);
  return { st, g, holder, char: null, salute: 0, saluteAt: -10, spin: 0, phase: i * 1.7, cam: new T.PerspectiveCamera(26, 1, 0.1, 80), cell: null };
});

const labels = document.getElementById("labels");
for (const s of slots) {
  const el = document.createElement("div");
  el.className = "label";
  el.innerHTML = `<b>${s.st.name}</b><span>${s.st.sub}</span>`;
  labels.append(el);
  s.label = el;
}

let current = "sergent";
function build(role) {
  current = role;
  for (const s of slots) {
    if (s.char) s.holder.remove(s.char.root);
    s.char = s.st.id === "actuel" ? legacy(role) : soldier(s.st, ROLES[role]);
    s.holder.add(s.char.root);
    const size = new T.Box3().setFromObject(s.char.root).getSize(new T.Vector3());
    s.char.root.scale.setScalar(1.9 / size.y);
    s.holder.updateMatrixWorld(true);
    const hd = s.char.rig && s.char.rig.head;
    s.headY = hd ? hd.getWorldPosition(new T.Vector3()).y : 1.62;
    // Taille de la tête rapportée à celle d'un personnage stylisé (≈ 0.97)
    s.headZoom = hd ? Math.min(1, hd.getWorldScale(new T.Vector3()).y / 0.97) : 1;
  }
}
build(current);

// ---------- Interactions ----------
document.querySelectorAll("[data-role]").forEach((b) =>
  b.addEventListener("click", () => {
    document.querySelectorAll("[data-role]").forEach((x) => x.setAttribute("aria-pressed", x === b));
    build(b.dataset.role);
    resize();
  }));
let autoSpin = false, closeUp = false;
const closeBtn = document.getElementById("close");
closeBtn.addEventListener("click", () => {
  closeUp = !closeUp;
  closeBtn.setAttribute("aria-pressed", closeUp);
  resize();
});
const spinBtn = document.getElementById("spin");
spinBtn.addEventListener("click", () => {
  autoSpin = !autoSpin;
  spinBtn.setAttribute("aria-pressed", autoSpin);
});
let now = 0;
document.getElementById("salute").addEventListener("click", () => slots.forEach((s, i) => (s.saluteAt = now + i * 0.15)));

const ray = new T.Raycaster();
let drag = null;
renderer.domElement.addEventListener("pointerdown", (e) => {
  drag = { x: e.clientX, moved: 0 };
  renderer.domElement.setPointerCapture(e.pointerId);
});
renderer.domElement.addEventListener("pointermove", (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x;
  drag.x = e.clientX;
  drag.moved += Math.abs(dx);
  for (const s of slots) s.spin += dx * 0.012;
});
renderer.domElement.addEventListener("pointerup", (e) => {
  if (drag && drag.moved < 4) {
    const s = slots.find(({ cell: c }) => e.clientX >= c.x && e.clientX < c.x + c.w && e.clientY >= c.y && e.clientY < c.y + c.h);
    if (s) {
      const c = s.cell;
      ray.setFromCamera(new T.Vector2(((e.clientX - c.x) / c.w) * 2 - 1, -((e.clientY - c.y) / c.h) * 2 + 1), s.cam);
      if (ray.intersectObject(s.holder, true).length) s.saluteAt = now;
    }
  }
  drag = null;
});

// Une case et une caméra par style : 4 × 1 en paysage, 2 × 2 en portrait.
// ?solo=anime|toon|lowpoly|actuel : un seul style, sur toute la fenêtre.
const TOP = 70, BOTTOM = 30, LABEL = 48;
const SOLO = new URLSearchParams(location.search).get("solo");
function resize() {
  renderer.setSize(innerWidth, innerHeight);
  const solo = slots.find((s) => s.st.id === SOLO);
  const cols = solo ? 1 : innerWidth / innerHeight < 1.1 ? 2 : 4, rows = solo ? 1 : 4 / cols;
  const w = innerWidth / cols, h = (innerHeight - TOP - BOTTOM) / rows - LABEL;
  let dist = 0;
  slots.forEach((s, i) => {
    const k = solo ? (s === solo ? 0 : -1) : i;
    s.cell = k < 0 ? { x: 0, y: 0, w: 0, h: 0 } : { x: (k % cols) * w, y: TOP + Math.floor(k / cols) * (h + LABEL), w, h };
    s.label.hidden = k < 0;
    if (k < 0) return;
    const z = 0.45 + 0.55 * (s.headZoom || 1);
    const V = closeUp ? Math.max(1.0, 0.75 * (h / w)) * z : Math.max(2.6, 1.75 * (h / w));
    const cy = closeUp ? (s.headY || 1.46) + 0.06 * z : 1.08;
    dist = V / 2 / Math.tan((13 * Math.PI) / 180);
    s.cam.aspect = w / h;
    s.cam.position.set(s.g.position.x, cy + 0.1 + dist * 0.03, dist);
    s.cam.lookAt(s.g.position.x, cy, 0);
    s.cam.updateProjectionMatrix();
  });
  scene.fog.near = dist + 4;
  scene.fog.far = dist + 20;
}
addEventListener("resize", resize);
resize();

// ---------- Animation ----------
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const DOWN = new T.Vector3(0, -1, 0);
const armDir = new T.Vector3(-0.45, 0.55, 0.7).normalize();
const Q_SH = new T.Quaternion().setFromUnitVectors(DOWN, armDir);
const foreDir = new T.Vector3(0.27, 0.22, -0.07).normalize().applyQuaternion(Q_SH.clone().invert());
const Q_EL = new T.Quaternion().setFromUnitVectors(DOWN, foreDir);
const GIVE_SH = new T.Quaternion().setFromUnitVectors(DOWN, new T.Vector3(-0.08, -0.5, 0.86).normalize());
const GIVE_EL = new T.Quaternion().setFromUnitVectors(DOWN, new T.Vector3(0.12, -0.12, 0.98).normalize().applyQuaternion(GIVE_SH.clone().invert()));
const POSES = { salute: [Q_SH, Q_EL], give: [GIVE_SH, GIVE_EL] };
const qa = new T.Quaternion(), qb = new T.Quaternion();
const t0 = performance.now();
renderer.setAnimationLoop(() => {
  now = (performance.now() - t0) / 1000;
  for (const s of slots) {
    if (autoSpin) s.spin += 0.006;
    s.holder.rotation.y = s.spin;
    const rig = s.char.rig;
    if (!rig) continue;
    const t = now + s.phase;
    const br = Math.sin(t * 1.7);
    rig.upper.position.y = rig.upperY + br * 0.004;
    rig.chest.scale.set(1 + br * 0.008, 1 + br * 0.004, 0.66 * (1 + br * 0.012));
    rig.upper.rotation.z = Math.sin(t * 0.5) * 0.015;
    const look = Math.sin(t * 0.33) * 0.9;
    rig.head.rotation.y = Math.sign(look) * ease(Math.abs(look)) * rig.lookAmp;
    rig.head.rotation.x = Math.sin(t * 0.21) * 0.06;
    const blink = (t % 3.7) < 0.13 ? 0.12 : 1;
    for (const e of rig.eyes) e.scale.y = blink;
    const hold = rig.gesture === "give" ? 3 : 1.8;
    const k = s.saluteAt > 0 ? ease(Math.min((now - s.saluteAt) / 0.6, 1) - Math.max(0, (now - s.saluteAt - hold) / 0.6)) : 0;
    const R = rig.right, rest = rig.rest.right;
    qa.setFromEuler(new T.Euler(rest.sh.x + br * 0.02, rest.sh.y, rest.sh.z));
    const [qs, qe] = POSES[rig.gesture];
    R.sh.quaternion.slerpQuaternions(qa, qs, k);
    qb.setFromEuler(rest.el);
    R.el.quaternion.slerpQuaternions(qb, qe, k);
    if (rig.folder) rig.folder.rotation.y = 0.5 + k * 0.8;
    if (!rig.leftRest) rig.left.sh.rotation.x = -br * 0.02;
    rig.head.rotation.y *= 1 - k;
  }
  renderer.setScissorTest(false);
  renderer.setClearColor(0xe9e4d8);
  renderer.clear();
  renderer.setScissorTest(true);
  for (const s of slots) {
    if (!s.cell.w) continue;
    const c = s.cell, y = innerHeight - c.y - c.h;
    renderer.setViewport(c.x, y, c.w, c.h);
    renderer.setScissor(c.x, y, c.w, c.h);
    renderer.render(scene, s.cam);
    s.label.style.left = c.x + c.w / 2 + "px";
    s.label.style.top = c.y + c.h + 4 + "px";
  }
});
