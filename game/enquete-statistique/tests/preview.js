import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { join } from "node:path";
import assert from "node:assert/strict";
const child = spawn(
  process.execPath,
  [join(import.meta.dirname, "../tools/preview.js")],
  {
    env: { ...process.env, PORT: "0" },
  },
);
let browser;
try {
  const url = String((await once(child.stdout, "data"))[0]).trim();
  browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(5000);
  await page.goto(url);
  await page.waitForSelector("#example option", { state: "attached" });
  const names = await page.locator("#example option").allTextContents();
  for (const [i, name] of names.entries()) {
    await page.selectOption("#example", { index: i });
    assert(await page.locator("table").count());
    assert(!(await page.locator("#solution").isVisible()));
    await page.getByText("Consulter les pistes").click();
    assert(await page.locator("#hints li").count());
    assert.doesNotMatch(await page.innerText("#hints"), /undefined|NaN/);
    await page.getByText("Afficher les réponses attendues").click();
    assert(await page.locator("#solution p").count());
    if (!name.startsWith("ge3D")) continue;
    const second = name.includes("10/3");
    await page.fill("[name=x]", second ? "18,4" : "6,7");
    await page.fill("[name=df]", "5");
    await page.fill("[name=p]", second ? "0,002" : "0,244");
    await page.selectOption("[name=final]", second ? "reject" : "keep");
    await page.selectOption("[name=peak]", second ? "5" : "none");
    await page.click("button");
    assert.match(await page.innerText("output"), /justes/);
    await page.fill("[name=df]", "4");
    await page.click("button");
    assert.match(await page.innerText("output"), /Degrés de liberté/);
  }
  assert.deepEqual(errors, []);
  console.log("Atelier vérifié", names);
} finally {
  child.kill();
  await browser?.close();
}
