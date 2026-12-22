import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { join } from "node:path";

test("Le jeu est servi sous /enquete-statistique/, l’ancien préfixe redirige, le catalogue n’est plus dans ce serveur", async () => {
  const child = spawn(
    process.execPath,
    [join(import.meta.dirname, "..", "server.js")],
    {
      env: {
        ...process.env,
        HOST: "127.0.0.1",
        PORT: "0",
        GAME_DB: ":memory:",
      },
      stdio: ["ignore", "pipe", "inherit"],
    },
  );
  try {
    const url = String((await once(child.stdout, "data"))[0]).trim();
    async function read(path, type) {
      const response = await fetch(url + path);
      assert.equal(response.status, 200, path);
      assert(response.headers.get("content-type").startsWith(type), path);
      return response;
    }
    const prefix = "/enquete-statistique/";
    const page = await (await read(prefix, "text/html")).text();
    assert.match(page, /src="ui.js"/);
    assert.doesNotMatch(page, /(?:src|href)="\//);
    await read(prefix + "index.html", "text/html");
    await read(prefix + "ui.js", "text/javascript");
    await read(prefix + "kit/engine/rendering/renderer3d.js", "text/javascript");
    await read(prefix + "kit/base.css", "text/css");
    await read(prefix + "kit/body.ttf", "font/ttf");
    await read(prefix + "game/scenes/office.js", "text/javascript");
    await read(prefix + "game.css", "text/css");
    await read(prefix + "d1.webp", "image/webp");
    for (const [path, location] of [
      ["/enquete-statistique", prefix],
      ["/enquete-statistique?x=1", prefix + "?x=1"],
      ["/", prefix],
      // Ancien préfixe, jusqu’à 2026.12.18-3.
      ["/enquete", prefix],
      ["/enquete/", prefix],
      ["/enquete?x=1", prefix + "?x=1"],
      ["/enquete/ui.js", prefix + "ui.js"],
    ]) {
      const response = await fetch(url + path, { redirect: "manual" });
      assert.equal(response.status, 308, path);
      assert.equal(response.headers.get("location"), location, path);
    }
    for (const path of [
      "/ui.js",
      "/catalogue.css",
      "/enquetes/",
      prefix + "absent",
      prefix + "engine/game.js",
      prefix + "engine/activities/batch.js",
      prefix + "kit/engine/platform/game.js",
      prefix + "kit/package.json",
      "/commun/engine/teacher.js",
      prefix + "exercices/references.json",
      prefix + "exercices/dossiers/jmUz.tex",
      prefix + "tools/preview.html",
    ])
      assert.equal((await fetch(url + path)).status, 404, path);
    const post = (path, redirect = "follow") =>
      fetch(url + path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "solo" }),
        redirect,
      });
    for (const path of [prefix + "api", "/enquete/api"]) {
      const response = await post(path);
      assert.equal(response.status, 200, path);
      assert.match((await response.json()).code, /^[A-Z2-9]{6}$/);
    }
    // Un onglet chargé sous l’ancien préfixe poste sur /enquete/api : la
    // redirection 308 conserve la méthode et le corps de la requête.
    const moved = await post("/enquete/api", "manual");
    assert.equal(moved.status, 308);
    assert.equal(moved.headers.get("location"), prefix + "api");
    // L’adresse retirée en 2026.12.18-3 ne crée plus de partie.
    assert.equal((await post("/api/game")).status, 400);
  } finally {
    child.kill();
  }
});
