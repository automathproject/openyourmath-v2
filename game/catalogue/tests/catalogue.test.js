import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const site = join(import.meta.dirname, "..", "site");
const games = join(import.meta.dirname, "..", "..");
const html = readFileSync(join(site, "index.html"), "utf8");
const css = readFileSync(join(site, "catalogue.css"), "utf8");
const links = [...html.matchAll(/(?:href|src)="(\/[^"]*)"/g)].map((m) => m[1]);

test("Chaque ressource du catalogue est servie par le catalogue lui-même", () => {
  const files = [
    ...links.filter((l) => !/^\/[a-z0-9-]+\/(?:#parties)?$/.test(l)),
    ...[...css.matchAll(/url\(([^)]+)\)/g)]
      .map((m) => m[1].replace(/["']/g, ""))
      .filter((u) => !u.startsWith("data:")),
  ];
  assert(files.length > 0);
  for (const file of files)
    assert(existsSync(join(site, file.replace(/^\//, ""))), file);
});

test("Chaque fiche ouvre un jeu du dépôt sous son propre préfixe", () => {
  const prefixes = links.filter((l) => /^\/[a-z0-9-]+\/$/.test(l));
  assert.deepEqual(prefixes, [
    "/enquete-statistique/",
    "/convoi-probabilites/",
    "/laboratoire-lois/",
  ]);
  for (const prefix of prefixes) {
    assert(links.includes(prefix + "#parties"), "Accès à Mes parties");
    const nom = prefix.slice(1, -1);
    const dir = [nom, join("prototypes", nom)].map((d) => join(games, d)).find(existsSync) ?? nom;
    assert(existsSync(join(dir, "server.js")), prefix + " : serveur absent");
    assert(
      existsSync(join(dir, "pedagogie", "README.md")),
      prefix + " : fiche pédagogique absente",
    );
  }
  assert.equal(
    (html.match(/<article class="jeu"/g) ?? []).length,
    prefixes.length,
  );
});

test("La page respecte la politique de sécurité du conteneur", () => {
  assert.doesNotMatch(html, /<script|\son[a-z]+=|style="/i);
});

test("Les fiches présentent les prérequis sans révéler les méthodes", () => {
  assert.match(html, /Solo, en classe ou en défi/);
  assert.match(html, /Solo ou en classe/);
  assert.match(html, /Prérequis mathématiques/);
  assert.doesNotMatch(html, /student|(?:khi|chi)[ -]?(?:deux|carré|2|²)|χ²/i);
});
