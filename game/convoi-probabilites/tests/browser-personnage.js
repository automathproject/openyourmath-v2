import assert from "node:assert/strict";
import { parcours } from "./navigateur.js";

await parcours("Personnage · tirage, choix, reprise et partie suivante vérifiés sur ordinateur et téléphone, puis vus par les autres dans un défi.", async ({ page, mobile, controle }) => {
  const tient = async (p, nom) => {
    assert(await p.evaluate(() => { const d = document.querySelector("#composer"); return d.scrollHeight <= d.clientHeight + 1 && d.scrollWidth <= d.clientWidth + 1; }), nom + " · la boîte déborde");
    assert(await p.locator("#composer [data-geste=garder]").evaluate((b) => b.getBoundingClientRect().bottom <= innerHeight), nom + " · bouton hors de l’écran");
  };
  const lou = await page({ width: 1280, height: 720 });
  await lou.click("#solo");
  await lou.getByText("Aspirant", { exact: false }).first().waitFor();
  await controle(lou, "personnage-1-salle");
  await lou.click("#reperes [data-perso]");
  await tient(lou, "ordinateur");
  for (const o of ["Tenue", "Camion", "Visage"]) {
    await lou.click(`#composer [data-onglet=${o}]`);
    assert(await lou.locator("#composer .groupes").evaluate((g) => g.scrollHeight <= g.clientHeight + 1), o + " · les réglages défilent");
  }
  await controle(lou, "personnage-2-visage");
  await lou.click('#composer [data-cle=coiffure][data-rang="7"]');
  assert.equal(await lou.locator('#composer [data-cle=coiffure][data-rang="7"]').getAttribute("aria-pressed"), "true");
  await lou.click("#composer [data-onglet=Tenue]");
  await lou.click('#composer [data-cle=grade][data-rang="12"]');
  await lou.click('#composer [data-cle=indicatif][data-rang="4"]');
  await controle(lou, "personnage-3-tenue");
  await lou.click("#composer [data-onglet=Camion]");
  await lou.click('#composer [data-cle=camion][data-rang="3"]');
  await lou.click("#composer [data-cle=embleme][aria-label=Chouette]");
  await controle(lou, "personnage-4-camion");
  // Annuler ne garde rien.
  await lou.click("#composer [data-geste=annuler]");
  assert.match(await lou.locator(".fiche-perso b").innerText(), /^Aspirant/);
  await lou.click(".fiche-perso [data-perso]");
  await lou.click("#composer [data-onglet=Tenue]");
  await lou.click('#composer [data-cle=grade][data-rang="12"]');
  await lou.click('#composer [data-cle=indicatif][data-rang="4"]');
  await lou.click("#composer [data-geste=hasard]");
  await lou.click('#composer [data-cle=indicatif][data-rang="4"]');
  await lou.click("#composer [data-geste=garder]");
  await lou.locator("#composer").waitFor({ state: "hidden" });
  assert.equal(await lou.locator(".fiche-perso b").innerText(), "Capitaine Chrono");
  const garde = await lou.evaluate(() => localStorage.getItem("oym.proba.personnage"));
  // Dans une mission, la pastille laisse la place au bouton de retour.
  await lou.click("[data-mission=barrage]");
  assert.equal(await lou.locator("#reperes [data-perso]").count(), 0);
  await lou.click("#reperes button >> nth=0");
  await lou.click("#home");
  await lou.click('.defi [data-defi="quit"]');

  // L’organisateur retrouve son personnage dans un défi, avant le départ.
  await lou.click("#creer-defi");
  await lou.fill(".defi [name=name]", "Lou");
  await lou.click(".defi > form [type=submit]");
  await lou.click('.defi [data-defi="noted"]');
  const code = await lou.locator(".defi-code").innerText();
  await lou.click('.defi [data-defi="close"]');
  await lou.locator(".course li.moi").waitFor();
  assert.equal(await lou.locator(".course li.moi .nom").innerText(), "CNE Lou");
  assert.equal(await lou.locator(".course li.moi").getAttribute("data-allure"), garde);

  const sam = await mobile();
  await sam.fill("#rejoindre [name=code]", code);
  await sam.fill("#rejoindre [name=name]", "Sam <b>");
  await sam.click("#rejoindre button");
  await sam.click(".defi > form [type=submit]");
  await sam.click('.defi [data-defi="noted"]');
  await sam.click('.defi [data-defi="close"]');
  await controle(sam, "personnage-5-mobile-salle");
  await sam.click("#reperes [data-perso]");
  await tient(sam, "téléphone");
  await controle(sam, "personnage-6-mobile-visage");
  await sam.click("#composer [data-onglet=Tenue]");
  await tient(sam, "téléphone, tenue");
  await controle(sam, "personnage-7-mobile-tenue");
  await sam.click('#composer [data-cle=grade][data-rang="2"]');
  await sam.click("#composer [data-geste=garder]");
  await sam.locator("#composer").waitFor({ state: "hidden" });
  // Le choix fait en salle d’attente arrive chez l’autre joueur.
  await lou.waitForFunction(() => [...document.querySelectorAll(".course .nom")].some((x) => x.innerText === "CPL Sam <b>"));
  await controle(lou, "personnage-8-course");
  await sam.click("#reperes [data-volet=infos]");
  await controle(sam, "personnage-9-mobile-course");
  assert.equal(await sam.locator("#notice").innerText(), "");
});
