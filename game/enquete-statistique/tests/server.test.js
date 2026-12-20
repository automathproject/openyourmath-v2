import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("Classe de 40, verdicts simultanés, arrivée tardive et reprise sur disque", async () => {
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
    const res = await fetch(url + "/enquete-statistique/api", {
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
      Array.from({ length: 40 }, (_, i) =>
        send({ action: "join", code, name: "Élève " + i }),
      ),
    );
    const user = { code, token: pupils[0].token };
    const board = await send({ code, token, action: "start" });
    assert.equal(board.players.length, pupils.length);
    const late = await send({ action: "join", code, name: "Retardataire" });
    assert.equal(late.board.length, pupils.length + 1);
    assert.equal(late.status, "live");
    assert(late.cases[0] && !late.cases[1]);
    const answers = new Map(
      board.players.map((p) => [p.id, p.cases[0].answer]),
    );
    await Promise.all(
      pupils.map(({ token }) =>
        send({
          code,
          token,
          action: "method",
          i: 1,
          method: "khi deux d’indépendance",
        }),
      ),
    );
    const reports = await Promise.all(
      pupils.map(({ token, me }) => {
        const sol = answers.get(me.id);
        return send({
          code,
          token,
          action: "verdict",
          i: 1,
          answers: { ...sol.numbers, ...sol.choices },
        });
      }),
    );
    assert(reports.every((r) => r.me.score === 80 && r.cases[0].exam.next));
    const [report] = reports;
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
    assert.equal((await fetch(url + "/enquete-statistique/engine/activities/qcm.json")).status, 404);
    await send({ code, token, action: "toggle", i: 2 });
    const bought = await send({ ...user, action: "buy", i: 2, n: 20 });
    assert.equal((await fetch(url + "/enquete-statistique/engine/game.js")).status, 404);
    await stop();
    await start();
    const after = await send({ ...user, action: "state" });
    assert.equal(after.me.score, 80 + points);
    assert.equal(after.me.examDone, 1);
    assert.equal(after.remaining, 4);
    assert.equal(after.board.length, pupils.length + 1);
    assert.equal(after.board.filter((p) => p.done === 1).length, pupils.length);
    assert.equal(after.board.find((p) => p.id === late.me.id).score, 0);
    const recovered = await send({ code, token, action: "state" });
    assert.equal(recovered.players.length, pupils.length + 1);
    assert.equal(
      recovered.players.filter((p) => p.score >= 80).length,
      pupils.length,
    );
    assert.deepEqual(after.cases, bought.cases);
    assert.equal(after.cases[1].values.length, 30);
  } finally {
    if (child && child.exitCode === null && child.signalCode === null)
      await stop();
    rmSync(dir, { recursive: true, force: true });
  }
});
