// Parcours dans Chromium, base en mémoire : npm run test:labo depuis game/.
// CAPTURE=<dossier> enregistre les écrans. LABO_URL=http://127.0.0.1:3292 vise une image déjà lancée ;
// jamais la production, où les parties d’essai resteraient dans la base.
import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { join } from "node:path";
import assert from "node:assert/strict";

const server = process.env.LABO_URL ? undefined : spawn(process.execPath, [join(import.meta.dirname, "../server.js")], {
  env: { ...process.env, PORT: "0", LABO_DB: ":memory:" },
  stdio: ["ignore", "pipe", "inherit"],
});
let browser;
try {
  const url = (process.env.LABO_URL ?? String((await once(server.stdout, "data"))[0]).trim()) + "/laboratoire-lois/";
  for (const chemin of ["engine/etapes.js", "exercices/references.json", "tests/game.test.js"])
    assert.equal((await fetch(url + chemin)).status, 404);
  browser = await chromium.launch();
  const erreurs = [];
  const page = async (viewport) => {
    const p = await browser.newPage({ viewport });
    p.on("pageerror", (e) => {
      erreurs.push(e.message);
      console.error("Erreur dans la page :", e.message);
    });
    p.on("console", (m) => m.type() === "error" && !/400/.test(m.text()) && erreurs.push(m.text()));
    p.setDefaultTimeout(9000);
    await p.goto(url);
    return p;
  };
  const capture = async (p, nom) => {
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "débordement : " + nom);
    assert.equal(await p.locator(".katex-error").count(), 0, "formule illisible : " + nom);
    if (!process.env.CAPTURE) return;
    // Une capture pleine page redimensionne l’écran : si le champ garde le clavier, la page
    // défile au clic suivant, qui tombe à côté du bouton.
    await p.evaluate(() => document.activeElement?.blur());
    await p.screenshot({ path: join(process.env.CAPTURE, nom + ".png"), fullPage: true, style: ".suivi { position: static !important }" });
  };
  // Frappe réelle dans MathLive : « / » ouvre une fraction, « ^ » un exposant ; > sort d’une case.
  const taper = async (p, touches) => {
    await p.locator("math-field").click();
    // MathLive met un instant à prendre le clavier : moins qu’une main à quitter la souris.
    await p.waitForTimeout(250);
    await p.keyboard.press("Control+a");
    await p.keyboard.press("Backspace");
    for (const c of touches) await p.keyboard.press(c === ">" ? "ArrowRight" : c, { delay: 8 });
  };
  const contenu = (p) => p.locator("math-field").evaluate((c) => c.value);
  const essayer = async (p, touches) => {
    await taper(p, touches);
    assert(await p.isDisabled("#valider"), "On ne valide qu’une formule essayée");
    await p.keyboard.press("Enter");
    await p.waitForFunction(() => !document.querySelector("#valider")?.disabled || document.querySelector("#lecture")?.textContent);
  };
  const valider = async (p, x) => {
    await essayer(p, x);
    await p.click("#valider");
  };
  // Depuis l’accueil, une carte ouvre une partie ; depuis un atelier, on repasse par les cartes.
  const ouvrir = async (p, id) => {
    if (await p.locator("#tous").count()) await p.click("#tous");
    await p.click(`.cartes [data-atelier=${id}]`);
    await p.locator("#tous").waitFor();
  };
  const nombre = async (p, selecteur) => parseFloat((await p.locator(selecteur).innerText()).replace(/\s/g, "").replace(",", "."));
  const secret = async (p) => {
    await p.click("#personal");
    await p.waitForSelector("#secret:not([hidden])");
    return p.innerText("output");
  };

  // Élève seul, grand écran : erreur, correction, réussite.
  const a = await page({ width: 1200, height: 800 });
  assert.deepEqual(await a.locator(".carte:has(.priorite)").evaluateAll((l) => l.map((b) => b.dataset.atelier)), ["attente", "moyenne", "integrale"]);
  await capture(a, "accueil");
  await ouvrir(a, "attente");
  await a.waitForSelector("#choix");
  assert.match(await a.innerText("#valeurFenetre"), /De 0,0 à 0,5 min : 13 instants sur 20\. Bande sur l’axe de U : de 0,00 à 0,63/);
  await capture(a, "lecture");
  await a.fill("#depart", "1.5");
  assert.match(await a.innerText("#valeurFenetre"), /De 1,5 à 2,0 min : 1 instant sur 20/);
  await a.locator("#choix label", { hasText: "est croissante" }).click();
  await a.click("#choix button.primary");
  await a.getByText(/est croissante elle aussi/).waitFor();
  await capture(a, "lecture-refus");
  await a.locator("#choix label", { hasText: "tombe entre" }).click();
  await a.click("#choix button.primary");
  await a.locator("[data-id=simulateur] math-field").waitFor();
  assert.equal(await a.innerText("#score"), "4");
  await essayer(a, "0,5");
  await a.getByText(/ne contient pas U/).waitFor();
  await valider(a, "-2ln(1-U)");
  await a.getByText(/trop étalé/).waitFor();
  await capture(a, "simulateur-refus");
  // Le champ, le brouillon et l’essai survivent au rechargement et au changement d’appareil.
  await taper(a, "-ln(1-U)/2");
  const saisi = await contenu(a);
  assert.match(saisi, /^-\\frac\{\\ln.*\}\{?2\}?$/, "Fraction : " + saisi);
  // Le personnage se change en cours d’étape : la formule en cours reste là.
  assert.deepEqual(await (async () => { await a.click(".suivi [data-perso]"); return a.locator("#composer [data-onglet]").allInnerTexts(); })(), ["Visage", "Tenue"]);
  assert(await a.evaluate(() => { const d = document.querySelector("#composer"); return d.scrollHeight <= d.clientHeight + 1 && d.scrollWidth <= d.clientWidth + 1; }), "La boîte déborde");
  await capture(a, "personnage");
  await a.click('#composer [data-cle=coiffure][data-rang="7"]');
  await a.click("#composer [data-onglet=Tenue]");
  await a.click('#composer [data-cle=grade][data-rang="12"]');
  await a.click('#composer [data-cle=indicatif][data-rang="4"]');
  await capture(a, "personnage-tenue");
  await a.click("#composer [data-geste=garder]");
  await a.locator("#composer").waitFor({ state: "hidden" });
  await a.waitForFunction(() => document.querySelector("math-field")?.value);
  assert.equal(await contenu(a), saisi);
  const choisi = await a.evaluate(() => localStorage.getItem("oym.proba.personnage"));
  assert.match(choisi, /^4.7/);
  const cle = await secret(a);
  const b = await page({ width: 375, height: 760 });
  await b.getByText("Reprendre avec un code").click();
  await b.fill("#resumePlayer input", cle);
  await b.click("#resumePlayer button");
  await b.getByText("En cours, étape 2 sur 4").waitFor();
  // Repris sur un autre appareil : le personnage suit la partie.
  assert.match(await b.locator(".fiche-perso").innerText(), /Capitaine Chrono\s+logistique/);
  await capture(b, "cartes-mobile");
  await b.click(".fiche-perso [data-perso]");
  assert(await b.locator("#composer [data-geste=garder]").evaluate((x) => x.getBoundingClientRect().bottom <= innerHeight), "Bouton hors de l’écran");
  await capture(b, "personnage-mobile");
  await b.click("#composer [data-geste=annuler]");
  await ouvrir(b, "attente");
  await b.waitForSelector("math-field");
  assert.equal(await contenu(b), saisi);
  await b.locator("math-field").focus();
  await b.keyboard.press("Enter");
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
  await b.locator("[data-id=aberrantes] math-field").waitFor();
  await b.setViewportSize({ width: 1200, height: 800 });
  await valider(b, "tan(U)");
  await b.getByText(/1,56/).first().waitFor();
  await capture(b, "aberrantes-refus");
  await essayer(b, "tan(pi(U-1/2>))");
  const dehors = await nombre(b, ".mesures tbody tr:nth-child(3) td:nth-child(2)");
  assert(Math.abs(dehors - 3.2) < 0.9, String(dehors));
  assert.equal(await nombre(b, ".mesures tbody tr:nth-child(3) td:nth-child(3)"), 3.2);
  await capture(b, "aberrantes");
  await b.setViewportSize({ width: 375, height: 760 });
  await capture(b, "aberrantes-mobile");
  await b.click("#valider");
  await b.waitForSelector("#bilan");
  assert.equal(await b.innerText("#score"), "30");
  await capture(b, "bilan-mobile");

  // Défi de l’atelier 2 : coût annoncé avant chaque indication, points à part, loi visée absente.
  await b.locator("[data-id=sachant] math-field").waitFor();
  await b.getByText(/pour une indication\s: coûte 2 points/).waitFor();
  await b.click("#indication");
  await b.getByText("8 points en jeu").waitFor();
  await b.getByText(/plus précise\s: coûte 2 points/).waitFor();
  await valider(b, "-ln(1-U)/2");
  await b.getByText(/sans condition/).waitFor();
  assert.equal(await b.locator("[data-id=sachant] path.reference").count(), 0);
  await capture(b, "defi-sachant-mobile");
  await b.setViewportSize({ width: 1200, height: 800 });
  await essayer(b, "-ln(1-(1-e^-2>)U)/2");
  assert(Math.abs(await nombre(b, "[data-id=sachant] .mesures tbody tr:nth-child(2) td:last-child") - 1) < 0.02);
  await capture(b, "defi-sachant");
  await b.click("#valider");
  await b.getByText("6 points · 1 erreur · 1 indication").waitFor();
  assert.equal(await b.innerText("#score"), "30");
  await b.setViewportSize({ width: 375, height: 760 });

  // Atelier 3, au téléphone puis sur grand écran.
  await ouvrir(b, "moyenne");
  await valider(b, "(M-0,5)/0,5");
  await b.getByText(/une seule attente/).waitFor();
  await capture(b, "standardiser-mobile");
  const c = await page({ width: 1200, height: 800 });
  await ouvrir(c, "moyenne");
  await essayer(c, "2racinen>(M-0,5)");
  await c.click("[data-n='1']");
  assert.equal(await c.locator(".mesures tr.vue td").first().innerText(), "1");
  const sigma = parseFloat((await c.locator(".mesures tr.vue td:nth-child(3)").innerText()).replace(",", "."));
  assert(Math.abs(sigma - 1) < 0.08, String(sigma));
  await capture(c, "standardiser");
  await c.click("#valider");
  await c.locator("[data-id=borne] math-field").waitFor();
  await valider(c, "-n");
  await c.getByText(/trop basse ensuite/).waitFor();
  await c.click("[data-n='5']");
  await capture(c, "borne-refus");
  await essayer(c, "-racinen");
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
  await essayer(c, "e^-x");
  await capture(c, "defi-maximum-refus");
  await valider(c, "e^-e^-x");
  await c.getByText(/loi de Gumbel/).waitFor();
  await capture(c, "defi-maximum");
  // Le bouton Retour ramène aux cartes, sans perdre la partie ; Suivant revient à l’atelier.
  await c.goBack();
  await c.getByText("Terminé", { exact: true }).waitFor();
  assert.equal(await c.locator(".cartes .carte").count(), 7);
  await c.waitForFunction(() => [...document.querySelectorAll(".carte img")].every((i) => i.naturalWidth > 0));
  assert.equal(await c.locator(".priorite").count(), 2, "Un atelier prioritaire terminé perd sa marque");
  await capture(c, "cartes");
  await c.goForward();
  await c.waitForSelector("#bilan");
  assert.equal(await c.locator("#suite .carte").getAttribute("data-atelier"), "integrale");
  assert(await c.evaluate(() => Boolean(document.querySelector("#suite").compareDocumentPosition(document.querySelector("[data-id=maximum]")) & 4)), "L’atelier prioritaire passe avant le défi");
  await capture(c, "suite");

  // Atelier 4, sur grand écran puis au téléphone.
  const { suivante: d, code: cleD } = await (async () => {
    await ouvrir(c, "integrale");
    await c.waitForSelector("math-field");
    await capture(c, "estimateur-vide");
    await valider(c, "racine1+(1+2U)^3");
    await c.getByText(/hauteur moyenne/).waitFor();
    await capture(c, "estimateur-refus");
    await essayer(c, "2racine1+(1+2U)^3");
    const m = parseFloat((await c.locator(".mesures tbody td:nth-child(2)").innerText()).replace(",", "."));
    assert(Math.abs(m - 6.23) < 0.12, String(m));
    await capture(c, "estimateur");
    await c.click("#valider");
    await c.locator("[data-id=intervalle] math-field").waitFor();
    await capture(c, "intervalle-vide");
    await valider(c, "S/racinen");
    await c.getByText(/68/).first().waitFor();
    await capture(c, "intervalle-refus");
    return { suivante: await page({ width: 375, height: 760 }), code: await secret(c) };
  })();
  await d.getByText("Reprendre avec un code").click();
  await d.fill("#resumePlayer input", cleD);
  await d.click("#resumePlayer button");
  await ouvrir(d, "integrale");
  await essayer(d, "1,96S/racinen");
  await d.click("[data-n='1000']");
  const part = parseFloat((await d.locator(".mesures tr.vue td").last().innerText()).replace(",", "."));
  assert(Math.abs(part - 95) < 3, String(part));
  assert.equal(await d.locator(".intervalle").count(), 100);
  await capture(d, "intervalle-mobile");
  await d.click("#valider");
  await d.waitForSelector("#choix");
  await capture(d, "rejet-mobile");
  await d.setViewportSize({ width: 1200, height: 800 });
  for (const n of [10, 30, 1000, 100]) {
    await d.click(`[data-n='${n}']`);
    const rapport = parseFloat((await d.locator(".mesures tr.vue td").last().innerText()).replace(",", "."));
    assert(Math.abs(rapport - 2.3) < 0.35, String(rapport));
    if (n !== 100) await capture(d, "rejet-" + n);
  }
  await capture(d, "rejet");
  await d.locator("#choix label", { hasText: "ajoute du hasard" }).click();
  await d.click("#choix button.primary");
  await d.waitForSelector("#bilan");
  assert.equal(await d.innerText("#score"), "26");
  await capture(d, "bilan3");
  await essayer(d, "2racine1+(1+2U)^3");
  await capture(d, "defi-antithetique-essai");
  await essayer(d, "racine1+(1+2U)^3>>+racine1+(3-2U)^3");
  assert(Math.abs(await nombre(d, "[data-id=antithetique] .mesures tbody tr:nth-child(2) td:nth-child(2)") - 0.21) < 0.02);
  await capture(d, "defi-antithetique");
  await d.click("#valider");
  await d.getByText(/méthode des variables antithétiques/).waitFor();

  // Atelier 5 : intégrales sur grand écran, intervalle trompeur aussi au téléphone.
  await ouvrir(d, "tirages");
  await d.waitForSelector("math-field");
  await capture(d, "infini-vide");
  await valider(d, "racine1-ln(1-U)/2");
  await d.locator("#refus").waitFor();
  await essayer(d, "1/2>racine1-1/2>ln(1-U)");
  assert(Math.abs((await nombre(d, ".mesures tbody td:nth-child(2)")) - 0.605) < 0.01);
  await capture(d, "infini");
  await d.click("#valider");
  await d.locator("[data-id=double] math-field").waitFor();
  await capture(d, "double-vide");
  await essayer(d, "2racine1+U+2V");
  assert(Math.abs((await nombre(d, "[data-id=double] .mesures tbody td:nth-child(2)")) - 3.135) < 0.03);
  await capture(d, "double");
  await d.setViewportSize({ width: 375, height: 760 });
  await capture(d, "double-mobile");
  await d.click("#valider");
  await d.waitForSelector("#choix");
  for (const n of [10, 10000]) await d.click(`[data-n='${n}']`);
  assert((await nombre(d, "[data-id=variance] .mesures tr.vue td:nth-child(2)")) < 88);
  assert((await nombre(d, "[data-id=variance] .mesures tr.vue td:nth-child(4)")) > 90);
  await capture(d, "variance-mobile");
  await d.setViewportSize({ width: 1200, height: 800 });
  await capture(d, "variance");
  await d.locator("#choix label", { hasText: "sa variance est infinie" }).click();
  await d.click("#choix button.primary");
  await d.waitForSelector("#bilan");
  assert.equal(await d.innerText("#score"), "28");
  await capture(d, "bilan-tirages");
  await essayer(d, "4racine1+racine1+8U>^3>>/racine1+8U");
  await capture(d, "defi-preferentiel");
  assert(Math.abs((await nombre(d, "[data-id=preferentiel] .mesures tbody tr:nth-child(2) td:nth-child(2)")) - 0.5) < 0.03);
  await d.click("#valider");
  await d.getByText(/échantillonnage préférentiel/).waitFor();

  // Atelier 6 : distance au téléphone, le reste sur grand écran.
  await d.setViewportSize({ width: 375, height: 760 });
  await ouvrir(d, "largage");
  await d.waitForSelector("math-field");
  await capture(d, "distance-vide-mobile");
  await valider(d, "e^-r^2/3200");
  await d.locator("#refus").waitFor();
  await essayer(d, "1-e^-r^2/3200");
  await d.setViewportSize({ width: 1200, height: 800 });
  await d.fill("#r", "60");
  const [vue, calcul] = [...(await d.innerText("#valeurR")).matchAll(/([\d,]+)\s%/g)].map((x) => parseFloat(x[1].replace(",", ".")));
  assert.equal(calcul, 67.5);
  assert(Math.abs(vue - calcul) < 2.4, String(vue));
  await capture(d, "distance");
  await d.click("#valider");
  await d.locator("[data-id=impact] math-field").waitFor();
  await valider(d, "40racine-2lnU");
  await d.getByText(/toujours positive/).waitFor();
  await capture(d, "impact-refus");
  await essayer(d, "40racine-2ln(U)>cos(2piV)");
  const large = parseFloat((await d.locator(".mesures tbody tr:nth-child(2) td:nth-child(2)").innerText()).replace(",", "."));
  assert(Math.abs(large - 40) < 1.6, String(large));
  await capture(d, "impact");
  await d.click("#valider");
  await d.waitForSelector("#choix");
  const derniere = await d.locator(".mesures tbody tr:nth-child(4)").innerText();
  assert.match(derniere, /0,67\d ± 0,003[\s\S]*0,7[01]\d ± 0,003/);
  await capture(d, "couple");
  await d.setViewportSize({ width: 375, height: 760 });
  await capture(d, "couple-mobile");
  await d.locator("#choix label", { hasText: "dépend de la loi du couple" }).click();
  await d.click("#choix button.primary");
  await d.waitForSelector("#bilan");
  await capture(d, "bilan4-mobile");
  await valider(d, "G^2");
  await d.getByText(/choisis d’avance/).waitFor();
  await capture(d, "defi-deux-mobile");
  await d.setViewportSize({ width: 1200, height: 800 });
  await essayer(d, "3G^2>-2G^3");
  await capture(d, "defi-deux");
  await d.click("#valider");
  await d.getByText(/loi binomiale/).waitFor();

  // Atelier 1, ouvert à l’arrivée.
  const e = await page({ width: 1200, height: 800 });
  await ouvrir(e, "premieres");
  await e.locator("[data-id=uniforme] math-field").waitFor();
  await capture(e, "uniforme-vide");
  // Le coût est annoncé, payé une fois, et la formule en cours reste.
  await e.getByText("coûte 1 point, une seule fois pour toute la question").waitFor();
  await taper(e, "15+");
  await e.click("#indication");
  await e.locator(".appel .parle").waitFor();
  await e.locator("math-field").waitFor();
  assert.equal(await contenu(e), "15+");
  await e.click("#indication");
  await e.getByText(/Étirez d’abord/).waitFor();
  assert.equal(await e.locator("#indication").count(), 0);
  await e.getByText("9 points en jeu").waitFor();
  assert.deepEqual(await e.locator(".appel .parle b").allInnerTexts(), ["Le sergent", "L’adjudante"]);
  // Le portrait est dessiné : un pixel du visage est opaque.
  await e.waitForFunction(() => [...document.querySelectorAll(".appel canvas")].every((c) => c.getContext("2d").getImageData(120, 120, 1, 1).data[3] === 255));
  await capture(e, "indications");
  await valider(e, "15+40U");
  await e.getByText(/finissent trop tard/).waitFor();
  await capture(e, "uniforme-refus");
  assert.equal(await e.innerText("#vues"), "2");
  await essayer(e, "15+25U");
  const heure = await nombre(e, ".mesures tbody tr:nth-child(3) td:nth-child(2)");
  assert(Math.abs(heure - 27.5) < 0.4, String(heure));
  await capture(e, "uniforme");
  await e.click("#valider");
  await e.waitForSelector("#choix");
  await capture(e, "bernoulli");
  await e.setViewportSize({ width: 375, height: 760 });
  await capture(e, "bernoulli-mobile");
  await e.locator("#choix label", { hasText: "Les trois" }).click();
  await e.click("#choix button.primary");
  await e.locator("[data-id=proportion] math-field").waitFor();
  await valider(e, "0,4/n");
  await e.getByText(/diminue trop vite/).waitFor();
  await capture(e, "proportion-mobile");
  await e.setViewportSize({ width: 1200, height: 800 });
  await essayer(e, "0,4/racinen");
  for (const n of [10, 50, 1000, 100]) {
    await e.click(`[data-n='${n}']`);
    const [observe, calcule] = [await nombre(e, ".mesures tr.vue td:nth-child(2)"), await nombre(e, ".mesures tr.vue td:nth-child(3)")];
    assert(Math.abs(observe / calcule - 1) < 0.06, `${n} : ${observe} ${calcule}`);
    await capture(e, "proportion-" + n);
  }
  await e.click("#valider");
  await e.setViewportSize({ width: 375, height: 760 });
  await e.waitForSelector("#bilan");
  assert.equal(await e.innerText("#score"), "25");
  assert.match(await e.locator("[data-id=uniforme] pre").innerText(), /^U = rand\(\)\nX = 15 \+ 25\*U$/);
  assert.equal(await e.locator(".bon pre").count(), 3);
  // La barre reste en haut, dit d’où viennent les points et mène à une étape, sans la cacher.
  await e.getByText("7 points · 1 erreur · 2 indications").waitFor();
  await e.evaluate(() => scrollTo(0, 9e9));
  assert.equal(await e.locator(".suivi").evaluate((x) => x.getBoundingClientRect().top), 0);
  await e.click("[data-etape=bernoulli]");
  const [barre, titre] = [await e.locator(".suivi").boundingBox(), await e.locator("[data-id=bernoulli] h2").boundingBox()];
  assert(titre.y >= barre.y + barre.height && titre.y < 260, `${titre.y} sous ${barre.height}`);
  assert(await e.locator("[data-id=bernoulli] h2").evaluate((x) => x === document.activeElement));
  if (process.env.CAPTURE) await e.screenshot({ path: join(process.env.CAPTURE, "suivi-mobile.png") });
  await capture(e, "bilan1-mobile");
  await essayer(e, "15+25U");
  await capture(e, "defi-dernier-mobile");
  await valider(e, "15+25racineU");
  await e.getByText(/Un seul tirage suffit donc/).waitFor();

  // Atelier 7 : programmes lus au téléphone, puis sur grand écran.
  await ouvrir(e, "programme");
  await e.waitForSelector("#choix");
  const fond = await e.locator("pre.python").evaluate((x) => getComputedStyle(x).backgroundColor);
  assert.equal(fond, "rgb(12, 12, 12)");
  assert.equal(await e.locator("pre.python .py-fonction").count(), 5);
  await e.getByText("coûte 0,5 point, une seule fois").waitFor();
  await capture(e, "graine-mobile");
  assert((await e.locator(".suivi").boundingBox()).height < 120, "barre trop haute sur téléphone");
  const repondre = async (texte, suivante) => {
    await e.locator("#choix label", { hasText: texte }).click();
    await e.click("#choix button.primary");
    await e.locator(suivante).first().waitFor();
  };
  await repondre("est un autre tirage", "[data-id=boucle] #choix");
  await e.click("#indication");
  await e.locator(".appel .parle").waitFor();
  await capture(e, "boucle-mobile");
  await repondre("il fallait écrire", "#refus");
  await capture(e, "boucle-refus-mobile");
  await e.setViewportSize({ width: 1200, height: 800 });
  await repondre("partagent le même tirage", "[data-id=tableau] #choix");
  await repondre("La proportion des tirages", "[data-id=logarithme] #choix");
  await capture(e, "logarithme");
  await repondre("-log(1 - rand())", "[data-id=normalisation] #choix");
  await capture(e, "normalisation");
  await repondre("sont ignorés", "[data-id=cumul] #choix");
  await repondre("arange(1, n + 1)", "[data-id=fonction] #choix");
  await capture(e, "fonction");
  await repondre("Y = (b - a)*g(X)", "[data-id=appels] #choix");
  await capture(e, "appels");
  await e.setViewportSize({ width: 375, height: 760 });
  await capture(e, "appels-mobile");
  await repondre("leurs tirages le sont", "#bilan");
  assert.equal(await e.innerText("#score"), "36,5");
  await e.getByText("1,5 point · 1 erreur · 1 indication").waitFor();
  await capture(e, "bilan6-mobile");
  for (const n of [1, 2, 3]) {
    await e.click("#indication");
    await e.waitForFunction((k) => document.querySelectorAll(".appel .parle").length === k, n);
  }
  await e.getByText("4 points en jeu").waitFor();
  await capture(e, "defi-memoire-mobile");
  await e.locator("#choix label", { hasText: "La loi exponentielle" }).filter({ hasNotText: "décalée" }).click();
  await e.click("#choix button.primary");
  await e.getByText(/absence de mémoire/).waitFor();
  await e.click("#tous");
  await e.getByText("Défi : 4 / 10").waitFor();
  await e.waitForFunction(() => [...document.querySelectorAll(".carte img")].every((i) => i.naturalWidth > 0));
  await capture(e, "cartes-defis-mobile");
  await e.setViewportSize({ width: 1200, height: 800 });
  await capture(e, "cartes-defis");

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
    if (!k) await p.fill("#join [name=classe]", "1re brigade");
    await p.click("#join button");
    await p.getByText(/En attente/).waitFor();
    await p.locator(".fiche-perso").waitFor();
  }
  await capture(eleves[0], "attente-classe");
  // La classe, oubliée à l’entrée, s’ajoute ensuite.
  await eleves[1].getByText("Indiquer ma classe").click();
  await eleves[1].fill(".ma-classe input", "1RE Brigade");
  await capture(eleves[1], "attente-classe-mobile");
  await eleves[1].press(".ma-classe input", "Enter");
  await eleves[1].getByText("Classe : 1re brigade").waitFor();
  await prof.locator("small", { hasText: "1re brigade" }).nth(1).waitFor();
  await prof.getByText("Sam").waitFor();
  await prof.click("#manage");
  await prof.click("[data-atelier=attente]");
  await eleves[1].locator(".cartes").waitFor();
  await capture(eleves[1], "cartes-classe-mobile");
  await eleves[1].locator("#classement", { hasText: "premiers points" }).waitFor();
  for (const p of eleves) await ouvrir(p, "attente");
  for (const p of eleves) {
    await p.getByText(/le simulateur doit savoir y faire attendre/).waitFor();
    await p.waitForFunction(() => document.querySelector("img.decor")?.naturalWidth > 0);
  }
  await capture(eleves[0], "attente-ouverture");
  await capture(eleves[1], "attente-ouverture-mobile");
  await eleves[0].click("#indication");
  await eleves[0].locator(".appel .parle").waitFor();
  const choisir = async (p, texte) => {
    await p.locator("#choix label", { hasText: texte }).click();
    await p.click("#choix button.primary");
  };
  await capture(eleves[1], "lecture-mobile");
  await choisir(eleves[0], "sont les plus fréquentes");
  await choisir(eleves[1], "tombe entre");
  await eleves[1].locator("[data-id=simulateur] math-field").waitFor();
  await essayer(eleves[1], "U");
  await taper(eleves[1], "-ln(1-");
  const brouillon = await contenu(eleves[1]);
  await eleves[1].waitForTimeout(3500);
  assert.equal(await contenu(eleves[1]), brouillon);
  // Le classement : chez les élèves, puis projeté. Il suit les points sans redessiner la page.
  await eleves[1].click("#tous");
  // Sans les dessins : certaines coiffes portent un numéro.
  const rangs = (p) => p.evaluate(() => [...document.querySelectorAll("#classement li")].map((li) => [".rang", ".nom", "b"].map((c) => li.querySelector(c).innerText.replace(/\s+/g, " ").trim()).join(" ")));
  // Lou n’a pas de point : lui seul se voit, sans rang.
  const attendre = async (p, motif) => {
    for (let k = 0; !new RegExp(motif).test((await rangs(p)).join(" ")); k++) {
      assert(k < 45, `classement attendu : ${motif}, affiché : ${await rangs(p)}`);
      await p.waitForTimeout(200);
    }
  };
  await attendre(eleves[1], "^1 Sam 1re brigade \\(vous\\) [\\d,]+ points?$");
  await capture(eleves[1], "classement-mobile");
  await eleves[0].click("#tous");
  await attendre(eleves[0], "^1 Sam 1re brigade [\\d,]+ points? – Lou 1re brigade \\(vous\\) 0 point$");
  await capture(eleves[0], "classement");
  await prof.click("#projeter");
  assert.equal((await rangs(prof)).length, 1);
  await eleves[1].evaluate(() => (document.querySelector("h1").id = "temoin"));
  await ouvrir(eleves[0], "premieres");
  await essayer(eleves[0], "15+25*U");
  await eleves[0].click("#valider");
  await eleves[0].locator("[data-id=bernoulli] #choix").waitFor();
  for (const p of [eleves[1], prof]) await attendre(p, "Lou 1re brigade 10 points");
  await capture(prof, "classement-projete");
  assert.equal(await eleves[1].locator("#temoin").count(), 1, "la page n’est pas redessinée");
  await prof.click("#suivi-classe");
  await prof.getByText(/aucune valeur n’est favorisée/).waitFor();
  await prof.getByText(/1 erreur, 1 indication/).waitFor();
  await capture(prof, "enseignant");
  await prof.click("[data-atelier=programme]");
  await capture(prof, "enseignant-programme");
  await prof.click("[data-atelier=moyenne]");
  assert.equal(await prof.getByText("À faire").count(), 2);
  await prof.click("#manage");
  await eleves[0].getByText(/Séance terminée/).waitFor();
  assert.deepEqual(erreurs, []);

  // Clavier à l’écran : les touches de la question suffisent pour écrire -√n/2.
  const contexte = await browser.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true });
  const mobile = await contexte.newPage();
  mobile.setDefaultTimeout(9000);
  await mobile.goto(url);
  await mobile.tap("[data-atelier=moyenne]");
  await mobile.waitForSelector("math-field");
  await mobile.locator("math-field").tap();
  const clavier = mobile.locator(".ML__keyboard");
  await clavier.locator(".MLK__keycap", { hasText: "M" }).first().waitFor();
  await mobile.waitForTimeout(400);
  if (process.env.CAPTURE) await mobile.screenshot({ path: join(process.env.CAPTURE, "clavier.png") });
  for (const touche of ["2", "n"]) await clavier.locator(".MLK__layer.is-visible .MLK__keycap").filter({ hasText: new RegExp(`^${touche}$`) }).first().tap();
  assert.equal(await contenu(mobile), "2n");
  await mobile.tap("#essayer");
  await mobile.getByText(/ne contient pas/).waitFor();
  await contexte.close();

  // Sans MathLive, un champ de texte prend le relais.
  const secours = await browser.newPage({ viewport: { width: 1000, height: 800 } });
  await secours.route("**/mathlive.min.js", (route) => route.abort());
  await secours.goto(url);
  await secours.click("[data-atelier=premieres]");
  await secours.fill("#champ input", "15+25*U");
  await secours.press("#champ input", "Enter");
  await secours.click("#valider");
  await secours.locator("[data-id=bernoulli] #choix").waitFor();
  assert.equal(await secours.innerText("#score"), "10");
  await capture(secours, "secours");
  console.log("Laboratoire des lois · clavier, refus, reprise, téléphone, classe, clavier à l’écran et champ de secours vérifiés.");
} catch (err) {
  // Ce que chaque page affichait au moment de l’échec.
  for (const p of browser?.contexts().flatMap((x) => x.pages()) ?? [])
    console.error("·", await p.evaluate(() => ["#notice", "#lecture", "#refus"].map((s) => document.querySelector(s)?.textContent.trim()).filter(Boolean).join(" | ")).catch(() => "?"));
  throw err;
} finally {
  await browser?.close();
  server?.kill();
}
