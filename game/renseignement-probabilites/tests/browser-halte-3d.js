// La halte du convoi en 3D : le glisser sur la route remplit la réponse, puis 200 éclairs
// tombent autour de la place choisie.
import assert from "node:assert/strict";
import mission from "../engine/missions/faisceau.js";
import { parcours } from "./navigateur.js";

await parcours("Halte en 3D · convoi déplacé sur la route, réponse remplie, éclairs de la correction, retour au bilan.", async ({ page, controle, jusqua }) => {
  const p = await page({ width: 1182, height: 890 });
  p.setDefaultTimeout(20000);
  await p.click("#solo");
  await p.click("#personal");
  await p.waitForSelector("#secret:not([hidden])");
  const code = await p.innerText("#secret output");
  const appel = async (q) => (await p.request.post(new URL("api", p.url()).href, { data: q })).json();
  let v = await appel({ action: "resumePlayer", secret: code });
  const cle = { code: v.code, token: v.token };
  for (const e of mission.etapes.slice(0, -1)) {
    const c = v.missions.find((x) => x.id === "faisceau").courante;
    v = await appel({ ...cle, action: "answer", i: e.id, essai: 1, x: e.attendu ?? c.options.indexOf(e.propositions[0].texte) });
  }
  await p.reload();
  await p.getByText("Reprendre avec un code").click();
  await p.fill("#reprise input", code);
  await p.click("#reprise button");
  await p.click("[data-mission=faisceau]");
  await p.waitForSelector("#scene[data-pret] canvas");
  await p.waitForTimeout(3000);
  await controle(p, "halte-3d-0");
  const z = await p.locator("#scene canvas").boundingBox();
  const lire = async () => Number((await p.inputValue("[name=x]")).replace(",", "."));
  const y = z.y + z.height * 0.55;
  await p.mouse.move(z.x + z.width * 0.3, y);
  await p.mouse.down();
  const debut = await lire();
  await p.mouse.move(z.x + z.width * 0.7, y, { steps: 6 });
  await p.mouse.up();
  const fin = await lire();
  assert(fin > debut + 1 && fin <= 8, `de ${debut} à ${fin}`);
  assert.equal(fin * 2, Math.round(fin * 2));
  assert.match(await p.innerText(".halte .cout"), /perdus en route/);
  await p.waitForTimeout(800);
  await controle(p, "halte-3d-1");
  // Le clavier déplace aussi le convoi.
  await p.fill("[name=x]", "2,5");
  await p.waitForTimeout(800);
  await controle(p, "halte-3d-2");
  await p.click("#reponse .primary");
  await p.getByText(/C’est un bon compromis/).waitFor();
  await p.waitForTimeout(7000);
  await controle(p, "halte-3d-3");
  await jusqua(p, p.getByText("Mission accomplie · 70 / 70 points"));
  await p.waitForSelector("#scene[data-reaction=faisceau]");
  await p.waitForTimeout(6000);
  await controle(p, "halte-3d-4");
}, { relief: true });
