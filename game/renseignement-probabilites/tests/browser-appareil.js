import assert from "node:assert/strict";
import { parcours } from "./navigateur.js";

await parcours("L’appareil de remplacement · 64 mesures, pari unique, score négatif et bilan vérifiés sur mobile et ordinateur.", async ({ page, mobile, controle, valider, etape, jusqua }) => {
  const vus = new Set();
  // Une chance sur deux par partie : rejouer jusqu’à voir les deux appareils.
  for (let k = 0; vus.size < 2 && k < 14; k++) {
    const p = k % 2 ? await page({ width: 1280, height: 900 }) : await mobile();
    await p.click("#solo");
    await p.click("[data-mission=appareil]");
    const texte = async (t) => {
      await p.locator(".option", { hasText: t }).click();
      await valider(p);
    };
    await etape(p, 1, 4);
    await p.locator(".option", { has: p.locator("annotation", { hasText: /^\\sigma\^2$/ }) }).click();
    await valider(p);
    await etape(p, 2, 4);
    await p.fill("[name=x]", "(2×2/0,5)^2");
    await valider(p);
    await etape(p, 3, 4);
    await p.getByText("Un seul essai, choix définitif").waitFor();
    if (!k) await controle(p, "appareil-mobile-3");
    await texte("approximation du théorème");
    await etape(p, 4, 4);
    const perdu = (await p.getByText("−26 / 34").count()) === 1;
    if (!perdu) await p.getByText("34 / 34").waitFor({ state: "attached" });
    if (vus.has(perdu)) { await p.close(); continue; }
    vus.add(perdu);
    await texte("sans dire à partir de quand");
    await jusqua(p, p.getByText(`Mission accomplie · ${perdu ? "4" : "64"} / 64 points`));
    await p.evaluate(() => document.querySelectorAll(".finie").forEach((d) => (d.open = true)));
    assert.equal(await p.getByText("Réponse attendue").count(), 0);
    await controle(p, "appareil-" + (perdu ? "perdu" : "gagne"));
    await p.close();
  }
  assert.equal(vus.size, 2);
});
