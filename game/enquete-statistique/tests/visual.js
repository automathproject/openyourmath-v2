// Exécuter deux fois avec le même Chromium, sur la même machine.
// Seules les données de séance sont figées. Les modules et le CSS viennent du serveur.
import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";
import { play } from "../engine/game.js";
import { cases } from "../engine/cases/index.js";
import refs from "../exercices/references.json" with { type: "json" };
import { spots } from "./spots.js";

const [, , directory, mode] = process.argv;
assert(directory, "Indiquer le répertoire des captures de référence.");
const record = mode === "--record";
if (record) mkdirSync(directory);
const server = spawn(
  process.execPath,
  [join(import.meta.dirname, "../server.js")],
  {
    env: { ...process.env, HOST: "127.0.0.1", PORT: "0", GAME_DB: ":memory:" },
  },
);
let browser;
try {
  const url =
    String((await once(server.stdout, "data"))[0]).trim() +
    "/enquete-statistique/";
  browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: 1440, height: 940 },
    reducedMotion: "reduce",
  });
  page.setDefaultTimeout(7500);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const { state, response } = play(null, { action: "solo" });
  state.open = [1, 2, 3];
  const player = state.players[0];
  for (const { dossier: i, seeds, alpha } of Object.values(refs)) {
    const seed = seeds[0];
    Object.assign(player.cases[i], {
      seed,
      data: cases[i].generate({ seed, alpha }),
    });
  }
  await page.route(url + "api", (route) => {
    const q = route.request().postDataJSON();
    const json =
      q.action === "solo"
        ? {
            ...play(state, { action: "state", token: response.token }).response,
            token: response.token,
          }
        : play(state, q).response;
    return route.fulfill({ json });
  });
  const click = (act) =>
    page
      .locator('[data-act="' + act + '"]')
      .first()
      .evaluate((el, act) => {
        if (act !== "dismiss") return el.click();
        return new Promise((resolve) => {
          el.closest("dialog").addEventListener("close", () => resolve(), {
            once: true,
          });
          el.click();
        });
      }, act);
  const wait = (selector) => page.locator(selector).first().waitFor();
  let captures = 0;
  async function capture(name, selector) {
    await page.evaluate(() => document.fonts.ready);
    const png = await page
      .locator(selector)
      .screenshot({ animations: "disabled" });
    const file = join(directory, name + ".png");
    if (record) writeFileSync(file, png, { flag: "wx" });
    else if (!readFileSync(file).equals(png)) {
      writeFileSync(join(directory, name + ".actual.png"), png);
      errors.push("Rendu différent : " + name);
    }
    captures++;
  }
  await page.goto(url);
  await wait('[data-act="solo"]');
  await capture("accueil", "main");
  await click("solo");
  await wait(".terrain[data-triangles] canvas");
  await capture("base", ".field");
  await page.locator(".switchView").evaluate((el) => el.click());
  for (const [i, targets] of spots.entries()) {
    // Le bureau (i = 0) est le P.C. de la cour, un lieu comme les autres.
    await page.locator('[data-post="' + i + '"]').evaluate((el) => el.click());
    await click(i ? "case:" + i : "place:0");
    await wait(".stage .vista[data-triangles] canvas");
    await capture("scene-" + i, ".stage .vista");
    const names = await page.evaluate((points) => {
      const canvas = document.querySelector(".stage .vista canvas");
      const rect = canvas.getBoundingClientRect();
      // Les positions sont relevées sur une vue de 978 pixels de large.
      const scale = rect.width / 978;
      return points.map(([x, y]) => {
        canvas.dispatchEvent(
          new PointerEvent("click", {
            clientX: rect.left + x * scale,
            clientY: rect.top + y * scale,
            pointerType: "mouse",
          }),
        );
        return document.querySelector(".stage .witness b")?.textContent;
      });
    }, targets);
    assert.deepEqual(
      names,
      targets.map((p) => p[2]),
    );
    if (i) {
      // Les relevés et la fiche sont dans l’onglet Fiche (décision D18).
      await click("view:analyse");
      await capture("documents-" + i, "#documents");
      await click("view:terrain");
    }
    await click("flat:" + i);
    await wait(".stage .vista.flat");
    await capture("liste-" + i, ".stage .vista");
    const labels = await page
      .locator(".stage .vista.flat button")
      .evaluateAll((buttons) =>
        buttons.map((btn) => {
          btn.click();
          return document.querySelector(".stage .witness b")?.textContent;
        }),
      );
    assert.deepEqual(labels.sort(), names.sort());
    await page
      .locator('.screen-bar [data-act="notes:' + i + '"]')
      .evaluate((el) => el.click());
    await page.locator(".side-panel h2", { hasText: "Carnet" }).waitFor();
    assert.equal(
      await page.locator('.side-panel [data-place="' + i + '"] .entry').count(),
      targets.length,
    );
    await capture("carnet-" + i, ".side-panel");
    await click("closePanel");
    await click("world:" + i);
    await wait(".stage .vista[data-triangles] canvas");
    if (i === 2)
      for (const n of [30, 40]) {
        await click("view:analyse");
        await click("buy");
        await page
          .locator(".sample")
          .getByText(n + " mesures sur 40")
          .waitFor();
        await click("view:terrain");
        // Le décor est remonté pour afficher les nouvelles mesures.
        await wait(".stage .vista[data-triangles] canvas");
        await capture("mesures-" + n, ".stage .vista");
      }
    if (i) await click("hub");
    else await click("patrol");
  }
  const { numbers, choices } = cases[1].solve(player.cases[1].data);
  const credentials = { token: response.token, i: 1 };
  play(state, {
    ...credentials,
    action: "method",
    method: "khi deux indépendance",
  });
  play(state, {
    ...credentials,
    action: "verdict",
    answers: { ...numbers, ...choices },
  });
  await page.locator('[data-post="1"]').evaluate((el) => el.click());
  await click("case:1");
  await click("view:analyse");
  await wait('[data-act="exam:1"]');
  await capture("rapport-1", "#verdict");
  await click("exam:1");
  await wait(".exam-office[data-triangles] canvas");
  await capture("portrait", ".exam-office");
  await click("dismiss");
  assert.deepEqual(errors, []);
  console.log(
    captures,
    "captures",
    record ? "enregistrées" : "identiques",
    "· 25 cibles en 3D et en 2D",
  );
} finally {
  await browser?.close();
  server.kill();
}
