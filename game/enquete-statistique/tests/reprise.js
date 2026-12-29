import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { join } from "node:path";
import assert from "node:assert/strict";
const server = spawn(
  process.execPath,
  [join(import.meta.dirname, "../../dev.js")],
  {
    env: { ...process.env, GAME_DB: ":memory:", HOST: "127.0.0.1", PORT: "0" },
    stdio: ["ignore", "pipe", "inherit"],
  },
);
let browser;
try {
  const root = String((await once(server.stdout, "data"))[0]).trim();
  const url = root + "/enquete-statistique/";
  browser = await chromium.launch();
  const errors = [];
  async function page(path = url) {
    const p = await browser.newPage({ viewport: { width: 375, height: 760 } });
    // Plusieurs parties en 3D partagent ici le processeur, sans carte graphique.
    p.setDefaultTimeout(15000);
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto(path);
    return p;
  }
  const click = (p, a) =>
    p
      .locator('[data-act="' + a + '"]')
      .first()
      .click();
  const submit = (p, f) =>
    p.locator('[data-form="' + f + '"] button[type=submit]').click();
  const code = (p) => p.locator("#personal output").innerText();
  const noOverflow = async (p) =>
    assert(
      await p
        .locator("dialog")
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
    );
  const a = await page();
  await click(a, "solo");
  await a.click(".switchView");
  await a.click('[data-post="1"]');
  await click(a, "case:1");
  // La fiche est dans l’onglet Fiche, le décor dans l’onglet Terrain (D18).
  await click(a, "view:analyse");
  await a.fill("[name=method]", "khi deux indépendance");
  await submit(a, "method");
  await a.fill("[name=x]", "7,23");
  await click(a, "view:terrain");
  await click(a, "notes:1");
  await click(a, "closePanel");
  await click(a, "flat:1");
  await a.locator(".stage .vista.flat button").first().click();
  await click(a, "playerAccess");
  await click(a, "savedCode:0");
  const secret = await code(a);
  assert.match(secret, /^[A-Z2-9]{6}(-[A-Z2-9]{4}){3}$/);
  await click(a, "qrPlayer");
  await a.waitForSelector("#personal canvas");
  await noOverflow(a);
  const download = a.waitForEvent("download");
  await click(a, "downloadPlayer");
  assert.equal(
    (await download).suggestedFilename(),
    "reprise-openyourmath.txt",
  );
  await click(a, "dismiss");
  await click(a, "home");
  await click(a, "newSolo");
  await a.locator("dialog [data-act=solo]").click();
  await click(a, "home");
  await a.goto(root);
  await a.locator(".reprise[href^=\"/enquete-statistique/\"]").click();
  await a.waitForSelector(".saved-game");
  assert.equal(await a.locator(".saved-game").count(), 2);
  await noOverflow(a);
  await click(a, "forgetGame:0");
  await click(a, "forgetNow:0");
  await click(a, "parties");
  assert.equal(await a.locator(".saved-game").count(), 1);
  await click(a, "loadGame:0");
  assert.equal(await a.inputValue("[name=x]"), "7,23");
  const b = await page(url + "#reprendre=" + secret);
  await b.waitForSelector("[data-form=resumePlayer]");
  assert.equal(b.url(), url);
  await submit(b, "resumePlayer");
  assert.equal(await b.inputValue("[name=x]"), "7,23");
  assert.equal(await b.locator('[data-count="1"]').first().innerText(), "1/8");
  assert.equal(await b.evaluate(() => localStorage.length), 0);
  await b.reload();
  assert.equal(await b.inputValue("[name=x]"), "7,23");
  await click(b, "home");
  await b.waitForSelector("[data-act=solo]");
  assert.equal(
    await b.evaluate(
      () =>
        Object.keys(sessionStorage).filter((k) => k.startsWith("enquete.v1."))
          .length,
    ),
    0,
  );
  const shared = await page();
  await shared.check("#shared");
  await click(shared, "solo");
  await shared.waitForSelector('[data-act="savedCode:0"]');
  await click(shared, "savedCode:0");
  assert(await code(shared));
  await click(shared, "dismiss");
  await shared.click(".switchView");
  await shared.click('[data-post="1"]');
  await click(shared, "case:1");
  await click(shared, "view:analyse");
  await shared.fill("[name=method]", "khi deux indépendance");
  await submit(shared, "method");
  await shared.fill("[name=x]", "8,45");
  await click(shared, "home");
  await shared.waitForSelector("[data-act=solo]");
  assert.equal(await shared.evaluate(() => localStorage.length), 0);
  assert.equal(await shared.evaluate(() => sessionStorage.length), 0);
  const teacher = await page();
  await click(teacher, "teacher");
  await click(teacher, "create");
  await click(teacher, "rules");
  await teacher.selectOption("[name=timing]", "none");
  await submit(teacher, "rules");
  await teacher.waitForSelector("dialog", { state: "hidden" });
  await click(teacher, "start");
  await teacher.waitForSelector('[data-act="close"]');
  assert(!(await teacher.locator("#board").innerText()).includes("Temps"));
  const session = (await teacher.locator(".big").innerText()).trim();
  const student = await page();
  await click(student, "join");
  await student.fill("[name=code]", session);
  await student.fill("[name=name]", "Test");
  await submit(student, "join");
  await student.waitForSelector(".identity");
  await teacher.reload();
  await teacher.locator('[data-act^="manage:"]').first().click();
  await click(teacher, "resetPlayer");
  await click(teacher, "resetNow");
  const fresh = await code(teacher);
  await click(b, "parties");
  await b.fill("[name=secret]", fresh);
  await b.check("[name=remember]");
  await submit(b, "resumePlayer");
  await b.waitForSelector(".identity");
  assert((await b.locator(".identity").innerText()).includes("Test"));
  await click(b, "home");
  await click(b, "parties");
  await b.waitForSelector(".saved-game");
  assert.deepEqual(errors, []);
  console.log(
    "Mes parties, QR, carnet, brouillon, poste partagé, oubli et dépannage enseignant vérifiés.",
  );
} finally {
  server.kill();
  await browser?.close();
}
