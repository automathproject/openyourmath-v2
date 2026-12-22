import * as T from "../../kit/three.module.min.js";

export const camera = {
  position: [0, 3.1, 7.53],
  lookAt: [0, 1.73, 0],
  panWidth: 0.85,
};
export const portraitCamera = { ...camera, lookAt: [0, 2, 0], fov: 22 };

export function build(graphics, { done }) {
  const {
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
    wood,
    white,
    light,
    gold,
    canvas,
    sign,
    flag,
    person,
    bulb,
  } = graphics;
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
        c.fillRect((j % 4) * 144 + 80, Math.floor(j / 4) * 110 + 144, 102, 60);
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
  const officer = target("colonel", person(0, -0.84, 0x253444, 0xd39872, true));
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
}
