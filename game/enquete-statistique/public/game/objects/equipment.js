import * as T from "../../kit/three.module.min.js";

// Matériel et ouvrages de la base, d'après les illustrations des dossiers :
// camion bâché et caisses à cornières (01), cible sur chevalet (02), parabole à
// treillis (03), mirador en charpente (accueil). Chaque fonction construit dans
// le jeu de primitives B reçu : le décor fusionné, ou une cible à examiner.
export function equipment({ paint, keep, hash, lit, night, red, glare }) {
  const olive = 0x5d6845,
    canvasCloth = 0x8d8769,
    iron = 0x4d565c,
    rubber = 0x171a1e,
    dark = 0x1b232b,
    chrome = 0xaab3b5;

  // Barre droite entre deux points : treillis, haubans, garde-corps.
  const UP = new T.Vector3(0, 1, 0);
  function strut(B, p, q, r, color, parent, sides = 5) {
    const a = new T.Vector3(...p),
      b = new T.Vector3(...q),
      v = b.clone().sub(a),
      len = v.length();
    const o = B.mesh(B.geo(T.CylinderGeometry, 1, 1, 1, sides), color, ...a.add(b).multiplyScalar(0.5).toArray(), parent);
    o.scale.set(r, len, r);
    o.quaternion.setFromUnitVectors(UP, v.normalize());
    return o;
  }

  // Volume tendu entre des sections de même nombre de points (bâche, voûte).
  function skin(sections, closed = true) {
    const at = [];
    const quad = (a, b, c, d) => at.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let i = 1; i < sections.length; i++)
      for (let j = 1; j < sections[i].length; j++)
        quad(sections[i - 1][j - 1], sections[i][j - 1], sections[i][j], sections[i - 1][j]);
    if (closed)
      for (const [s, flip] of [[sections[0], false], [sections.at(-1), true]])
        for (let j = 1; j < s.length - 1; j++)
          at.push(...s[0], ...(flip ? s[j + 1] : s[j]), ...(flip ? s[j] : s[j + 1]));
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(at, 3));
    g.computeVertexNormals();
    return keep(g);
  }
  // Toit à deux pans, faîtage selon x, avec débord.
  function gable(w, d, h) {
    const x = w / 2,
      z = d / 2;
    const g = new T.BufferGeometry();
    const a = [-x, 0, z], b = [x, 0, z], c = [x, 0, -z], e = [-x, 0, -z], r = [-x, h, 0], s = [x, h, 0];
    g.setAttribute(
      "position",
      new T.Float32BufferAttribute(
        [a, b, s, a, s, r, c, e, r, c, r, s, b, c, s, e, a, r].flat(),
        3,
      ),
    );
    g.computeVertexNormals();
    return keep(g);
  }

  // Bâche : arceaux et toile qui creuse entre eux. Partagée par tous les camions.
  let tarp = null;
  const tarpaulin = () => {
    if (tarp) return tarp;
    const sections = [];
    for (let i = 0; i <= 8; i++) {
      const sag = i % 2 ? 0.05 : 0,
        z = -1.98 + i * 0.275;
      const w = 0.95 - sag * 0.6,
        top = 2.42 - sag;
      sections.push(
        [[-w, 1.3], [-w - 0.01, 1.75], [-w * 0.95, 2.1 - sag], [-w * 0.62, top - 0.08], [0, top], [w * 0.62, top - 0.08], [w * 0.95, 2.1 - sag], [w + 0.01, 1.75], [w, 1.3]]
          .map(([x, y]) => [-x, y, z]),
      );
    }
    return (tarp = skin(sections));
  };

  function truck(B, x, z) {
    const t = B.group(x, 0, z);
    const { box, cyl, mesh } = B;
    const wheel = (wx, wz) => {
      cyl(wx, 0.45, wz, 0.45, 0.45, 0.3, rubber, t, 16).rotation.z = Math.PI / 2;
      const out = Math.sign(wx) * 0.16;
      cyl(wx + out, 0.45, wz, 0.25, 0.25, 0.04, olive, t, 12).rotation.z = Math.PI / 2;
      cyl(wx + out * 1.15, 0.45, wz, 0.1, 0.1, 0.06, iron, t, 8).rotation.z = Math.PI / 2;
    };
    box(0, 0.66, -0.1, 0.95, 0.2, 3.9, dark, t);
    for (const a of [-1, 1]) {
      for (const wz of [1.36, -0.72, -1.62]) wheel(a * 0.82, wz);
      // Aile, marchepied, réservoir, phare, rétroviseur.
      box(a * 0.8, 1.0, 1.4, 0.42, 0.1, 1.06, olive, t);
      box(a * 0.8, 0.83, 0.84, 0.42, 0.42, 0.08, olive, t);
      box(a * 0.8, 0.86, 1.94, 0.42, 0.26, 0.08, olive, t);
      box(a * 0.86, 0.6, 0.46, 0.34, 0.06, 0.62, iron, t);
      cyl(a * 0.76, 0.72, 0.02, 0.2, 0.2, 0.62, 0x4a5439, t, 10).rotation.x = Math.PI / 2;
      cyl(a * 0.76, 1.17, 1.72, 0.15, 0.13, 0.16, iron, t, 12).rotation.x = Math.PI / 2;
      cyl(a * 0.76, 1.17, 1.81, 0.12, 0.12, 0.03, 0xf4ecd0, t, 12).rotation.x = Math.PI / 2;
      box(a * 0.98, 1.72, 1.02, 0.05, 0.24, 0.14, dark, t);
      strut(B, [a * 0.84, 1.62, 1.04], [a * 0.98, 1.66, 1.02], 0.015, iron, t);
      // Portière : vitre, joint et poignée.
      box(a * 0.845, 1.72, 0.62, 0.03, 0.42, 0.56, night, t);
      box(a * 0.84, 1.24, 0.62, 0.03, 0.42, 0.68, 0x67734d, t);
      box(a * 0.86, 1.38, 0.4, 0.03, 0.04, 0.12, iron, t);
      box(a * 0.36, 1.72, 1.12, 0.64, 0.4, 0.03, night, t);
      box(a * 0.36, 1.98, 1.2, 0.68, 0.04, 0.2, olive, t);
    }
    // Capot, calandre à barreaux, pare-chocs.
    box(0, 1.12, 1.46, 1.08, 0.62, 0.92, olive, t);
    box(0, 1.46, 1.44, 0.9, 0.08, 0.9, 0x67734d, t);
    box(0, 1.08, 1.93, 0.9, 0.56, 0.05, dark, t);
    for (let j = 0; j < 8; j++) box(-0.385 + j * 0.11, 1.08, 1.96, 0.045, 0.54, 0.05, 0x67734d, t);
    box(0, 0.66, 2.06, 1.96, 0.2, 0.12, 0x6d7753, t);
    for (const a of [-0.55, 0.55]) box(a, 0.72, 2.14, 0.08, 0.16, 0.08, iron, t);
    B.box(0, 0.66, 2.125, 0.46, 0.1, 0.01, 0xe9e4d4, t);
    // Cabine.
    box(0, 1.28, 0.62, 1.66, 0.62, 0.98, olive, t);
    box(0, 1.76, 0.62, 1.6, 0.5, 0.94, 0x3d4630, t);
    for (const a of [-1, 0, 1]) box(a * 0.78, 1.76, 1.09, 0.08, 0.5, 0.08, olive, t);
    box(0, 2.04, 0.6, 1.72, 0.1, 1.12, olive, t);
    box(0, 2.12, 0.56, 1.36, 0.08, 0.84, 0x67734d, t);
    // Plateau à ridelles et bâche.
    box(0, 0.94, -0.9, 1.9, 0.12, 2.26, 0x4f4636, t);
    for (const a of [-1, 1]) {
      box(a * 0.94, 1.17, -0.9, 0.06, 0.36, 2.26, paint(0x6c5c40, "planches"), t);
      for (let j = 0; j < 5; j++) box(a * 0.975, 1.17, -1.96 + j * 0.53, 0.04, 0.42, 0.07, olive, t);
    }
    box(0, 1.17, -2.02, 1.86, 0.36, 0.06, paint(0x6c5c40, "planches"), t);
    mesh(tarpaulin(), paint(canvasCloth, "grain"), 0, 0, 0, t);
    for (const a of [-0.8, 0.8]) box(a, 0.86, -2.04, 0.2, 0.1, 0.05, red, t);
    return t;
  }

  // Caisse de matériel : planches, cadre, cornières boulonnées, fermetures.
  function crate(B, { x, y = 0, z, w, h, d, turn = 0, open = false, body = 0x4e5a35, frame = 0x6f7a48, stripes = true }) {
    const c = B.group(x, y, z);
    c.rotation.y = turn;
    const { box, cyl } = B;
    const wood = paint(body, "planches"),
      batten = paint(frame, "grain"),
      inside = paint(0x2d3522, "planches");
    const hw = w / 2,
      hd = d / 2,
      e = 0.05;
    if (open) {
      for (const a of [-1, 1]) {
        box(a * (hw - 0.03), h / 2, 0, 0.06, h, d, wood, c);
        box(0, h / 2, a * (hd - 0.03), w, h, 0.06, wood, c);
        box(a * (hw - 0.065), h / 2, 0, 0.02, h - 0.04, d - 0.14, inside, c);
        box(0, h / 2, a * (hd - 0.065), w - 0.14, h - 0.04, 0.02, inside, c);
      }
      box(0, 0.06, 0, w - 0.1, 0.06, d - 0.1, 0x14180f, c);
    } else box(0, h / 2, 0, w, h, d, wood, c);
    const panel = (width, place, slant) => {
      // Une face : cadre et écharpe, dans son propre plan (z sortant).
      const p = B.group(0, 0, 0, c);
      place(p);
      for (const s of [-1, 1]) {
        box(0, h / 2 + s * (h / 2 - 0.06), 0.02, width, 0.12, 0.04, batten, p);
        box(s * (width / 2 - 0.06), h / 2, 0.024, 0.12, h, 0.04, batten, p);
        for (const v of [-1, 1]) {
          box(s * (width / 2 - 0.07), h / 2 + v * (h / 2 - 0.07), 0.05, 0.15, 0.15, 0.015, iron, p);
          for (const [i, j] of [[-0.035, 0.035], [0.035, -0.035]])
            cyl(s * (width / 2 - 0.07) + i, h / 2 + v * (h / 2 - 0.07) + j, 0.06, 0.014, 0.014, 0.012, chrome, p, 6).rotation.x = Math.PI / 2;
        }
      }
      if (stripes) {
        const iw = width - 0.24,
          ih = h - 0.24;
        const s = box(0, h / 2, 0.018, Math.hypot(iw, ih), 0.11, 0.03, batten, p);
        s.rotation.z = slant * Math.atan2(ih, iw);
      }
    };
    panel(w, (p) => p.position.set(0, 0, hd), 1);
    panel(w, (p) => (p.position.set(0, 0, -hd), (p.rotation.y = Math.PI)), 1);
    panel(d, (p) => (p.position.set(hw, 0, 0), (p.rotation.y = Math.PI / 2)), -1);
    panel(d, (p) => (p.position.set(-hw, 0, 0), (p.rotation.y = -Math.PI / 2)), 1);
    const latch = (lx, ly, lz, p) => {
      box(lx, ly, lz, 0.12, 0.18, 0.03, 0x8b8a72, p);
      box(lx, ly - 0.03, lz + 0.025, 0.07, 0.1, 0.03, iron, p);
      cyl(lx, ly - 0.09, lz + 0.05, 0.045, 0.045, 0.02, 0x9f9a7a, p, 10).rotation.x = Math.PI / 2;
    };
    const lid = B.group(0, h, -hd, c);
    if (open) lid.rotation.x = -1.83;
    box(0, 0.045, hd, w + e, 0.07, d + e, wood, lid);
    for (const s of [-1, 1]) {
      box(0, 0.085, hd + s * (hd - 0.05), w + e, 0.035, 0.12, batten, lid);
      box(s * (hw - 0.05), 0.09, hd, 0.12, 0.035, d + e, batten, lid);
      if (open) {
        // Intérieur du couvercle, tourné vers le joueur.
        box(0, 0, hd + s * (hd - 0.05), w + e, 0.06, 0.1, batten, lid);
        box(s * (hw - 0.03), 0, hd, 0.1, 0.06, d + e, batten, lid);
        box(s * w * 0.27, 0.0, d + 0.03, 0.14, 0.12, 0.04, 0x8b8a72, lid);
        strut(B, [s * (hw - 0.09), h - 0.02, 0.06], [s * (hw - 0.09), h + hd * 0.98, -hd - 0.12], 0.012, chrome, c);
      }
      latch(s * w * 0.27, h - 0.1, hd + 0.055, c);
      cyl(s * w * 0.3, h + 0.02, -hd - 0.02, 0.035, 0.035, 0.22, iron, c, 8).rotation.z = Math.PI / 2;
    }
    if (open) box(0, 0.005, hd, w - 0.12, 0.02, d - 0.12, inside, lid);
    return c;
  }

  // Parabole : coupe à panneaux, treillis au dos, trépied et source. Axe en +y.
  function bowl(B, parent, R = 2.15) {
    const curve = (r) => 0.17 * r * r;
    const rib = 24;
    const profile = [];
    for (let i = 0; i <= 7; i++) profile.push(new T.Vector2(0.12 + ((R - 0.12) * i) / 7, curve((R * i) / 7)));
    B.mesh(keep(new T.LatheGeometry(profile, rib)), paint(0xcfd9d6, "grain", { side: T.DoubleSide }), 0, 0, 0, parent);
    const at = (r, a, lift = 0) => [r * Math.cos(a), curve(r) + lift, r * Math.sin(a)];
    const seam = 0x7e8f90;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      for (const [r0, r1] of [[0.15, 0.85], [0.85, 1.5], [1.5, R]])
        strut(B, at(r0, a, 0.012), at(r1, a, 0.012), 0.012, seam, parent, 4);
    }
    const ring = (r, y, tube, color) => {
      const o = B.mesh(B.geo(T.TorusGeometry, r, tube, 5, rib), color, 0, y, 0, parent);
      o.rotation.x = Math.PI / 2;
    };
    ring(R, curve(R), 0.045, 0xe4ebe6);
    ring(0.85, curve(0.85) + 0.012, 0.011, seam);
    ring(1.5, curve(1.5) + 0.012, 0.011, seam);
    // Treillis : deux couronnes au dos, reliées en zigzag.
    const back = (r, a) => [r * Math.cos(a), curve(r) - 0.34 + 0.05 * r, r * Math.sin(a)];
    const n = 16;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2,
        b = ((i + 0.5) / n) * Math.PI * 2,
        c = ((i + 1) / n) * Math.PI * 2;
      strut(B, back(1.72, b), at(R, a, -0.03), 0.018, iron, parent, 4);
      strut(B, back(1.72, b), at(R, c, -0.03), 0.018, iron, parent, 4);
      strut(B, back(1.72, b), back(1.72, b + (Math.PI * 2) / n), 0.022, iron, parent, 4);
      if (i % 2) continue;
      strut(B, back(1.72, b), at(1.1, b, -0.03), 0.018, iron, parent, 4);
      strut(B, back(1.72, b), [0.36 * Math.cos(b), -0.42, 0.36 * Math.sin(b)], 0.026, iron, parent, 4);
    }
    B.cyl(0, -0.3, 0, 0.42, 0.5, 0.42, iron, parent, 12);
    const focus = [0, 1.5, 0];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      strut(B, at(1.45, a), focus, 0.03, 0x5f6c70, parent);
    }
    B.cyl(0, 1.42, 0, 0.1, 0.2, 0.34, 0x39454a, parent, 10);
    B.cyl(0, 1.66, 0, 0.13, 0.13, 0.16, 0x57666a, parent, 10);
    strut(B, [0, 1.7, 0], [0, 2.02, 0], 0.014, iron, parent);
    B.mesh(B.geo(T.SphereGeometry, 0.06, 8, 6), red, 0, 2.05, 0, parent);
  }

  // Garde-corps le long d'une ligne brisée.
  function railing(B, points, height, color = 0x707b80) {
    for (let i = 1; i < points.length; i++) {
      const [p, q] = [points[i - 1], points[i]];
      const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[2] - p[2]) / 0.6));
      for (let j = 0; j <= n; j++) {
        const o = p.map((v, k) => v + ((q[k] - v) * j) / n);
        strut(B, o, [o[0], o[1] + height, o[2]], 0.016, color, undefined, 4);
      }
      for (const h of [height, height * 0.55])
        strut(B, [p[0], p[1] + h, p[2]], [q[0], q[1] + h, q[2]], 0.02, color, undefined, 4);
    }
  }

  // Mirador en charpente métallique, cabine vitrée éclairée, antenne.
  function tower(B, x, z) {
    const levels = [0, 1.75, 3.5, 5.2];
    const half = (y) => 1.2 - 0.2 * (y / 5.2);
    const corner = (i, y) => {
      const s = half(y);
      const [a, b] = [[-1, -1], [1, -1], [1, 1], [-1, 1]][i % 4];
      return [x + a * s, y, z + b * s];
    };
    for (let i = 0; i < 4; i++) {
      strut(B, corner(i, 0), corner(i, 5.2), 0.085, iron, undefined, 6);
      B.box(...corner(i, 0.08), 0.4, 0.16, 0.4, 0x6d747a);
      for (let l = 1; l < levels.length; l++) {
        strut(B, corner(i, levels[l]), corner(i + 1, levels[l]), 0.045, iron);
        strut(B, corner(i, levels[l - 1]), corner(i + 1, levels[l]), 0.035, iron);
        strut(B, corner(i + 1, levels[l - 1]), corner(i, levels[l]), 0.035, iron);
      }
    }
    // Échelle à crinoline, côté intérieur.
    const lx = x - Math.sign(x) * 1.25;
    for (const a of [-0.2, 0.2]) strut(B, [lx, 0, z + a], [lx, 5.3, z + a], 0.022, 0x7d878c);
    for (let y = 0.35; y < 5.2; y += 0.35) strut(B, [lx, y, z - 0.2], [lx, y, z + 0.2], 0.014, 0x7d878c, undefined, 4);
    B.box(x, 5.28, z, 3.5, 0.14, 3.5, 0x39424a);
    const r = 1.68,
      f = 5.35;
    railing(B, [[x - r, f, z - r], [x + r, f, z - r], [x + r, f, z + r], [x - r, f, z + r], [x - r, f, z - r]], 0.75);
    B.box(x, 5.75, z, 2.3, 0.8, 2.3, paint(0x46525a, "tole"));
    B.box(x, 6.5, z, 2.2, 0.72, 2.2, lit);
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        B.box(x + a * 1.1, 6.5, z + b * 1.1, 0.12, 0.76, 0.12, dark);
        for (const s of [-0.36, 0.36]) {
          B.box(x + s, 6.5, z + b * 1.11, 0.06, 0.74, 0.05, dark);
          B.box(x + a * 1.11, 6.5, z + s, 0.05, 0.74, 0.06, dark);
        }
      }
    B.box(x, 6.92, z, 3, 0.12, 3, dark);
    const roof = B.mesh(B.geo(T.CylinderGeometry, 0.15, 2.05, 0.62, 4), paint(0x39424b, "tole"), x, 7.28, z);
    roof.rotation.y = Math.PI / 4;
    strut(B, [x + 0.3, 7.4, z], [x + 0.3, 9.6, z], 0.025, iron);
    strut(B, [x - 0.4, 7.3, z + 0.2], [x - 0.4, 8.5, z + 0.2], 0.018, iron);
    B.mesh(B.geo(T.SphereGeometry, 0.08, 8, 6), red, x + 0.3, 9.65, z);
    glare(x + 0.3, 9.65, z, "red");
    // Projecteur au coin intérieur du balcon (le faisceau est posé à part).
    const px = x - Math.sign(x) * 1.45,
      pz = z - Math.sign(z) * 1.45;
    strut(B, [px, f, pz], [px, f + 0.95, pz], 0.05, iron);
    return [px, f + 1.1, pz];
  }

  // Fourgonnette du fournisseur, avant vers +x.
  function van(B, x, z) {
    const { box, cyl } = B;
    const body = paint(0xd9d6cc, "grain"),
      low = 0x7a2a22;
    box(x - 0.55, 1.3, z, 3.7, 1.72, 1.92, body);
    box(x - 0.55, 2.2, z, 3.5, 0.1, 1.74, 0xc4c1b6);
    box(x - 0.55, 0.62, z, 3.76, 0.26, 1.96, low);
    box(x + 1.72, 1.66, z, 0.95, 0.9, 1.84, body);
    box(x + 2.02, 0.92, z, 1.5, 0.74, 1.88, body);
    box(x + 2.0, 0.62, z, 1.6, 0.26, 1.94, low);
    const glass = box(x + 2.2, 1.68, z, 0.05, 0.82, 1.62, night);
    glass.rotation.z = 0.34;
    for (const a of [-1, 1]) {
      box(x + 1.7, 1.7, z + a * 0.93, 0.78, 0.62, 0.03, night);
      box(x + 1.25, 1.2, z + a * 0.95, 0.12, 0.04, 0.04, iron);
      box(x + 2.78, 0.98, z + a * 0.66, 0.04, 0.2, 0.3, 0xf4ecd0);
      box(x - 2.42, 0.98, z + a * 0.82, 0.04, 0.3, 0.14, red);
      strut(B, [x + 2.1, 1.38, z + a * 0.95], [x + 2.12, 1.42, z + a * 1.12], 0.02, dark);
      box(x + 2.12, 1.5, z + a * 1.13, 0.08, 0.26, 0.1, dark);
      for (const wx of [-1.5, 1.95]) {
        cyl(x + wx, 0.4, z + a * 0.9, 0.4, 0.4, 0.24, rubber, undefined, 16).rotation.x = Math.PI / 2;
        cyl(x + wx, 0.4, z + a * 1.03, 0.22, 0.22, 0.02, chrome, undefined, 12).rotation.x = Math.PI / 2;
      }
    }
    box(x + 2.79, 0.82, z, 0.04, 0.24, 0.9, dark);
    box(x + 2.84, 0.5, z, 0.1, 0.16, 1.9, dark);
    box(x - 2.41, 1.35, z, 0.02, 1.5, 0.03, dark);
  }

  // Cible sur chevalet du fond du stand.
  function easel(B, x, z, face, size = 1.3) {
    const wood = paint(0x7a4d2c, "planches");
    const y = 0.55 + size / 2;
    for (const a of [-1, 1]) {
      strut(B, [x + a * (size / 2 + 0.12), 0, z + 0.12], [x + a * (size / 2 - 0.04), 0.7 + size, z - 0.06], 0.05, wood, undefined, 4);
      strut(B, [x + a * (size / 2 - 0.1), 0, z - 0.75], [x + a * (size / 2 - 0.2), 0.5 + size, z - 0.1], 0.04, wood, undefined, 4);
    }
    strut(B, [x - size / 2, 0.42, z + 0.05], [x + size / 2, 0.42, z + 0.05], 0.05, wood, undefined, 4);
    B.box(x, y, z - 0.03, size + 0.1, size + 0.1, 0.06, wood);
    B.mesh(B.geo(T.PlaneGeometry, size, size), face, x, y, z + 0.012);
  }

  // Résineux à étages dentelés, d'une seule pièce.
  const pines = [0, 1, 2].map((v) => {
    const at = [];
    const tiers = 5,
      sides = 7;
    for (let i = 0; i < tiers; i++) {
      const y0 = 0.1 + i * 0.165,
        y1 = Math.min(1, y0 + 0.34),
        r = 0.23 * (1 - i / (tiers + 0.6));
      const p = [];
      for (let j = 0; j < sides * 2; j++) {
        const a = ((j + v * 0.4 + i * 0.7) / (sides * 2)) * Math.PI * 2,
          k = r * (j % 2 ? 0.62 : 1) * (0.86 + 0.3 * hash(j + 20 * i, v + 40));
        p.push([k * Math.cos(a), y0 + (j % 2 ? 0.035 : -0.012), k * Math.sin(a)]);
      }
      for (let j = 0; j < p.length; j++) at.push(...p[(j + 1) % p.length], ...p[j], 0, y1, 0);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(at, 3));
    g.computeVertexNormals();
    return keep(g);
  });
  function pine(B, x, z, h, y = 0) {
    const v = Math.floor(3 * hash(x, z)) % 3;
    const o = B.mesh(pines[v], paint(0x2c5148, "sapin"), x, y - 0.02 * h, z);
    o.scale.set(h * (0.9 + 0.25 * hash(z, x)), h, h * (0.9 + 0.25 * hash(z, x)));
    o.rotation.y = 6.28 * hash(x + 3, z);
    B.cyl(x, y + 0.06 * h, z, 0.012 * h, 0.02 * h, 0.16 * h, 0x3a2d24, undefined, 5);
  }
  function rock(B, x, z, s, y = 0) {
    const o = B.mesh(B.geo(T.IcosahedronGeometry, 1, 0), paint(0x6a7278, "grain"), x, y + s * 0.22, z);
    o.scale.set(s, s * 0.62, s * (0.7 + 0.4 * hash(x, z)));
    o.rotation.set(hash(z, 1), 6.28 * hash(x, 2), 0);
  }

  return { strut, skin, gable, truck, crate, bowl, railing, tower, van, easel, pine, rock };
}
