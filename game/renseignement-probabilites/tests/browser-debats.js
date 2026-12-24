import assert from "node:assert/strict";
import missions from "../engine/missions/index.js";
import debats from "../engine/debats.js";
import { parcours } from "./navigateur.js";

await parcours("Désaccords · huit situations, trois avis, commentaire, points et retour en salle vérifiés sur mobile et ordinateur.", async ({ page, mobile, controle, valider }) => {
  const a = await mobile();
  await a.click("#solo");
  await a.waitForSelector("#salle");
  await a.click("#personal");
  await a.waitForSelector("#secret:not([hidden])");
  const code = await a.innerText("#secret output");
  const appel = async (q) => {
    const r = await a.request.post(new URL("api", a.url()).href, { data: q });
    assert(r.ok(), await r.text());
    return r.json();
  };
  let v = await appel({ action: "resumePlayer", secret: code });
  const cle = { code: v.code, token: v.token };
  for (const m of missions)
    for (const e of m.etapes) {
      const c = v.missions.find((x) => x.id === m.id).courante;
      const x = e.gain ? (e.attendu ?? 0) : (e.attendu ?? c.options.indexOf(e.propositions[0].texte));
      v = await appel({ ...cle, action: "answer", i: e.id, essai: 1, x });
    }
  const b = await page({ width: 1280, height: 900 });
  for (const p of [a, b]) {
    await p.reload();
    await p.getByText("Reprendre avec un code").click();
    await p.fill("#reprise input", code);
    await p.click("#reprise button");
    await p.waitForSelector("#salle");
  }
  assert.equal(await a.getByText("Trancher le désaccord").count(), 8);
  await controle(a, "debat-salle");
  const repondre = async (p, nom) => {
    await p.locator("#debat .option", { hasText: nom }).click();
    await valider(p);
  };
  for (const [k, d] of debats.entries()) {
    const p = k % 2 ? b : a;
    if (k === 1) await b.waitForSelector("#salle");
    await p.click("#reperes [data-aller=dossiers]");
    await p.click(`[data-mission=${d.mission}]`);
    await p.locator("#debat h2", { hasText: d.titre }).waitFor();
    assert.equal(await p.locator("#debat .option blockquote").count(), 3);
    const faux = d.propositions[1].texte;
    if (k < 2) {
      await repondre(p, faux);
      await p.locator("#debat #retour").waitFor();
    }
    await controle(p, `debat-${k + 1}-ouvert`);
    await repondre(p, d.solution);
    await p.locator("#debat", { hasText: `${k < 2 ? 5 : 10} / 10 points` }).waitFor();
    await controle(p, `debat-${k + 1}-fini`);
    await p.click(".retour-salle");
    await p.getByText(`Désaccord tranché · ${k < 2 ? 5 : 10} / 10 points`).first().waitFor();
  }
});
