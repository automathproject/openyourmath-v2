import * as T from "./three.module.min.js";

// Le décor ne connaît que les observations déjà visibles dans la fiche.
export function mount(
  host,
  { i, values = [], done, remaining, approved, portrait = false },
  sound,
  { describe, inspect } = {},
) {
  const yard = i === 1,
    station = i === 3,
    office = !i,
    range = i === 2;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 2, 0.1, 140);
  const renderer = new T.WebGLRenderer({
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.setPixelRatio(Math.min(1.5, devicePixelRatio));
  host.replaceChildren(renderer.domElement);
  const night = 0x152e56;
  scene.background = new T.Color(range ? 0xf9b570 : night);
  scene.fog = new T.Fog(scene.background, range ? 17 : 15, range ? 56 : 42);
  const clock = [],
    mats = new Map(),
    geos = new Map(),
    textures = [];
  const put = (parent, o, x, y, z) => {
    parent.add(o);
    o.position.set(x, y, z);
    return o;
  };
  const group = (x, y, z, parent = scene) =>
    put(parent, new T.Group(), x, y, z);
  // Les éléments composites partagent une seule entrée dans le carnet.
  function target(id, object) {
    object.userData.clue = id;
    return object;
  }
  function assemble(id, build) {
    const start = scene.children.length;
    build();
    for (const child of scene.children.slice(start)) target(id, child);
  }
  function geo(type, ...args) {
    const k = type.name + args.join(":");
    if (!geos.has(k)) geos.set(k, new type(...args));
    return geos.get(k);
  }
  function mesh(g, col, x, y, z, parent = scene) {
    if (!mats.has(col))
      mats.set(
        col,
        typeof col === "object"
          ? col
          : new T.MeshStandardMaterial({
              color: col,
              flatShading: true,
              roughness: 0.83,
            }),
      );
    const o = put(parent, new T.Mesh(g, mats.get(col)), x, y, z);
    return o;
  }
  const box = (x, y, z, w, h, d, c, p) =>
    mesh(geo(T.BoxGeometry, w, h, d), c, x, y, z, p);
  const cyl = (x, y, z, a, b, h, c, p, n = 10) =>
    mesh(geo(T.CylinderGeometry, a, b, h, n), c, x, y, z, p);
  const glow = (color, opacity = 1) =>
    new T.MeshBasicMaterial({
      color,
      opacity,
      transparent: opacity < 1,
      depthWrite: opacity === 1,
    });
  const ink = 0x142033,
    steel = 0x505c63,
    wood = 0x754533,
    grass = 0x4e6148,
    white = 0xf9eac9,
    light = glow(0xffda87),
    gold = 0xf2bd48;
  const canvas = (w, h, draw) => {
    const el = document.createElement("canvas");
    el.width = w;
    el.height = h;
    draw(el.getContext("2d"), w, h);
    const tex = new T.CanvasTexture(el);
    tex.colorSpace = T.SRGBColorSpace;
    textures.push(tex);
    return new T.MeshBasicMaterial({ map: tex });
  };
  function sign(
    text,
    x,
    y,
    z,
    w,
    h,
    bg = "#192639",
    fg = "#ffdb82",
    p = scene,
  ) {
    return mesh(
      geo(T.PlaneGeometry, w, h),
      canvas(768, 128, (c, W, H) => {
        c.fillStyle = bg;
        c.fillRect(0, 0, W, H);
        c.font = "bold 72px sans-serif";
        c.textAlign = "center";
        c.fillStyle = fg;
        c.fillText(text, W / 2, 90, W - 40);
      }),
      x,
      y,
      z,
      p,
    );
  }
  const shade = (x, z, w, d) => {
    const s = mesh(
      geo(T.CircleGeometry, 1, 16),
      glow(0x040d18, 0.36),
      x,
      0.014,
      z,
    );
    s.rotation.x = -Math.PI / 2;
    s.scale.set(w, d, 1);
  };
  function flag(x, z, h) {
    cyl(x, h / 2, z, 0.042, 0.065, h, steel);
    const f = group(x, h - 0.56, z);
    for (let j = 0; j < 12; j++) {
      const s = box(
        0.08 + j * 0.16,
        0,
        0,
        0.165,
        1,
        0.04,
        [0x225cb5, white, 0xe74136][j >> 2],
        f,
      );
      clock.push((t) => {
        s.position.z = (0.2 * Math.sin(j * 0.55 - t * 2) * j) / 12;
        s.position.y = 0.045 * Math.sin(j * 0.5 - t * 2);
      });
    }
  }
  let nodAt = null;
  const nod = () => {
    nodAt = performance.now();
  };
  function person(x, z, hat, skin, leader = false) {
    const p = group(x, 0, z),
      uniform = leader ? 0x283c4c : 0x54644a;
    shade(x, z, 0.58, 0.34);
    for (const a of [-1, 1]) {
      box(a * 0.145, 0.44, 0, 0.24, 0.82, 0.29, uniform, p);
      box(a * 0.145, 0.12, 0.05, 0.255, 0.24, 0.39, ink, p);
      box(a * 0.39, 1.15, 0, 0.19, 0.61, 0.29, uniform, p).rotation.z =
        a * 0.09;
      box(a * 0.42, 0.8, 0.02, 0.16, 0.2, 0.2, skin, p);
      box(a * 0.32, 1.49, 0, 0.22, 0.04, 0.3, leader ? gold : uniform, p);
    }
    box(0, 1.15, 0, 0.61, 0.74, 0.36, uniform, p);
    box(0, 0.87, 0, 0.64, 0.105, 0.38, ink, p);
    box(0, 0.87, 0.2, 0.12, 0.08, 0.035, gold, p);
    for (let j = 0; j < 3; j++)
      box(
        0.1 + j * 0.052,
        1.32,
        0.19,
        0.044,
        0.078,
        0.02,
        [0xe8644b, white, gold][j],
        p,
      );
    const head = group(0, 1.52, 0, p);
    cyl(0, 0.23, 0, 0.295, 0.22, 0.49, skin, head, 8);
    cyl(0, 0.41, -0.04, 0.307, 0.292, 0.16, 0x382820, head);
    if (leader) cyl(0, 0.26, -0.21, 0.17, 0.13, 0.29, 0x372820, head);
    for (const a of [-1, 1]) {
      box(0.11 * a, 0.245, 0.242, 0.05, 0.045, 0.032, ink, head);
      box(
        0.11 * a,
        0.305,
        0.247,
        0.097,
        0.022,
        0.035,
        0x3c2c22,
        head,
      ).rotation.z = a * 0.08;
      box(0.27 * a, 0.195, 0, 0.06, 0.12, 0.068, skin, head);
    }
    box(0, 0.17, 0.25, 0.055, 0.083, 0.05, skin, head);
    box(0, 0.094, 0.222, 0.12, 0.012, 0.02, 0x824138, head);
    cyl(0, 0.49, 0, 0.36, 0.29, 0.16, hat, head).rotation.z = leader ? 0 : 0.19;
    if (leader) box(0, 0.41, 0.235, 0.51, 0.04, 0.28, ink, head);
    box(0, 0.48, 0.31, 0.07, 0.07, 0.025, gold, head);
    if (leader && portrait)
      clock.push(() => {
        if (nodAt === null || reduce) return;
        const t = Math.min(1, (performance.now() - nodAt) / 950);
        head.rotation.x = 0.16 * (1 - Math.cos(2 * Math.PI * t));
      });
    if (leader && approved)
      clock.push(
        (t) => (head.rotation.x = 0.14 * (1 - Math.cos(4 * Math.min(t, 1.57)))),
      );
    return p;
  }
  scene.add(
    new T.HemisphereLight(
      range ? 0xffead0 : 0xc2dcff,
      range ? 0xba7452 : 0x4d5573,
      range ? 2 : 1.55,
    ),
  );
  put(
    scene,
    new T.DirectionalLight(range ? 0xffce81 : 0xb4dbff, range ? 2.45 : 1.85),
    -5,
    9,
    4,
  );
  const bulb = (x, y, z, intensity, distance) =>
    put(scene, new T.PointLight(0xffb74f, intensity, distance), x, y, z);
  if (office) {
    for (let j = 0; j < 23; j++)
      box(
        0,
        -0.055,
        j * 0.44 - 4.8,
        14,
        0.11,
        0.433,
        j % 2 ? 0x684431 : 0x754c35,
      );
    box(0, 2.4, -3.65, 14, 4.8, 0.18, 0x445652);
    for (const a of [-1, 1]) box(a * 6, 2.3, 0, 0.15, 4.6, 8, 0x394b48);
    box(0, 0.19, -3.53, 14, 0.38, 0.07, wood);
    box(-3.65, 2.55, -3.48, 2.5, 2.6, 0.15, ink);
    for (let x = 0; x < 2; x++)
      for (let y = 0; y < 2; y++)
        box(
          -4.23 + x * 1.17,
          1.95 + y * 1.18,
          -3.38,
          1.08,
          1.09,
          0.06,
          glow(y ? 0x3064a4 : 0x1d437a),
        );
    for (let j = 0; j < 10; j++)
      box(
        -4.6 + (j % 5) * 0.46,
        1.55 + Math.floor(j / 5) * 0.21,
        -3.335,
        0.125,
        0.095,
        0.03,
        light,
      );
    assemble("map", () => {
      box(0, 2.63, -3.47, 3.8, 2.22, 0.16, wood);
      const map = canvas(768, 432, (c, w, h) => {
        c.fillStyle = "#bab890";
        c.fillRect(0, 0, w, h);
        c.lineWidth = 2;
        c.strokeStyle = "#878c64";
        for (let j = 0; j < 11; j++) {
          c.strokeRect(j * 73, 0, 73, h);
          c.strokeRect(0, j * 65, w, 65);
        }
        c.rotate(-0.25);
        c.fillStyle = "#727d66";
        for (let j = 0; j < 12; j++)
          c.fillRect(
            (j % 4) * 144 + 80,
            Math.floor(j / 4) * 110 + 144,
            102,
            60,
          );
        c.strokeStyle = "#f8eaca";
        c.lineWidth = 14;
        c.strokeRect(48, 117, 589, 316);
        for (let j = 0; j < 5; j++) {
          c.fillStyle = j % 2 ? "#b82e20" : "#194275";
          c.beginPath();
          c.arc(119 + j * 107, 230 + 104 * Math.sin(j * 4), 12, 0, 7);
          c.fill();
        }
      });
      mesh(geo(T.PlaneGeometry, 3.57, 2), map, 0, 2.63, -3.375);
    });
    assemble("map", () => flag(2.22, -3.13, 3.7));
    const archive = target("archive", group(4.05, 0, -2.62));
    archive.rotation.y = -0.23;
    box(0, 1.31, 0, 1.42, 2.62, 0.92, 0x515e60, archive);
    for (let j = 0; j < 3; j++) {
      box(0, 0.49 + j * 0.8, 0.49, 1.29, 0.71, 0.12, 0x718080, archive);
      box(0, 0.47 + j * 0.8, 0.6, 0.4, 0.06, 0.1, ink, archive);
      box(
        0,
        0.65 + j * 0.8,
        0.57,
        0.27,
        0.12,
        0.03,
        j < done ? light : white,
        archive,
      );
    }
    const officer = target(
      "colonel",
      person(0, -0.84, 0x253444, 0xd39872, true),
    );
    officer.scale.setScalar(1.38);
    box(0, 1.15, 0.42, 5.9, 0.18, 2, wood);
    box(0, 0.55, 0.42, 5.49, 1.1, 1.69, 0x4a2d24);
    assemble("files", () => {
      box(0, 1.25, 0.5, 2.2, 0.018, 1.3, 0x244238);
      for (let j = 0; j < 5; j++)
        box(
          1.38,
          1.27 + 0.056 * j,
          0.9,
          1.05,
          0.05,
          0.68,
          j % 2 ? white : 0xb88a49,
        ).rotation.y = 0.12;
      for (let j = 0; j < 3; j++)
        box(
          -0.81 + j * 0.79,
          1.31,
          0.61,
          0.68,
          0.045,
          0.86,
          0xd3a458,
        ).rotation.y = 0.09 * j;
    });
    assemble("colonel", () => {
      box(0.06, 1.38, 1.29, 1.45, 0.29, 0.1, ink);
      sign("COLONELLE", 0.06, 1.38, 1.35, 1.4, 0.25);
    });
    assemble("lamp", () => {
      cyl(-1.89, 1.28, 0.45, 0.32, 0.4, 0.08, ink);
      cyl(-1.89, 1.77, 0.45, 0.045, 0.045, 1, gold);
      cyl(-1.89, 2.24, 0.45, 0.28, 0.59, 0.45, 0x227e51);
      cyl(-1.89, 2.02, 0.45, 0.56, 0.56, 0.037, light);
      bulb(-1.75, 1.92, 0.47, 5.8, 3.8);
    });
    assemble("stamp", () => {
      cyl(-1.25, 1.36, -0.05, 0.12, 0.14, 0.23, ink);
      cyl(-1.08, 1.47, 0.89, 0.075, 0.09, 0.26, wood);
      box(-1.08, 1.31, 0.89, 0.29, 0.09, 0.18, ink);
    });
    assemble("phone", () => {
      box(2, 1.39, -0.02, 0.75, 0.3, 0.44, ink);
      box(2, 1.68, -0.04, 0.88, 0.13, 0.2, 0x9e3930);
      for (let a of [-1, 1])
        box(2 + a * 0.36, 1.57, -0.04, 0.2, 0.21, 0.23, 0x9e3930);
      cyl(2, 1.45, 0.21, 0.115, 0.115, 0.04, steel).rotation.x = Math.PI / 2;
    });
    bulb(0.2, 2.6, 1, 4, 4);
  } else {
    box(
      0,
      -0.1,
      -7,
      120,
      0.2,
      100,
      range ? 0xc59151 : station ? 0x21404d : 0x394764,
    );
    for (let j = 0; j < 26; j++) {
      const x = ((j % 13) - 6) * 4.3,
        z = -24 - 8 * Math.floor(j / 13);
      cyl(
        x,
        3,
        z,
        0.01,
        7,
        10 + 6 * (1 + Math.sin(j * 7)),
        range ? 0xb56a4c : 0x243b62,
        scene,
        6,
      );
    }
    for (let j = 0; j < 42; j++) {
      const x = (j % 2 ? 1 : -1) * (6.6 + Math.abs(Math.sin(j)) * 10),
        z = -j * 0.49,
        h = 2.3 + Math.sin(j) * 1.3;
      cyl(
        x,
        h * 0.6,
        z,
        0,
        1.12,
        h * 1.6,
        range ? 0x535039 : 0x13263d,
        scene,
        7,
      );
    }
    if (station) {
      // Station de montagne distincte de la cour. La parabole et le pupitre
      // restent visibles même lorsque les animations sont désactivées.
      const ice = glow(0x84f8f2),
        lamps = glow(0xffad5b),
        dark = 0x102436;
      const sky = canvas(64, 512, (ctx, w, h) => {
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, "#03152c");
        grad.addColorStop(0.53, "#126182");
        grad.addColorStop(1, "#58d4c0");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      });
      sky.fog = false;
      mesh(geo(T.PlaneGeometry, 100, 34), sky, 0, 7, -46);
      const stars = [];
      for (let j = 0; j < 190; j++)
        stars.push(
          26 * Math.sin(j * 46.72),
          4 + 15 * Math.abs(Math.sin(j * 23.193)),
          -32 - (j % 5),
        );
      const starGeo = new T.BufferGeometry();
      starGeo.setAttribute("position", new T.Float32BufferAttribute(stars, 3));
      const starMat = new T.PointsMaterial({
        color: 0xbdfbff,
        size: 0.068,
        fog: false,
      });
      geos.set("stars", starGeo);
      mats.set("stars", starMat);
      scene.add(new T.Points(starGeo, starMat));
      const moon = glow(0xfff0bc);
      moon.fog = false;
      mesh(geo(T.SphereGeometry, 1.08, 24, 16), moon, -8.7, 9.18, -18);
      for (let j = 0; j < 18; j++) {
        const x = -19 + j * 2.35;
        cyl(
          x,
          0,
          -15 - (j % 3),
          0.01,
          4.6,
          10 + 6 * Math.cos(j * 2.47),
          j % 2 ? 0x194358 : 0x155367,
          scene,
          5,
        );
      }
      for (let j = 0; j < 48; j++) {
        const x = -14 + ((j * 13) % 49) * 0.6,
          z = -9 - (j % 4) * 1.5,
          h = 1.5 + Math.sin(j * 2.78) * 0.65;
        cyl(x, h, z, 0, h * 0.52, h * 2, 0x0b2533, scene, 6);
      }
      // Bâtiment de veille, balisage de la terrasse et témoins.
      assemble("cabin", () => {
        box(-4, 1.29, -4.7, 5.2, 2.58, 2.8, 0x25445c);
        box(-4, 2.68, -4.7, 5.55, 0.22, 3.04, dark);
        for (let j = 0; j < 6; j++) {
          box(
            -6.1 + j * 0.74,
            1.47,
            -3.285,
            0.65,
            0.84,
            0.05,
            j === 2 ? 0x173445 : lamps,
          );
          box(-6.1 + j * 0.74, 1.5, -3.24, 0.67, 0.042, 0.04, dark);
        }
        sign(
          "STATION RADAR",
          -4,
          2.32,
          -3.21,
          3.53,
          0.54,
          "#0a1e2c",
          "#a0fdf0",
        );
        box(-4, 0.88, -3.14, 5.32, 0.11, 0.39, dark);
        bulb(-4, 1.6, -2.8, 5, 4);
        for (const x of [-5.98, -5.62, -2.2]) {
          cyl(x, 3.36, -4, 0.026, 0.043, 1.35, steel);
          cyl(x, 4.08, -4, 0.052, 0.052, 0.11, lamps);
        }
      });
      for (let j = -5; j <= 6; j++) {
        box(j * 1.72, 0.5, -6.8, 0.07, 1, 0.08, steel);
        box(j * 1.72, 0.99, -6.8, 0.14, 0.08, 0.14, ice);
      }
      for (const h of [0.46, 0.91]) box(0, h, -6.8, 20, 0.054, 0.06, steel);
      for (let j = -4; j <= 4; j++)
        box(j * 2, 0.006, -2, 0.013, 0.01, 12, 0x193847);
      for (let j = -3; j <= 2; j++)
        box(0, 0.006, j * 2, 25, 0.01, 0.014, 0x193847);
      for (let j = 0; j < 9; j++)
        box(4.6, 0.02, -5 + j * 1.18, 0.1, 0.02, 0.58, ice);
      target("sergeant", person(-4.78, 0.87, 0x983130, 0xae6845)).rotation.y =
        0.38;
      target("analyst", person(-1.27, 1.47, 0x246e72, 0xe4ae7d)).rotation.y =
        -0.43;
      const desk = target("screen", group(-2.87, 0, 1.6));
      desk.rotation.y = 0.18;
      box(0, 0.55, 0, 1.7, 1.1, 0.85, dark, desk);
      box(0, 1.06, 0, 1.92, 0.1, 1.04, 0x456372, desk);
      box(0, 1.6, 0, 1.87, 1.15, 0.12, ink, desk);
      const screen = canvas(512, 300, (c, w, h) => {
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
        for (const [x, y] of [
          [48, -56],
          [-70, 28],
          [78, 40],
        ]) {
          c.beginPath();
          c.arc(x, y, 6, 0, Math.PI * 2);
          c.fill();
        }
      });
      mesh(geo(T.PlaneGeometry, 1.71, 1), screen, 0, 1.6, 0.071, desk);
      for (let j = 0; j < 7; j++)
        box(
          -0.59 + j * 0.19,
          1.13,
          0.34,
          0.12,
          0.04,
          0.12,
          j % 3 ? ice : lamps,
          desk,
        );
      const cyanLight = (x, y, z, power, d) =>
        put(scene, new T.PointLight(0x3ceae6, power, d), x, y, z);
      cyanLight(-2.7, 1.7, 2.1, 2.9, 3.1);
      // Parabole à facettes et treillis contrasté, au premier plan.
      const tower = target("dish", group(1.97, 0, -1.37));
      shade(1.97, -1.37, 2.7, 1.73);
      cyl(0, 0.22, 0, 1.64, 1.97, 0.44, 0x41586a, tower, 12);
      cyl(0, 0.47, 0, 1.65, 1.65, 0.085, ice, tower, 12);
      cyl(0, 0.63, 0, 1.53, 1.59, 0.23, ink, tower, 12);
      function rod(a, b, r, color, parent) {
        const A = new T.Vector3(...a),
          B = new T.Vector3(...b),
          mid = A.clone().lerp(B, 0.5);
        const o = cyl(
          mid.x,
          mid.y,
          mid.z,
          r,
          r,
          A.distanceTo(B),
          color,
          parent,
          6,
        );
        o.quaternion.setFromUnitVectors(
          new T.Vector3(0, 1, 0),
          B.sub(A).normalize(),
        );
        return o;
      }
      for (const a of [-1, 1])
        for (const b of [-1, 1]) {
          const bottom = [a * 1.02, 0.68, b * 1.02],
            top = [a * 0.55, 2.55, b * 0.55];
          rod(bottom, top, 0.106, 0x849aaf, tower);
          rod(bottom, [-a * 0.55, 2.55, b * 0.55], 0.047, 0x557992, tower);
          rod(bottom, [a * 0.55, 2.55, -b * 0.55], 0.047, 0x557992, tower);
        }
      cyl(0, 2.6, 0, 0.98, 1.06, 0.23, steel, tower);
      cyl(0, 2.74, 0, 0.82, 0.82, 0.07, ice, tower);
      cyl(0, 3.11, 0, 0.46, 0.74, 0.72, 0x334762, tower);
      cyanLight(1.97, 1.32, -1, 4, 3.9);
      const pivot = group(0, 3.47, 0, tower),
        dish = group(0, 0, 0, pivot);
      dish.rotation.x = -0.59;
      const R = 2.55,
        depth = 0.88;
      const profile = Array.from(
        { length: 9 },
        (_, j) => new T.Vector2((R * j) / 8, depth * (j / 8) ** 2),
      );
      const panels = new T.MeshStandardMaterial({
        color: 0x80b6c8,
        flatShading: true,
        side: T.DoubleSide,
        roughness: 0.52,
      });
      const shell = mesh(
        geo(T.LatheGeometry, profile, 32),
        panels,
        0,
        0,
        0,
        dish,
      );
      shell.rotation.x = Math.PI / 2;
      const loopRing = (r, z, w, col) =>
        mesh(geo(T.TorusGeometry, r, w, 6, 48), col, 0, 0, z, dish);
      for (let j = 1; j <= 4; j++)
        loopRing((R * j) / 4, depth * (j / 4) ** 2 + 0.016, 0.022, 0x26415b);
      loopRing(R, depth, 0.065, 0x477793);
      loopRing(R, depth + 0.054, 0.025, ice);
      for (let j = 0; j < 16; j++) {
        const a = (j * Math.PI) / 8;
        const at = (u) => [
          R * u * Math.cos(a),
          R * u * Math.sin(a),
          depth * u * u + 0.035,
        ];
        for (let k = 0; k < 4; k++)
          rod(at(k / 4), at((k + 1) / 4), 0.021, 0x314b65, dish);
        if (j % 4 === 0) rod(at(0.86), [0, 0, 2.16], 0.037, 0x253850, dish);
      }
      rod([0, 0, 0], [0, 0, 2.26], 0.1, 0x364b63, dish);
      rod([0, 0, 2.02], [0, 0, 2.34], 0.21, 0x183249, dish);
      const beacon = glow(0xff5029);
      mesh(geo(T.SphereGeometry, 0.122, 10, 8), beacon, 0, 0, 2.36, dish);
      clock.push((t) => {
        pivot.rotation.y = -0.69 + 0.33 * Math.sin(t * 0.51);
        beacon.color.setHex(Math.sin(t * 4) > 0 ? 0xff542e : 0xffba70);
      });
    } else if (yard) {
      assemble("quarters", () => {
        for (let j = 0; j < 3; j++) {
          const x = (j - 1) * 7.4;
          box(x, 1.6, -10, 7.15, 3.2, 3.3, 0x694951);
          box(x, 3.28, -10, 7.47, 0.22, 3.5, ink);
          for (let k = 0; k < 6; k++)
            box(
              x + (k - 2.5) * 1.14,
              1.38,
              -8.32,
              0.79,
              0.83,
              0.07,
              k % 3 === 0 ? light : 0x1a324a,
            );
          sign(
            "Compagnie " + ["un", "deux", "trois"][j],
            x,
            2.56,
            -8.29,
            4.02,
            0.6,
            "#d7e1d7",
            "#1b2b3c",
          );
        }
      });
      assemble("flag", () => flag(0, -4, 5.6));
      for (let j = 0; j < 4; j++) {
        const x = j % 2 ? 6.2 : -6.2,
          z = j < 2 ? -6 : 1;
        cyl(x, 2.92, z, 0.048, 0.095, 5.84, steel);
        box(x, 5.84, z, 0.58, 0.36, 0.3, light);
        const lamp = put(
          scene,
          new T.SpotLight(0xbbdcff, 90, 16, 0.22, 0.45),
          x,
          5.8,
          z,
        );
        scene.add(lamp.target);
        const cone = cyl(
          0,
          0,
          0,
          0.04,
          1.55,
          1,
          glow(0xbde9ff, 0.105),
          scene,
          16,
        );
        clock.push((t) => {
          const target = lamp.target.position.set(
            Math.sin(t * 0.49 + j) * 2,
            0,
            -2 + Math.cos(t * 0.56 + j),
          );
          cone.position.lerpVectors(target, lamp.position, 0.5);
          cone.scale.y = target.distanceTo(lamp.position);
          cone.quaternion.setFromUnitVectors(
            new T.Vector3(0, 1, 0),
            lamp.position.clone().sub(target).normalize(),
          );
        });
      }
      for (let j = 0; j < 3; j++) {
        const truck = target(
          "trucks",
          group(-4.4 - j * 2.35, 0, -2 - j * 0.85),
        );
        truck.rotation.y = 0.5;
        shade(truck.position.x, truck.position.z, 1.48, 1.9);
        box(0, 0.69, 0, 1.85, 0.64, 3.45, grass, truck);
        box(0, 1.28, 1.19, 1.78, 1.06, 1.13, grass, truck);
        box(0, 1.45, 1.77, 1.55, 0.46, 0.05, ink, truck);
        box(0, 1.47, -0.57, 1.84, 1.42, 2.34, 0x525b47, truck);
        for (const a of [-1, 1]) {
          for (const z of [-1.12, 1.16])
            cyl(a * 0.89, 0.44, z, 0.42, 0.42, 0.32, ink, truck).rotation.z =
              Math.PI / 2;
          box(a * 0.62, 0.78, 1.77, 0.32, 0.18, 0.1, light, truck);
        }
      }
      assemble("guard", () => {
        box(5.5, 1.2, -1.7, 2.28, 2.4, 2, 0x425469);
        box(5.5, 2.48, -1.7, 2.6, 0.2, 2.3, ink);
        box(5.5, 1.6, -0.66, 1.9, 0.86, 0.05, light);
        bulb(5.5, 2, 0.15, 8, 4);
      });
      target("radio", person(4, -0.14, 0x243a69, 0xaa6647));
      const crate = target("crate", group(-2.87, 0, 2));
      crate.rotation.y = -0.28;
      for (const a of [-1, 1]) {
        box(a * 0.86, 0.41, 0, 0.12, 0.82, 1.11, wood, crate);
        box(0, 0.41, a * 0.54, 1.83, 0.82, 0.09, wood, crate);
        box(0.6 * a, 0.41, 0.6, 0.09, 0.84, 0.05, steel, crate);
      }
      box(0, 1.29, -0.68, 1.83, 1.1, 0.1, wood, crate).rotation.x = -0.26;
      box(0, 0.1, 0, 1.61, 0.12, 0.96, ink, crate);
      target("sergeant", person(-0.72, 0.66, 0x993636, 0xbd8463)).rotation.y =
        0.18;
      target("corporal", person(1.09, 0.35, 0x245535, 0xe2a273)).rotation.y =
        -0.23;
    } else {
      mesh(geo(T.SphereGeometry, 1.6, 18, 12), glow(0xfff0a3), -10, 6, -21);
      for (const a of [-1, 1])
        for (let j = 0; j < 8; j++) {
          box(a * 4, 0.75, -j * 3, 0.17, 1.5, 0.17, wood);
          box(a * 4, 1, -j * 3, 0.1, 0.15, 3, wood);
        }
      assemble("chart", () => {
        box(0, 2.35, -5.5, 4.55, 4.6, 0.2, wood);
        for (const a of [-1, 1]) box(a * 1.8, 1.99, -5.68, 0.22, 4, 0.28, wood);
      });
      const marks = [];
      const face = canvas(768, 768, (c, w, h) => {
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
      target(
        "chart",
        mesh(geo(T.PlaneGeometry, 4.32, 4.32), face, 0, 2.35, -5.38),
      );
      values.forEach((v, j) => {
        const a = j * 2.39996 + v * 0.54;
        marks.push(
          target(
            "chart",
            mesh(
              geo(T.CircleGeometry, 0.048, 10),
              glow(0x1d1b19),
              v * 0.096 * Math.cos(a),
              2.35 + v * 0.096 * Math.sin(a),
              -5.35,
            ),
          ),
        );
      });
      target("sergeant", person(-2.95, -0.68, 0x993636, 0xbd8463)).rotation.y =
        0.28;
      box(0, 0.9, 2.5, 8, 0.21, 1.6, wood);
      assemble("lot", () => {
        box(-2.32, 1.28, 2.45, 1.75, 0.56, 0.8, 0x546044);
        sign("DUMONT ARMEMENT", -2.32, 1.29, 2.866, 1.6, 0.32);
      });
      assemble("display", () => {
        box(2.25, 1.45, 2.44, 1.98, 0.93, 0.1, ink);
        sign(values.length + " MESURES", 2.25, 1.61, 2.51, 1.8, 0.32);
        sign("RÉSERVE   " + remaining + " PTS", 2.25, 1.25, 2.51, 1.8, 0.32);
      });
      target("gauge", box(3.05, 2.34, -5.43, 0.57, 4.55, 0.27, ink));
      const bar = box(3.05, 0.15, -5.27, 0.39, 1, 0.1, light);
      const power = { 20: 0.53, 30: 0.69, 40: 0.8 }[values.length];
      target(
        "gauge",
        sign(
          "PUISSANCE   " + Math.round(power * 100) + " %",
          3.04,
          4.83,
          -5.23,
          2.77,
          0.45,
        ),
      );
      target("gauge", bar);
      let last = 0;
      clock.push((t) => {
        const n = Math.min(values.length, Math.floor(t * 8));
        marks.forEach((m, j) => (m.visible = j < n));
        bar.scale.y = (4.36 * power * n) / values.length;
        bar.position.y = 0.16 + bar.scale.y / 2;
        if (n > last) sound("mark");
        last = n;
      });
    }
  }
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = host;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = portrait ? 22 : 36 * Math.max(1, 1.75 / camera.aspect);
    camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  let goal = 0,
    pan = 0,
    frame,
    prev = 0;
  const canvas3d = renderer.domElement;
  const tip = document.createElement("span");
  tip.className = "inspect-tip";
  tip.hidden = true;
  tip.setAttribute("aria-hidden", "true");
  host.append(tip);
  const ray = new T.Raycaster(),
    point = new T.Vector2();
  const surfaces = [];
  scene.traverse((obj) => {
    if (obj.isMesh && !obj.material.transparent) surfaces.push(obj);
  });
  function pick(e, dx = 0, dy = 0) {
    const rect = canvas3d.getBoundingClientRect();
    point.set(
      (2 * (e.clientX - rect.left + dx)) / rect.width - 1,
      1 - (2 * (e.clientY - rect.top + dy)) / rect.height,
    );
    ray.setFromCamera(point, camera);
    // Le premier obstacle opaque masque les objets placés derrière lui.
    let obj = ray
      .intersectObjects(surfaces, false)
      .find((hit) => hit.object.visible)?.object;
    while (obj && !obj.userData.clue) obj = obj.parent;
    return obj?.userData.clue;
  }
  const leave = () => {
    tip.hidden = true;
    canvas3d.style.cursor = "";
    goal = 0;
  };
  const move = (e) => {
    if (e.pointerType === "touch") return;
    const id = pick(e);
    if (!reduce) goal = id ? pan : (e.offsetX / canvas3d.clientWidth - 0.5) * 2;
    canvas3d.style.cursor = id ? "pointer" : "";
    tip.hidden = !id;
    if (!id) return;
    showTip(e, id);
  };
  function showTip(e, id) {
    tip.textContent = describe(id);
    tip.style.left =
      Math.max(
        6,
        Math.min(e.offsetX + 14, host.clientWidth - tip.offsetWidth - 6),
      ) + "px";
    tip.style.top = Math.max(6, e.offsetY - tip.offsetHeight - 8) + "px";
  }
  const click = (e) => {
    let id = pick(e);
    if (!id && e.pointerType === "touch") {
      for (const [dx, dy] of [
        [-8, 0],
        [8, 0],
        [0, -8],
        [0, 8],
      ]) {
        id = pick(e, dx, dy);
        if (id) break;
      }
    }
    inspect(id);
    if (id && !tip.hidden) showTip(e, id);
  };
  if (portrait) host.addEventListener("nod", nod);
  else {
    canvas3d.addEventListener("pointermove", move);
    canvas3d.addEventListener("pointerleave", leave);
    canvas3d.addEventListener("click", click);
  }
  const base = performance.now();
  function loop(now) {
    frame = requestAnimationFrame(loop);
    if (now - prev < 40 || document.hidden) return;
    prev = now;
    const t = reduce ? 9 : (now - base) / 1000;
    pan += (goal - pan) * 0.05;
    for (const fn of clock) fn(t);
    camera.position.set(
      pan * (office ? 0.85 : 1.5),
      office ? 3.1 : station ? 3.5 : yard ? 3.33 : 3.26,
      office ? 7.53 : station ? 12 : yard ? 11.55 : 9.78,
    );
    camera.lookAt(
      0,
      portrait ? 2 : office ? 1.73 : station ? 2.8 : yard ? 1.91 : 2.08,
      office ? 0 : station ? -1 : yard ? -2 : -3.3,
    );
    renderer.render(scene, camera);
    host.dataset.triangles = String(renderer.info.render.triangles);
  }
  loop(performance.now());
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    host.removeEventListener("nod", nod);
    canvas3d.removeEventListener("pointermove", move);
    canvas3d.removeEventListener("pointerleave", leave);
    canvas3d.removeEventListener("click", click);
    for (const x of [...geos.values(), ...mats.values(), ...textures])
      x.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  };
}
