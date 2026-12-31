// Parcours dans Chromium, base en mémoire : npm run test:labo depuis game/.
// CAPTURE=<dossier> enregistre les écrans.
import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { join } from "node:path";
import assert from "node:assert/strict";

const server = spawn(process.execPath, [join(import.meta.dirname, "../server.js")], {
  env: { ...process.env, PORT: "0", LABO_DB: ":memory:" },
  stdio: ["ignore", "pipe", "inherit"],
});
let browser;
try {
  const url = String((await once(server.stdout, "data"))[0]).trim() + "/laboratoire-lois/";
  for (const chemin of ["engine/etapes.js", "exercices/references.json", "tests/game.test.js"])
    assert.equal((await fetch(url + chemin)).status, 404);
  browser = await chromium.launch();
  const erreurs = [];
  const page = async (viewport) => {
    const p = await browser.newPage({ viewport });
    p.on("pageerror", (e) => erreurs.push(e.message));
    p.on("console", (m) => m.type() === "error" && !/400/.test(m.text()) && erreurs.push(m.text()));
    p.setDefaultTimeout(9000);
    await p.goto(url);
    return p;
  };
  const capture = async (p, nom) => {
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "débordement : " + nom);
    assert.equal(await p.locator(".katex-error").count(), 0, "formule illisible : " + nom);
    if (process.env.CAPTURE) await p.screenshot({ path: join(process.env.CAPTURE, nom + ".png"), fullPage: true });
  };
  const essayer = async (p, x) => {
    await p.fill("#x", x);
    assert(await p.isDisabled("#valider"), "On ne valide qu’une formule essayée");
    await p.press("#x", "Enter");
  };
  const valider = async (p, x) => {
    await essayer(p, x);
    await p.click("#valider");
  };
  const secret = async (p) => {
    await p.click("#personal");
    await p.waitForSelector("#secret:not([hidden])");
    return p.innerText("output");
  };

  // Élève seul, grand écran : erreur, correction, réussite.
  const a = await page({ width: 1200, height: 800 });
  await capture(a, "accueil");
  await a.click("#solo");
  await a.waitForSelector("#x");
  await capture(a, "repartition-vide");
  await valider(a, "exp(-2t)");
  await a.getByText(/événement contraire/).waitFor();
  assert(await a.isDisabled("#valider"), "Une réponse refusée ne se renvoie pas");
  await capture(a, "repartition-refus");
  await valider(a, "1-exp(-2t)");
  await a.locator("[data-id=simulateur]").waitFor();
  assert.equal(await a.innerText("#score"), "8");
  await essayer(a, "0,5");
  await a.getByText(/ne contient pas U/).waitFor();
  await valider(a, "-2ln(1-U)");
  await a.getByText(/trop étalé/).waitFor();
  await capture(a, "simulateur-refus");
  // Le champ, le brouillon et l’essai survivent au rechargement et au changement d’appareil.
  await a.fill("#x", "-ln(1-U)/2");
  const cle = await secret(a);
  const b = await page({ width: 375, height: 760 });
  await b.getByText("Reprendre avec un code").click();
  await b.fill("#resumePlayer input", cle);
  await b.click("#resumePlayer button");
  await b.waitForSelector("#x");
  assert.equal(await b.inputValue("#x"), "-ln(1-U)/2");
  await b.press("#x", "Enter");
  const moyenne = await b.locator(".mesures tbody tr:first-child td:nth-child(2)").innerText();
  assert(Math.abs(parseFloat(moyenne.replace(",", ".")) - 0.5) < 0.04, moyenne);
  await b.fill("#u", "0.63");
  assert.match(await b.innerText("#valeurU"), /t = 0,50 min, votre formule donne 0,50 min/);
  await capture(b, "simulateur-mobile");
  await b.click("#valider");
  await b.waitForSelector("#choix");
  await capture(b, "preuve-mobile");
  await b.locator("#choix label", { hasText: "est uniforme sur" }).click();
  await b.click("#choix button.primary");
  await b.waitForSelector("#bilan");
  assert.equal(await b.innerText("#score"), "26");
  await capture(b, "bilan-mobile");

  // Atelier 2, au téléphone puis sur grand écran.
  await b.click("[data-atelier=moyenne]");
  await valider(b, "(M-0,5)/0,5");
  await b.getByText(/une seule attente/).waitFor();
  await capture(b, "standardiser-mobile");
  const c = await page({ width: 1200, height: 800 });
  await c.click("#solo");
  await c.click("[data-atelier=moyenne]");
  await essayer(c, "2√n(M-0,5)");
  await c.click("[data-n='1']");
  assert.equal(await c.locator(".mesures tr.vue td").first().innerText(), "1");
  const sigma = parseFloat((await c.locator(".mesures tr.vue td:nth-child(3)").innerText()).replace(",", "."));
  assert(Math.abs(sigma - 1) < 0.08, String(sigma));
  await capture(c, "standardiser");
  await c.click("#valider");
  await c.locator("[data-id=borne] #x").waitFor();
  await valider(c, "-n");
  await c.getByText(/trop basse ensuite/).waitFor();
  await c.click("[data-n='5']");
  await capture(c, "borne-refus");
  await essayer(c, "-√n");
  await c.click("[data-n='1']");
  assert.match(await c.locator(".mesures tr.vue").innerText(), /-1,00[\s\S]*15,87/);
  await capture(c, "borne");
  await c.click("#valider");
  await c.waitForSelector("#choix");
  await c.click("[data-n='1000']");
  await capture(c, "cauchy");
  await c.locator("#choix label", { hasText: "n’a pas d’espérance" }).click();
  await c.click("#choix button.primary");
  await c.waitForSelector("#bilan");
  assert.equal(await c.innerText("#score"), "28");
  await capture(c, "bilan2");

  // Classe : deux élèves, l’enseignant suit et clôture. Un sondage ne gêne pas la saisie.
  const prof = await page({ width: 1200, height: 800 });
  await prof.getByText("Espace enseignant").click();
  await prof.click("#create");
  const code = await prof.innerText("#code");
  const eleves = [await page({ width: 1000, height: 800 }), await page({ width: 375, height: 760 })];
  for (const [k, p] of eleves.entries()) {
    await p.getByText("Rejoindre une séance").click();
    await p.fill("#join [name=code]", code);
    await p.fill("#join [name=name]", ["Lou", "Sam"][k]);
    await p.click("#join button");
    await p.getByText(/En attente/).waitFor();
  }
  await prof.getByText("Sam").waitFor();
  await prof.click("#manage");
  await valider(eleves[0], "2exp(-2t)");
  await valider(eleves[1], "1-exp(-2t)");
  // Attendre l’étape suivante : sinon la saisie part dans le champ qui va disparaître.
  await eleves[1].locator("[data-id=simulateur] #x").waitFor();
  await essayer(eleves[1], "U");
  await eleves[1].fill("#x", "-ln(1-");
  await eleves[1].waitForTimeout(3500);
  assert.equal(await eleves[1].inputValue("#x"), "-ln(1-");
  await prof.getByText(/C’est la densité/).waitFor();
  await capture(prof, "enseignant");
  await prof.click("[data-atelier=moyenne]");
  assert.equal(await prof.getByText("À faire").count(), 2);
  await prof.click("#manage");
  await eleves[0].getByText(/Séance terminée/).waitFor();
  assert.deepEqual(erreurs, []);
  console.log("Laboratoire des lois · clavier, refus, reprise, téléphone, classe et clôture vérifiés.");
} finally {
  await browser?.close();
  server.kill();
}
