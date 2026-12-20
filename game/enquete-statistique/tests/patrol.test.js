import test from "node:test";
import assert from "node:assert/strict";
import {
  start,
  walk,
  posts,
  accessible,
  approach,
  reach,
} from "../public/game/patrol.js";
import { patrolView } from "../public/views/patrol.js";
import { play } from "../engine/game.js";

test("Le départ ne donne aucun dossier ; les détenteurs et le P.C. sont accessibles à pied", () => {
  const p = start();
  for (const post of posts) {
    assert(!approach(p, post).ready);
    p.yaw += approach(p, post).bearing;
    for (let n = 0; n < 100 && !approach(p, post).ready; n++)
      walk(p, 1, 0, 0.04);
    assert(approach(p, post).ready);
    p.yaw += Math.PI;
    assert(!approach(p, post).ready);
  }
});
test("Limites de la cour et vitesse diagonale", () => {
  const p = start();
  walk(p, 1, 1, 0.04);
  assert(Math.abs(Math.hypot(p.x, p.z - 11) - 0.18) < 1e-8);
  for (let n = 0; n < 200; n++) walk(p, 1, 0, 0.04);
  assert(p.z >= 0.95 && Math.hypot(p.x, p.z) >= 1.24);
  for (let n = 0; n < 200; n++) walk(p, -1, 1, 0.04);
  assert(p.x <= 14 && p.z <= 13);
});
test("Arrêt à portée du détenteur et glissement le long de la façade", () => {
  const p = start();
  for (let n = 0; n < 200; n++) walk(p, 1, 0, 0.04);
  assert(Math.abs(p.z - reach) < 1e-9 && approach(p, posts[0]).ready);
  // Longer la façade d'un bout à l'autre sans rester bloqué derrière un poste.
  const q = { x: -13, z: 1.4, yaw: Math.PI / 2, pitch: 0 };
  for (let n = 0; n < 200; n++) {
    walk(q, 1, 0, 0.04);
    for (const s of posts) assert(Math.hypot(q.x - s.x, q.z) >= reach - 1e-9);
  }
  assert(q.x > 13);
  // Le P.C. est derrière le départ : on s'arrête aussi à portée de la colonelle.
  const office = posts.find((s) => s.id === 0);
  const o = start();
  for (let n = 0; n < 200; n++) walk(o, -1, 0, 0.04);
  assert(Math.abs(office.z - o.z - reach) < 1e-9);
  o.yaw = Math.PI;
  assert(approach(o, office).ready);
  // Trop près (ancienne position) : reculer reste possible, avancer non.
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

test("Construction de la scène et suivi de la caméra sans contexte graphique", async (t) => {
  const { Scene } = await import("../public/three.module.min.js");
  const { resources } = await import("../public/engine/rendering/resources.js");
  const { buildBase } = await import("../public/game/scenes/base.js");
  const scene = new Scene(),
    assets = resources(),
    clock = [],
    p = start(),
    position = [0, 1.63, 11],
    lookAt = [];
  const previous = globalThis.document;
  globalThis.document = {
    createElement: () => ({
      getContext: () => ({ fillText() {}, fillRect() {} }),
    }),
  };
  t.after(() => {
    assets.dispose();
    if (previous) globalThis.document = previous;
    else delete globalThis.document;
  });
  buildBase(
    { scene, clock, assets, reduce: true },
    p,
    () => walk(p, 1, 0, 0.04),
    position,
    lookAt,
  );
  for (const fn of clock) fn(1);
  assert(scene.children.length > 50);
  assert.equal(position[2], p.z);
  assert(position[2] < 11);
  assert(lookAt[2] < position[2]);
  scene.updateMatrixWorld(true);
  scene.traverse((obj) =>
    assert(obj.matrixWorld.elements.every(Number.isFinite)),
  );
});

test("Angle horizontal stable de la patrouille, borné en portrait et sur un écran très large", async () => {
  const { verticalFov } = await import("../public/engine/rendering/camera.js");
  const horizontal = (v, aspect) =>
    (360 / Math.PI) * Math.atan(Math.tan((v * Math.PI) / 360) * aspect);
  const fov = [100, 55, 80];
  for (const aspect of [1.5, 1.78, 2.25])
    assert(Math.abs(horizontal(verticalFov(fov, aspect), aspect) - 100) < 1e-9);
  assert.equal(verticalFov(fov, 0.8), 80);
  assert.equal(verticalFov(fov, 3), 55);
});
