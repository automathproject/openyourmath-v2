// Mission 9 en 3D : toucher l’appareil prend une mesure, écrite au-dessus de la cible.
import assert from "node:assert/strict";
import { parcours } from "./navigateur.js";

await parcours("Mesures en 3D · essai au clic sur l’appareil, valeur au-dessus de la cible, retour à l’énoncé.", async ({ page, controle }) => {
  const p = await page({ width: 1182, height: 890 });
  p.setDefaultTimeout(20000);
  await p.click("#solo");
  await p.click("[data-mission=appareil]");
  await p.locator("#reponse .option", { has: p.locator("annotation", { hasText: /^\\sigma\^2$/ }) }).click();
  await p.click("#reponse .primary");
  await p.click("[data-page]:not([hidden]) [data-aller-a=etape]");
  await p.fill("[name=x]", "64");
  await p.click("#reponse .primary");
  await p.click("[data-page]:not([hidden]) [data-aller-a=etape]");
  await p.waitForSelector("#scene canvas");
  await p.waitForSelector("#scene[data-pret]");
  await p.waitForTimeout(2500);
  // Vise le milieu de l’appareil : la caméra glisse un peu avec la souris, un bord ne suffit pas.
  const toucher = async (texte) => {
    const b = await p.locator("#scene").boundingBox(), vus = [];
    for (let y = 0.3; y < 0.8; y += 0.1)
      for (let x = 0.2; x < 0.8; x += 0.1) {
        await p.mouse.move(b.x + x * b.width, b.y + y * b.height);
        if ((await p.locator("#scene .inspect-tip:not([hidden])").allTextContents()).some((t) => t.includes(texte))) vus.push([x, y]);
      }
    assert(vus.length, "introuvable dans la scène : " + texte);
    const milieu = (k) => vus.reduce((s, v) => s + v[k], 0) / vus.length;
    const ou = [b.x + milieu(0) * b.width, b.y + milieu(1) * b.height];
    await p.mouse.move(...ou);
    await p.waitForTimeout(600);
    await p.mouse.click(...ou);
  };
  for (const n of [1, 2]) {
    await toucher("Mesurer");
    await p.getByText(`${n} mesure`).waitFor();
    await p.waitForTimeout(1200);
  }
  await controle(p, "mesures-3d");
  await p.click("#reperes [data-volet=infos]");
  await p.waitForSelector("#infos:visible");
  assert.equal(await p.locator("#mesures").isVisible(), false);
}, { relief: true });
