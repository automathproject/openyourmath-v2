import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { join } from "node:path";
import assert from "node:assert/strict";

const server = spawn(process.execPath, [join(import.meta.dirname, "../server.js")], {
  env: { ...process.env, PORT: "0", PROBA_DB: ":memory:" },
  stdio: ["ignore", "pipe", "inherit"],
});
const captures = process.env.CAPTURES;
let browser;

// Démarre un serveur vierge, joue le parcours et exige une console sans erreur.
// La 2D est imposée, sauf au parcours de la 3D : le rendu logiciel y est lent.
export async function parcours(message, jouer, { relief = false } = {}) {
try {
  const url = String((await once(server.stdout, "data"))[0]).trim() + "/renseignement-probabilites/";
  for (const path of ["engine/game.js", "engine/missions/barrage.js", "engine/missions/balises.js", "exercices/references.json", "conception/missions.md", "kit/engine/index.js"])
    assert.equal((await fetch(url + path)).status, 404, path);
  browser = await chromium.launch(relief ? { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] } : {});
  const erreurs = [];
  async function page(viewport, mobile = false) {
    const p = await browser.newPage({ viewport, isMobile: mobile, hasTouch: mobile });
    p.on("pageerror", (e) => erreurs.push(e.message));
    p.on("console", (m) => m.type() === "error" && erreurs.push(m.text()));
    p.on("response", (r) => r.status() >= 400 && erreurs.push(r.status() + " " + r.url()));
    p.setDefaultTimeout(9000);
    if (!relief) await p.addInitScript(() => localStorage.getItem("oym.proba.vue") ?? localStorage.setItem("oym.proba.vue", "2d"));
    await p.goto(url);
    return p;
  }
  const mobile = () => page({ width: 375, height: 760 }, true);
  const controle = async (p, nom) => {
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), nom + " déborde");
    assert(await p.evaluate(() => !document.body.classList.contains("jeu") || document.documentElement.scrollHeight <= innerHeight), nom + " · la fenêtre défile");
    assert.equal(await p.locator(".katex-error").count(), 0, nom);
    // Une règle CSS du jeu ne doit jamais rogner l’intérieur d’une formule.
    assert(await p.evaluate(() => [...document.querySelectorAll(".katex-html *")].every((x) => getComputedStyle(x).overflowX === "visible" || x.closest(".pstrut, .hide-tail"))), nom + " · formule rognée");
    // Une option trop large défile seule : la formule ne doit pas être coupée sans le dire.
    if (captures) await p.screenshot({ path: join(captures, nom + ".png"), fullPage: true });
    assert(await p.evaluate(() => [...document.querySelectorAll(".option > span")].every((x) => x.scrollWidth <= x.clientWidth + 1)), nom + " · proposition coupée");
  };
  const option = (p, tex) => p.locator(".option", { has: p.locator("annotation", { hasText: tex }) }).first();
  const valider = (p) => p.click("#reponse .primary");
  // Le joueur passe lui-même de l’énoncé à la question et d’une correction à la suite.
  const jusqua = async (p, cible) => {
    const suite = p.locator("#ecran [data-aller-a=etape]:visible, #ecran [data-aller-a=bilan]:visible, #debat:visible");
    for (let k = 0; k < 90; k++) {
      if (await cible.first().isVisible()) return;
      if (await suite.count()) {
        const pas = suite.first();
        await ((await pas.getAttribute("id")) === "debat" ? p.locator("#reperes [data-aller=bilan]") : pas).click({ timeout: 900 }).catch(() => {});
      }
      await p.waitForTimeout(100);
    }
    // En cas de blocage, dire ce que le joueur a sous les yeux.
    await cible.first().waitFor().catch(async (e) => {
      const vu = await p.evaluate(() => [...document.querySelectorAll("#ecran [data-page], #infos, #essais, #notice, #boite[open]")].filter((x) => x.checkVisibility()).map((x) => (x.dataset.page ?? x.id) + " : " + x.innerText.slice(0, 160)));
      throw Error(e.message + "\nAffiché : " + JSON.stringify(vu));
    });
  };
  const etape = (p, n, total = 5) => jusqua(p, p.getByText(`Étape ${n} sur ${total}`, { exact: true }));

  await jouer({ page, mobile, controle, option, valider, etape, jusqua });
  assert.deepEqual(erreurs, []);
  console.log(message);
} finally {
  await browser?.close();
  server.kill();
}
}
