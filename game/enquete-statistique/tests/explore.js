import { spots } from "./spots.js";
// À exécuter depuis le dépôt OpenYourMath avec Chromium et Playwright. Le
// serveur de développement de game/ reproduit le routage du domaine : catalogue
// à la racine, enquête sous /enquete-statistique/.
import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { join } from "node:path";
const server = spawn(
  process.execPath,
  [join(import.meta.dirname, "..", "..", "dev.js")],
  {
    env: { ...process.env, GAME_DB: ":memory:", HOST: "127.0.0.1", PORT: "0" },
    stdio: ["ignore", "pipe", "inherit"],
  },
);
let browser;
try {
  const url = String((await once(server.stdout, "data"))[0]).trim();
  browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: 1440, height: 940 },
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  const click = (a) =>
    page
      .locator('[data-act="' + a + '"]')
      .first()
      .click();
  const request = async (payload) => {
    const res = await page.request.post(url + "/enquete-statistique/api", { data: payload });
    assert(res.ok(), await res.text());
    return res.json();
  };
  const { code, token } = await request({ action: "create" });
  await request({ code, token, action: "start" });
  for (const i of [2, 3]) await request({ code, token, action: "toggle", i });
  await page.goto(url);
  // Le catalogue présente plusieurs jeux : la carte de l'enquête.
  const sheet = page
    .locator("article.jeu")
    .filter({ has: page.locator('a[href="/enquete-statistique/"]') });
  const summary = sheet.locator(".prerequis summary");
  const skills = sheet.locator(".competences");
  assert(await summary.isVisible());
  assert(await skills.isHidden());
  await summary.press("Enter");
  assert(await skills.isVisible());
  const domains = [
    "Tests statistiques",
    "Théorie des estimateurs",
    "Intervalles de confiance",
  ];
  assert.deepEqual(await skills.locator("h3").allTextContents(), domains);
  const overview = (await summary.innerText()).toLowerCase();
  for (const domain of domains) assert(overview.includes(domain.toLowerCase()));
  assert.equal(new URL(page.url()).pathname, "/");
  await summary.press("Space");
  assert(await skills.isHidden());
  await sheet.locator(".fiche").click();
  // La sortie de l'en-tête ramène au catalogue de la plateforme.
  await page.locator("header a.exit").click();
  assert.equal(new URL(page.url()).pathname, "/");
  await sheet.locator(".jouer").click();
  await click("join");
  await page.fill("form[data-form=join] [name=code]", code);
  await page.fill("form[data-form=join] [name=name]", "Élève");
  await page.click("form[data-form=join] button[type=submit]");
  await page.emulateMedia({ reducedMotion: "reduce" });
  // Pendant une partie, la sortie vers le catalogue passe par une fenêtre qui
  // rappelle comment reprendre et donne accès au code ; « Rester » l'annule.
  await page.locator(".patrol").waitFor();
  await page.locator("header a.exit").click();
  await page.locator("#modal-title", { hasText: "Quitter la partie" }).waitFor();
  assert(await page.locator('dialog [data-act="savedCode:0"]').isVisible());
  assert.equal(new URL(page.url()).pathname, "/enquete-statistique/");
  await page.getByRole("button", { name: "Rester" }).click();
  assert.equal(await page.locator("dialog[open]").count(), 0);
  // Les relevés attendus dans le panneau des documents après exploration.
  const tablesOf = [0, 2, 1, 1];
  async function explore(i) {
    const stage = page.locator(".stage");
    const vista = stage.locator(".vista canvas");
    await vista.waitFor();
    await page.waitForSelector(".stage .vista[data-triangles]");
    assert.equal(await page.locator("dialog[open]").count(), 0);
    assert.equal(await stage.locator(".witness b").count(), 0);
    assert.equal(
      await stage.locator("[data-count]").innerText(),
      "0/" + spots[i].length,
    );
    if (i) {
      // Les documents sont dans l’onglet Fiche (décision D18) ; l’objectif
      // demande d’abord les relevés (décision D19).
      assert.equal(await page.locator("#documents .tablebox").count(), 0);
      assert.equal(await page.locator("#documents .documents-hint").count(), 1);
      assert(!(await page.locator("#documents").isVisible()));
      assert.match(await page.locator(".screen-bar .goal").innerText(), /Obtenez les relevés · 0\//);
    }
    if (i === 3) {
      // « Tout ouvrir sans explorer », dans le porte-documents (touche P),
      // ouvre les relevés sans passer par le décor ; Échap le referme.
      await page.keyboard.press("p");
      await page.locator(".side-panel h2", { hasText: "Porte-documents" }).waitFor();
      await page.locator('.side-panel [data-act="caseAll:3"]').click();
      await page.locator(".side-panel .paper:not(.sealed) .tablebox").first().waitFor();
      assert.equal(await page.locator("#documents .documents-hint").count(), 0);
      assert.doesNotMatch(await page.locator(".screen-bar .goal").innerText(), /Obtenez/);
      await page.keyboard.press("Escape");
      await page.locator(".side-panel").waitFor({ state: "hidden" });
      await stage.locator(".vista canvas").waitFor();
    }
    // Les positions sont relevées sur une vue de 978 pixels de large.
    const scale = (await vista.boundingBox()).width / 978;
    let n = 0;
    // Le bandeau de dialogue couvre le bas du décor : on ferme la réplique
    // avant de cliquer ailleurs, tour à tour avec Échap et avec le bouton.
    async function hush() {
      if (!(await stage.locator(".discovery.talking").count())) return;
      if (n % 2) await page.keyboard.press("Escape");
      else await stage.locator('[data-act="hush"]').click();
      await stage.locator(".discovery.talking").waitFor({ state: "detached" });
      assert.equal(await stage.locator(".witness b").count(), 0);
    }
    for (const [x, y, name] of spots[i]) {
      await hush();
      await vista.click({ position: { x: x * scale, y: y * scale } });
      const got = await stage.locator(".witness").innerText();
      assert(got.includes(name), name + " => " + got);
      const lead = stage.locator(".witness .lead");
      assert.equal(await lead.count(), i ? 1 : 0);
      if (i) {
        assert(!(await lead.locator("p").isVisible()));
        await lead.locator("summary").click();
        assert(await lead.locator("p").isVisible());
        await lead.locator("summary").click();
      }
      const handover = stage.locator(".witness .handover");
      if (await handover.count())
        assert.match(
          await handover.innerText(),
          i === 3 ? /déjà dans le porte-documents/ : /rangé dans le porte-documents/,
        );
      assert.equal(
        await stage.locator("[data-count]").innerText(),
        ++n + "/" + spots[i].length,
      );
    }
    // Le décor reste en place quand les documents s’ajoutent à la page.
    assert.equal(await stage.locator("canvas").count(), 1);
    if (i) {
      assert.equal(
        await page.locator("#documents .tablebox").count(),
        tablesOf[i],
      );
      assert.equal(await page.locator("#documents .documents-hint").count(), 0);
      // Les relevés remis sont tous là : l’objectif passe à la suite, et la
      // pastille du porte-documents compte ceux qui n’ont pas été consultés.
      assert.doesNotMatch(await page.locator(".screen-bar .goal").innerText(), /Obtenez/);
      if (i < 3)
        assert.equal(
          await page.locator('.screen-bar [data-tool="docs"] .badge').innerText(),
          String(tablesOf[i]),
        );
    }
    console.log(
      "Scène",
      i,
      n,
      "indices,",
      await stage.locator(".vista").getAttribute("data-triangles"),
      "triangles",
    );
    const [x, y, name] = spots[i][0];
    await hush();
    await vista.tap({ position: { x: x * scale, y: y * scale } });
    assert.equal(await stage.locator(".witness b").innerText(), name);
    assert(
      (await stage.locator(".discovery").innerText())
        .toLowerCase()
        .includes("déjà"),
    );
    if (i === 0) {
      await click("audio");
      await page.getByRole("button", {name: "Couper le son"}).waitFor();
      await click("audio");
      await page.getByRole("button", {name: "Activer le son"}).waitFor();
    }
    // Le carnet du dossier (touche C) s’ouvre en panneau latéral : il regroupe
    // le lieu du dossier et le bureau (décision D19).
    // La pastille compte les indices relevés depuis la dernière lecture.
    assert.equal(
      await page.locator('.screen-bar [data-tool="notes"] .badge').innerText(),
      String(n),
    );
    await page.locator('.screen-bar [data-act="notes:' + i + '"]').click();
    // Toute action attend d'abord l'envoi au serveur des indices relevés
    // (sync.flush) : le carnet s'ouvre après cet aller-retour.
    await page.locator(".side-panel h2", { hasText: "Carnet" }).waitFor();
    const here = page.locator('.side-panel [data-place="' + i + '"] .entry');
    assert.equal(await here.count(), n);
    assert.equal(await here.locator(".lead").count(), i ? n : 0);
    assert.equal(await page.locator(".side-panel .entry.new").count(), n);
    await click("closePanel");
    await page.locator(".side-panel").waitFor({ state: "hidden" });
    assert(!(await page.locator('.screen-bar [data-tool="notes"] .badge').isVisible()));
    if (i === 1) {
      // Le bureau de la colonelle est un onglet du décor du dossier.
      await stage.locator('[data-act="place:0"]').click();
      await page.locator(".stage .discovery", { hasText: "Bureau" }).waitFor();
      await page.waitForSelector(".stage .vista[data-triangles] canvas");
      assert.equal(await page.locator(".stage [data-count]").innerText(), "7/7");
      await page.locator('.stage [data-act="place:1"]').click();
      await page.waitForSelector(".stage .vista[data-triangles] canvas");
      assert.equal(await page.locator(".stage [data-count]").innerText(), "8/8");
    }
  }
  // Le bureau est un bâtiment de la cour, le P.C. : on y entre à pied, comme
  // aux postes des dossiers, et on en ressort par « Retour à la cour ».
  async function reach(post, act) {
    await page.waitForSelector(".terrain[data-triangles] canvas");
    // Pas d'interaction avant d'avoir marché. Le constat précède le clic : le
    // P.C. n'est qu'à 3 m du départ, atteint aussitôt sans animation.
    const collect = page.locator('[data-act="' + act + '"]');
    assert.equal(await collect.count(), 0);
    // En 3D, les lieux sont dans le menu de la scène.
    if (!(await page.locator(".places-menu[open]").count()))
      await page.click(".places-menu summary");
    await page.click('[data-post="' + post + '"]');
    assert.equal(await page.locator(".places-menu[open]").count(), 0);
    await page.keyboard.down("z");
    try {
      await collect.waitFor({ timeout: 20000 });
    } finally {
      await page.keyboard.up("z");
    }
    await page.keyboard.press("e");
  }
  await reach(0, "place:0");
  await explore(0);
  await click("patrol");
  for (const i of [1, 2, 3]) {
    await reach(i, "case:" + i);
    await explore(i);
    if (i === 2) {
      // Depuis le décor, la réserve de mesures est dans le porte-documents ;
      // il couvre les outils : on le ferme (Échap) avant d'ouvrir le carnet.
      for (const n of [20, 30, 40]) {
        await click("briefcase:2");
        // La réserve est aussi en tête de la fiche, dans l’onglet masqué.
        if (n > 20) await page.locator('.side-panel [data-act="buy"]').click();
        await page
          .locator(".side-panel .sample")
          .getByText(n + " mesures sur 40")
          .waitFor();
        // Le stand est remonté pour montrer les mesures achetées.
        await page.waitForSelector(".stage .vista[data-triangles] canvas");
        await page.keyboard.press("Escape");
        await page.locator(".side-panel").waitFor({ state: "hidden" });
        await click("notes:2");
        const counter = page
          .locator(".entry")
          .filter({ hasText: "Compteur de mesures" });
        await counter.locator("summary").click();
        assert.match(
          await counter.innerText(),
          new RegExp("vos " + n + " mesures"),
        );
        assert.equal(await page.locator('.side-panel [data-place="2"] .entry').count(), 5);
        await click("closePanel");
      }
    }
    await click("hub");
  }
  // Sur les écrans de jeu, le pied de page s’efface : on sort par l’en-tête,
  // qui passe par la fenêtre « Quitter la partie ».
  await page.locator("header a.exit").click();
  await click("leaveNow");
  await sheet.locator(".fiche").click();
  if (!await page.locator(".guided").count()) await page.click(".switchView");
  await page.click('[data-post="1"]');
  await click("case:1");
  await page.locator(".stage [data-count]").waitFor({ state: "attached" });
  assert.equal(await page.locator("#documents .tablebox").count(), 2);
  await click("notes:1");
  assert.equal(await page.locator('.side-panel [data-place="1"] .entry').count(), 8);
  await click("closePanel");
  await page.addInitScript(() => {
    Object.defineProperty(window, "WebGL2RenderingContext", {
      value: undefined,
    });
  });
  const loaded = [];
  page.on("request", r => loaded.push(r.url()));
  await page.reload();
  await page.waitForSelector(".stage .vista.flat button");
  assert(!loaded.some(url => /three\..*\.js|game\/scenes\//.test(url)));
  await page.locator(".stage .vista.flat button").first().press("Enter");
  assert((await page.locator(".stage .witness").innerText()).includes("Le sergent"));
  assert.equal(await page.locator(".stage [data-count]").innerText(), "8/8");
  await page.setViewportSize({ width: 375, height: 760 });
  await page.locator(".stage .witness .lead summary").press("Enter");
  assert(await page.locator(".stage .witness .lead p").isVisible());
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    ),
  );
  assert.deepEqual(errors, []);
  console.log("Carnet, clavier et mode sans WebGL validés en classe.");
} finally {
  server.kill();
  await browser?.close();
}
