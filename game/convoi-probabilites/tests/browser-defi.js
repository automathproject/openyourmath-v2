import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import missions from "../engine/missions/index.js";
import { parcours } from "./navigateur.js";

await parcours("Défi · création, lien, équipes, départ, réactions, indication offerte, rechargement, projection, exclusion et fin vérifiés sur ordinateur et mobile.", async ({ page, mobile, controle, jusqua }) => {
  const barrage = missions.find((m) => m.id === "barrage"), [premiere] = barrage.etapes;
  const defi = (p) => p.locator("dialog.defi");
  const clic = (p, a) => p.locator(`dialog.defi [data-defi="${a}"]`).first().click();
  const sansDebord = async (p, nom) => {
    assert(await defi(p).evaluate((d) => d.scrollWidth <= d.clientWidth), nom + " · la fenêtre déborde");
    await controle(p, nom);
  };

  // Zoé crée le défi et y joue.
  const zoe = await page({ width: 1280, height: 860 });
  const adresse = zoe.url();
  await zoe.click("#creer-defi");
  await zoe.fill(".defi [name=title]", "Finale <i>ALEA");
  await zoe.selectOption(".defi [name=teams]", "2");
  await clic(zoe, "none");
  await zoe.check(".defi [name=content][value=barrage]");
  await zoe.fill(".defi [name=link]", "Promo Été");
  await zoe.fill(".defi [name=name]", "Zoé");
  await sansDebord(zoe, "defi-0-creation");
  await zoe.click(".defi > form [type=submit]");
  await zoe.click('.defi [data-defi="noted"]');
  await zoe.getByText("En attente du départ").waitFor();
  assert.match(await zoe.locator(".defi-lien").innerText(), /#rejoindre=promo-ete$/);
  await clic(zoe, "qr");
  await zoe.waitForFunction(() => document.querySelector(".defi canvas:not([hidden])")?.width >= 200);
  await zoe.waitForTimeout(3300);
  assert.equal(await zoe.locator(".defi canvas:not([hidden])").count(), 1, "Le QR code survit au sondage");
  await sansDebord(zoe, "defi-1-attente");

  // Lou arrive par le lien, sur téléphone ; Sam tape le nom du lien.
  const lou = await mobile();
  await lou.goto(adresse + "#rejoindre=promo-ete");
  await lou.getByText("visibles de tous les participants").waitFor();
  await lou.fill("dialog.defi [name=name]", "Lou");
  await lou.selectOption(".defi [name=team]", "Bravo");
  await sansDebord(lou, "defi-2-invitation");
  await lou.click(".defi > form [type=submit]");
  await lou.click('.defi [data-defi="noted"]');
  await lou.getByText("L’organisateur donnera le départ.").waitFor();
  const sam = await page({ width: 1024, height: 800 });
  await sam.fill("#rejoindre [name=code]", "PROMO ete");
  await sam.fill("#rejoindre [name=name]", "Sam");
  await sam.click("#rejoindre button");
  assert.equal(await sam.locator(".defi [name=name]").inputValue(), "Sam");
  await sam.click(".defi > form [type=submit]");
  await sam.click('.defi [data-defi="noted"]');
  await sam.getByText("L’organisateur donnera le départ.").waitFor();
  await lou.click(".defi-aide summary");
  await lou.getByText("la méthode de l’adjudante").waitFor();
  assert.equal(await lou.locator(".defi-aide", { hasText: "exclure" }).count(), 0, "Un joueur n’exclut personne");
  await lou.waitForTimeout(3300);
  assert(await lou.locator(".defi-aide li").first().isVisible(), "L’aide survit au sondage");
  await sansDebord(lou, "defi-3-attente-mobile");

  await zoe.locator(".defi tbody tr").nth(2).waitFor();
  await clic(zoe, "launch");
  for (const p of [zoe, lou, sam]) {
    await p.locator("[data-mission]").waitFor();
    assert.equal(await p.locator("[data-mission]").count(), 1);
    assert.match(await p.locator(".defi-barre").innerText(), /^(30:00|29:\d\d)/);
  }
  await controle(zoe, "defi-4-salle");
  await controle(lou, "defi-5-salle-mobile");

  // Zoé réussit la première étape, puis offre la méthode à Lou, qui y est encore.
  await lou.click("[data-mission=barrage]");
  await zoe.click("[data-mission=barrage]");
  await jusqua(zoe, zoe.locator("#reponse"));
  await controle(zoe, "defi-6-dossier");
  if (premiere.attendu !== undefined) await zoe.fill("#reponse [name=x]", String(premiere.attendu));
  else {
    const attendu = premiere.propositions[0].texte;
    const rang = await zoe.locator(".option").evaluateAll((l, t) => l.findIndex((o) => t.includes(o.querySelector("annotation")?.textContent ?? o.textContent.trim())), attendu);
    await zoe.locator(".option input").nth(rang).check();
  }
  await zoe.click("#reponse .primary");
  await zoe.locator("#reperes .pas.ok").waitFor();

  // Zoé organise en jouant : elle suit l’avancée de chacun, sans les réponses.
  assert.equal(await lou.locator(".defi-suivre").isVisible(), false, "Un joueur ne suit pas les autres");
  await zoe.click(".defi-suivre");
  await zoe.locator(".defi-suivi tbody tr", { hasText: "Zoé" }).locator(".encours", { hasText: "1/7" }).waitFor();
  assert.equal(await zoe.locator(".defi-suivi tbody tr").count(), 3);
  await zoe.getByText("l’export CSV s’ouvrent ici à la fin du défi").waitFor();
  assert.equal(await zoe.locator('dialog [data-defi="report"]').count(), 0);
  await sansDebord(zoe, "defi-22-suivi");
  await clic(zoe, "close");
  await zoe.click(".defi-barre");
  await zoe.locator(".defi tbody button", { hasText: "Lou" }).click();
  await clic(zoe, "offer:0");
  await zoe.getByText("Il vous en reste 2 à offrir").waitFor();
  await sansDebord(zoe, "defi-7-joueur");
  await zoe.locator('.defi [data-defi^="react:courage:"]').click();
  await lou.locator(".defi-avis", { hasText: /Zoé vous|2 nouveaux messages/ }).waitFor();
  await lou.locator(".defi-barre i", { hasText: "1 indication" }).waitFor();
  await controle(lou, "defi-8-dossier-mobile");
  await lou.click(".defi-barre");
  await lou.getByText("Zoé vous offre une indication.").first().waitFor();
  assert.match(await lou.locator(".defi .defi-temps").innerText(), /^29:\d\d$/);
  await sansDebord(lou, "defi-9-cadeau-mobile");
  await lou.locator('.defi [data-defi^="openGift:"]').click();
  await lou.locator(".defi-cadeau").waitFor({ state: "detached" });
  await clic(lou, "close");
  await lou.locator("#radio blockquote, #radio .replique").nth(1).waitFor({ state: "attached" });

  // Un rechargement ne perd pas la partie, même sans mémorisation.
  await lou.reload();
  await lou.locator(".defi-barre").waitFor();
  assert.match(await lou.locator("#reperes .kicker").innerText(), /Lou/i);

  await clic(zoe, "main");
  await zoe.locator('.defi [data-defi^="person:"]', { hasText: "Sam" }).click();
  // Le serveur refuse le prochain sondage de Sam : cette erreur est attendue.
  for (const evenement of ["console", "response"]) sam.removeAllListeners(evenement);
  await clic(zoe, "askExclude");
  await clic(zoe, "exclude");
  await sam.locator("#creer-defi").waitFor();
  await zoe.locator(".defi tbody tr").nth(2).waitFor({ state: "detached" });
  await sansDebord(zoe, "defi-10-classement");
  await clic(zoe, "askFinish");
  await clic(zoe, "finish");
  for (const p of [zoe, lou]) await p.locator(".defi-gagnant", { hasText: "Zoé" }).waitFor();
  assert(await lou.locator(".defi-defile").evaluate((d) => d.scrollWidth <= d.clientWidth + 1), "Classement coupé sur téléphone");
  await sansDebord(lou, "defi-11-fin-mobile");
  await sansDebord(zoe, "defi-12-fin");

  // Le bilan : à la fin, pour l’organisatrice seulement.
  assert.equal(await lou.locator('.defi [data-defi="report"]').count(), 0);
  await clic(zoe, "report");
  await zoe.click(".defi-groupe-0 summary");
  await zoe.getByText("100 % du premier coup, 0 % manquée · 1 réponse").waitFor();
  assert.equal(await zoe.locator(".defi-questions details", { hasText: "Réponse attendue" }).count(), 1, "Pas de solution sans réponse");
  await sansDebord(zoe, "defi-20-bilan");
  await zoe.locator('.defi [data-defi="reportPlayer"]').selectOption({ label: "1. Zoé" });
  await zoe.locator(".defi-reponses .ok").waitFor();
  assert(await zoe.locator(".defi-groupe-0").evaluate((d) => d.open), "Le détail reste ouvert");
  await sansDebord(zoe, "defi-21-bilan-joueur");
  const lire = async (bouton) => {
    const [fichier] = await Promise.all([zoe.waitForEvent("download"), clic(zoe, bouton)]);
    return [fichier.suggestedFilename(), (await readFile(await fichier.path(), "utf8")).split("\r\n")];
  };
  const [nom, reponses] = await lire("csvAnswers");
  assert.match(nom, /^defi-[A-Z2-9]{6}-reponses\.csv$/);
  assert.match(reponses[0], /^\ufeff"Rang";"Joueur";"Équipe";"Points";"Partie";"N°";"Question";"Résultat";"Réponse 1"/);
  assert.equal(reponses.length, 2);
  assert.match(reponses[1], /^"1";"Zoé";/);
  const [, resultats] = await lire("csvResults");
  assert.equal(resultats.length, 3);

  // Un organisateur qui ne joue pas projette le classement, sans fenêtre.
  const prof = await page({ width: 1024, height: 800 });
  await prof.click("#creer-defi");
  await prof.uncheck(".defi [name=plays]");
  await prof.fill(".defi [name=name]", "Prof");
  await prof.click(".defi > form [type=submit]");
  await prof.click('.defi [data-defi="noted"]');
  await prof.locator("#game.defi-page").waitFor();
  await defi(prof).waitFor({ state: "detached" });
  const code = await prof.locator(".defi-code").innerText();
  const max = await page({ width: 1024, height: 800 });
  await max.fill("#rejoindre [name=code]", code.toLowerCase());
  await max.fill("#rejoindre [name=name]", "Max");
  await max.click("#rejoindre button");
  await max.click(".defi > form [type=submit]");
  await max.click('.defi [data-defi="noted"]');
  await prof.locator("#game tbody tr", { hasText: "Max" }).waitFor();
  await prof.locator('#game [data-defi="launch"]').click();
  await prof.locator("#game .defi-temps", { hasText: ":" }).waitFor();
  await prof.click('#game [data-defi="follow"]');
  await prof.locator("dialog .defi-suivi").waitFor();
  await prof.locator('dialog [data-defi="report"]').click();
  await prof.getByText("Bilan provisoire : les solutions").waitFor();
  assert.equal(await prof.locator('dialog [data-defi="csvAnswers"], dialog [data-defi="reportPlayer"]').count(), 0);
  await prof.locator('dialog [data-defi="close"]').click();
  await prof.click("#game .defi-aide summary");
  const aide = await prof.locator("#game .defi-aide").innerText();
  assert.match(aide, /droits d’organisateur/);
  assert.doesNotMatch(aide, /offrir/, "Qui ne joue pas n’offre rien");
  await controle(prof, "defi-13-projection");
  await prof.click("#game .defi-aide summary");

  // À 200 joueurs, le classement montre les premiers, puis le joueur et ses voisins.
  await prof.evaluate(async (code) => {
    for (let k = 2; k < 200; k++)
      await fetch("api", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "join", code, name: "Joueur " + k }) });
  }, code);
  const nina = await mobile();
  await nina.goto(adresse + "#rejoindre=" + code);
  await nina.fill("dialog.defi [name=name]", "Nina");
  await nina.click(".defi > form [type=submit]");
  await nina.click('.defi [data-defi="noted"]');
  await nina.click(".defi-barre");
  assert.equal(await nina.locator(".defi tbody tr:not(.defi-saut)").count(), 18);
  assert.equal(await nina.locator(".defi .defi-saut").count(), 1);
  assert.match(await nina.locator(".defi tbody .moi").innerText(), /Nina/);
  await sansDebord(nina, "defi-14-long-mobile");
  await prof.getByRole("button", { name: "Voir les 200 joueurs" }).waitFor();
  await controle(prof, "defi-15-long");
  await prof.click('#game [data-defi="whole"]');
  assert.equal(await prof.locator("#game tbody tr").count(), 200);
  await prof.waitForTimeout(3300);
  assert.equal(await prof.locator("#game tbody tr").count(), 200, "La liste complète survit au sondage");
  await prof.click('#game [data-defi="whole"]');
  assert.equal(await prof.locator("#game tbody tr").count(), 15);
  await prof.click("#home");
  await prof.click('.defi [data-defi="quit"]');
  await prof.locator("#creer-defi").waitFor();

  // Une semaine, chacun à son heure : pas de départ à donner, le lien d’abord.
  const eva = await page({ width: 1024, height: 800 });
  await eva.click("#creer-defi");
  await eva.selectOption(".defi [name=open]", "1");
  assert.equal(await eva.locator(".defi [name=minutes]").inputValue(), "10080");
  await eva.selectOption(".defi [name=minutes]", "4320");
  await eva.fill(".defi [name=name]", "Eva");
  await sansDebord(eva, "defi-16-differe-creation");
  await eva.click(".defi > form [type=submit]");
  await eva.click('.defi [data-defi="noted"]');
  const lien = await eva.locator("dialog.defi .defi-lien").innerText();
  await eva.getByText(/^Fin le /).waitFor();
  assert.equal(await eva.locator('.defi [data-defi="launch"]').count(), 0);
  await clic(eva, "extend:1440");
  await eva.locator(".defi-temps", { hasText: "4 j 0 h" }).or(eva.locator(".defi-temps", { hasText: "3 j 23 h" })).waitFor();
  await sansDebord(eva, "defi-17-differe");
  const tom = await mobile();
  await tom.goto(lien);
  await tom.getByText("Jouez quand vous voulez, en une ou plusieurs fois.").waitFor();
  await tom.fill("dialog.defi [name=name]", "Tom");
  await tom.check("dialog.defi > form [name=remember]");
  await sansDebord(tom, "defi-18-differe-invitation-mobile");
  await tom.click(".defi > form [type=submit]");
  await tom.locator("[data-mission]").first().waitFor();
  // Tom part. Deux messages l’attendent à son retour par le même lien.
  await tom.goto(adresse + "game.css");
  await eva.locator(".defi tbody button", { hasText: "Tom" }).click();
  for (const k of ["bravo", "courage"]) {
    await eva.locator(`.defi [data-defi^="react:${k}:"]`).click();
    await eva.getByText("Réaction envoyée.").waitFor();
    await eva.waitForTimeout(3200);
  }
  await tom.goto(lien);
  await tom.locator(".defi-avis", { hasText: "2 nouveaux messages" }).waitFor();
  await tom.click(".defi-barre");
  assert.equal(await tom.locator(".defi-fil .moi").count(), 2);
  await tom.click(".defi-aide summary");
  await tom.getByText("finissez en une fois une mission commencée").waitFor();
  await sansDebord(tom, "defi-19-differe-retour-mobile");
  assert.equal(await prof.locator("#game.defi-page").count(), 0);
});
