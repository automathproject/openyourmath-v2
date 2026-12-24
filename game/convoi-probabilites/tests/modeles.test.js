import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

// Le fichier produit par tools/modeles/convoi.py : la scène retrouve ces pièces par leur nom.
const octets = readFileSync(new URL("../public/modeles/convoi.glb", import.meta.url));
const gltf = JSON.parse(octets.subarray(20, 20 + octets.readUInt32LE(12)).toString());
const racines = gltf.scenes[0].nodes.map((k) => gltf.nodes[k]);
const pieces = (nom) => (racines.find((r) => r.name === nom)?.children ?? []).map((k) => gltf.nodes[k].name);

// Les pièces que la scène fait bouger ou allume.
const MOBILES = {
  barriere: ["bras", "verre"], balise: ["verre"], emetteur: ["fourche", "canon", "lentille"], horloge: ["heures", "minutes"],
  simulateur: ["ecran", "dalle"], telemetre: ["tete", "lentille"], capteur: ["aiguille", "voyant"], drapeau: ["toile"],
};
const FIXES = ["antenne", "baraque", "borne", "caisse", "caisse-abimee", "depot", "lampadaire", "camion", "fanion", "guerite", "hangar", "herbe", "mire", "piquet", "pont", "rocher-a", "rocher-b", "sacs", "sapin-a", "sapin-b", "tente", "tour", "vehicule"];

test("les modèles et leurs pièces mobiles sont présents", () => {
  assert.deepEqual(racines.map((r) => r.name).sort(), [...FIXES, ...Object.keys(MOBILES)].sort());
  assert.equal(pieces("camion").filter((p) => p.startsWith("camion-roue")).length, 6);
  for (const [nom, liste] of Object.entries(MOBILES)) for (const p of liste) assert(pieces(nom).includes(nom + "-" + p), nom + " : " + p);
  // Un nom en double serait renommé au chargement, et la pièce introuvable.
  const noms = gltf.nodes.map((n) => n.name);
  assert.equal(new Set(noms).size, noms.length);
  for (const m of gltf.materials) assert(["mat", "lumiere", "feu"].includes(m.name), m.name);
});

test("les modèles restent légers : ni texture ni fichier externe", () => {
  assert.equal(gltf.images, undefined);
  assert(gltf.buffers.every((b) => !b.uri));
  assert(octets.length < 1_800_000, octets.length + " octets");
});
