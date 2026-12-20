// Chaque réplique d'un personnage a son fichier, à jour de son texte et de sa
// voix (décision D09). En cas d'échec : node tools/voices/generate.js
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { lines } from "../tools/voices/lines.js";
import { cast } from "../tools/voices/cast.js";
import { fingerprint } from "../tools/voices/generate.js";

const dir = join(import.meta.dirname, "../public/voices");
const index = existsSync(join(dir, "index.json"))
  ? JSON.parse(readFileSync(join(dir, "index.json"), "utf8"))
  : {};

test("chaque réplique a son fichier audio à jour", () => {
  const all = lines();
  assert.equal(all.length, 7);
  for (const { key, who, text } of all) {
    assert(cast[who], "voix manquante pour " + who);
    const entry = index[key];
    assert(entry, "réplique non générée : " + key);
    assert.equal(entry.hash, fingerprint(text, cast[who]), "réplique à régénérer : " + key);
    assert(existsSync(join(dir, entry.file)), "fichier absent : " + entry.file);
  }
});

test("aucun fichier audio orphelin", () => {
  const used = new Set(Object.values(index).map((e) => e.file));
  for (const name of readdirSync(dir).filter((n) => n.endsWith(".mp3")))
    assert(used.has(name), "fichier non référencé : " + name);
  assert.deepEqual(Object.keys(index).sort(), lines().map((l) => l.key).sort());
});
