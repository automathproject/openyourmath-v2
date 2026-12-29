import assert from "node:assert/strict";
import { parcours } from "./navigateur.js";

await parcours("Reprise · code donné à l’entrée, avertissement avant de quitter, retour par le lien et mémorisation après coup vérifiés sur mobile.", async ({ page, mobile, controle }) => {
  const clic = (p, a) => p.click(`dialog.defi [data-defi="${a}"]`);
  const dedans = (p) => p.locator("[data-mission]").first().waitFor();
  const net = async (p, nom) => {
    assert(await p.locator("dialog.defi").evaluate((d) => d.scrollWidth <= d.clientWidth), nom + " · la fenêtre déborde");
    await controle(p, nom);
  };

  // L’organisatrice projette peut-être son écran : son code reste masqué.
  const eva = await page({ width: 1024, height: 800 });
  const accueil = eva.url();
  await eva.click("#creer-defi");
  await eva.selectOption(".defi [name=open]", "1");
  await eva.uncheck(".defi [name=plays]");
  await eva.fill(".defi [name=name]", "Eva");
  await eva.click(".defi > form [type=submit]");
  await eva.getByText("Gardez votre accès").waitFor();
  assert.equal(await eva.locator(".defi-secret").isVisible(), false);
  await net(eva, "reprise-0-organisateur");
  await clic(eva, "showSecret");
  assert.match(await eva.locator(".defi-secret").innerText(), /^[A-Z2-9]{6}(-[A-Z2-9]{4}){3}$/);
  await clic(eva, "noted");
  const lien = await eva.locator("#game .defi-lien").innerText();

  // Sam entre sans mémoriser : le code s’affiche, même après un rechargement.
  let sam = await mobile();
  await sam.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await sam.goto(lien);
  await sam.fill(".defi > form [name=name]", "Sam");
  await net(sam, "reprise-1-invitation");
  await sam.click(".defi > form [type=submit]");
  const code = await sam.locator(".defi-secret").innerText();
  await sam.waitForTimeout(3300);
  assert(await sam.locator(".defi-secret").isVisible(), "Le code survit au sondage");
  await net(sam, "reprise-2-code");
  await clic(sam, "copySecret");
  await sam.getByText("Code copié").waitFor();
  assert.equal(await sam.evaluate(() => navigator.clipboard.readText()), code);
  await sam.reload();
  await sam.getByText("Gardez votre accès").waitFor();
  await clic(sam, "noted");
  await dedans(sam);
  await sam.reload();
  await dedans(sam);
  assert.equal(await sam.locator("dialog.defi").count(), 0, "Un code noté n’est plus rappelé");

  // Quitter prévient, et rester ne change rien.
  await sam.click("#home");
  await sam.getByRole("heading", { name: "Quitter la partie" }).waitFor();
  assert.equal(await sam.locator(".defi-secret").innerText(), code);
  await net(sam, "reprise-3-quitter");
  await clic(sam, "stay");
  await dedans(sam);
  await sam.click("#home");
  await clic(sam, "quit");
  await sam.locator("#creer-defi").waitFor();
  assert.equal(await sam.locator("#parties").count(), 0);

  // Par le lien, son pseudonyme est pris : le jeu propose la reprise.
  await sam.goto(accueil + "game.css");
  await sam.goto(lien);
  await sam.fill(".defi > form [name=name]", "Sam");
  for (const evenement of ["console", "response"]) sam.removeAllListeners(evenement);
  await sam.click(".defi > form [type=submit]");
  await sam.getByText("Si c’est le vôtre, reprenez").waitFor();
  await net(sam, "reprise-4-pseudonyme");
  await sam.fill(".defi-retour [name=secret]", "MAUVAIS");
  await sam.click(".defi-retour [type=submit]");
  await sam.getByText("Code de reprise incorrect").waitFor();
  await sam.fill(".defi-retour [name=secret]", code.toLowerCase());
  await sam.click(".defi-retour [type=submit]");
  await dedans(sam);
  assert.equal(await sam.locator("dialog.defi").count(), 0, "Qui a son code ne le reçoit pas de nouveau");
  assert.equal(await eva.locator("#game tbody tr").count(), 1, "Pas de second joueur");

  // Mémoriser en partant : le lien suffit ensuite.
  await sam.click("#home");
  await clic(sam, "remember");
  await sam.locator("#parties").waitFor();
  await sam.goto(accueil + "game.css");
  await sam.goto(lien);
  await dedans(sam);
  await sam.click("#home");
  await sam.locator("#parties").waitFor();

  // En solo aussi, une partie non mémorisée ne se perd plus en silence.
  await sam.click("#solo");
  await dedans(sam);
  await sam.click("#home");
  await sam.getByText("ouvrez le jeu, puis « Reprendre avec un code »").waitFor();
  const solo = await sam.locator(".defi-secret").innerText();
  await clic(sam, "quit");
  await sam.click("#reprendre summary");
  await sam.fill("#reprise [name=secret]", solo);
  await sam.click("#reprise button");
  await dedans(sam);
});
