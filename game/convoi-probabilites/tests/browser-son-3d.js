// Les bruitages de la vallée, et la barre du bas que l’énoncé ne doit jamais recouvrir.
import assert from "node:assert/strict";
import { parcours } from "./navigateur.js";

await parcours("Son en 3D · moteur, barrière et file entendus ; barre du bas dégagée dans une fenêtre basse.", async ({ page, controle }) => {
  const p = await page({ width: 900, height: 700 });
  p.setDefaultTimeout(20000);
  await p.addInitScript(() => {
    window.bruits = 0;
    // Les souffles et les notes n’ont pas la même fonction de départ.
    for (const source of [AudioScheduledSourceNode, AudioBufferSourceNode]) {
      const depart = source.prototype.start;
      source.prototype.start = function () { window.bruits++; return depart.apply(this, arguments); };
    }
  });
  await p.reload();
  await p.click("#solo");
  await p.click("[data-mission=barrage]");
  await p.waitForSelector("#scene canvas");
  await p.waitForSelector("#infos .parle");
  // Un vrai clic : il échoue si l’énoncé recouvre le bouton.
  await p.click("#son");
  await p.waitForSelector("#son[aria-pressed=true]");
  await controle(p, "son-3d");
  await p.click("#reperes [data-volet=essais]");
  await p.waitForFunction(() => !document.querySelector(".en-cours"));
  for (const [nom, mini] of [["Envoyer un convoi", 40], ["En envoyer 20", 15]]) {
    await p.evaluate(() => (window.bruits = 0));
    await p.getByRole("button", { name: nom, exact: true }).click();
    await p.waitForFunction(() => /sans aucune attente/.test(document.querySelector("#essais [role=status]").textContent));
    await p.waitForTimeout(300);
    const n = await p.evaluate(() => window.bruits);
    if (process.env.MESURE) console.log(nom, n);
    assert(n >= mini, `${nom} : ${n} bruits`);
  }
}, { relief: true });
