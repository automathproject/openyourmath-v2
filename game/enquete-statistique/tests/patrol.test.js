import test from "node:test";
import assert from "node:assert/strict";
import {
  start,
  walk,
  posts,
  accessible,
  approach,
  reach,
  guide,
  itinerary,
  height,
  eye,
} from "../public/game/patrol.js";
import { free, clear, route, buildings, hill } from "../public/game/layout.js";
import { patrolView } from "../public/views/patrol.js";
import { play } from "../engine/game.js";

// Suit un bouton de lieu jusqu'au poste et rend la durée simulée en secondes.
function drive(p, post, still = false) {
  const step = guide(post);
  for (let n = 0; n < 4000; n++) {
    const status = step(p, 0.04, still);
    assert.notEqual(status, "blocked", "bloqué vers " + post.name);
    if (status === "arrived") return n * 0.04;
    assert(free(p.x, p.z));
  }
  assert.fail("poste non atteint : " + post.name);
}

test("Le départ ne donne aucun dossier ; chaque poste est atteint par les allées", () => {
  for (const post of posts) assert(!approach(start(), post).ready);
  // Depuis le départ, puis d'un poste à l'autre dans l'ordre d'une partie.
  for (const still of [false, true]) {
    const p = start();
    for (const id of [0, 1, 2, 3, 0, 3, 1, 2, 0]) {
      const post = posts.find((s) => s.id === id);
      const seconds = drive(p, post, still);
      assert(approach(p, post).ready);
      // La classe ne doit pas attendre : moins de 20 s de trajet.
      assert(seconds < 20, post.name + " : " + seconds.toFixed(1) + " s");
    }
  }
});
test("Les trajets suivent des allées dégagées et le bandeau donne la distance du trajet", () => {
  const p = start();
  for (const post of posts) {
    const path = route(p, post);
    let from = p;
    for (const q of path) {
      assert(clear(from, q), post.name);
      from = q;
    }
    const { distance } = itinerary(p, post);
    assert(distance >= Math.hypot(post.x - p.x, post.z - p.z) - 1e-9);
  }
  // Le stand est derrière les casernements : le trajet n'est pas direct.
  const stand = posts.find((s) => s.id === 2);
  assert(route(p, stand).length > 2);
});
test("Murs, clôture, relief et vitesse diagonale", () => {
  const p = start();
  walk(p, 1, 1, 0.04);
  assert(Math.abs(Math.hypot(p.x, p.z - 11) - 0.18) < 1e-8);
  // Marche au hasard : jamais dans un mur ni hors de la clôture.
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const q = start();
  for (let n = 0; n < 20000; n++) {
    if (n % 40 === 0) q.yaw = random() * 2 * Math.PI;
    walk(q, 1, random() - 0.5, 0.08);
    assert(free(q.x, q.z));
  }
  // Face au casernement de la compagnie 1, on s'arrête devant sa façade.
  const c1 = buildings.find((b) => b.id === "compagnie-1");
  const r = { x: c1.x, z: -5, yaw: 0, pitch: 0 };
  for (let n = 0; n < 100; n++) walk(r, 1, 0, 0.04);
  assert(Math.abs(r.z - (c1.z + c1.d / 2 + 0.35)) < 0.2);
  // La station radar est en haut de la colline.
  const radar = posts.find((s) => s.id === 3);
  assert.equal(height(radar), eye + hill.height);
  assert.equal(height(start()), eye);
});
test("Arrêt à portée du détenteur et du P.C.", () => {
  const p = start();
  for (let n = 0; n < 200; n++) walk(p, 1, 0, 0.04);
  assert(Math.abs(p.z - reach) < 1e-9 && approach(p, posts[0]).ready);
  // Le P.C. est derrière le départ : on s'arrête aussi à portée de la colonelle.
  const office = posts.find((s) => s.id === 0);
  const o = start();
  for (let n = 0; n < 200; n++) walk(o, -1, 0, 0.04);
  assert(Math.abs(office.z - o.z - reach) < 1e-9);
  o.yaw = Math.PI;
  assert(approach(o, office).ready);
  // Trop près : reculer reste possible, avancer non.
  const r = { x: 0, z: 1.5, yaw: 0, pitch: 0 };
  walk(r, 1, 0, 0.04);
  assert.equal(r.z, 1.5);
  walk(r, -1, 0, 0.04);
  assert(r.z > 1.5);
});
test("Accès solo, fermeture, correction et absence de raccourci direct", () => {
  const { response: data } = play(null, { action: "solo" });
  assert(accessible(data, 1));
  assert(!accessible(data, 2));
  assert(!patrolView(data).includes('data-act="case:'));
  data.open = [];
  assert(!accessible(data, 1));
  // Le bureau de la colonelle reste ouvert, dossiers fermés ou non.
  assert(accessible(data, 0));
  data.cases[0].result = {};
  assert(accessible(data, 1));
  assert(!accessible(data, 3));
});

