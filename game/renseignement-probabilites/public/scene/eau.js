// Le torrent : il descend des collines, passe sous le pont et finit dans un étang.
// Un lit de pierre, une eau sombre et, par-dessus, des filets d’écume qui défilent.
import * as T from "../kit/three.module.min.js";

const TRACE = [[15.5, -36], [12.4, -28.5], [13.6, -22], [10.8, -17], [11.6, -12.6], [9.7, -9], [10.1, -5.8], [8.3, -3.1], [7.6, -0.8], [7.9, 0.7], [7.1, 2.3]];
const ETANG = { x: 6.95, z: 2.75, l: 1.55, p: 1.05 };
const N = 150;

// Tracé seul : le reste de la vallée s’en sert pour laisser le passage libre.
export function torrent() {
  const c = new T.CatmullRomCurve3(TRACE.map(([x, z]) => new T.Vector3(x, 0, z)));
  return { cours: c.getSpacedPoints(N), etang: ETANG };
}

export function eau({ scene, clock, reduce, liberer, semer, tache, hauteur, pont }, { cours, etang }) {
  let graine = 41;
  const alea = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);
  const maille = (points, faces, matiere, extra = {}) => {
    const f = new T.BufferGeometry();
    f.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    for (const [nom, [t, liste]] of Object.entries(extra)) f.setAttribute(nom, new T.Float32BufferAttribute(liste, t));
    f.setIndex(faces);
    f.computeVertexNormals();
    liberer(f);
    liberer(matiere);
    const m = new T.Mesh(f, matiere);
    scene.add(m);
    return m;
  };
  const pas = cours[0].distanceTo(cours[1]);
  // Normale et demi-largeur : le lit se resserre et s’élargit, plus régulier sous le pont.
  const bords = cours.map((p, k) => {
    const a = cours[Math.max(0, k - 1)], b = cours[Math.min(N, k + 1)], n = Math.hypot(b.x - a.x, b.z - a.z);
    const calme = Math.min(1, Math.hypot(p.x - pont[0], p.z - pont[1]) / 2.5);
    return { p, nx: -(b.z - a.z) / n, nz: (b.x - a.x) / n, r: 0.62 + calme * (0.13 * Math.sin(k * 0.31) + 0.08 * Math.sin(k * 0.83 + 1)) };
  });
  // L’eau suit le terrain, un peu au-dessus de lui, sans jamais remonter vers l’aval.
  let y = Infinity;
  const niveau = bords.map(({ p, nx, nz, r }) => (y = Math.min(y, 0.035 + Math.max(...[-1, 0, 1].map((e) => hauteur(p.x + nx * r * e, p.z + nz * r * e))))));
  // Là où le terrain dépasse encore, l’eau repasse au-dessus.
  bords.forEach(({ p }, k) => (niveau[k] = Math.max(niveau[k], hauteur(p.x, p.z) + 0.03)));

  const couleur = new T.Color(), pierre = [0x4a5568, 0x3c4759, 0x566072, 0x44505f], herbe = 0x1d4038;
  const FOND = 0x0f3f72, CLAIR = 0x2a78a8;
  // Berges : trois points par côté, du pré à la crête de pierre puis au fil de l’eau.
  const berge = (contour, ferme) => {
    const pts = [], teintes = [], faces = [], n = contour.length;
    contour.forEach(([x, z, dx, dz, h], k) => {
      const e = 0.2 + 0.2 * alea(), c = 0.05 + 0.09 * alea();
      for (const [d, v, t] of [[e + 0.24, hauteur(x + dx * (e + 0.24), z + dz * (e + 0.24)) - 0.05, herbe], [e * 0.55, h + c, pierre[(k * 7) % 4]], [-0.05, h - 0.03, 0x1c2c40]]) {
        pts.push(x + dx * d, v, z + dz * d);
        couleur.set(t);
        teintes.push(couleur.r, couleur.g, couleur.b);
      }
      if (k === n - 1 && !ferme) return;
      const a = 3 * k, b = 3 * ((k + 1) % n);
      for (const j of [0, 1]) faces.push(a + j, b + j, a + j + 1, a + j + 1, b + j, b + j + 1);
    });
    maille(pts, faces, new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1, side: T.DoubleSide }), { color: [3, teintes] });
  };
  // Les berges du torrent s’arrêtent à l’étang, qui a les siennes sauf à l’embouchure.
  const dehors = ({ p }) => ((p.x - etang.x) / etang.l) ** 2 + ((p.z - etang.z) / etang.p) ** 2 > 1.05;
  for (const s of [-1, 1]) berge(bords.map((b, k) => [b.p.x + b.nx * b.r * s, b.p.z + b.nz * b.r * s, b.nx * s, b.nz * s, niveau[k]]).filter((_, k) => dehors(bords[k])), false);
  const bas = niveau[N], M = 34;
  const rive = Array.from({ length: M }, (_, k) => {
    const a = (2 * Math.PI * k) / M, r = 1 + 0.07 * Math.sin(3 * a + 1) + 0.05 * Math.sin(5 * a);
    return [etang.x + etang.l * r * Math.cos(a), etang.z + etang.p * r * Math.sin(a), Math.cos(a), Math.sin(a), bas];
  });
  const embouchure = (q) => cours.some((p) => Math.hypot(p.x - q[0], p.z - q[1]) < 0.72);
  const debut = rive.findIndex((q, k) => embouchure(rive[(k + M - 1) % M]) && !embouchure(q));
  berge(Array.from({ length: M }, (_, k) => rive[(k + Math.max(0, debut)) % M]).filter((q) => !embouchure(q)), false);

  // L’eau : sombre au milieu, plus claire près des rives.
  const matiereEau = () => new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.35, emissive: 0x06223f, side: T.DoubleSide });
  const T5 = [-1, -0.55, 0, 0.55, 1];
  const pts = [], teintes = [], uv = [], voile = [], faces = [];
  bords.forEach(({ p, nx, nz, r }, k) => {
    T5.forEach((e, j) => {
      const creux = Math.abs(e) === 1 ? 0 : 0.012 * Math.sin(k * 1.7 + j * 2.1);
      pts.push(p.x + nx * r * e, niveau[k] + creux, p.z + nz * r * e);
      couleur.set(FOND).lerp(new T.Color(CLAIR), Math.min(1, 0.12 + 0.5 * e * e + 0.18 * alea()));
      teintes.push(couleur.r, couleur.g, couleur.b);
      uv.push((e + 1) / 2, (k * pas) / 3.2);
      // L’écume s’éteint en entrant dans l’étang.
      voile.push(1, 1, 1, Math.min(1, Math.max(0, (N - 1 - k) / 7)));
      if (k && j) {
        const d = 5 * k + j;
        faces.push(d - 6, d - 1, d - 5, d - 5, d - 1, d);
      }
    });
  });
  maille(pts, faces, matiereEau(), { color: [3, teintes] });
  const eq = [etang.x, bas + 0.004, etang.z], tq = [], fq = [];
  couleur.set(FOND);
  tq.push(couleur.r, couleur.g, couleur.b);
  for (const [t, m] of [[0.6, 0.15], [1, 0.6]]) for (const [x, z] of rive) {
    eq.push(etang.x + (x - etang.x) * t, bas + 0.004, etang.z + (z - etang.z) * t);
    couleur.set(FOND).lerp(new T.Color(CLAIR), m + 0.15 * alea());
    tq.push(couleur.r, couleur.g, couleur.b);
  }
  for (let k = 0; k < M; k++) {
    const a = 1 + k, b = 1 + ((k + 1) % M);
    fq.push(0, b, a, a, b, a + M, a + M, b, b + M);
  }
  maille(eq, fq, matiereEau(), { color: [3, tq] });

  // Filets d’écume, dessinés une fois puis entraînés par le courant.
  const W = 128, H = 512, toile = document.createElement("canvas");
  toile.width = W;
  toile.height = H;
  const c = toile.getContext("2d");
  const filet = (x, y, l, h, teinte) => {
    c.fillStyle = teinte;
    for (const d of [-H, 0, H]) {
      c.beginPath();
      c.moveTo(x, y + d);
      c.lineTo(x + l, y + d + h * 0.35);
      c.lineTo(x + l * 0.35, y + d + h);
      c.lineTo(x - l * 0.5, y + d + h * 0.5);
      c.fill();
    }
  };
  for (let k = 0; k < 46; k++) filet(14 + 100 * alea(), H * alea(), 3 + 5 * alea(), 26 + 60 * alea(), `rgba(96,176,216,${0.25 + 0.3 * alea()})`);
  for (let k = 0; k < 26; k++) filet(12 + 104 * alea(), H * alea(), 2 + 4 * alea(), 14 + 34 * alea(), `rgba(226,242,250,${0.5 + 0.4 * alea()})`);
  for (let k = 0; k < 44; k++) filet(k % 2 ? 4 + 7 * alea() : 117 + 7 * alea(), H * alea(), 3 + 4 * alea(), 12 + 22 * alea(), `rgba(226,242,250,${0.45 + 0.4 * alea()})`);
  const ecume = new T.CanvasTexture(toile);
  ecume.colorSpace = T.SRGBColorSpace;
  ecume.wrapT = T.RepeatWrapping;
  ecume.anisotropy = 4;
  liberer(ecume);
  const filets = maille(pts.map((v, k) => (k % 3 === 1 ? v + 0.016 : v)), faces, new T.MeshBasicMaterial({ map: ecume, vertexColors: true, transparent: true, depthWrite: false, opacity: 0.8, side: T.DoubleSide }), { color: [4, voile], uv: [2, uv] });
  filets.renderOrder = 1;
  if (!reduce) clock.push((t) => (ecume.offset.y = -((t * 0.22) % 1)));

  // Rochers sur les berges et dans le lit, hors du passage sous le pont.
  const pierres = [[], []];
  const poser = (x, z, y, taille) => pierres[pierres[0].length > pierres[1].length ? 1 : 0].push({ x, y, z, taille, tour: alea() * 6, etire: 0.7 + 0.4 * alea(), teinte: 0.8 + alea() * 0.35 });
  bords.forEach((b, k) => {
    if (k % 3 || Math.hypot(b.p.x - pont[0], b.p.z - pont[1]) < 1.75 || !dehors(b)) return;
    const s = alea() < 0.5 ? -1 : 1, dans = alea() < 0.3, d = dans ? b.r * 0.55 * alea() : b.r + 0.16 + 0.24 * alea(), taille = dans ? 0.2 + 0.1 * alea() : 0.24 + 0.28 * alea();
    const x = b.p.x + b.nx * d * s, z = b.p.z + b.nz * d * s;
    poser(x, z, niveau[k] - 0.02, taille);
    if (dans) tache(scene, x, niveau[k] + 0.025, z, taille * 3.4, taille * 3.4, 0xbfe4f5, 0.45);
  });
  rive.forEach((q, k) => k % 4 === 1 && !embouchure(q) && poser(q[0] + q[2] * 0.12, q[1] + q[3] * 0.12, bas - 0.02, 0.14 + 0.16 * alea()));
  pierres.forEach((l, k) => semer(k ? "rocher-b" : "rocher-a", l));
}
