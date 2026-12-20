import { quarters } from "../objects/quarters.js";
import { trucks } from "../objects/trucks.js";
import * as T from "../../three.module.min.js";
import { landscape } from "./environment.js";

export const camera = {
  position: [0, 3.33, 11.55],
  lookAt: [0, 1.91, -2],
  panWidth: 1.5,
};

export function build(graphics) {
  landscape(graphics, 0x394764, 0x243b62, 0x13263d);
  const {
    clock,
    scene,
    put,
    group,
    target,
    assemble,
    box,
    cyl,
    glow,
    ink,
    steel,
    wood,
    light,
    flag,
    person,
    bulb,
  } = graphics;
  quarters(graphics);
  // Vus de la caméra, les panneaux des compagnies occupent la façade de -9,4 à
  // -5,4, de -2 à 2 et de 5,4 à 9,4 (en x). Le mât et les poteaux du fond se
  // placent hors de ces bandes, panoramique compris : le mât dans l'intervalle de
  // gauche, les poteaux du fond au-delà des panneaux extérieurs.
  assemble("flag", () => flag(-2.6, -4, 5.6));
  for (let j = 0; j < 4; j++) {
    const z = j < 2 ? -6 : 1,
      x = (j % 2 ? 1 : -1) * (z < 0 ? 8.8 : 6.2);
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
    const cone = cyl(0, 0, 0, 0.04, 1.55, 1, glow(0xbde9ff, 0.105), scene, 16);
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
  trucks(graphics);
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
  target("sergeant", person(-0.72, 0.66, 0x993636, 0xbd8463)).rotation.y = 0.18;
  target("corporal", person(1.09, 0.35, 0x245535, 0xe2a273)).rotation.y = -0.23;
}
