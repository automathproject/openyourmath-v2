import * as T from "../../kit/three.module.min.js";
import { mergeStatic } from "../../kit/engine/graphics/merge.js";

export const camera = {
  position: [0, 3.1, 7.53],
  lookAt: [0, 1.73, 0],
  panWidth: 0.85,
};
export const portraitCamera = { ...camera, lookAt: [0, 2, 0], fov: 22 };

// Le bureau, la nuit : boiseries, fenêtre sur la montagne, lampe de banquier.
export function build(graphics, { done }) {
  const { group, target, glow, ink, steel, white, light, gold, canvas, person, bulb, paint, within, assets } = graphics;
  const oak = paint(0x6f4530, "planches"),
    walnut = paint(0x5a3626, "grain"),
    leather = paint(0x2a5142, "grain"),
    brass = paint(0xc99a3f, "", { flatShading: false }),
    satin = (color) => paint(color, "", { flatShading: false });
  // Chaque pièce est construite puis fusionnée d'un bloc : le décor (sans
  // identifiant), ou un objet à examiner.
  function piece(id, make, x = 0, y = 0, z = 0, turn = 0) {
    const at = group(x, y, z);
    at.rotation.y = turn;
    if (id) target(id, at);
    make(within(at));
    mergeStatic(at, assets);
    return at;
  }

  piece(null, ({ box, cyl, mesh, geo }) => {
    // Parquet à l'anglaise, lames décalées, et tapis.
    for (let j = 0; j < 23; j++)
      for (let i = 0; i < 4; i++) {
        const tone = [0x6b442f, 0x7a4d35, 0x72482f, 0x644030][(i * 7 + j * 5) % 4];
        box(-6.2 + i * 4.1 + (j % 3) * 0.9 - 0.9, -0.055, j * 0.44 - 4.8, 4.08, 0.11, 0.425, tone);
      }
    box(0, 0.006, 1, 7.6, 0.012, 4.6, 0x5a2a2c);
    box(0, 0.012, 1, 7.1, 0.012, 4.1, 0x7a3a36);
    box(0, 0.018, 1, 6.7, 0.012, 3.7, 0x5a2a2c);
    // Murs peints, soubassement à panneaux, cimaise, plinthe et corniche.
    const wall = paint(0x4b6660, "enduit"),
      dado = paint(0x5a3a2a, "grain"),
      frame = paint(0x6d4732, "grain");
    box(0, 2.9, -3.65, 14, 3.8, 0.18, wall);
    box(0, 0.7, -3.6, 14, 1.4, 0.18, dado);
    box(0, 1.42, -3.5, 14, 0.09, 0.14, frame);
    box(0, 0.14, -3.48, 14, 0.28, 0.1, frame);
    box(0, 4.72, -3.5, 14, 0.2, 0.24, frame);
    for (let x = -5.4; x < 6; x += 1.2) {
      box(x, 0.82, -3.5, 0.94, 0.82, 0.03, frame);
      box(x, 0.82, -3.485, 0.78, 0.66, 0.03, dado);
    }
    for (const a of [-1, 1]) {
      box(a * 6, 2.3, 0, 0.15, 4.6, 8, wall);
      box(a * 5.95, 0.7, 0, 0.15, 1.4, 8, dado);
      box(a * 5.88, 1.42, 0, 0.12, 0.09, 8, frame);
      box(a * 5.88, 0.14, 0, 0.1, 0.28, 8, frame);
    }

    // Fenêtre : la base et la montagne sous la lune, comme sur l'illustration.
    const view = canvas(512, 512, (c, w, h) => {
      const sky = c.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#050d2c");
      sky.addColorStop(0.55, "#12407f");
      sky.addColorStop(1, "#2a7ab8");
      c.fillStyle = sky;
      c.fillRect(0, 0, w, h);
      c.fillStyle = "#dfe9ff";
      for (let i = 0; i < 60; i++) c.fillRect((i * 97.3) % w, (i * 53.7) % 250, i % 7 ? 2 : 3, i % 7 ? 2 : 3);
      const halo = c.createRadialGradient(150, 120, 30, 150, 120, 130);
      halo.addColorStop(0, "rgba(170,205,255,.6)");
      halo.addColorStop(1, "rgba(120,165,240,0)");
      c.fillStyle = halo;
      c.fillRect(0, 0, w, h);
      const shape = (color, points) => {
        c.fillStyle = color;
        c.beginPath();
        points.forEach(([x, y]) => c.lineTo(x, y));
        c.fill();
      };
      c.fillStyle = "#fbf0cd";
      c.beginPath();
      c.arc(150, 120, 34, 0, 7);
      c.fill();
      shape("rgba(70,120,190,.5)", [[250, 90], [360, 70], [512, 96], [400, 104]]);
      shape("#3a62a4", [[0, 330], [90, 250], [170, 310], [300, 170], [400, 280], [450, 240], [512, 300], [512, 512], [0, 512]]);
      shape("#24447c", [[300, 170], [330, 260], [300, 330], [360, 360], [420, 330], [400, 280]]);
      shape("#e8f0ff", [[300, 170], [252, 222], [276, 216], [282, 244], [302, 212]]);
      shape("#9fbbe8", [[300, 170], [302, 212], [318, 240], [328, 222], [350, 226]]);
      shape("#e8f0ff", [[90, 250], [66, 272], [88, 270], [106, 276], [112, 266]]);
      shape("#16305c", [[0, 380], [120, 330], [260, 384], [390, 326], [512, 372], [512, 512], [0, 512]]);
      for (let i = 0; i < 26; i++) {
        const x = i * 21 - 8, t = 40 + ((i * 37) % 38);
        shape("#0b1c38", [[x - 13, 440], [x, 440 - t], [x + 13, 440]]);
      }
      shape("#0d1a30", [[0, 436], [512, 436], [512, 512], [0, 512]]);
      shape("#1b2a44", [[40, 420], [40, 470], [230, 470], [230, 420], [135, 392]]);
      shape("#1b2a44", [[290, 430], [290, 474], [470, 474], [470, 430], [380, 404]]);
      c.fillStyle = "#ffc561";
      for (let i = 0; i < 6; i++) c.fillRect(58 + i * 28, 434, 14, 17);
      for (let i = 0; i < 5; i++) if (i !== 2) c.fillRect(306 + i * 32, 440, 16, 16);
    });
    mesh(geo(T.PlaneGeometry, 2.3, 2.4), view, -3.65, 2.72, -3.49);
    for (const a of [-1, 0, 1]) box(-3.65 + a * 1.17, 2.72, -3.42, a ? 0.16 : 0.09, 2.56, 0.16, 0xd8d0bd);
    for (const y of [1.48, 2.72, 3.96]) box(-3.65, y, -3.42, 2.46, y === 2.72 ? 0.08 : 0.14, 0.15, 0xd8d0bd);
    box(-3.65, 1.4, -3.3, 2.8, 0.09, 0.42, 0xe4dcc8);
    // Rideaux tirés, à plis, sur tringle de laiton.
    cyl(-3.65, 4.16, -3.24, 0.035, 0.035, 3.6, brass).rotation.z = Math.PI / 2;
    for (const a of [-1, 1]) {
      mesh(geo(T.SphereGeometry, 0.07, 10, 8), brass, -3.65 + a * 1.82, 4.16, -3.24);
      for (let j = 0; j < 5; j++)
        cyl(-3.65 + a * (1.28 + j * 0.105), 2.7, -3.24 + 0.035 * (j % 2), 0.05, 0.075, 2.86, satin(j % 2 ? 0x7a2c30 : 0x8c363a), undefined, 10);
      cyl(-3.65 + a * 1.5, 2.1, -3.22, 0.27, 0.27, 0.07, brass, undefined, 14).scale.z = 0.5;
    }
    // Bibliothèque basse sous la fenêtre.
    box(-4.15, 1.2, -3.12, 2.7, 0.08, 0.72, walnut);
    box(-4.15, 0.6, -3.35, 2.6, 1.2, 0.2, 0x2a1b14);
    for (const x of [-5.46, -4.15, -2.84]) box(x, 0.6, -3.12, 0.08, 1.2, 0.68, walnut);
    for (const y of [0.1, 0.62]) box(-4.15, y, -3.12, 2.6, 0.06, 0.66, walnut);
    const spines = [0x7a2c30, 0x2f4d6a, 0x3f5a3c, 0xa88440, 0x4a3a56, 0x8a5a3a];
    for (let r = 0; r < 2; r++)
      for (let i = 0; i < 26; i++) {
        const k = (i * 7 + r * 5) % 11;
        if (k === 3) continue;
        const b = box(-5.36 + i * 0.097, 0.13 + r * 0.52 + 0.19 + 0.008 * k, -3.0, 0.08, 0.36 + 0.016 * k, 0.36, spines[(i * 5 + r) % 6]);
        if (k === 4) b.rotation.z = 0.14;
      }
    // Cadres : photographie de promotion et décorations.
    for (const [x, y, w, h] of [[4.5, 3.75, 0.9, 0.66], [5.5, 3.75, 0.62, 0.66]]) {
      box(x, y, -3.52, w, h, 0.06, walnut);
      box(x, y, -3.48, w - 0.1, h - 0.1, 0.02, 0xe6dcc2);
    }
    box(4.5, 3.71, -3.465, 0.68, 0.36, 0.01, 0x54687c);
    for (let i = 0; i < 8; i++) {
      box(4.24 + i * 0.075, 3.65, -3.455, 0.05, 0.16, 0.01, 0x2c3a34);
      mesh(geo(T.SphereGeometry, 0.024, 8, 6), 0xd19a73, 4.24 + i * 0.075, 3.76, -3.455);
    }
    for (let i = 0; i < 3; i++) {
      box(5.33 + i * 0.17, 3.83, -3.462, 0.07, 0.2, 0.01, [0x2f55a8, 0x9e2a2c, 0x3f6b3c][i]);
      cyl(5.33 + i * 0.17, 3.67, -3.455, 0.05, 0.05, 0.015, brass, undefined, 14).rotation.x = Math.PI / 2;
    }
  });

  // Carte de la base : relief, routes, bâtiments, épingles et fil rouge.
  const map = canvas(1024, 576, (c, w, h) => {
    c.fillStyle = "#d3c9a0";
    c.fillRect(0, 0, w, h);
    c.lineWidth = 2;
    for (let i = 0; i < 9; i++) {
      c.strokeStyle = i % 3 ? "rgba(140,104,60,.35)" : "rgba(140,104,60,.7)";
      c.beginPath();
      for (let a = 0; a <= 6.3; a += 0.1) {
        const r = 26 + i * 24 + 9 * Math.sin(3 * a + i * 0.6) + 5 * Math.sin(5 * a);
        c.lineTo(800 + 1.25 * r * Math.cos(a), 170 + 0.8 * r * Math.sin(a));
      }
      c.stroke();
    }
    c.fillStyle = "rgba(108,136,84,.5)";
    for (let i = 0; i < 70; i++) {
      c.beginPath();
      c.arc((i * 151) % w, i % 2 ? 24 + ((i * 29) % 44) : h - 22 - ((i * 31) % 46), 13 + (i % 4) * 5, 0, 7);
      c.fill();
    }
    c.strokeStyle = "rgba(60,78,92,.28)";
    for (let x = 64; x < w; x += 64) c.strokeRect(x, -2, 0.1, h + 4);
    for (let y = 64; y < h; y += 64) c.strokeRect(-2, y, w + 4, 0.1);
    c.strokeStyle = "#f7eccb";
    c.lineWidth = 17;
    c.lineJoin = "round";
    for (const line of [[[0, 330], [300, 330], [1024, 330]], [[300, 330], [300, 180], [150, 130]], [[300, 180], [620, 180], [780, 170]], [[300, 330], [280, 470], [90, 480]]]) {
      c.beginPath();
      line.forEach(([x, y]) => c.lineTo(x, y));
      c.stroke();
    }
    c.lineWidth = 5;
    c.strokeStyle = "#48505a";
    c.setLineDash([18, 9]);
    c.strokeRect(52, 74, 916, 430);
    c.setLineDash([]);
    const block = (x, y, bw, bh, color = "#5d6b72") => {
      c.fillStyle = "rgba(40,36,24,.3)";
      c.fillRect(x + 5, y + 6, bw, bh);
      c.fillStyle = color;
      c.fillRect(x, y, bw, bh);
    };
    for (const x of [380, 480, 580]) block(x, 222, 74, 46, "#8a5142");
    block(400, 402, 210, 36);
    block(150, 214, 92, 40);
    block(96, 292, 58, 100);
    block(140, 420, 110, 54);
    block(752, 142, 40, 28);
    c.font = "bold 24px sans-serif";
    c.fillStyle = "#2f3840";
    c.fillText("COUR", 470, 316);
    c.fillText("STAND", 96, 112);
    c.fillText("RADAR", 826, 150);
    c.fillText("P.C.", 480, 470);
    c.strokeStyle = "#b8322a";
    c.lineWidth = 4;
    c.beginPath();
    for (const [x, y] of [[505, 404], [505, 296], [150, 132], [800, 172], [505, 404]]) c.lineTo(x, y);
    c.stroke();
    for (const [x, y, color] of [[505, 404, "#194275"], [505, 296, "#b8322a"], [150, 132, "#b8322a"], [800, 172, "#b8322a"]]) {
      c.fillStyle = "rgba(20,20,20,.35)";
      c.beginPath();
      c.arc(x + 5, y + 7, 13, 0, 7);
      c.fill();
      c.fillStyle = color;
      c.beginPath();
      c.arc(x, y, 14, 0, 7);
      c.fill();
      c.fillStyle = "rgba(255,255,255,.6)";
      c.beginPath();
      c.arc(x - 4, y - 5, 4, 0, 7);
      c.fill();
    }
    const age = c.createRadialGradient(w / 2, h / 2, 220, w / 2, h / 2, 640);
    age.addColorStop(0, "rgba(120,80,30,0)");
    age.addColorStop(1, "rgba(110,66,24,.5)");
    c.fillStyle = age;
    c.fillRect(0, 0, w, h);
  });
  piece("map", ({ box, cyl, mesh, geo }) => {
    box(0, 2.76, -3.5, 3.86, 2.24, 0.1, walnut);
    for (const s of [-1, 1]) {
      box(0, 2.76 + s * 1.09, -3.42, 3.94, 0.12, 0.12, 0x7d5238);
      box(s * 1.92, 2.76, -3.42, 0.12, 2.3, 0.12, 0x7d5238);
    }
    mesh(geo(T.PlaneGeometry, 3.7, 2.06), map, 0, 2.76, -3.435);
    // Réglette d'éclairage du tableau.
    for (const x of [-0.9, 0.9]) cyl(x, 3.98, -3.34, 0.02, 0.02, 0.3, brass).rotation.x = 0.9;
    cyl(0, 4.04, -3.22, 0.07, 0.07, 2.2, brass, undefined, 12).rotation.z = Math.PI / 2;
  });
  // Le drapeau ondule : il reste en plusieurs pièces.
  {
    const at = target("map", group(0, 0, 0));
    const G = within(at);
    G.flag(2.3, -3.13, 3.75);
    G.cyl(2.3, 0.05, -3.13, 0.26, 0.3, 0.1, brass, undefined, 18);
  }

  piece(
    "archive",
    ({ box, cyl }) => {
      box(0, 1.31, 0, 1.42, 2.62, 0.9, 0x5d6f70);
      box(0, 0.06, 0.02, 1.46, 0.12, 0.94, 0x2c3a3e);
      box(0, 2.64, 0, 1.5, 0.07, 0.98, 0x7a8d8c);
      for (let j = 0; j < 3; j++) {
        const y = 0.5 + j * 0.8;
        box(0, y, 0.46, 1.32, 0.74, 0.05, 0x2c3a3e);
        box(0, y, 0.49, 1.27, 0.69, 0.06, 0x7d9190);
        box(0, y + 0.31, 0.53, 1.2, 0.02, 0.01, 0x9aacaa);
        box(0, y + 0.16, 0.53, 0.44, 0.2, 0.02, brass);
        box(0, y + 0.16, 0.545, 0.38, 0.14, 0.01, j < done ? light : white);
        for (let i = 0; i < 2; i++) box(-0.03, y + 0.18 - i * 0.045, 0.552, 0.26 - i * 0.08, 0.012, 0.004, 0x4c5660);
        cyl(0, y - 0.08, 0.6, 0.026, 0.026, 0.44, brass, undefined, 10).rotation.z = Math.PI / 2;
        for (const s of [-0.2, 0.2]) cyl(s, y - 0.08, 0.56, 0.02, 0.02, 0.1, brass, undefined, 8).rotation.x = Math.PI / 2;
      }
      cyl(0.52, 2.42, 0.53, 0.04, 0.04, 0.04, brass, undefined, 12).rotation.x = Math.PI / 2;
      // Cartons et képi posés dessus.
      box(-0.28, 2.8, -0.04, 0.68, 0.26, 0.6, 0xa98452);
      box(-0.28, 2.95, -0.04, 0.72, 0.06, 0.64, 0xbd975f);
      box(-0.28, 2.8, 0.27, 0.26, 0.12, 0.01, 0xf0e6cc);
    },
    4.05, 0, -2.62, -0.23,
  );

  const officer = target("colonel", person(0, -0.84, 0x253444, 0xd39872, { leader: true }));
  officer.scale.setScalar(1.38);

  // Bureau de chêne : plateau mouluré, caissons à panneaux, sous-main de cuir.
  piece(null, ({ box, cyl }) => {
    box(0, 1.19, 0.42, 5.9, 0.1, 2, oak);
    box(0, 1.12, 0.42, 5.78, 0.06, 1.9, walnut);
    box(0, 1.17, 1.425, 5.92, 0.03, 0.02, brass);
    box(0, 0.6, 0.42, 5.4, 1.02, 1.64, walnut);
    box(0, 0.08, 0.42, 5.52, 0.16, 1.76, 0x3a231a);
    for (const x of [-1.92, 0, 1.92]) {
      const w = x ? 1.5 : 1.9;
      box(x, 0.62, 1.25, w, 0.8, 0.05, 0x75492f);
      box(x, 0.62, 1.27, w - 0.18, 0.62, 0.05, 0x4c2e21);
      box(x, 0.62, 1.285, w - 0.34, 0.46, 0.05, 0x65402c);
    }
    for (const x of [-2.72, -1.06, 1.06, 2.72]) {
      box(x, 0.62, 1.27, 0.12, 0.98, 0.08, 0x7d5036);
      box(x, 1.05, 1.32, 0.16, 0.1, 0.05, brass);
    }
    // Pot à crayons, tasse.
    cyl(1.0, 1.35, -0.12, 0.09, 0.08, 0.22, satin(0x2f4d6a), undefined, 14);
    for (let i = 0; i < 4; i++) {
      const p = cyl(0.97 + 0.02 * i, 1.5, -0.12 + 0.02 * (i % 2), 0.012, 0.012, 0.32, [0xd8a33c, 0xb8322a, 0x2b2f36, 0x3f6b3c][i]);
      p.rotation.z = 0.24 - i * 0.14;
    }
    cyl(2.62, 1.32, 0.86, 0.1, 0.085, 0.17, satin(0xe9e1cf), undefined, 18);
    cyl(2.62, 1.395, 0.86, 0.085, 0.085, 0.01, 0x2e1c12, undefined, 18);
  });
  piece("files", ({ box, cyl }) => {
    box(0, 1.25, 0.5, 2.3, 0.02, 1.3, leather);
    for (const s of [-1, 1]) {
      box(s * 1.1, 1.263, 0.5, 0.02, 0.006, 1.2, brass);
      box(0, 1.263, 0.5 + s * 0.6, 2.2, 0.006, 0.02, brass);
    }
    // Pile de dossiers sanglés.
    for (let j = 0; j < 5; j++) {
      const tilt = 0.12 + 0.04 * Math.sin(j * 2.3);
      box(1.38, 1.272 + 0.066 * j, 0.9, 1.05, 0.014, 0.7, [0xb8863f, 0x8c3b34, 0xb8863f, 0x3f6070, 0xc4934a][j]).rotation.y = tilt;
      box(1.39, 1.295 + 0.066 * j, 0.9, 1, 0.034, 0.66, 0xf0e8d4).rotation.y = tilt;
    }
    box(1.38, 1.6, 0.9, 1.06, 0.014, 0.7, 0xcf9d52).rotation.y = 0.12;
    box(1.3, 1.609, 0.88, 0.46, 0.006, 0.22, 0xf0e8d4).rotation.y = 0.12;
    // Trois chemises ouvertes, une par dossier de l'enquête.
    for (let j = 0; j < 3; j++) {
      const x = -0.81 + j * 0.79,
        turn = 0.09 * (j - 1);
      const put3 = (dx, y, dz, w, h, d, color) => {
        const c = Math.cos(turn), s = Math.sin(turn);
        box(x + dx * c + dz * s, y, 0.61 - dx * s + dz * c, w, h, d, color).rotation.y = turn;
      };
      put3(0, 1.285, 0, 0.68, 0.02, 0.86, 0xc9963f);
      put3(0.02, 1.302, 0.01, 0.6, 0.016, 0.78, 0xf5eedd);
      put3(0, 1.316, 0, 0.67, 0.012, 0.85, 0xddae5e);
      put3(-0.16, 1.312, -0.44, 0.24, 0.014, 0.06, 0xddae5e);
      put3(0, 1.324, 0.1, 0.4, 0.004, 0.24, 0xf5eedd);
      put3(0.18, 1.324, -0.24, 0.2, 0.004, 0.09, 0xb8322a);
    }
    // Stylo-plume.
    const pen = cyl(-0.38, 1.345, 1.03, 0.014, 0.018, 0.36, 0x1a2230, undefined, 10);
    pen.rotation.set(Math.PI / 2, 0, 1.1);
  });
  piece("colonel", ({ box, sign }) => {
    box(0.06, 1.27, 1.3, 1.6, 0.06, 0.22, 0x3a231a);
    box(0.06, 1.42, 1.29, 1.5, 0.3, 0.07, brass);
    sign("COLONELLE", 0.06, 1.42, 1.33, 1.42, 0.235);
  });
  piece("lamp", ({ cyl, mesh, geo, box }) => {
    // Lampe de banquier : pied tourné, abat-jour de verre vert, tirette.
    const [x, z] = [-1.89, 0.45];
    cyl(x, 1.27, z, 0.34, 0.38, 0.06, brass, undefined, 24);
    cyl(x, 1.32, z, 0.2, 0.32, 0.06, brass, undefined, 24);
    cyl(x, 1.7, z, 0.032, 0.045, 0.72, brass, undefined, 14);
    for (const y of [1.42, 1.86]) mesh(geo(T.SphereGeometry, 0.065, 14, 10), brass, x, y, z).scale.y = 0.6;
    const glass = new T.MeshPhongMaterial({ color: 0x1f8a57, emissive: 0x0f5a36, specular: 0x4f8f70, shininess: 40, side: T.DoubleSide });
    const profile = [[0.1, 0.2], [0.24, 0.18], [0.4, 0.08], [0.52, -0.06], [0.58, -0.2], [0.595, -0.22]];
    const shape = new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), 36);
    assets.geos.set("abat-jour", shape);
    mesh(shape, glass, x, 2.24, z);
    mesh(geo(T.TorusGeometry, 0.595, 0.014, 6, 36), brass, x, 2.02, z).rotation.x = Math.PI / 2;
    cyl(x, 2.46, z, 0.05, 0.11, 0.06, brass, undefined, 16);
    mesh(geo(T.SphereGeometry, 0.045, 12, 8), brass, x, 2.52, z);
    cyl(x, 2.04, z, 0.5, 0.5, 0.012, light, undefined, 28);
    cyl(x + 0.4, 1.9, z + 0.18, 0.005, 0.005, 0.24, brass);
    mesh(geo(T.SphereGeometry, 0.022, 8, 6), brass, x + 0.4, 1.77, z + 0.18);
    box(x, 1.236, z, 0.01, 0.01, 0.01, brass);
  });
  bulb(-1.75, 1.9, 0.5, 7.5, 4.6);
  piece("stamp", ({ cyl, box, mesh, geo }) => {
    // Encrier, tampon à poignée tournée et son coussin.
    cyl(-1.25, 1.31, -0.05, 0.13, 0.15, 0.14, satin(0x26344a), undefined, 18);
    cyl(-1.25, 1.41, -0.05, 0.07, 0.08, 0.06, brass, undefined, 16);
    box(-1.08, 1.27, 0.89, 0.42, 0.05, 0.3, 0x2b3440);
    box(-1.08, 1.3, 0.89, 0.36, 0.02, 0.24, 0x8c2f38);
    box(-1.08, 1.34, 0.89, 0.27, 0.07, 0.17, 0x2a1b14);
    cyl(-1.08, 1.44, 0.89, 0.04, 0.075, 0.16, satin(0x9a5a34), undefined, 16);
    mesh(geo(T.SphereGeometry, 0.075, 16, 12), satin(0x9a5a34), -1.08, 1.57, 0.89);
  });
  piece("phone", ({ box, cyl, mesh, geo }) => {
    // Téléphone à cadran : socle galbé, berceau, combiné et cordon.
    const red = satin(0xa33a32), dark = satin(0x7c2a26);
    const shell = cyl(2, 1.4, 0, 0.27, 0.45, 0.3, red, undefined, 4);
    shell.rotation.y = Math.PI / 4;
    shell.scale.z = 0.8;
    box(2, 1.255, 0, 0.7, 0.05, 0.54, 0x2a1b1a);
    const dial = cyl(2, 1.44, 0.2, 0.15, 0.16, 0.03, 0x1d2126, undefined, 24);
    dial.rotation.x = 0.98;
    for (let i = 0; i < 10; i++) {
      const a = 0.7 + i * 0.52, u = 0.105 * Math.cos(a), v = 0.105 * Math.sin(a);
      const hole = cyl(2 + u, 1.45 + v * 0.83 + 0.008, 0.21 - v * 0.555 + 0.008, 0.02, 0.02, 0.02, 0xe9e1cf, undefined, 10);
      hole.rotation.x = 0.98;
    }
    const hub = cyl(2, 1.452, 0.212, 0.05, 0.05, 0.03, brass, undefined, 16);
    hub.rotation.x = 0.98;
    for (const a of [-1, 1]) {
      box(2 + a * 0.2, 1.59, -0.05, 0.06, 0.12, 0.2, dark);
      const cup = cyl(2 + a * 0.36, 1.63, -0.04, 0.1, 0.12, 0.13, red, undefined, 18);
      cup.rotation.z = a * 0.12;
    }
    const grip = cyl(2, 1.72, -0.04, 0.055, 0.055, 0.66, red, undefined, 14);
    grip.rotation.z = Math.PI / 2;
    for (const a of [-1, 1]) mesh(geo(T.SphereGeometry, 0.085, 14, 10), red, 2 + a * 0.33, 1.7, -0.04);
    for (let i = 0; i < 9; i++) mesh(geo(T.TorusGeometry, 0.03, 0.009, 5, 10), 0x1d2126, 1.63 - i * 0.028, 1.265 + 0.02 * (i % 2), 0.1 + i * 0.035);
  });
  // Lueur de la lampe : cône sous l'abat-jour, nappe sur le bureau, halo.
  const glowMap = (draw) => {
    const m = canvas(128, 128, draw);
    Object.assign(m, { transparent: true, depthWrite: false, blending: T.AdditiveBlending });
    return m;
  };
  const radial = (stops) => (c) => {
    const r = c.createRadialGradient(64, 64, 2, 64, 64, 63);
    stops.forEach(([at, color]) => r.addColorStop(at, color));
    c.fillStyle = r;
    c.fillRect(0, 0, 128, 128);
  };
  const { mesh, geo } = graphics;
  mesh(geo(T.PlaneGeometry, 3, 2), glowMap(radial([[0, "#7a4f1f"], [0.5, "#33200c"], [1, "#000"]])), -1.7, 1.247, 0.42).rotation.x = -Math.PI / 2;
  mesh(geo(T.PlaneGeometry, 3.4, 3.4), glowMap(radial([[0, "#5a3f18"], [0.35, "#211707"], [1, "#000"]])), -1.89, 2.05, 0.5);
  // Clair de lune posé en biais sur le parquet et les boiseries.
  const beam = mesh(geo(T.PlaneGeometry, 2.4, 3.4), glowMap((c, w, h) => {
    c.fillStyle = "#000";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#1c3352";
    for (const x of [10, 68]) for (const y of [8, 68]) c.fillRect(x, y, 50, 52);
  }), -4.3, 0.02, -0.6);
  beam.rotation.set(-Math.PI / 2, 0, 0.32);
  bulb(0.2, 2.6, 1.2, 4, 4.4);
}
