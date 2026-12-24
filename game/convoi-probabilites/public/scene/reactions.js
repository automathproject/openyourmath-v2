// Ce que devient chaque lieu quand sa mission est finie. Une réaction montre une idée du
// cours avec les données du bilan : rien n’est tiré ici, et rien n’existe avant le bilan.
// preparer(bilan) pose les données ; avancer(u) dessine l’instant u, de 0 à 1.
import * as T from "../kit/three.module.min.js";
import { CENTRE, KM_ROUTE, KM_ZONE, plaques } from "./reperes.js";

const OR = 0xffca61, BLEU = 0x6fb7ff, VERT = 0x7fd6a4, ROUGE = 0xff6a4d, CLAIR = 0xe9eefb, SOMBRE = 0x30415f;
const borne = (u) => Math.min(1, Math.max(0, u));
const doux = (u) => { u = borne(u); return u * u * (3 - 2 * u); };
// Part d’un mouvement qui va de a à b dans la réaction.
const entre = (u, a, b) => borne((u - a) / (b - a));
const SOL = 0.09;

function outils(g, p) {
  const groupe = g.group(0, 0, 0, p), plaque = plaques(g), m = new T.Matrix4(), q = new T.Quaternion(), t = new T.Color();
  const v = new T.Vector3(), e = new T.Vector3(), HAUT = new T.Vector3(0, 1, 0);
  // Beaucoup de pièces semblables, dessinées en une fois.
  function lot(n, forme) {
    const matiere = new T.MeshBasicMaterial({ vertexColors: true });
    // Une clarté par face, pour que les pièces voisines se détachent.
    const clarte = [], nor = forme.attributes.normal;
    for (let i = 0; i < nor.count; i++) {
      const c = 0.72 + 0.28 * nor.getY(i) + 0.1 * nor.getZ(i) - 0.16 * Math.abs(nor.getX(i));
      clarte.push(c, c, c);
    }
    forme.setAttribute("color", new T.Float32BufferAttribute(clarte, 3));
    g.liberer(forme);
    g.liberer(matiere);
    const o = new T.InstancedMesh(forme, matiere, n);
    g.liberer(o);
    o.frustumCulled = false;
    groupe.add(o);
    const poser = (i, x, y, z, l, h, d) => {
      o.setMatrixAt(i, m.compose(v.set(x, y, z), q.identity(), e.set(l, h, d)));
      o.instanceMatrix.needsUpdate = true;
    };
    for (let i = 0; i < n; i++) {
      poser(i, 0, -5, 0, 0, 0, 0);
      o.setColorAt(i, t.set(BLEU));
    }
    return {
      poser,
      // Dessinées après le fond d’un graphique, les pièces restent seules visibles.
      detacher(oui) {
        matiere.transparent = oui;
        o.renderOrder = oui ? 7 : 0;
      },
      cacher: (i) => poser(i, 0, -5, 0, 0, 0, 0),
      teindre(i, c) {
        o.setColorAt(i, t.set(c));
        o.instanceColor.needsUpdate = true;
      },
      // Barre tendue de a vers b.
      tendre(i, a, b, r) {
        const d = b.clone().sub(a), l = d.length();
        o.setMatrixAt(i, m.compose(v.copy(a).addScaledVector(d, 0.5), q.setFromUnitVectors(HAUT, d.divideScalar(l || 1)), e.set(r, l, r)));
        o.instanceMatrix.needsUpdate = true;
      },
    };
  }
  const cubes = (n) => {
    const l = lot(n, new T.BoxGeometry(1, 1, 1));
    // Colonne posée au sol, ou sur une autre.
    return { ...l, colonne: (i, x, z, largeur, h, d = 0.3, base = 0) => (h > 0.001 ? l.poser(i, x, SOL + base + h / 2, z, largeur, h, d) : l.cacher(i)) };
  };
  return {
    groupe,
    cubes,
    points: (n, r = 0.045) => lot(n, new T.OctahedronGeometry(r)),
    plaque: (texte, x, z, l, h) => plaque(groupe, texte, x, z, l, h),
    mur: (l, h, d, couleur = OR, opacite = 0.85) => g.mesh(g.geo(T.BoxGeometry, l, h, d), g.glow(couleur, opacite), 0, SOL + h / 2, 0, groupe),
    zone(contour, couleur, opacite, y = 0.07) {
      const f = new T.ShapeGeometry(new T.Shape(contour.map(([x, z]) => new T.Vector2(x, -z))));
      f.rotateX(-Math.PI / 2);
      g.liberer(f);
      return g.mesh(f, g.glow(couleur, opacite), 0, y, 0, groupe);
    },
  };
}
// Un histogramme vu de face : fond sombre derrière, repères et courbe devant.
// d : { ou, tourne, debut, fin, pas, haut, unite, courbe(x), repere?(x), atome?, demi? }
// atome : probabilité portée par la seule valeur « debut » ; demi : demi-épaisseur des colonnes.
const HAUTEUR = 1.7, GAUCHE = 0.62, DROITE = 0.3, BAS = 0.58, TOIT = 0.5, PX = 230;
function tableau(o, g, d, largeur) {
  const L = GAUCHE + largeur + DROITE, H = BAS + HAUTEUR + TOIT, toile = document.createElement("canvas");
  toile.width = Math.round(L * PX);
  toile.height = Math.round(H * PX);
  const image = new T.CanvasTexture(toile), pivot = g.group(d.ou[0], SOL, d.ou[1], o.groupe);
  image.colorSpace = T.SRGBColorSpace;
  const plan = new T.PlaneGeometry(L, H), calque = new T.MeshBasicMaterial({ map: image, transparent: true, depthTest: false, depthWrite: false, fog: false });
  // La nuit remplit l’arrière et le dessous : seul le graphique reste à l’écran.
  const vaste = new T.PlaneGeometry(40, 40), nuit = new T.MeshBasicMaterial({ color: 0x0b1a33, transparent: true, depthTest: false, depthWrite: false, fog: false });
  const sous = new T.MeshBasicMaterial({ color: 0x0b1a33, transparent: true, depthTest: false, depthWrite: false, fog: false });
  for (const x of [image, plan, calque, vaste, nuit, sous]) g.liberer(x);
  const avant = (d.demi ?? 0.07) + 0.01;
  const milieu = [(DROITE - GAUCHE) / 2, (HAUTEUR + TOIT - BAS) / 2];
  const fond = new T.Mesh(vaste, nuit), bas = new T.Mesh(vaste, sous), devant = new T.Mesh(plan, calque);
  fond.position.z = -0.12;
  fond.renderOrder = 6;
  bas.position.set(0, -20, avant - 0.005);
  bas.renderOrder = 7;
  devant.position.set(...milieu, avant);
  devant.renderOrder = 8;
  pivot.add(fond, bas, devant);
  pivot.rotation.y = d.tourne;
  pivot.visible = false;
  return {
    pivot,
    // Boîte sensible au clic, dans le repère du lieu.
    boite: new T.Box3().setFromPoints([[-largeur / 2, 0, -0.2], [largeur / 2, 1.3, 0.2]].map(([x, y, z]) => new T.Vector3(x, y + SOL, z).applyAxisAngle(new T.Vector3(0, 1, 0), d.tourne).add(new T.Vector3(d.ou[0], 0, d.ou[1])))),
    vue: { centre: [d.ou[0], SOL + milieu[1], d.ou[1]], recul: [Math.sin(d.tourne), Math.cos(d.tourne)], decale: milieu[0], largeur: L, hauteur: H, avant },
    // Le graphique apparaît en fin d’approche, quand la caméra est presque en face.
    voir(s) {
      pivot.visible = s > 0.5;
      nuit.opacity = sous.opacity = calque.opacity = doux(entre(s, 0.5, 1));
    },
    // maxi : densité en haut du tableau.
    dessiner(maxi) {
      const c = toile.getContext("2d"), X = (x) => (GAUCHE + (largeur * (x - d.debut)) / (d.fin - d.debut)) * PX, Y = (y) => (TOIT + HAUTEUR * (1 - y / maxi)) * PX;
      const ecrire = (t, x, y, a = "center") => { c.textAlign = a; c.fillText(t, x, y); };
      const nombre = (v) => String(Math.round(v * 100) / 100).replace(".", ",").replace("-", "−");
      c.clearRect(0, 0, toile.width, toile.height);
      c.font = "600 40px Barlow, sans-serif";
      c.textBaseline = "middle";
      c.lineWidth = 2;
      for (let y = 0; y <= maxi; y += d.haut) {
        c.strokeStyle = y ? "#ffffff30" : "#e9eefb";
        c.beginPath(); c.moveTo(X(d.debut), Y(y)); c.lineTo(X(d.fin), Y(y)); c.stroke();
        c.fillStyle = "#c3cfe6";
        ecrire(nombre(y), X(d.debut) - 16, Y(y), "right");
      }
      for (let x = d.debut; x <= d.fin + 1e-9; x += d.pas) ecrire(nombre(x), X(x), Y(0) + 34);
      ecrire(d.unite, X((d.debut + d.fin) / 2), Y(0) + 86);
      ecrire("densité", X(d.debut) - 16, TOIT * PX - 50, "left");
      const tracer = (f, couleur, trait, tirets = []) => {
        c.strokeStyle = couleur; c.lineWidth = trait; c.lineJoin = "round"; c.setLineDash(tirets);
        c.beginPath();
        for (let i = 0; i <= 400; i++) { const x = d.debut + ((d.fin - d.debut) * i) / 400; c[i ? "lineTo" : "moveTo"](X(x), Y(f(x))); }
        c.stroke(); c.setLineDash([]);
      };
      if (d.repere) {
        tracer(d.repere, "#0b1a33", 14);
        tracer(d.repere, "#ffffff", 6, [20, 16]);
      }
      // Un bord sombre détache la courbe des colonnes claires.
      tracer(d.courbe, "#0b1a33", 18);
      tracer(d.courbe, "#ffffff", 9);
      if (d.atome) {
        // Une probabilité ponctuelle n’a pas de hauteur de densité : tige et point, à part.
        c.strokeStyle = c.fillStyle = "#ffca61";
        c.lineWidth = 10;
        c.beginPath(); c.moveTo(X(d.debut), Y(0)); c.lineTo(X(d.debut), Y(maxi)); c.stroke();
        c.beginPath(); c.arc(X(d.debut), Y(maxi), 15, 0, 2 * Math.PI); c.fill();
        ecrire(d.atome, X(d.debut) + 32, Y(maxi), "left");
      }
      image.needsUpdate = true;
    },
  };
}
// Passage de la vue d’ensemble à un histogramme de face. caches : ce qui s’efface alors.
function deFace(lois, colonnes, caches) {
  let choix, zoom = 0;
  return {
    lois,
    // i : histogramme vu de face, rien pour l’ensemble ; s : avancée du changement.
    montrer(i, s) {
      choix = i;
      zoom = i === undefined ? 0 : s;
      colonnes.detacher(i !== undefined);
      for (const n of caches) n.visible = i === undefined;
      lois.forEach((l, j) => l.voir(j === i ? s : 0));
      this.avancer(1);
    },
    ensemble: () => choix === undefined,
    // Hauteur d’une unité de densité : base dans la vue d’ensemble, pleine de face.
    echelle: (j, base, pleine) => (choix === undefined ? base : j === choix ? base + (pleine - base) * zoom : 0),
  };
}
const demi = (r, cx, cz) => Array.from({ length: 25 }, (_, k) => Math.PI * (1 + k / 24)).map((a) => [cx + r * Math.cos(a), cz + r * Math.sin(a)]);
const compter = (l, n, rang) => {
  const c = Array(n).fill(0);
  for (const x of l) { const k = rang(x); if (k >= 0 && k < n) c[k]++; }
  return c;
};

