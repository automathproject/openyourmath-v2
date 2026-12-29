import * as T from "../../three.module.min.js";

// Matériau par défaut d'une couleur ; un jeu peut fournir le sien (material).
const standard = (color) =>
  new T.MeshStandardMaterial({ color, flatShading: true, roughness: 0.83 });

export function primitives({ scene, clock, assets, material = standard }) {
  const { geos, mats, textures } = assets;
  const put = (parent, o, x, y, z) => {
    parent.add(o);
    o.position.set(x, y, z);
    return o;
  };
  const group = (x, y, z, parent = scene) =>
    put(parent, new T.Group(), x, y, z);
  // Les éléments composites partagent une seule cible interactive.
  function target(id, object) {
    object.userData.interaction = id;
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
        typeof col === "object" ? col : material(col),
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
  return {
    scene,
    clock,
    put,
    group,
    target,
    assemble,
    geo,
    mesh,
    box,
    cyl,
    glow,
    canvas,
    sign,
    shade,
  };
}
