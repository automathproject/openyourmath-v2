import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { join } from "node:path";
import assert from "node:assert/strict";

const server = spawn(
  process.execPath,
  [join(import.meta.dirname, "../server.js")],
  {
    env: { ...process.env, PORT: "0", ALGEBRA_DB: ":memory:" },
    stdio: ["ignore", "pipe", "inherit"],
  },
);
let browser;
try {
  const url =
    String((await once(server.stdout, "data"))[0]).trim() + "/algebre/";
  for (const path of [
    "engine/game.js",
    "exercices/references.json",
    "kit/engine/game.js",
    "kit/ui.js",
  ])
    assert.equal((await fetch(url + path)).status, 404);
  browser = await chromium.launch();
  const errors = [];
  async function page() {
    const p = await browser.newPage({
      viewport: { width: 375, height: 760 },
      isMobile: true,
      hasTouch: true,
    });
    p.on("pageerror", (err) => errors.push(err.message));
    p.setDefaultTimeout(9000);
    await p.goto(url);
    return p;
  }
  const noOverflow = async (p) =>
    assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
  const secret = async (p) => {
    await p.click("#personal");
    await p.waitForSelector("#secret:not([hidden])");
    return p.innerText("output");
  };
  const a = await page();
  await a.check("#remember");
  await a.click("#solo");
  await a.fill("[name=x]", "3");
  await a.press("[name=x]", "Enter");
  await a.getByText(/trop léger/).waitFor();
  await noOverflow(a);
  if (process.env.CAPTURE)
    await a.screenshot({ path: process.env.CAPTURE, fullPage: true });
  await a.fill("[name=x]", "4");
  const key = await secret(a);
  await a.reload();
  await a.click("#recent button:first-child");
  assert.equal(await a.inputValue("[name=x]"), "4");
  const b = await page();
  await b.getByText("Reprendre avec un code").click();
  await b.fill("#resumePlayer input", key);
  await b.click("#resumePlayer button");
  assert.equal(await b.inputValue("[name=x]"), "4");
  await b.click("#answer button");
  await b.getByText("Score · 8 points").waitFor();
  await b.click("#home");
  assert.equal(await b.locator("#recent button").count(), 0);
  await a.reload();
  await a.click("#recent button:first-child");
  await a.getByText("Score · 8 points").waitFor();
  const t = await page();
  await t.getByText("Espace enseignant").click();
  await t.click("#create");
  const code = await t.innerText("#code"),
    teacherKey = await secret(t);
  const c = await page();
  await Promise.all(
    [b, c].map(async (p, i) => {
      await p.getByText("Rejoindre une séance").click();
      await p.fill("#join [name=code]", code);
      await p.fill("#join [name=name]", ["Lou", "Sam"][i]);
      await p.click("#join button");
      await p.getByText(/En attente/).waitFor();
    }),
  );
  await t.getByText("Sam").waitFor();
  await t.click("#manage");
  await Promise.all(
    [b, c].map(async (p) => {
      await p.fill("[name=x]", "4");
      await p.click("#answer button");
      await p.getByText("Score · 10 points").waitFor();
    }),
  );
  await t.locator("tbody tr td:last-child", { hasText: "10" }).nth(1).waitFor();
  await t.click("#manage");
  await b.getByText("Séance terminée").waitFor();
  await t.click("#home");
  await t.getByText("Espace enseignant").click();
  await t.fill("#resumeTeacher [name=code]", code);
  await t.fill("#resumeTeacher [name=secret]", teacherKey);
  await t.click("#resumeTeacher button");
  await t.getByText("Séance terminée").waitFor();
  await noOverflow(t);
  assert.equal(await t.locator("tbody tr").count(), 2);
  assert.deepEqual(errors, []);
  console.log(
    "La balance · mobile, clavier, brouillon, deux profils, deux élèves, bilan et reprise enseignant vérifiés.",
  );
} finally {
  await browser?.close();
  server.kill();
}
