import { existsSync } from "node:fs";
import { join } from "node:path";
import { Scene } from "../../commun/public/three.module.min.js";
import { resources } from "../../commun/public/engine/rendering/resources.js";
import { mergeStatic } from "../../commun/public/engine/graphics/merge.js";
import { surfaces } from "../public/game/objects/surfaces.js";
import { primitives } from "../../commun/public/engine/graphics/primitives.js";
import { createSceneManager } from "../../commun/public/engine/scenes/manager.js";
import { places } from "../public/game/places.js";
import { spots } from "./spots.js";
import test from "node:test";
import assert from "node:assert/strict";
import { notebook } from "../../commun/public/components/notebook.js";
import { inspection } from "../../commun/public/engine/interactions/inspection.js";

test("Les deux modes partagent les découvertes sans confondre deux joueurs", () => {
  const data = new Map([["a", ["retiré"]]]);
  const storage = {
    read: (key) => data.get(key),
    save: (key, ids) => data.set(key, ids),
  };
  const entries = { lab: { name: "Laboratoire" }, door: { name: "Entrée" } };
  const book = notebook("a", entries, storage);
  const events = [];
  const controls = () =>
    inspection(
      entries,
      book,
      (_, e, state) => events.push([e.name, state.fresh, state.complete]),
      () => events.push(null),
    );
  const scene = controls();
  assert.equal(book.progress(), "0/2");
  scene.inspect("lab");
  const list = controls();
  assert.equal(list.describe("lab"), "✓ Laboratoire");
  list.inspect("lab");
  list.inspect(undefined);
  list.inspect("door");
  assert.deepEqual(events, [
    ["Laboratoire", true, false],
    ["Laboratoire", false, false],
    null,
    ["Entrée", true, true],
  ]);
  assert.equal(book.progress(), "2/2");
  assert.equal(notebook("b", entries, storage).progress(), "0/2");
});

test("Une scène fermée ou remplacée pendant le chargement ne se monte plus", async () => {
  const host = { isConnected: true };
  const manager = createSceneManager(() => true);
  const stale = Promise.withResolvers();
  const events = [];
  const first = manager.open(host, () => stale.promise, assert.fail);
  const mount = () => {
    events.push("ouverture");
    return () => events.push("fermeture");
  };
  await manager.open(host, async () => mount, assert.fail);
  stale.resolve(() => assert.fail("montage tardif"));
  await first;
  manager.close();
  manager.close();
  assert.deepEqual(events, ["ouverture", "fermeture"]);
  const load = async () => {
    throw Error("WebGL indisponible");
  };
  const fallback = (e) => events.push(e.message);
  await manager.open(host, load, fallback);
  host.isConnected = false;
  await manager.open(host, load, fallback);
  assert.deepEqual(events, ["ouverture", "fermeture", "WebGL indisponible"]);
});

test("Le stand utilise la puissance publique de la taille achetée", () => {
  const values = Array(30).fill(10);
  const record = {
    values,
    params: { power: { 30: 72 } },
    answer: { truth: 13 },
  };
  assert.deepEqual(places[2].view({ remaining: 4 }, record), {
    remaining: 4,
    values,
    power: 0.72,
  });
});

test("Chaque lieu charge une scène, une illustration et les cibles attendues", async () => {
  assert.equal(places.length, spots.length);
  for (const [i, place] of places.entries()) {
    const { camera, build } = await place.load();
    assert.equal(typeof build, "function");
    assert.equal(camera.lookAt.length, 3);
    assert.equal(camera.position.length, 3);
    assert(existsSync(join(import.meta.dirname, "../public", place.still)));
    assert.deepEqual(
      Object.values(place.entries)
        .map((c) => c.name)
        .sort(),
      spots[i].map((p) => p[2]).sort(),
    );
  }
});

test("Les primitives mutualisent leurs ressources pendant la scène et les libèrent à la fermeture", () => {
  const assets = resources();
  const { box, target } = primitives({ scene: new Scene(), assets, clock: [] });
  const first = target("objet", box(0, 0, 0, 1, 1, 1, 0x444444));
  const other = box(1, 1, 1, 1, 1, 1, 0x444444);
  assert.equal(first.geometry, other.geometry);
  assert.equal(first.material, other.material);
  assert.equal(first.userData.interaction, "objet");
  let disposed = 0;
  for (const resource of [first.geometry, first.material])
    resource.addEventListener("dispose", () => disposed++);
  assets.dispose();
  assets.dispose();
  assert.equal(disposed, 2);
});

test("La fusion réunit les teintes d’une même matière sans perdre leurs couleurs", () => {
  const assets = resources();
  const { paint } = surfaces(assets);
  const scene = new Scene();
  const { box } = primitives({ scene, assets, clock: [], material: (c) => paint(c, "grain") });
  box(0, 0, 0, 1, 1, 1, 0xff0000);
  box(2, 0, 0, 1, 1, 1, 0x0000ff);
  box(4, 0, 0, 1, 1, 1, paint(0x00ff00, "brique"));
  mergeStatic(scene, assets);
  // Un maillage pour les deux boîtes grainées, un pour la brique.
  assert.equal(scene.children.length, 2);
  const { color, position } = scene.children[0].geometry.attributes;
  assert.equal(position.count, 72);
  assert.deepEqual([color.getX(0), color.getZ(0)], [1, 0]);
  assert.deepEqual([color.getX(71), color.getZ(71)], [0, 1]);
  assets.dispose();
});
