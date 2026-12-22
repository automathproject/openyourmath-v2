import * as T from "../../kit/three.module.min.js";

export function props({ scene, clock, put, group, box, cyl, glow }) {
  const ink = 0x142033,
    steel = 0x505c63,
    wood = 0x754533,
    grass = 0x4e6148,
    white = 0xf9eac9,
    light = glow(0xffda87),
    gold = 0xf2bd48;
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
  const bulb = (x, y, z, intensity, distance) =>
    put(scene, new T.PointLight(0xffb74f, intensity, distance), x, y, z);
  return { ink, steel, wood, grass, white, light, gold, flag, bulb };
}
