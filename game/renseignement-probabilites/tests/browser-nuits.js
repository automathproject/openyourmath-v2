// Les mille nuits rejouées dans la vallée, en 3D seulement.
import assert from "node:assert/strict";
import missions from "../engine/missions/index.js";
import { parcours } from "./navigateur.js";

await parcours("Mille nuits · déroulé, compte, retour au poste, 2D et téléphone vérifiés.", async ({ page, mobile, controle }) => {
  const prete = (p) => p.waitForSelector("#scene[data-pret] canvas", { state: "attached", timeout: 25000 });
  const etat = (p) => p.locator("#scene").getAttribute("data-nuits");
  let code;
  const reprendre = async (p) => {
    await p.getByText("Reprendre avec un code").click();
    await p.fill("#reprise input", code);
    await p.click("#reprise button");
    await prete(p);
  };
  const a = await page({ width: 1280, height: 860 });
  await a.click("#solo");
  await a.click("#personal");
  await a.waitForSelector("#secret:not([hidden])");
  code = await a.innerText("#secret output");
  const appel = async (q) => (await a.request.post(new URL("api", a.url()).href, { data: q })).json();
  let v = await appel({ action: "resumePlayer", secret: code });
  const cle = { code: v.code, token: v.token };
  for (const m of missions)
    for (const e of m.etapes) {
      const { options } = v.missions.find((x) => x.id === m.id).courante;
      const juste = e.gain ? (e.attendu ?? 0) : e.attendu ?? options.indexOf(e.propositions[0].texte);
      for (const [k, x] of (e.id === "marge" ? [12, juste] : [juste]).entries())
        v = await appel({ ...cle, action: "answer", i: e.id, essai: k + 1, x });
    }
  const { sans, total } = v.epilogue.nuit;
  await a.reload();
  await reprendre(a);
  await a.click("#voir-nuits");
  assert.equal(await etat(a), "en cours");
  assert(await a.locator("#nuits").isVisible());
  assert(!(await a.locator("#route").isVisible()));
  await a.getByText("Nuit 1 : le convoi prend la route.").waitFor();
  await a.waitForTimeout(6500);
  await controle(a, "nuits-1-route");
  await a.click("[data-nuits=bout]");
  await a.waitForSelector("#scene[data-nuits=fin]", { state: "attached" });
  const compte = async (p) => (await p.locator("#nuits-compte").textContent()).replace(/\D+/g, " ").trim().replace(/ (?=000$)/, "");
  assert.equal(await compte(a), `${sans} ${total}`);
  await a.waitForTimeout(3500);
  await controle(a, "nuits-2-bilan");
  // Les décisions se lisent à côté des colonnes ; les dossiers ramènent la vallée ordinaire.
  await a.click("#reperes [data-aller=decisions]");
  assert.equal(await etat(a), "fin");
  await a.click("[data-nuits=encore]");
  assert.equal(await etat(a), "en cours");
  await a.click("[data-nuits=poste]");
  assert.equal(await etat(a), null);
  assert(await a.locator("#route").isVisible());
  await a.click("#reperes [data-aller=nuit]");
  await a.click("#voir-nuits");
  await a.click("#reperes [data-aller=dossiers]");
  assert.equal(await etat(a), null);
  // Sans saut, le défilé va jusqu’au bout de lui-même.
  await a.click("#reperes [data-aller=nuit]");
  await a.click("#voir-nuits");
  await a.waitForSelector("#scene[data-nuits=fin]", { state: "attached", timeout: 90000 });
  assert.equal(await compte(a), `${sans} ${total}`);
  // En 2D, le récit reste seul.
  await a.click("#relief");
  assert.equal(await a.locator("#nuits, #voir-nuits").count(), 0);
  await a.click("#relief");
  await prete(a);
  assert.equal(await etat(a), null);

  const b = await mobile();
  await b.emulateMedia({ reducedMotion: "reduce" });
  await reprendre(b);
  await b.click("#voir-nuits");
  // Animations réduites : le résultat est affiché d’emblée, sur le volet de la scène.
  assert.equal(await etat(b), "fin");
  assert(await b.locator("#scene").isVisible());
  assert(!(await b.locator("[data-nuits=encore]").isVisible()));
  await b.waitForTimeout(600);
  await controle(b, "nuits-3-mobile");
}, { relief: true });
