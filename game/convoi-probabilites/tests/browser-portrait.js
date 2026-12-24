// La colonelle parle : une fois par réplique, sans jamais cacher son texte.
import assert from "node:assert/strict";
import { parcours } from "./navigateur.js";

await parcours("Portrait · la colonelle parle une fois, se rejoue au toucher, reste immobile si demandé.", async ({ page, mobile, controle }) => {
  const a = await page({ width: 1280, height: 860 });
  await a.click("#solo");
  const parle = a.locator(".parle.en-cours");
  await parle.waitFor();
  const image = () => a.evaluate(() => document.querySelector(".parle canvas").toDataURL());
  const vues = new Set();
  let avant = 0;
  for (let k = 0; k < 12; k++) {
    vues.add(await image());
    const dits = await a.locator(".parle .mot.dit").count();
    assert(dits >= avant);
    avant = dits;
    await a.waitForTimeout(160);
  }
  assert(vues.size > 6, "le visage bouge : " + vues.size);
  assert(avant > 2);
  // Le texte entier est là dès le début, pour l’œil comme pour un lecteur d’écran.
  assert.match(await a.locator(".parle").innerText(), /jamais la vérité, seulement des mesures\..*en les utilisant\./s);
  await controle(a, "portrait-1-salle");
  await parle.waitFor({ state: "detached", timeout: 20000 });
  const repos = await image();
  await a.waitForTimeout(600);
  assert.equal(await image(), repos, "au repos, le portrait ne bouge plus");
  // Dans un dossier, elle dit l’énoncé ; au retour, elle ne se répète pas.
  await a.click("[data-mission=barrage]");
  await parle.waitFor();
  await controle(a, "portrait-2-dossier");
  await a.click(".retour-salle");
  await a.waitForTimeout(700);
  assert.equal(await parle.count(), 0);
  await a.click(".parle canvas");
  await parle.waitFor();
  assert.equal(await a.locator(".option .portrait").count(), 0);

  // Sur téléphone, elle attend que le volet soit ouvert.
  const b = await mobile();
  await b.click("#solo");
  await b.waitForTimeout(800);
  assert.equal(await b.locator(".parle .dit").count(), 0);
  await b.click("#reperes [data-volet=infos]");
  await b.locator(".parle.en-cours").waitFor();
  await b.waitForTimeout(900);
  await controle(b, "portrait-3-mobile");

  // Le sergent et l’adjudante ont chacun leur visage.
  const d = await page({ width: 1280, height: 860 });
  await d.click("#solo");
  await d.locator("[data-mission]").first().waitFor();
  const visages = new Set();
  const voir = async (qui) => {
    await d.locator(`.parle.en-cours[data-qui="${qui}"]`).waitFor({ timeout: 20000 });
    visages.add(await d.evaluate((q) => document.querySelector(`.parle[data-qui="${q}"] canvas`).toDataURL(), qui));
    await d.waitForTimeout(900);
    await controle(d, "portrait-4-" + qui.replace(/.* |.*’/, ""));
  };
  await voir("La colonelle");
  await d.click("[data-mission=menteur]");
  await voir("Le sergent");
  await d.click(".retour-salle");
  await d.click("[data-mission=balises]");
  // L’adjudante intervient à l’étape 2 : deux réponses au plus y mènent.
  for (let k = 0; k < 2 && !(await d.locator('[data-qui="L’adjudante"]').count()); k++) {
    await d.locator("#reponse input:enabled").first().click();
    await d.click("#reponse .primary");
    await d.waitForTimeout(500);
  }
  // Elle attend que la correction soit lue.
  assert.equal(await d.locator('.en-cours[data-qui="L’adjudante"]').count(), 0);
  await d.getByRole("button", { name: "Étape suivante" }).click();
  await voir("L’adjudante");
  assert.equal(visages.size, 3);

  const c = await page({ width: 1280, height: 860 });
  await c.emulateMedia({ reducedMotion: "reduce" });
  await c.reload();
  await c.click("#solo");
  await c.waitForTimeout(1200);
  assert.equal(await c.locator(".parle.en-cours, .parle .mot").count(), 0);
  assert(await c.evaluate(() => document.querySelector(".parle canvas").getContext("2d").getImageData(160, 160, 1, 1).data[3] === 255), "le portrait est dessiné");
});
