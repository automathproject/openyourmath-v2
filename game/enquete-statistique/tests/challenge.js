// Un défi joué à deux dans le navigateur, puis projeté par un organisateur.
import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { join } from "node:path";
import assert from "node:assert/strict";
const server = spawn(process.execPath, [join(import.meta.dirname, "../server.js")], {
  env: { ...process.env, GAME_DB: ":memory:", HOST: "127.0.0.1", PORT: "0" },
  stdio: ["ignore", "pipe", "inherit"],
});
const captures = process.env.CAPTURES;
let browser;
try {
  const url = String((await once(server.stdout, "data"))[0]).trim() + "/enquete-statistique/";
  browser = await chromium.launch();
  const errors = [];
  async function page(path = url, width = 1280) {
    const p = await browser.newPage({ viewport: { width, height: 800 } });
    // Plusieurs parties en 3D partagent ici le processeur, sans carte graphique.
    p.setDefaultTimeout(15000);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    await p.goto(path);
    return p;
  }
  const check = async (p, name) => {
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name + " déborde");
    if (captures) await p.screenshot({ path: join(captures, name + ".png") });
  };
  const click = (p, a) => p.locator(`dialog.defi [data-defi="${a}"]`).first().click();
  const zoe = await page();
  await zoe.locator('[data-act="contest"]').click();
  await zoe.uncheck('.defi [name=content][value="2"]');
  await zoe.fill(".defi [name=title]", "Nuit des enquêtes");
  await zoe.fill(".defi [name=name]", "Zoé");
  await check(zoe, "enquete-defi-0-creation");
  await zoe.click(".defi > form [type=submit]");
  await zoe.click('.defi [data-defi="noted"]');
  const link = await zoe.locator(".defi-lien").innerText();
  const lou = await page(link, 375);
  await lou.getByText("visibles de tous les participants").waitFor();
  await check(lou, "enquete-defi-1-invitation");
  await lou.fill(".defi [name=name]", "Lou");
  await lou.click(".defi > form [type=submit]");
  await lou.click('.defi [data-defi="noted"]');
  await lou.getByText("L’organisateur donnera le départ.").waitFor();
  await lou.click(".defi-aide summary");
  await lou.getByText("le nom du test à utiliser").waitFor();
  await check(lou, "enquete-defi-aide-mobile");
  await zoe.locator(".defi tbody tr").nth(1).waitFor();
  await click(zoe, "launch");
  for (const p of [zoe, lou]) await p.locator("header .defi-barre", { hasText: /^(30:00|29:)/ }).waitFor();
  await check(zoe, "enquete-defi-2-base");
  await check(lou, "enquete-defi-3-base-mobile");

  // La méthode trouvée par Zoé s’offre à Lou, sans pénalité.
  const code = await lou.evaluate(() => JSON.parse(sessionStorage.getItem("enquete.v1.active")).auth);
  const auth = await zoe.evaluate(() => JSON.parse(sessionStorage.getItem("enquete.v1.active")).auth);
  const post = async (q) => (await zoe.request.post(url + "api", { data: q })).json();
  await post({ ...auth, action: "method", i: 1, method: "khi deux indépendance" });
  await zoe.click(".defi-barre");
  await zoe.locator(".defi tbody button", { hasText: "Lou" }).click();
  await click(zoe, "offer:0");
  await click(zoe, "close");
  await zoe.click(".defi-suivre");
  await zoe.locator(".defi-suivi .encours", { hasText: "1/14" }).waitFor();
  await check(zoe, "enquete-defi-8-suivi");
  assert.equal(await lou.locator(".defi-suivre").isVisible(), false);
  await lou.locator(".defi-barre i").waitFor();
  await lou.click(".defi-barre");
  await lou.locator('.defi [data-defi^="openGift:"]').click();
  await lou.locator(".defi-cadeau").waitFor({ state: "detached" });
  await click(lou, "close");
  const { cases } = await post({ code: code.code, token: code.token, action: "state" });
  assert(cases[0].method.offered);
  await lou.reload();
  await lou.locator("header .defi-barre").waitFor();

  await click(zoe, "main");
  await click(zoe, "askFinish");
  await click(zoe, "finish");
  for (const p of [zoe, lou]) await p.locator("dialog.defi", { hasText: "Le défi est terminé." }).waitFor();
  await check(lou, "enquete-defi-4-fin-mobile");
  await click(zoe, "report");
  await zoe.click(".defi-groupe-0 summary");
  await zoe.getByText("1 avec la méthode reçue").waitFor();
  await zoe.locator('.defi [data-defi="reportPlayer"]').selectOption({ label: "1. Zoé" });
  await zoe.locator(".defi-reponses .ok", { hasText: "khi deux indépendance" }).waitFor();
  await check(zoe, "enquete-defi-7-bilan");
  const [file] = await Promise.all([zoe.waitForEvent("download"), click(zoe, "csvAnswers")]);
  assert.match(file.suggestedFilename(), /^defi-.*-reponses\.csv$/);

  const prof = await page();
  await prof.locator('[data-act="contest"]').click();
  await prof.uncheck(".defi [name=plays]");
  await prof.fill(".defi [name=name]", "Prof");
  await prof.click(".defi > form [type=submit]");
  await prof.click('.defi [data-defi="noted"]');
  await prof.locator("#defi .defi-code").waitFor();
  await check(prof, "enquete-defi-5-projection");
  // Leurs parties sont finies : elles ne doivent plus dessiner la base derrière les suivantes.
  await Promise.all([lou.close(), prof.close(), zoe.goto("about:blank")]);
  // Une semaine, chacun à son heure : l’organisateur a le lien, le joueur entre et joue.
  const eva = await page();
  await eva.locator('[data-act="contest"]').click();
  await eva.selectOption(".defi [name=open]", "1");
  await eva.fill(".defi [name=name]", "Eva");
  await eva.click(".defi > form [type=submit]");
  await eva.click('.defi [data-defi="noted"]');
  await eva.getByText(/^Fin le /).waitFor();
  assert.doesNotMatch(await eva.locator("dialog.defi").innerText(), /temps le plus court/);
  const tom = await page(await eva.locator("dialog.defi .defi-lien").innerText(), 375);
  await tom.fill(".defi [name=name]", "Tom");
  await tom.click(".defi > form [type=submit]");
  await tom.click('.defi [data-defi="noted"]');
  await tom.locator("header .defi-barre", { hasText: /^(7 j 0 h|6 j 23 h)/ }).waitFor();
  await tom.getByText("Sur le terrain").first().waitFor();
  await check(tom, "enquete-defi-6-differe-mobile");
  // Une séance de classe se rejoint toujours avec le même formulaire.
  const klass = await post({ action: "create" });
  const max = await page(url + "#rejoindre=" + klass.code);
  assert.equal(await max.locator('[data-form="join"] [name=code]').inputValue(), klass.code);
  await max.fill('[data-form="join"] [name=name]', "Max");
  await max.locator('[data-form="join"] button[type=submit]').click();
  await max.getByText("En attente du départ").waitFor();
  assert.equal(await max.locator(".defi-barre").isVisible(), false);
  assert.deepEqual(errors, []);
  console.log("Défi · création, invitation, départ, méthode offerte, rechargement, fin et projection vérifiés.");
} finally {
  await browser?.close();
  server.kill();
}
