import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { join } from "node:path";

test("Le catalogue et le jeu sont accessibles séparément sur le même domaine", async () => {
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
    const catalogue = await (await read("/", "text/html")).text();
    assert.match(catalogue, /href="\/enquete\/"/);
    assert.match(catalogue, /src="\/game-openyourmath.webp"/);
    assert.doesNotMatch(catalogue, /src="\/ui.js"/);
    assert.match(catalogue, /Solo ou en classe/);
    assert.match(catalogue, /Prérequis mathématiques/);
    assert.doesNotMatch(catalogue, /student|(?:khi|chi)[ -]?(?:deux|carré|2|²)|χ²/i);
    await read("/game-openyourmath.webp", "image/webp");
    await read("/catalogue.css", "text/css");
    await read("/manette.svg", "image/svg+xml");
    for (const path of ["/enquete", "/enquete/", "/enquete/index.html"]) {
      const game = await (await read(path, "text/html")).text();
      assert.match(game, /src="\/ui.js"/);
    }
    assert.equal((await fetch(url + "/enquete/absent")).status, 404);
  } finally {
    child.kill();
  }
});