// Contexte 2D factice : toute méthode de dessin est sans effet, dégradés compris.
const blank = {
  createElement: () => ({
    getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }) }),
  }),
};

test("Construction de la scène et suivi de la caméra sans contexte graphique", async (t) => {
  const { Scene } = await import("../../commun/public/three.module.min.js");
  const { resources } = await import("../../commun/public/engine/rendering/resources.js");
  const { buildPatrol } = await import("../public/game/scenes/base.js");
  const { shot, walkFov } = await import("../public/game/layout.js");
  const scene = new Scene(),
    assets = resources(),
    clock = [],
    p = start(),
    position = [0, 1.63, 11],
    lookAt = [],
    pose = { position, lookAt, hfov: walkFov };
  const previous = globalThis.document;
  globalThis.document = blank;
  t.after(() => {
    assets.dispose();
    if (previous) globalThis.document = previous;
    else delete globalThis.document;
  });
  buildPatrol({ scene, clock, assets, reduce: true, stillShadows() {} }, p, () => walk(p, 1, 0, 0.04), pose);
  for (const fn of clock) fn(1);
  // Le décor fixe est fusionné par secteurs : peu d'appels de dessin pour toute la base.
  let meshes = 0;
  scene.traverse((o) => (meshes += o.isMesh ? 1 : 0));
  assert(meshes > 30 && meshes < 320, meshes + " maillages");
  assert.equal(position[2], p.z);
  assert.equal(position[1], height(p));
  assert(position[2] < 11);
  assert(lookAt[2] < position[2]);
  scene.updateMatrixWorld(true);
  scene.traverse((obj) =>
    assert(obj.matrixWorld.elements.every(Number.isFinite)),
  );
  // Dans la patrouille, rien n'est cliquable.
  scene.traverse((obj) => assert(!obj.userData.interaction, obj.userData.interaction));
  // Un plan imposé (glissement vers un lieu) remplace le regard du joueur.
  p.shot = shot(1);
  for (const fn of clock) fn(1.04);
  assert.deepEqual(position, shot(1).position);
  assert.equal(pose.hfov, shot(1).hfov);
  p.shot = null;
  for (const fn of clock) fn(1.08);
  assert.equal(pose.hfov, walkFov);
});

test("Chaque dossier se joue dans la base, avec ses témoins et objets cliquables", async (t) => {
  const { Scene } = await import("../../commun/public/three.module.min.js");
  const { resources } = await import("../../commun/public/engine/rendering/resources.js");
  const { site } = await import("../public/game/scenes/base.js");
  const { clues } = await import("../public/clues.js");
  const previous = globalThis.document;
  globalThis.document = blank;
  t.after(() => {
    if (previous) globalThis.document = previous;
    else delete globalThis.document;
  });
  for (const i of [1, 2, 3]) {
    const scene = new Scene(),
      assets = resources(),
      clock = [];
    const { camera, build, world } = site(i);
    assert(world);
    build({ scene, clock, assets, reduce: true, stillShadows() {} }, i === 2 ? { values: [3, 5, 8], remaining: 4, power: 0.5 } : {}, () => {});
    for (const fn of clock) fn(9);
    const ids = new Set();
    scene.traverse((o) => o.userData.interaction && ids.add(o.userData.interaction));
    assert.deepEqual([...ids].sort(), Object.keys(clues[i]).sort(), "lieu " + i);
    // La caméra du lieu regarde ses témoins, depuis la base.
    assert.equal(camera.position.length, 3);
    assert(camera.far >= 140);
    assets.dispose();
  }
});

test("Angle horizontal stable de la patrouille, borné en portrait et sur un écran très large", async () => {
  const { verticalFov } = await import("../../commun/public/engine/rendering/camera.js");
  const horizontal = (v, aspect) =>
    (360 / Math.PI) * Math.atan(Math.tan((v * Math.PI) / 360) * aspect);
  const fov = [100, 55, 80];
  for (const aspect of [1.5, 1.78, 2.25])
    assert(Math.abs(horizontal(verticalFov(fov, aspect), aspect) - 100) < 1e-9);
  assert.equal(verticalFov(fov, 0.8), 80);
  assert.equal(verticalFov(fov, 3), 55);
});