// Le terrain de la mission 11, en kilomètres, tel qu’il est sur la carte de l’équipe.
function croissant() {
  const arc = (cy, r, a, b) => Array.from({ length: 41 }, (_, k) => a + (k * (b - a)) / 40).map((t) => {
    const x = 0.5 + r * Math.cos(t);
    return [x, cy + r * Math.sin(t) + 0.02 * Math.sin(20 * x)];
  });
  const a = Math.asin(0.4), b = Math.asin(0.5 / 0.55);
  return [...arc(0.5, 0.25, a, Math.PI - a), ...arc(0.1, 0.55, Math.PI - b, b)];
}

export const REACTIONS = [
  // 1. Première alerte : l’instant et la balise sont indépendants.
  (o, _geste, g) => {
    const N = 8, PAS = 3, l = 0.5, x = (t) => -2 + (t / PAS) * l, z = 0.95, h = o.cubes(2 * N);
    const reperes = [0, 1, 2, 3, 4].map((k) => o.plaque(k * 6 + "", x(k * 6), z + 0.42, 0.42, 0.3));
    reperes.push(o.plaque("première alerte (min)", 0, z + 0.95, 2.4, 0.3));
    const face = deFace([tableau(o, g, { ou: [0, z], tourne: 0, debut: 0, fin: N * PAS, pas: 6, haut: 0.05, unite: "t (min)", courbe: (t) => Math.exp(-t / 6) / 6, repere: (t) => Math.exp(-t / 6) / 10, demi: 0.15 }, N * l)], h, reperes);
    let nuits, pleine;
    return {
      ...face,
      vue: { position: [0.4, 2.7, 6], lookAt: [0, 0.95, 0.3] },
      duree: 6,
      preparer(b) {
        nuits = b.nuits;
        for (let k = 0; k < N; k++) { h.teindre(k, OR); h.teindre(N + k, BLEU); }
        const c = compter(nuits, N, ([a, b]) => Math.floor(Math.min(a, b) / PAS)), maxi = 1.08 * Math.max(1 / 6, Math.max(...c) / (nuits.length * PAS));
        pleine = HAUTEUR / maxi;
        face.lois[0].dessiner(maxi);
      },
      avancer(u) {
        const vues = nuits.slice(0, Math.round(u * nuits.length)), rang = ([a, b]) => Math.floor(Math.min(a, b) / PAS);
        const deA = compter(vues.filter(([a, b]) => a < b), N, rang), deB = compter(vues.filter(([a, b]) => a >= b), N, rang);
        const e = face.echelle(0, (1.7 * PAS) / 0.42, pleine) / (nuits.length * PAS);
        for (let k = 0; k < N; k++) {
          h.colonne(k, x((k + 0.5) * PAS), z, l - 0.06, deA[k] * e);
          h.colonne(N + k, x((k + 0.5) * PAS), z, l - 0.06, deB[k] * e, 0.3, deA[k] * e);
        }
      },
    };
  },
  // 2. L’atome en zéro, puis la marge qui laisse passer 5 % des convois.
  (o, _geste, g) => {
    const N = 12, l = 0.34, z = -1.2, h = o.cubes(N + 1), mur = o.mur(0.05, 2.3, 0.7);
    const reperes = [o.plaque("nulle", 0.2, z + 0.45, 0.75), o.plaque("attente (min)", 2.7, z + 1.05, 1.6, 0.3)];
    // La partie continue seule : son aire vaut 0,6, le reste est porté par l’attente nulle.
    const dessin = { ou: [0.85 + (N * l) / 2, z], tourne: 0, debut: 0, fin: 60, pas: 10, haut: 0.02, unite: "t (min)", courbe: (t) => 0.06 * Math.exp(-t / 10), atome: "P(T = 0) = 0,4", demi: 0.2 };
    const face = deFace([tableau(o, g, dessin, N * l)], h, reperes);
    let v, pas, pleine, posees = false;
    return {
      ...face,
      vue: { position: [1.7, 2.9, 5.2], lookAt: [1.6, 0.75, -0.9] },
      duree: 6,
      preparer({ attentes, marge }) {
        // Cinq colonnes avant le mur : aucune n’est à cheval sur la marge.
        pas = marge / 5;
        const x = (t) => 0.85 + (t / pas) * l;
        if (!posees) for (const t of [10, 20, 30, 40, 50]) reperes.push(o.plaque(t + "", x(t), z + 0.45, 0.42));
        posees = true;
        // Ordre d’arrivée quelconque mais fixe : la liste reçue est triée.
        v = attentes.map((_, k) => attentes[(k * 149) % attentes.length]);
        h.teindre(0, OR);
        for (let k = 0; k < N; k++) h.teindre(k + 1, k < 5 ? BLEU : ROUGE);
        mur.position.x = x(marge);
        dessin.fin = N * pas;
        const c = compter(v.filter((t) => t > 0), N, (t) => Math.floor(t / pas)), maxi = Math.max(0.075, (1.15 * Math.max(...c)) / (v.length * pas));
        pleine = HAUTEUR / maxi;
        face.lois[0].dessiner(maxi);
      },
      avancer(u) {
        const vues = v.slice(0, Math.round(entre(u, 0, 0.8) * v.length));
        const c = compter(vues.filter((t) => t > 0), N, (t) => (face.ensemble() ? Math.min(N - 1, Math.floor(t / pas)) : Math.floor(t / pas))), e = face.echelle(0, (2.3 * pas) / 0.42, pleine) / (v.length * pas);
        // De face, l’attente nulle devient une tige, et la dernière colonne ne cumule plus la suite.
        h.colonne(0, 0.2, z, l, face.ensemble() ? vues.filter((t) => t === 0).length * e : 0, 0.4);
        c.forEach((n, k) => h.colonne(k + 1, 0.85 + (k + 0.5) * l, z, l - 0.05, n * e, 0.4));
        const s = doux(entre(u, 0.8, 1));
        mur.visible = s > 0 && face.ensemble();
        mur.scale.y = Math.max(0.01, s);
        mur.position.y = SOL + 1.15 * s;
        mur.position.z = z;
      },
    };
  },
  // 3. Angles réguliers, impacts de plus en plus espacés.
  (o) => {
    const N = 18, d = KM_ROUTE, rayons = o.cubes(N), impacts = o.points(N, 0.13);
    o.plaque("O", 0, d + 0.75, 0.45);
    for (let k = 1; k <= 4; k++) o.plaque(k + " km", k * d, d + 0.75, 0.75);
    const origine = new T.Vector3(0, 1.55, 0);
    return {
      duree: 5,
      preparer() {
        for (let k = 0; k < N; k++) for (const l of [rayons, impacts]) l.teindre(k, k < N / 2 ? OR : BLEU);
      },
      avancer(u) {
        for (let k = 0; k < N; k++) {
          const s = doux(entre(u * N, k, k + 1)), x = Math.tan(((5 * k + 2.5) * Math.PI) / 180);
          if (!s) { rayons.cacher(k); impacts.cacher(k); continue; }
          rayons.tendre(k, origine, origine.clone().lerp(new T.Vector3(d * x, 0.12, d), s), 0.028);
          if (s === 1) impacts.poser(k, d * x, 0.14, d, 1, 1, 1);
          else impacts.cacher(k);
        }
      },
    };
  },
  // 4. Marginales au bord du demi-disque, puis loi de Y quand X est connue.
  (o, _geste, g) => {
    const k = KM_ZONE, NX = 10, NY = 5, bord = k + 0.22, nuee = o.points(600), h = o.cubes(NX + 2 * NY);
    const noms = [o.plaque("X", -k - 0.35, CENTRE + 0.3, 0.42), o.plaque("Y", bord, CENTRE + 0.35, 0.36)];
    const si = o.plaque("Y si X ≈ 0,8", bord + 0.95, CENTRE + 0.35, 1.35, 0.3);
    // Les trois histogrammes se regardent de face, avec leur densité.
    const marge = (y) => (4 / Math.PI) * Math.sqrt(Math.max(0, 1 - y * y)), pile = Math.PI / 2;
    const lois = [
      tableau(o, g, { ou: [0, CENTRE + 0.2], tourne: 0, debut: -1, fin: 1, pas: 0.5, haut: 0.2, unite: "x (km)", courbe: (x) => marge(x) / 2 }, 2 * k),
      tableau(o, g, { ou: [bord, CENTRE - k / 2], tourne: pile, debut: 0, fin: 1, pas: 0.2, haut: 0.5, unite: "y (km)", courbe: marge }, k),
      tableau(o, g, { ou: [bord + 0.4, CENTRE - k / 2], tourne: pile, debut: 0, fin: 1, pas: 0.2, haut: 0.5, unite: "y (km)", courbe: (y) => (y <= 0.6 ? 1 / 0.6 : 0), repere: marge }, k),
    ];
    const face = deFace(lois, h, noms), echelles = [0.8, 0.8, 0.8];
    let points, choisis;
    return {
      ...face,
      vue: { position: [1.5, 4.7, 5], lookAt: [0.45, 0.1, 0.05] },
      duree: 7,
      preparer(b) {
        points = b.demi;
        choisis = points.filter(([x]) => Math.abs(x - b.releve) < 0.1);
        for (let i = 0; i < NX + 2 * NY; i++) h.teindre(i, i < NX + NY ? BLEU : OR);
        // Vu de face, chaque histogramme remplit son tableau.
        const densites = [[points.map(([x]) => (x + 1) / 2), NX, 2], [points.map(([, y]) => y), NY, 1], [choisis.map(([, y]) => y), NY, 1]];
        densites.forEach(([l, n, large], j) => {
          const c = compter(l, n, (v) => Math.floor(v * n)), maxi = 1.08 * Math.max([2 / Math.PI, 4 / Math.PI, 1 / 0.6][j], (Math.max(...c) * n) / (large * Math.max(1, l.length)));
          echelles[j] = HAUTEUR / maxi;
          lois[j].dessiner(maxi);
        });
      },
      avancer(u) {
        const n = Math.round(entre(u, 0, 0.6) * points.length), s = doux(entre(u, 0.7, 0.9)), vues = points.slice(0, n);
        points.forEach((p, i) => {
          if (i >= n) return nuee.cacher(i);
          const oui = s > 0 && choisis.includes(p);
          nuee.teindre(i, oui ? OR : s > 0 ? 0x5f88c4 : BLEU);
          nuee.poser(i, p[0] * k, oui ? 0.17 : 0.1, CENTRE - p[1] * k, oui ? 1.6 : 1, oui ? 1.6 : 1, oui ? 1.6 : 1);
        });
        // Hauteurs en densité : les trois lois se comparent.
        const enX = compter(vues, NX, ([x]) => Math.floor(((x + 1) * NX) / 2)), enY = compter(vues, NY, ([, y]) => Math.floor(y * NY));
        const enSi = compter(choisis, NY, ([, y]) => Math.floor(y * NY));
        const [eX, eY, eSi] = echelles.map((x, j) => face.echelle(j, 0.8, x));
        enX.forEach((c, i) => h.colonne(i, (-1 + (2 * (i + 0.5)) / NX) * k, CENTRE + 0.2, (2 * k) / NX - 0.05, (eX * c * NX) / (2 * points.length), 0.12));
        enY.forEach((c, i) => h.colonne(NX + i, bord, CENTRE - ((i + 0.5) / NY) * k, 0.14, (eY * c * NY) / points.length, k / NY - 0.05));
        enSi.forEach((c, i) => h.colonne(NX + NY + i, bord + 0.4, CENTRE - ((i + 0.5) / NY) * k, 0.14, (s * eSi * c * NY) / Math.max(1, choisis.length), k / NY - 0.05));
        si.visible = s > 0 && face.ensemble();
      },
    };
  },
  // 5. Les variances s’ajoutent : 9 cubes et 16 cubes en font 25.
  (o) => {
    const c = 0.27, z = 1, cubes = o.cubes(25), socles = o.cubes(25);
    const case_ = (x, n, i) => [x + (i % n) * c, Math.floor(i / n) * c + c / 2 + SOL];
    const depart = (i) => (i < 9 ? case_(-2.35, 3, i) : case_(-1.05, 4, i - 9)), but = (i) => case_(0.75, 5, i);
    const milieu = (x, n) => x + ((n - 1) * c) / 2;
    for (const [texte, x, l] of [["3 min", milieu(-2.35, 3), 0.85], ["+", -1.45, 0.3], ["4 min", milieu(-1.05, 4), 0.85], ["=", 0.38, 0.3]]) o.plaque(texte, x, z + 0.42, l, 0.32);
    const total = o.plaque("5 min", milieu(0.75, 5), z + 0.42, 0.85, 0.32);
    return {
      vue: { position: [-0.3, 2.5, 5.9], lookAt: [-0.2, 0.85, 0.6] },
      duree: 6,
      preparer() {
        for (let i = 0; i < 25; i++) {
          cubes.teindre(i, i < 9 ? OR : BLEU);
          socles.teindre(i, SOMBRE);
        }
      },
      avancer(u) {
        for (let i = 0; i < 25; i++) {
          const pose = doux(entre(u, i * 0.012, i * 0.012 + 0.06)), s = doux(entre(u, 0.42 + i * 0.014, 0.6 + i * 0.014));
          const [a, b] = depart(i), [x, y] = but(i), t = pose * (c - 0.03);
          cubes.poser(i, a + (x - a) * s, b + (y - b) * s + 1.1 * Math.sin(Math.PI * s), z + 0.02, t, t, t);
          // L’empreinte des deux premiers carrés reste visible.
          socles.poser(i, a, b, z - 0.06, s ? t : 0, s ? t : 0, s ? 0.06 : 0);
        }
        total.visible = u > 0.9;
      },
    };
  },
  // 6. Racine de U remplit la zone ; U seul entasse les points au centre.
  (o) => {
    const r = 1, z = 1.3, centres = [-1.15, 1.15], n = 400, nuees = centres.map(() => o.points(n, 0.04));
    centres.forEach((x, k) => {
      o.zone(demi(r, x, z), BLEU, 0.3, 0.11);
      o.zone(demi(r / 2, x, z), OR, 0.22, 0.13);
      o.plaque(["rayon √U", "rayon U"][k], x, z + 0.4, 1.15, 0.34);
    });
    let listes;
    return {
      vue: { position: [0, 4.9, 5.1], lookAt: [0, 0.5, 0.55] },
      duree: 6,
      preparer(b) {
        listes = [b.juste, b.sergent].map((l) => l.slice(0, n));
        listes.forEach((l, k) => l.forEach((p, i) => nuees[k].teindre(i, Math.hypot(...p) <= 0.5 ? OR : CLAIR)));
      },
      avancer(u) {
        listes.forEach((l, k) => l.forEach(([x, y], i) => {
          const s = entre(u * l.length, i, i + 12);
          s > 0 ? nuees[k].poser(i, centres[k] + x * r, 0.17 + 1.2 * (1 - s) ** 2, z - y * r, 1, 1, 1) : nuees[k].cacher(i);
        }));
      },
    };
  },
  // 7. L’écho balaie des étages de plus en plus fins ; il touche le pont à chacun.
  (o) => {
    const N = 10, L = 4.2, ou = 0.37, haut = 0.2, z = -0.5, base = 0.55, total = (N * (N + 1)) / 2, cases = o.cubes(total);
    const axe = o.mur(0.035, base + N * haut + 0.15, 0.035, CLAIR, 0.9);
    axe.position.z = z + 0.09;
    const liste = Array.from({ length: N }, (_, i) => Array.from({ length: i + 1 }, (_, j) => [i + 1, j])).flat();
    return {
      vue: { position: [0.6, 3.2, 6.6], lookAt: [0.4, 1.25, 0] },
      duree: 8,
      preparer() {},
      avancer(u) {
        const ici = Math.floor(u * total);
        liste.forEach(([n, j], i) => {
          if (i > ici) return cases.cacher(i);
          const touche = Math.floor(ou * n) === j;
          cases.teindre(i, touche ? OR : i === ici ? CLAIR : 0x35588c);
          cases.poser(i, ((j + 0.5) / n - ou) * L, base + (n - 0.5) * haut, z, L / n - 0.03, haut - 0.04, 0.08);
        });
      },
    };
  },
  // 8. Une moyenne qui ne se stabilise pas, face à un capteur ordinaire.
  (o, geste) => {
    const N = 41, l = 4.2 / N, x = (k) => -2.1 + (k + 0.5) * l, h = o.cubes(2 * N);
    for (const [k, texte, w] of [[0, "1", 0.3], [16, "100", 0.55], [32, "10 000", 0.9]]) o.plaque(texte, x(k), 1.65, w, 0.3);
    o.plaque("nombre de mesures", 0, 2.25, 2.2, 0.32);
    let a, b;
    return {
      vue: { position: [0.1, 2.9, 6.1], lookAt: [0, 0.8, 0.5] },
      duree: 7,
      preparer({ moyennes, temoin }) {
        // Les premiers relevés se répètent : l’abscisse est le logarithme de n.
        const fin = Math.log(moyennes.at(-1)[0]);
        const lire = (liste) => Array.from({ length: N }, (_, k) => liste.findLast(([n]) => Math.log(n) <= (fin * k) / (N - 1) + 1e-9)[1]);
        a = lire(moyennes);
        b = lire(temoin);
        for (let k = 0; k < N; k++) { h.teindre(k, BLEU); h.teindre(N + k, CLAIR); }
      },
      avancer(u) {
        const e = 1.6 / Math.max(...a);
        for (let k = 0; k < N; k++) {
          const s = doux(entre(u * (N + 2), k, k + 2));
          h.colonne(k, x(k), 0.95, l - 0.015, s * a[k] * e, 0.2);
          h.colonne(N + k, x(k), 1.25, l - 0.015, s * Math.max(0, b[k]) * e, 0.12);
        }
        geste.calmer(u > 0.97);
      },
      finir: () => geste.calmer(false),
    };
  },
  // 9. Même écart type, mais une moyenne de 64 mesures très différente.
  (o) => {
    const N = 30, l = 4.4 / N, x = (v) => -2.2 + ((v + 1) / 3) * 4.4, h = o.cubes(2 * N), z = [0.85, 2.05];
    for (const v of [-0.5, 0.5]) z.forEach((c) => o.mur(0.035, 0.8, 0.42).position.set(x(v), SOL + 0.4, c));
    for (const [v, t] of [[-0.5, "−0,5 m"], [0.5, "0,5 m"]]) o.plaque(t, x(v), 2.6, 0.7, 0.27);
    o.plaque("bruit normal", 1.75, z[0], 1.05, 0.27);
    o.plaque("pics rares", 1.75, z[1] + 0.32, 0.9, 0.27);
    let lignes;
    return {
      vue: { position: [0.1, 4.1, 6.4], lookAt: [0.1, 0.4, 1.1] },
      duree: 5,
      preparer(b) {
        lignes = [b.regulier.classes, b.rares.classes];
        lignes.forEach((_, j) => { for (let k = 0; k < N; k++) h.teindre(j * N + k, k < 5 || k >= 15 ? ROUGE : BLEU); });
      },
      avancer(u) {
        lignes.forEach((c, j) => c.forEach((n, k) => h.colonne(j * N + k, x(-1 + (k + 0.5) / 10), z[j], l - 0.02, ((n * 0.8) / Math.max(...c)) * doux(entre(u, 0.45 * j, 0.45 * j + 0.5)), 0.3)));
      },
    };
  },
  // 10. Le stock couvre 95 % des cas : il dépasse la moyenne.
  (o) => {
    const N = 51, z = 0.95, l = 4.2 / N, h = o.cubes(N), mur = o.mur(0.04, 1.6, 0.6);
    let p, debut, stock, posees = false;
    const x = (k) => -2.4 + (k - debut + 0.5) * l;
    return {
      vue: { position: [0, 2.8, 6], lookAt: [0.1, 0.8, 0.4] },
      duree: 5,
      preparer(b) {
        ({ caisses: p, debut, stock } = b);
        if (!posees) for (const k of [30, 45, 60]) o.plaque(k + "", x(k), z + 0.42, 0.42, 0.3);
        if (!posees) o.plaque("caisses abîmées", x(45), z + 0.95, 1.6, 0.3);
        posees = true;
        p.forEach((_, i) => h.teindre(i, i + debut <= stock ? VERT : ROUGE));
      },
      avancer(u) {
        const haut = 1.5 / Math.max(...p), s = doux(entre(u, 0.75, 1));
        p.forEach((v, i) => h.colonne(i, x(i + debut), z, l - 0.012, v * haut * doux(entre(u * 80, i, i + 14)), 0.3));
        mur.visible = s > 0;
        mur.scale.y = Math.max(0.01, s);
        mur.position.set(x(stock + 0.5), SOL + 0.8 * s, z);
      },
    };
  },
  // 11. Une aire mesurée en comptant des points.
  (o) => {
    const K = 3, X = (t) => (t - 0.5) * K, Z = (t) => (0.5 - t) * K, N = 90, l = 3.4 / N;
    // Hauteur d’une proportion : l’écart à la vraie valeur est grossi.
    const Y = (m) => SOL + (0.65 + Math.min(0.6, Math.max(-0.6, (m - aire) * 40)));
    o.zone([[-K / 2, -K / 2], [K / 2, -K / 2], [K / 2, K / 2], [-K / 2, K / 2]], BLEU, 0.14, 0.06);
    o.zone(croissant().map(([x, y]) => [X(x), Z(y)]), ROUGE, 0.6, 0.075);
    const cadre = o.cubes(4), nuee = o.points(1000, 0.035), h = o.cubes(N), barres = [-1, 1].map(() => o.mur(3.5, 0.03, 0.03));
    let points, releves, aire;
    return {
      vue: { position: [0, 4.3, 5.2], lookAt: [0, 0.45, -0.5] },
      duree: 7,
      preparer(b) {
        ({ points, aire } = b);
        releves = Array.from({ length: N }, (_, k) => b.releves[Math.round(((k + 1) * b.releves.length) / N) - 1][1]);
        points.forEach(([, , oui], i) => nuee.teindre(i, oui ? OR : CLAIR));
        for (let i = 0; i < N; i++) h.teindre(i, BLEU);
        for (const [i, [x, y, L, H]] of [[0.5, 0.575, 0.5, 0], [0.5, 0.775, 0.5, 0], [0.25, 0.675, 0, 0.2], [0.75, 0.675, 0, 0.2]].entries()) {
          cadre.teindre(i, OR);
          cadre.poser(i, X(x), 0.1, Z(y), L * K + 0.03, 0.03, H * K + 0.03);
        }
        barres.forEach((m, k) => m.position.set(0, Y(aire + (k ? 0.01 : -0.01)), -1.95));
      },
      avancer(u) {
        points.forEach(([x, y, oui], i) => {
          const s = entre(u * 1000, i, i + 25), t = oui ? 1.7 : 1;
          s > 0 ? nuee.poser(i, X(x / 1000), 0.12 + 1.4 * (1 - s) ** 2, Z(y / 1000), t, t, t) : nuee.cacher(i);
        });
        releves.forEach((m, k) => u * N > k ? h.poser(k, -1.7 + (k + 0.5) * l, Y(m), -1.95, l, 0.06, 0.06) : h.cacher(k));
      },
    };
  },
].map((creer) => (g, p, geste) => {
  const o = outils(g, p);
  return { groupe: o.groupe, ...creer(o, geste, g) };
});
