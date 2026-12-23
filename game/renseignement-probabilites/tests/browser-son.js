// Le son : coupé au départ, voix chargée à la demande, bouche calée sur elle, coupure nette.
import assert from "node:assert/strict";
import { parcours } from "./navigateur.js";

await parcours("Son · coupé au départ, voix du barrage, effet radio, réplique interrompue, coupure et téléphone vérifiés.", async ({ page, controle }) => {
  await Promise.all([["ordi", { width: 1182, height: 800 }, false], ["tel", { width: 390, height: 750 }, true]].map(async ([nom, taille, mobile]) => {
    const p = await page(taille, mobile), pris = [];
    p.on("request", (r) => /\.mp3$|voix\/index/.test(r.url()) && pris.push(r.url()));
    // Mesure ce qui sort vraiment du jeu : le niveau le plus fort sur un intervalle.
    await p.addInitScript(() => {
      const brancher = AudioNode.prototype.connect;
      AudioNode.prototype.connect = function (vers, ...reste) {
        if (vers instanceof AudioDestinationNode && !(this instanceof AnalyserNode)) {
          const c = this.context;
          if (!c.sonde) { c.sonde = c.createAnalyser(); c.sonde.fftSize = 32768; brancher.call(c.sonde, vers); window.sonde = c.sonde; }
          return brancher.call(this, c.sonde);
        }
        return brancher.call(this, vers, ...reste);
      };
      window.niveau = () => { const d = new Float32Array(32768); window.sonde?.getFloatTimeDomainData(d); return Math.max(0, ...d.map(Math.abs)); };
    });
    await p.reload();
    await p.click("#solo");
    await p.waitForSelector("#salle");
    assert.equal(await p.locator("#son").getAttribute("aria-pressed"), "false");
    await p.click("[data-mission=barrage]");
    await p.waitForSelector("#infos .parle");
    assert.deepEqual(pris, [], "rien ne se charge sans le son");
    // La colonelle a déjà parlé en silence : le son la fait reprendre.
    await p.waitForFunction(() => !document.querySelector(".en-cours"), null, { timeout: 9000 });
    await p.click("#son");
    await p.waitForSelector("#son[aria-pressed=true]");
    await p.waitForSelector("#infos .en-cours");
    await p.waitForTimeout(900);
    const fort = await p.evaluate(() => window.niveau());
    assert(fort > 0.05 && fort <= 1, "niveau de la voix : " + fort);
    assert.equal(pris.filter((u) => u.endsWith(".mp3")).length, 1);
    await controle(p, `son-${nom}`);
    const debut = Date.now();
    await p.waitForFunction(() => !document.querySelector(".en-cours"), null, { timeout: 9000 });
    assert(Date.now() - debut > 1500, "la bouche suit la voix jusqu’au bout");
    if (mobile) await p.click("#infos .primary");
    await p.click("[data-radio]");
    await p.waitForSelector("#radio .en-cours");
    await p.waitForTimeout(700);
    assert(await p.evaluate(() => window.niveau()) > 0.05, "la radio s’entend");
    // Revenir à la question interrompt la réplique ; il ne reste que le vent.
    await p.click("#raccrocher");
    await p.waitForFunction(() => !document.querySelector(".en-cours"));
    await p.waitForTimeout(1100);
    const vent = await p.evaluate(() => window.niveau());
    assert(vent < 0.05, "niveau du vent : " + vent);
    if (process.env.MESURE) console.log(nom, { fort, vent });
    await p.click("#son");
    await p.waitForSelector("#son[aria-pressed=false]");
    await p.fill("[name=x]", "0,4");
    await p.click("#reponse .primary");
    await p.waitForSelector("[data-page=fini-immediat]:not([hidden])");
  }));
});
