// Les lieux réagissent au bilan de leur mission, en 3D seulement.
import assert from "node:assert/strict";
import missions from "../engine/missions/index.js";
import { parcours } from "./navigateur.js";

await parcours("Réactions des lieux · bilan, énoncé replié, rejouer, essai libre, 2D et téléphone vérifiés.", async ({ page, mobile, controle }) => {
  const prete = (p) => p.waitForSelector("#scene[data-pret] canvas", { state: "attached", timeout: 25000 });
  const reaction = (p) => p.locator("#scene").getAttribute("data-reaction");
  // Joue des missions sans l’interface, puis rouvre la partie.
  const jouer = async (p, liste) => {
    await p.click("#solo");
    await p.click("#personal");
    await p.waitForSelector("#secret:not([hidden])");
    const code = await p.innerText("#secret output");
    const appel = async (q) => (await p.request.post(new URL("api", p.url()).href, { data: q })).json();
    let v = await appel({ action: "resumePlayer", secret: code });
    const cle = { code: v.code, token: v.token };
    for (const m of liste)
      for (const e of m.etapes) {
        const { options } = v.missions.find((x) => x.id === m.id).courante;
        v = await appel({ ...cle, action: "answer", i: e.id, essai: 1, x: e.gain ? 0 : e.attendu ?? options.indexOf(e.propositions[0].texte) });
      }
    await p.goto(p.url());
    await p.reload();
    await p.getByText("Reprendre avec un code").click();
    await p.fill("#reprise input", code);
    await p.click("#reprise button");
    await prete(p);
  };
  const a = await page({ width: 1280, height: 860 });
  await jouer(a, missions.slice(1, 3));
  assert.equal(await reaction(a), null);
  await a.click("[data-mission=barrage]");
  await a.click("#reperes [data-aller=bilan]");
  assert.equal(await reaction(a), "barrage");
  assert(await a.locator("#terrain").isVisible());
  assert.equal(await a.locator("#enonce").getAttribute("open"), null);
  await a.waitForTimeout(8500);
  await controle(a, "reaction-nuit");
  const image = () => a.evaluate(() => document.querySelector("#scene").capture().toDataURL().length);
  const fin = await image();
  await a.click("#rejouer");
  await a.waitForTimeout(700);
  assert.notEqual(await image(), fin, "« Rejouer » repart du début");
  // L’essai libre reprend la place, puis la rend.
  await a.click("#reperes [data-volet=essais]");
  assert.equal(await reaction(a), null);
  await a.getByRole("button", { name: "En envoyer 200" }).click();
  await a.click("#reperes [data-volet=infos]");
  assert.equal(await reaction(a), "barrage");
  // Sur une étape corrigée, le lieu est au repos et l’énoncé est ouvert.
  await a.locator("#reperes [data-aller^=fini-]").first().click();
  assert.equal(await reaction(a), null);
  assert(!(await a.locator("#terrain").isVisible()));
  assert.notEqual(await a.locator("#enonce").getAttribute("open"), null);
  // En 2D, le bilan garde ses figures et l’énoncé simple.
  await a.click("#reperes [data-aller=bilan]");
  await a.click("#relief");
  assert.equal(await a.locator("#terrain").count(), 0);
  await a.click("#relief");
  await prete(a);
  assert.equal(await reaction(a), "barrage");
  await a.click(".retour-salle");
  assert.equal(await reaction(a), null);

  // Animations réduites : l’état final est affiché d’emblée, pour les onze lieux.
  const b = await mobile();
  await b.emulateMedia({ reducedMotion: "reduce" });
  await jouer(b, missions);
  for (const m of missions) {
    await b.click("#reperes [data-aller=dossiers]");
    await b.click(`[data-mission=${m.id}]`);
    await b.click("#reperes [data-aller=bilan]");
    await b.click("#reperes [data-volet=infos]");
    assert.equal(await reaction(b), m.id);
    assert(!(await b.locator("#rejouer").isVisible()));
    await b.waitForTimeout(500);
    await controle(b, "reaction-mobile-" + m.numero);
    await b.click(".retour-salle");
  }
}, { relief: true });
