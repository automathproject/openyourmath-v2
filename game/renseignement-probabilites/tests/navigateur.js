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
export async function parcours(message, jouer) {
try {
  const url = String((await once(server.stdout, "data"))[0]).trim() + "/renseignement-probabilites/";
  for (const path of ["engine/game.js", "engine/missions/barrage.js", "engine/missions/balises.js", "exercices/references.json", "conception/missions.md", "kit/engine/index.js"])
    assert.equal((await fetch(url + path)).status, 404, path);
  browser = await chromium.launch();
  const erreurs = [];
  async function page(viewport, mobile = false) {
    const p = await browser.newPage({ viewport, isMobile: mobile, hasTouch: mobile });
    p.on("pageerror", (e) => erreurs.push(e.message));
    p.on("console", (m) => m.type() === "error" && erreurs.push(m.text()));
    p.on("response", (r) => r.status() >= 400 && erreurs.push(r.status() + " " + r.url()));
    p.setDefaultTimeout(9000);
    await p.goto(url);
    return p;
  }
  const mobile = () => page({ width: 375, height: 760 }, true);
  const controle = async (p, nom) => {
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), nom + " déborde");
    assert.equal(await p.locator(".katex-error").count(), 0, nom);
    // Une règle CSS du jeu ne doit jamais rogner l’intérieur d’une formule.
    assert(await p.evaluate(() => [...document.querySelectorAll(".katex-html *")].every((x) => getComputedStyle(x).overflowX === "visible" || x.closest(".pstrut, .hide-tail"))), nom + " · formule rognée");
    // Une option trop large défile seule : la formule ne doit pas être coupée sans le dire.
    if (captures) await p.screenshot({ path: join(captures, nom + ".png"), fullPage: true });
    assert(await p.evaluate(() => [...document.querySelectorAll(".option > span")].every((x) => x.scrollWidth <= x.clientWidth + 1)), nom + " · proposition coupée");
  };
  const option = (p, tex) => p.locator(".option", { has: p.locator("annotation", { hasText: tex }) }).first();
  const valider = (p) => p.click("#reponse .primary");
  const etape = (p, n, total = 5) => p.getByText(`Étape ${n} sur ${total}`, { exact: true }).waitFor();

  await jouer({ page, mobile, controle, option, valider, etape });
  assert.deepEqual(erreurs, []);
  console.log(message);
} finally {
  await browser?.close();
  server.kill();
}
}
