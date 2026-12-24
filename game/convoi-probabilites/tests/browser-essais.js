import missions from "../engine/missions/index.js";
import assert from "node:assert/strict";
import { parcours } from "./navigateur.js";

await parcours("Essayer sur place · clic, glissement, clavier, 2D, résumés réservés aux questions traitées et mobile vérifiés.", async ({ page, mobile, controle }) => {
  const prete = (p) => p.waitForSelector("#scene[data-pret] canvas", { state: "attached", timeout: 25000 });
  const pause = (p, ms) => p.waitForTimeout(ms);
  // Essayer sur place : clic au barrage, glissement au faisceau et à la cible, clavier.
  const d = await page({ width: 1280, height: 1000 });
  await d.addInitScript(() => { const r = Math.random; let k = 0; window.essaiForce = () => addEventListener("click", () => (k = 2), { capture: true, once: true }); Math.random = () => (k > 0 ? (k--, 0.7) : r()); });
  await d.reload();
  await d.click("#solo");
  await prete(d);
  const etatDe = () => d.innerText("#essais [role=status]");
  const toile = () => d.locator("#scene canvas").boundingBox();
  await d.click("[data-mission=barrage]");
  await pause(d, 2200);
  const z = await toile();
  await d.evaluate(() => window.essaiForce());
  await d.mouse.click(z.x + z.width * 0.42, z.y + z.height * 0.55);
  // Hasard imposé : la voie est fermée, 12 minutes d’attente, soit 1,7 seconde à l’écran.
  assert.match(await etatDe(), /arrive au barrage/);
  await pause(d, 1300);
  assert.match(await etatDe(), /arrive au barrage/);
  await controle(d, "3d-5-attente");
  await d.waitForFunction(() => /^1 convoi/.test(document.querySelector("#essais [role=status]").textContent));
  assert.match(await etatDe(), /Le dernier a attendu 12 minutes/);
  await pause(d, 500);
  await controle(d, "3d-5-passage");
  // Envoi groupé : la file défile, et le résultat n’est annoncé qu’à la fin.
  await d.getByRole("button", { name: / 200$/ }).click();
  assert.match(await etatDe(), /^Les 200 convois passent/);
  await pause(d, 2200);
  assert.match(await etatDe(), /^Les 200 convois passent/);
  await controle(d, "3d-6-file");
  await d.waitForFunction(() => /^201 convois/.test(document.querySelector("#essais [role=status]").textContent), null, { timeout: 15000 });
  assert.match(await d.innerText("#essais .guide"), /colonne jaune/);
  assert.doesNotMatch(await etatDe(), /moyenne|95 %/);
  await pause(d, 700);
  await controle(d, "3d-6-essai-barrage");
  // Les colonnes s’empilent une à une ; aucun convoi n’est ajouté.
  await d.getByRole("button", { name: "Cumuler les colonnes" }).click();
  for (const k of [1, 2, 3, 4, 5, 6]) {
    await pause(d, 450);
    await controle(d, "3d-6-cumul-" + k);
  }
  await pause(d, 9000);
  await controle(d, "3d-6-cumul");
  assert.match(await etatDe(), /^201 convois/);
  assert.match(await d.innerText("#essais .legende"), /au plus t minutes/);
  await d.getByRole("button", { name: "Séparer les colonnes" }).click();
  await pause(d, 1500);
  await controle(d, "3d-6-separe");
  await d.click(".retour-salle");
  await d.locator("#essais").waitFor({ state: "hidden" });
  await d.click("[data-mission=faisceau]");
  await d.click("#reperes [data-volet=essais]");
  await d.getByRole("button", { name: / 200$/ }).click();
  await pause(d, 2200);
  const f = await toile();
  await d.mouse.move(f.x + f.width * 0.3, f.y + f.height * 0.75);
  await d.mouse.down();
  await d.mouse.move(f.x + f.width * 0.6, f.y + f.height * 0.75, { steps: 5 });
  await d.mouse.up();
  const angle = Number(await d.locator("#essais input").inputValue());
  assert(angle > 40 && angle < 80, "angle : " + angle);
  assert.doesNotMatch(await etatDe(), /moyenne|neuf/);
  // La scène doit être dessinée, pas mise en veille : plusieurs milliers de triangles.
  assert(Number(await d.locator("#scene").getAttribute("data-triangles")) > 1000);
  await controle(d, "3d-7-essai-faisceau");
  await d.click(".retour-salle");
  await d.click("[data-mission=cible]");
  await d.click("#reperes [data-volet=essais]");
  await pause(d, 2200);
  assert.equal(await d.getByRole("button", { name: "Passer au demi-disque" }).count(), 0);
  assert.match(await d.innerText("#essais .guide"), /toutes les valeurs de Y encore possibles/);
  await d.locator("#essais input").focus();
  for (let k = 0; k < 8; k++) await d.keyboard.press("ArrowRight");
  assert.match(await etatDe(), /X est fixée à 0,4 km/);
  await pause(d, 300);
  await controle(d, "3d-8-essai-carre");
  // Mêmes commandes et même état une fois passé en 2D.
  await d.click("#relief");
  await d.waitForSelector("#essais svg");
  assert.match(await etatDe(), /0,4 km/);
  const b = await mobile();
  await b.emulateMedia({ reducedMotion: "reduce" });
  await b.click("#solo");
  await b.click("#personal");
  await b.waitForSelector("#secret:not([hidden])");
  const code = await b.innerText("#secret output");
  const appel = async (q) => (await b.request.post(new URL("api", b.url()).href, { data: q })).json();
  let v = await appel({ action: "resumePlayer", secret: code });
  const cle = { code: v.code, token: v.token };
  for (const m of missions.filter((x) => ["barrage", "faisceau", "cible"].includes(x.id))) for (const e of m.etapes) {
    const c = v.missions.find((x) => x.id === m.id).courante;
    v = await appel({ ...cle, action: "answer", i: e.id, essai: 1, x: e.attendu ?? c.options.indexOf(e.propositions[0].texte) });
  }
  await b.reload();
  await b.getByText("Reprendre avec un code").click();
  await b.fill("#reprise input", code);
  await b.click("#reprise button");
  await prete(b);
  // Mission terminée : le demi-disque et les résumés chiffrés sont là.
  await b.locator("[data-mission=cible]").click();
  await b.click("#reperes [data-volet=essais]");
  await b.getByRole("button", { name: "Passer au demi-disque" }).click();
  await b.locator("#essais input").fill("0.8");
  assert.match(await b.innerText("#essais [role=status]"), /Y est entre 0 et 0,6 km/);
  await pause(b, 400);
  await controle(b, "3d-9-demi-mobile");
  await b.getByRole("button", { name: "Fixer plutôt Y" }).click();
  await b.locator("#essais input").fill("0.5");
  await pause(b, 400);
  await controle(b, "3d-10-demi-y");
  for (const m of ["barrage", "faisceau", "cible"]) {
    await b.click(".retour-salle");
    if (m === "barrage") await b.click("#relief");
    await b.click(`[data-mission=${m}]`);
    await b.click("#reperes [data-volet=essais]");
    if (m !== "cible") await b.getByRole("button", { name: / 200$/ }).click();
    await controle(b, "3d-11-2d-" + m);
    if (m === "barrage") {
      await b.getByRole("button", { name: "Cumuler les colonnes" }).click();
      await b.waitForSelector("#essais svg .empile", { state: "attached" });
      await controle(b, "3d-11-2d-cumul");
    }
  }
}, { relief: true });
