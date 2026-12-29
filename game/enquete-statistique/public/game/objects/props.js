import * as T from "../../kit/three.module.min.js";

export function props({ scene, clock, put, group, box, cyl, glow, geo, mesh, canvas }) {
  const ink = 0x142033,
    steel = 0x505c63,
    wood = 0x754533,
    grass = 0x4e6148,
    white = 0xf9eac9,
    light = glow(0xffda87),
    gold = 0xf2bd48;
  // Drapeau d'une pièce : l'étoffe ondule de plus en plus loin de la hampe.
  // assets.geos libère sa géométrie avec la scène, comme les autres.
  function flag(x, z, h) {
    cyl(x, h / 2, z, 0.035, 0.065, h, 0x8b969c);
    mesh(geo(T.SphereGeometry, 0.085, 10, 8), gold, x, h + 0.05, z);
    const f = group(x, h - 0.62, z);
    const cloth = geo(T.PlaneGeometry, 1.95, 1.2, 18, 5);
    const paper = canvas(192, 96, (c, W, H) => {
      ["#1f4fa8", "#f5ecd6", "#d8352c"].forEach((color, i) => {
        c.fillStyle = color;
        c.fillRect((i * W) / 3, 0, W / 3 + 1, H);
      });
      // Coutures et bord effiloché de lumière.
      c.fillStyle = "rgba(10,20,40,.16)";
      for (const v of [W / 3, (2 * W) / 3]) c.fillRect(v - 1, 0, 2, H);
      c.fillRect(0, 0, 5, H);
      c.fillRect(0, H - 4, W, 4);
    });
    const stuff = new T.MeshLambertMaterial({
      map: paper.map,
      side: T.DoubleSide,
      emissive: 0xffffff,
      emissiveMap: paper.map,
      emissiveIntensity: 0.22,
    });
    const o = mesh(cloth, stuff, 0.98, 0, 0, f);
    const v = cloth.attributes.position,
      rest = v.array.slice();
    // Boîte englobante assez large pour toutes les poses : le clic s'y fie.
    cloth.boundingSphere = new T.Sphere(new T.Vector3(), 1.6);
    cloth.boundingBox = new T.Box3(new T.Vector3(-1.1, -1, -0.6), new T.Vector3(1.1, 1, 0.6));
    clock.push((t) => {
      for (let i = 0; i < v.count; i++) {
        const u = rest[3 * i] / 1.95 + 0.5,
          y = rest[3 * i + 1];
        const wave = u * 6.2 - t * 3.1 + y * 0.7;
        v.setX(i, rest[3 * i] - 0.09 * u * u);
        v.setY(i, y - 0.13 * u * u + 0.05 * u * Math.sin(wave * 0.7 + 1));
        v.setZ(i, 0.24 * u * Math.sin(wave) + 0.06 * u * Math.sin(2.3 * wave + y));
      }
      v.needsUpdate = true;
      cloth.computeVertexNormals();
    });
    return o;
  }
  const bulb = (x, y, z, intensity, distance) =>
    put(scene, new T.PointLight(0xffb74f, intensity, distance), x, y, z);
  return { ink, steel, wood, grass, white, light, gold, flag, bulb };
}
