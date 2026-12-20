import * as T from "../../three.module.min.js";
import { render3d } from "../../engine/rendering/renderer3d.js";
import { primitives } from "../../engine/graphics/primitives.js";
import { props } from "../objects/props.js";
import { characters } from "../objects/characters.js";
import { lighting } from "./environment.js";
import { posts } from "../patrol.js";

export function mountBase(host, p, tick, ready) {
  const position = [0, 1.63, 11],
    lookAt = [0, 1.63, 0];
  // Marche fluide et angle horizontal stable du portrait au grand écran.
  const pose = { position, lookAt, panWidth: 0, hfov: [100, 55, 80], interval: 0 };
  return render3d(host, pose, (context) =>
    buildBase(context, p, tick, position, lookAt, ready),
  );
}
// ready() donne le numéro du poste à portée d'interaction (0 pour le P.C.), null sinon.
export function buildBase(context, p, tick, position, lookAt, ready = () => null) {
  const g = primitives(context);
  const kit = { ...g, ...props(g), assets: context.assets };
  const {
    box,
    cyl,
    sign,
    group,
    glow,
    geo,
    mesh,
    shade,
    flag,
    ink,
    light,
    gold,
    steel,
    white,
    clock,
  } = kit;
  const { person } = characters(kit, {}, context.reduce);
  lighting(g, false);
  box(0, -0.12, 3, 100, 0.24, 100, 0x35473f);
  box(0, -0.045, 6, 30, 0.1, 17, 0x485465);
  for (let i = -12; i <= 12; i++) {
    cyl(i * 3, 3, -19, 0, 6, 10 + 4 * Math.sin(i * 7), 0x293950, undefined, 6);
    for (const side of [-1, 1]) {
      const h = 3 + Math.sin(i * 3.7);
      cyl(
        side * (17 + Math.cos(i)),
        h * 0.5,
        i * 1.6,
        0,
        1.25,
        h,
        0x203e3e,
        undefined,
        7,
      );
    }
  }
  const moon = glow(0xffedc4);
  cyl(-13, 10, -22, 2, 2, 0.1, moon, undefined, 32).rotation.x = Math.PI / 2;
  for (const side of [-1, 1]) {
    box(side * 15, 1, 6, 0.35, 2, 18, 0x63707b);
    for (let z = 1; z < 15; z += 4) {
      box(side * 14.75, 1, z, 0.35, 2.4, 0.4, ink);
      box(side * 14.75, 2.25, z, 0.42, 0.18, 0.45, light);
    }
  }
  // Mur du fond de part et d'autre du P.C., le bâtiment de la colonelle.
  for (const side of [-1, 1]) box(side * 9.75, 1, 14.4, 10.5, 2, 0.4, 0x63707b);
  const pc = posts.find((s) => s.id === 0);
  box(pc.x, 1.95, 16.6, 9, 3.9, 4.4, 0x4f5f55);
  box(pc.x, 4, 16.6, 9.5, 0.24, 5, ink);
  box(pc.x, 1.31, 14.35, 2.2, 2.62, 0.16, ink);
  for (const dx of [-3, -2, 2, 3]) {
    box(pc.x + dx, 1.77, 14.29, 0.95, 1.15, 0.22, ink);
    box(pc.x + dx, 1.77, 14.15, 0.8, 0.94, 0.06, light);
    box(pc.x + dx, 1.77, 14.1, 0.04, 0.94, 0.05, steel);
  }
  // Enseigne juste au-dessus de la porte : à portée de la colonelle, le joueur
  // est à 2,8 m de la façade et ne voit pas plus haut que 3 m environ.
  sign("BUREAU DE LA COLONELLE", pc.x, 2.84, 14.24, 4.4, 0.42).rotation.y = Math.PI;
  sign("P.C.   /   BASE  07", pc.x, 4.55, 14.3, 3.4, 0.6).rotation.y = Math.PI;
  for (const side of [-1, 1])
    box(pc.x + side * 1.7, 0.015, 12, 0.07, 0.015, 4, gold);
  // La colonelle attend devant sa porte, tournée vers la cour.
  person(pc.x, pc.z - 0.1, 0x253444, 0xd39872, true).rotation.y = Math.PI;
  for (let x = -13; x <= 13; x += 2) box(x, 0.012, 4, 1, 0.012, 0.09, white);
  for (const { x, id, name } of posts.filter((s) => s.id)) {
    const wall = [0, 0x657785, 0x816348, 0x385d69][id];
    box(x, 1.95, -3.6, 8.5, 3.9, 4, wall);
    box(x, 4, -3.6, 9, 0.24, 4.7, ink);
    box(x, 1.31, -1.55, 2.2, 2.62, 0.16, ink);
    for (const dx of [-3, -2, 2, 3]) {
      box(x + dx, 1.77, -1.49, 0.95, 1.15, 0.22, ink);
      box(x + dx, 1.77, -1.35, 0.8, 0.94, 0.06, light);
      box(x + dx, 1.77, -1.3, 0.04, 0.94, 0.05, steel);
    }
    sign("0" + id + "   " + name.toUpperCase(), x, 3.24, -1.44, 6.6, 1);
    for (const side of [-1, 1])
      box(x + side * 1.7, 0.015, 2, 0.07, 0.015, 4, gold);
    for (let j = 0; j < 3; j++) box(x, 0.02, 5 + j * 2, 0.1, 0.02, 1, gold);
    shade(x, 0.22, 1, 0.55);
  }
  // Halo au sol sous le détenteur à portée : le repère d'interaction dans la scène.
  const halo = glow(0xffc65a, 0.5);
  const halos = posts.map(({ x, z, id }) => {
    const ring = mesh(geo(T.RingGeometry, 0.78, 1, 40), halo, x, 0.03, z + (z ? -0.1 : 0.1));
    ring.rotation.x = -Math.PI / 2;
    ring.visible = false;
    return { id, ring };
  });
  flag(2.6, -0.65, 6);
  person(0, 0, 0x6a1725, 0xd19a73);
  person(10, 0, 0x243761, 0xa96d48);
  box(10, 1.12, 0.315, 0.45, 0.32, 0.045, 0x192331);
  box(10, 1.12, 0.345, 0.38, 0.26, 0.02, glow(0x77efe0));
  box(-10, 0.53, 0, 1.9, 1.06, 1.15, 0x926335);
  for (const dx of [-0.78, 0.78]) box(-10 + dx, 0.53, 0, 0.14, 1.12, 1.2, ink);
  sign("DUMONT", -10, 0.6, 0.586, 1.34, 0.4);
  for (const x of [-13, -7]) {
    box(x, 0.85, -0.65, 0.12, 1.7, 0.12, steel);
    for (let i = 0; i < 5; i++)
      cyl(
        x,
        1.6,
        -0.62 + i * 0.036,
        0.68 - i * 0.13,
        0.68 - i * 0.13,
        0.04,
        i % 2 ? white : 0xb53c32,
        undefined,
        28,
      ).rotation.x = Math.PI / 2;
  }
  cyl(10, 4.65, -3, 0.29, 0.55, 1.4, steel);
  const dish = group(10, 5.25, -3);
  const bowl = group(0, 0, 0, dish);
  bowl.rotation.z = 0.87;
  cyl(0, 0.24, 0, 2, 0.5, 0.5, white, bowl, 24);
  cyl(0, 0.51, 0, 1.84, 1.84, 0.04, steel, bowl, 24);
  cyl(0, 1, 0, 0.06, 0.08, 1.1, ink, bowl);
  cyl(0, 1.6, 0, 0.14, 0.14, 0.2, light, bowl);
  clock.push((t) => {
    dish.rotation.y = t * 0.52;
    tick();
    const id = ready();
    for (const { id: post, ring } of halos) ring.visible = post === id;
    halo.opacity = context.reduce ? 0.6 : 0.45 + 0.25 * Math.sin(t * 4);
    position[0] = p.x;
    position[2] = p.z;
    lookAt[0] = p.x + Math.sin(p.yaw);
    lookAt[1] = position[1] + Math.tan(p.pitch);
    lookAt[2] = p.z - Math.cos(p.yaw);
  });
}
