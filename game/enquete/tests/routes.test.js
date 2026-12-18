import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { join } from "node:path";

test("Le jeu est servi sous /enquete/, le catalogue n’est plus dans ce serveur", async () => {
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
    const page = await (await read("/enquete/", "text/html")).text();
    assert.match(page, /src="ui.js"/);
    assert.doesNotMatch(page, /(?:src|href)="\//);
    await read("/enquete/index.html", "text/html");
    await read("/enquete/ui.js", "text/javascript");
    await read("/enquete/game.css", "text/css");
    await read("/enquete/d1.webp", "image/webp");
    for (const [path, location] of [
      ["/enquete", "/enquete/"],
      ["/enquete?x=1", "/enquete/?x=1"],
      ["/", "/enquete/"],
    ]) {
      const response = await fetch(url + path, { redirect: "manual" });
      assert.equal(response.status, 308, path);
      assert.equal(response.headers.get("location"), location, path);
    }
    for (const path of [
      "/ui.js",
      "/catalogue.css",
      "/enquete/absent",
      "/enquete/engine/game.js",
    ])
      assert.equal((await fetch(url + path)).status, 404, path);
    const post = (path) =>
      fetch(url + path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "solo" }),
      });
    const response = await post("/enquete/api");
    assert.equal(response.status, 200);
    assert.match((await response.json()).code, /^[A-Z2-9]{6}$/);
    // L’ancienne adresse, retirée en 2026.12.18-3, ne crée plus de partie.
    assert.equal((await post("/api/game")).status, 400);
  } finally {
    child.kill();
  }
});
