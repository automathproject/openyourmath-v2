import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("Huit connexions, correction, arrêt et reprise sur disque", async () => {
  const dir = mkdtempSync(join(tmpdir(), "enquete-"));
  let child, url;
  async function start() {
    child = spawn(
      process.execPath,
      [join(import.meta.dirname, "..", "server.js")],
      {
        env: {
          ...process.env,
          GAME_DB: join(dir, "test.sqlite"),
          HOST: "127.0.0.1",
          PORT: "0",
        },
        stdio: ["ignore", "pipe", "inherit"],
      },
    );
    url = String((await once(child.stdout, "data"))[0]).trim();
  }
  async function stop() {
    const exited = once(child, "exit");
    child.kill("SIGKILL");
    await exited;
  }
  async function send(payload) {
    const res = await fetch(url + "/api/game", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const j = await res.json();
    assert.equal(res.status, 200, j.error);
    return j;
  }
  try {
    await start();
    const { code, token } = await send({ action: "create" });
    const pupils = await Promise.all(
      Array.from({ length: 8 }, (_, i) =>
        send({ action: "join", code, name: "Élève " + i }),
      ),
    );
    const user = { code, token: pupils[0].token };
    const board = await send({ code, token, action: "start" });
    const sol = board.players.find((p) => p.name === "Élève 0").cases[0].answer;
    await send({
      ...user,
      action: "method",
      i: 1,
      method: "khi deux d’indépendance",
    });
    const report = await send({
      ...user,
      action: "verdict",
      i: 1,
      answers: { ...sol.numbers, ...sol.choices },
    });
    const next = report.cases[0].exam.next;
    const q = { ...user, action: "exam", i: 1, id: next.id, choice: 0 };
    const results = await Promise.all(
      [send(q), send(q)].map((p) =>
        p.then(
          (r) => r,
          () => null,
        ),
      ),
    );
    assert.equal(results.filter(Boolean).length, 1);
    const points = results.find(Boolean).me.examPoints;
    assert.equal((await fetch(url + "/engine/qcm.json")).status, 404);
    await send({ code, token, action: "toggle", i: 2 });
    const bought = await send({ ...user, action: "buy", i: 2, n: 20 });
    assert.equal((await fetch(url + "/engine/game.js")).status, 404);
    await stop();
    await start();
    const after = await send({ ...user, action: "state" });
    assert.equal(after.me.score, 80 + points);
    assert.equal(after.me.examDone, 1);
    assert.equal(after.remaining, 4);
    assert.equal(after.board.length, 8);
    assert.deepEqual(after.cases, bought.cases);
    assert.equal(after.cases[1].values.length, 30);
  } finally {
    if (child && child.exitCode === null && child.signalCode === null)
      await stop();
    rmSync(dir, { recursive: true, force: true });
  }
});
