import * as T from "../../three.module.min.js";
import { landscape } from "./environment.js";

export const camera = {
  position: [0, 3.26, 9.78],
  lookAt: [0, 2.08, -3.3],
  panWidth: 1.5,
};
export const daylight = true;

export function build(graphics, { remaining, values, power }, sound) {
  landscape(graphics, 0xc59151, 0xb56a4c, 0x535039);
  const {
    clock,
    target,
    assemble,
    geo,
    mesh,
    box,
    glow,
    ink,
    wood,
    light,
    canvas,
    sign,
    person,
  } = graphics;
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
  target("chart", mesh(geo(T.PlaneGeometry, 4.32, 4.32), face, 0, 2.35, -5.38));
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
