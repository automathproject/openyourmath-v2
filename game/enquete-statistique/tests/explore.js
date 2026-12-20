import { spots } from "./spots.js";
// À exécuter depuis le dépôt OpenYourMath avec Chromium et Playwright. Le
// serveur de développement de game/ reproduit le routage du domaine : catalogue
// à la racine, enquête sous /enquete-statistique/.
import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { join } from "node:path";
const server = spawn(
  process.execPath,
  [join(import.meta.dirname, "..", "..", "dev.js")],
  {
    env: { ...process.env, GAME_DB: ":memory:", HOST: "127.0.0.1", PORT: "0" },
    stdio: ["ignore", "pipe", "inherit"],
  },
);
let browser;
try {
  const url = String((await once(server.stdout, "data"))[0]).trim();
  browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: 1440, height: 940 },
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  const click = (a) =>
    page
      .locator('[data-act="' + a + '"]')
      .first()
      .click();
  const request = async (payload) => {
    const res = await page.request.post(url + "/enquete-statistique/api", { data: payload });
    assert(res.ok(), await res.text());
    return res.json();
  };
  const { code, token } = await request({ action: "create" });
  await request({ code, token, action: "start" });
  for (const i of [2, 3]) await request({ code, token, action: "toggle", i });
  await page.goto(url);
  const summary = page.locator(".prerequis summary");
  const skills = page.locator(".competences");
  assert(await summary.isVisible());
  assert(await skills.isHidden());
  await summary.press("Enter");
  assert(await skills.isVisible());
  const domains = [
    "Tests statistiques",
    "Théorie des estimateurs",
    "Intervalles de confiance",
  ];
  assert.deepEqual(await skills.locator("h3").allTextContents(), domains);
  const overview = (await summary.innerText()).toLowerCase();
  for (const domain of domains) assert(overview.includes(domain.toLowerCase()));
  assert.equal(new URL(page.url()).pathname, "/");
  await summary.press("Space");
  assert(await skills.isHidden());
  await page.locator(".fiche").click();
  await page.locator("a.brand").click();
  assert.equal(new URL(page.url()).pathname, "/");
  await page.locator(".jouer").click();
  await click("join");
  await page.fill("form[data-form=join] [name=code]", code);
  await page.fill("form[data-form=join] [name=name]", "Élève");
  await page.click("form[data-form=join] button[type=submit]");
  await page.emulateMedia({ reducedMotion: "reduce" });
  async function explore(i) {
    await click("world:" + i);
    const vista = page.locator(".vista canvas");
    await vista.waitFor();
    await page.waitForSelector(".vista[data-triangles]");
    assert.equal(await page.locator(".witness b").count(), 0);
    assert.equal(
      await page.locator("dialog [data-count]").innerText(),
      "0/" + spots[i].length,
    );
    let n = 0;
    for (const [x, y, name] of spots[i]) {
      await vista.click({ position: { x, y } });
      const got = await page.locator(".witness").innerText();
      assert(got.includes(name), name + " => " + got);
      const lead = page.locator(".witness .lead");
      assert.equal(await lead.count(), i ? 1 : 0);
      if (i) {
        assert(!(await lead.locator("p").isVisible()));
        await lead.locator("summary").click();
        assert(await lead.locator("p").isVisible());
        await lead.locator("summary").click();
      }
      assert.equal(
        await page.locator("dialog [data-count]").innerText(),
        ++n + "/" + spots[i].length,
      );
    }
    console.log(
      "Scène",
      i,
      n,
      "indices,",
      await page.locator(".vista").getAttribute("data-triangles"),
      "triangles",
    );
    const [x, y, name] = spots[i][0];
    await vista.tap({ position: { x, y } });
    assert.equal(await page.locator(".witness b").innerText(), name);
    assert(
      (await page.locator(".discovery").innerText())
        .toLowerCase()
        .includes("déjà"),
    );
    if (i === 0) {
      await click("audio");
      await page.getByRole("button", {name: "Couper le son"}).waitFor();
      await click("audio");
      await page.getByRole("button", {name: "Activer le son"}).waitFor();
    }
    await page.locator('dialog [data-act="notes:' + i + '"]').click();
    assert.equal(await page.locator("dialog .entry").count(), n);
    assert.equal(await page.locator("dialog .entry .lead").count(), i ? n : 0);
    await click("dismiss");
  }
  await explore(0);
  for (const i of [1, 2, 3]) {
    await click("case:" + i);
    await explore(i);
    if (i === 2) {
      for (const n of [20, 30, 40]) {
        if (n > 20) await click("buy");
        await page
          .locator(".sample")
          .getByText(n + " mesures sur 40")
          .waitFor();
        await click("notes:2");
        const counter = page
          .locator(".entry")
          .filter({ hasText: "Compteur de mesures" });
        await counter.locator("summary").click();
        assert.match(
          await counter.innerText(),
          new RegExp("vos " + n + " mesures"),
        );
        assert.equal(await page.locator("dialog .entry").count(), 5);
        await click("dismiss");
      }
    }
    await click("hub");
  }
  await page.locator('footer a[href="/"]').click();
  await page.locator(".fiche").click();
  await click("case:1");
  await click("notes:1");
  assert.equal(await page.locator(".entry").count(), 8);
  await click("dismiss");
  await page.addInitScript(() => {
    Object.defineProperty(window, "WebGL2RenderingContext", {
      value: undefined,
    });
  });
  const loaded = [];
  page.on("request", r => loaded.push(r.url()));
  await page.reload();
  await click("world:1");
  await page.waitForSelector(".vista.flat");
  assert(!loaded.some(url => /three\..*\.js|game\/scenes\//.test(url)));
  await page.keyboard.press("Enter");
  assert((await page.locator(".witness").innerText()).includes("Le sergent"));
  assert.equal(await page.locator("dialog [data-count]").innerText(), "8/8");
  await page.setViewportSize({ width: 375, height: 760 });
  await page.locator(".witness summary").press("Enter");
  assert(await page.locator(".witness .lead p").isVisible());
  assert(
    await page
      .locator("dialog")
      .evaluate((el) => el.scrollWidth <= el.clientWidth),
  );
  assert.deepEqual(errors, []);
  console.log("Carnet, clavier et mode sans WebGL validés en classe.");
} finally {
  server.kill();
  await browser?.close();
}
