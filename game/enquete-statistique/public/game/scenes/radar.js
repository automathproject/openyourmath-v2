import * as T from "../../three.module.min.js";
import { landscape } from "./environment.js";

export const camera = {
  position: [0, 3.5, 12],
  lookAt: [0, 2.8, -1],
  panWidth: 1.5,
};

export function build(graphics) {
  landscape(graphics, 0x21404d, 0x243b62, 0x13263d);
  const {
    clock,
    scene,
    assets,
    put,
    group,
    target,
    assemble,
    geo,
    mesh,
    box,
    cyl,
    glow,
    ink,
    steel,
    canvas,
    sign,
    shade,
    person,
    bulb,
  } = graphics;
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
  assets.geos.set("stars", starGeo);
  assets.mats.set("stars", starMat);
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
    sign("STATION RADAR", -4, 2.32, -3.21, 3.53, 0.54, "#0a1e2c", "#a0fdf0");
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
  for (let j = -3; j <= 2; j++) box(0, 0.006, j * 2, 25, 0.01, 0.014, 0x193847);
  for (let j = 0; j < 9; j++)
    box(4.6, 0.02, -5 + j * 1.18, 0.1, 0.02, 0.58, ice);
  target("sergeant", person(-4.78, 0.87, 0x983130, 0xae6845)).rotation.y = 0.38;
  target("analyst", person(-1.27, 1.47, 0x246e72, 0xe4ae7d)).rotation.y = -0.43;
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
    const o = cyl(mid.x, mid.y, mid.z, r, r, A.distanceTo(B), color, parent, 6);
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
  const shell = mesh(geo(T.LatheGeometry, profile, 32), panels, 0, 0, 0, dish);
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
}
