// Frontière du socle : les jeux dépendent de lui, jamais l’inverse.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative } from "node:path";

const root = join(import.meta.dirname, "..");
const sources = (dir) =>
  readdirSync(join(root, dir), { recursive: true })
    .filter((name) => name.endsWith(".js") && !name.includes(".min."))
    .map((name) => join(root, dir, name));
function imports(file) {
  const source = readFileSync(file, "utf8");
  return [
    ...source.matchAll(/(?:from\s*|import\s*\(?\s*)["'](\.[^"']+)["']/g),
  ].map(([, path]) => join(dirname(file), path));
}

test("Le socle n’importe aucun fichier extérieur et ses imports existent", () => {
  for (const file of [...sources("engine"), ...sources("public")])
    for (const target of imports(file)) {
      const path = relative(root, target);
      assert(!path.startsWith(".."), relative(root, file) + " → " + path);
      assert(existsSync(target), relative(root, file) + " → " + path);
    }
});

test("Le navigateur ne reçoit aucun module du serveur", () => {
  for (const file of sources("public"))
    for (const target of imports(file))
      assert(
        relative(join(root, "public"), target).startsWith("..") === false,
        relative(root, file),
      );
});

test("Le socle ne nomme aucun jeu", () => {
  for (const file of [...sources("engine"), ...sources("public")])
    assert.doesNotMatch(
      readFileSync(file, "utf8"),
      /enquete-statistique|Enquête de la base|colonelle|Dumont/i,
      relative(root, file),
    );
});

test("Le point d’entrée du moteur reste utilisable sans Node", () => {
  const seen = new Set();
  (function visit(file) {
    if (seen.has(file)) return;
    seen.add(file);
    assert.doesNotMatch(
      readFileSync(file, "utf8"),
      /from ["']node:/,
      relative(root, file),
    );
    imports(file).forEach(visit);
  })(join(root, "engine", "index.js"));
  assert(seen.size > 10);
});
