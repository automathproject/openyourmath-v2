import * as T from "../../kit/three.module.min.js";
export function lighting({ scene, put }, daylight) {
  const night = 0x152e56;
  scene.background = new T.Color(daylight ? 0xf9b570 : night);
  scene.fog = new T.Fog(
    scene.background,
    daylight ? 17 : 15,
    daylight ? 56 : 42,
  );
  scene.add(
    new T.HemisphereLight(
      daylight ? 0xffead0 : 0xc2dcff,
      daylight ? 0xba7452 : 0x4d5573,
      daylight ? 2 : 1.55,
    ),
  );
  put(
    scene,
    new T.DirectionalLight(
      daylight ? 0xffce81 : 0xb4dbff,
      daylight ? 2.45 : 1.85,
    ),
    -5,
    9,
    4,
  );
}
export function landscape({ scene, box, cyl }, ground, mountains, trees) {
  box(0, -0.1, -7, 120, 0.2, 100, ground);
  for (let j = 0; j < 26; j++) {
    const x = ((j % 13) - 6) * 4.3,
      z = -24 - 8 * Math.floor(j / 13);
    cyl(x, 3, z, 0.01, 7, 10 + 6 * (1 + Math.sin(j * 7)), mountains, scene, 6);
  }
  for (let j = 0; j < 42; j++) {
    const x = (j % 2 ? 1 : -1) * (6.6 + Math.abs(Math.sin(j)) * 10),
      z = -j * 0.49,
      h = 2.3 + Math.sin(j) * 1.3;
    cyl(x, h * 0.6, z, 0, 1.12, h * 1.6, trees, scene, 7);
  }
}
