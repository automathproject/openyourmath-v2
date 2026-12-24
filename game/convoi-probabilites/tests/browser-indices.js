// L’appel radio en cours de jeu : piste, méthode, brouillon conservé, dessins à manipuler.
import assert from "node:assert/strict";
import missions from "../engine/missions/index.js";
import { indices } from "../engine/indices.js";
import { parcours } from "./navigateur.js";

await parcours("Appel radio · piste, méthode, coût annoncé, brouillon, trois dessins, ordinateur et téléphone vérifiés.", async ({ page, controle }) => {
  await Promise.all([["ordi", { width: 1182, height: 800 }, false], ["tel", { width: 390, height: 750 }, true]].map(async ([nom, taille, mobile]) => {
    const p = await page(taille, mobile), radio = p.locator("#radio");
    await p.click("#solo");
    await p.waitForSelector("#salle");
    await p.click("#personal");
    await p.waitForSelector("#secret:not([hidden])");
    const secret = await p.innerText("#secret output");
    await p.click("#personal");
    const api = async (q) => (await p.request.post(new URL("api", p.url()).href, { data: q })).json();
    let v = await api({ action: "resumePlayer", secret });
    const cle = { code: v.code, token: v.token };
    // Avance par le serveur jusqu’à l’étape voulue, puis rouvre le dossier.
    const jusqua = async (id, etape) => {
      for (const e of missions.find((m) => m.id === id).etapes) {
        const c = (await api({ ...cle, action: "state" })).missions.find((m) => m.id === id).courante;
        if (e.id === etape) break;
        if (c.id !== e.id) continue;
        await api({ ...cle, action: "answer", i: e.id, essai: c.essai, x: e.attendu ?? c.options.indexOf(e.propositions[0].texte) });
      }
      await p.reload();
      await p.click("details:has(#reprise) summary");
      await p.fill("#reprise input", secret);
      await p.click("#reprise button");
      await p.click(`[data-mission=${id}]`);
      const passer = p.locator("#infos .primary:visible");
      if (await passer.count()) await passer.click();
      const n = p.locator("#reperes .ici");
      if (mobile) await n.click();
    };
    await p.click("[data-mission=barrage]");
    if (mobile) await p.click("#infos .primary");
    assert.equal(await radio.isVisible(), false);
    await p.fill("[name=x]", "0,2");
    await p.click("[data-radio]");
    await radio.getByText("Appel radio").waitFor();
    assert.equal(await radio.locator(".parle").count(), 1);
    await radio.getByText(/fait perdre le bonus/).waitFor();
    await controle(p, `radio-${nom}-piste`);
    await radio.getByRole("button", { name: "Appeler l’adjudante" }).click();
    await radio.locator("[data-qui='L’adjudante']").waitFor();
    assert.equal(await radio.locator("#methode").count(), 0);
    await p.waitForTimeout(300);
    await controle(p, `radio-${nom}-methode`);
    await radio.getByRole("button", { name: "Revenir à la question" }).click();
    assert.equal(await radio.isVisible(), false);
    assert.equal(await p.inputValue("[name=x]"), "0,2", "le brouillon survit aux appels");
    // Une réponse fausse garde la piste à relire.
    await p.click("#reponse .primary");
    await p.waitForSelector("#retour");
    await p.getByRole("button", { name: "Relire la piste" }).click();
    assert.equal(await radio.locator(".parle").count(), 2);

    const dessin = async (id, etape) => {
      await jusqua(id, etape);
      await p.click("[data-radio]");
      await radio.locator(".indice").waitFor();
      return radio.locator(".indice");
    };
    const a = await dessin("barrage", "formule-esperance");
    // Vingt nuits, douze avec attente ; à l’instant t, on compte celles qui attendent encore.
    await a.locator("input").fill("0");
    assert.match(await a.locator(".dit").innerText(), /12 nuits attendent encore/);
    await a.locator("input").press("ArrowRight");
    assert.equal(await a.locator("output").innerText(), "0,5 minute");
    const x10 = await a.locator("svg").evaluate((s) => { const q = new DOMPoint(185, 100).matrixTransform(s.getScreenCTM()), c = s.getBoundingClientRect(); return { x: q.x - c.left, y: q.y - c.top }; });
    await a.locator("svg").click({ position: x10 });
    assert.equal(await a.locator("output").innerText(), "10 minutes");
    await a.getByRole("button", { name: /Ranger/ }).click();
    await p.waitForTimeout(1200);
    const largeurs = await a.locator(".nuit").evaluateAll((l) => l.map((x) => [x.getBoundingClientRect().y, x.getBoundingClientRect().width]).sort((u, v) => u[0] - v[0]).map((x) => x[1]));
    assert.deepEqual(largeurs, largeurs.toSorted((u, v) => u - v), "les barres sont rangées");
    await controle(p, `radio-${nom}-nuits`);

    const b = await dessin("simulateur", "simulateur-attente");
    await b.locator("input").fill("0.3");
    assert.match(await b.locator(".dit").innerText(), /attente de 0 minute/);
    await b.locator("input").fill("0.8");
    assert.match(await b.locator(".dit").innerText(), /attente de 11 minutes/);
    for (let k = 1; k <= 3; k++) await b.getByRole("button", { name: /Tirer/ }).click();
    assert.equal(await b.locator("circle[r='3']").count(), 60);
    assert.equal(await b.getByRole("button", { name: /Tirer/ }).count(), 0);
    await controle(p, `radio-${nom}-lecture`);

    const c = await dessin("pont", "pont-trajectoire");
    for (let k = 1; k <= 4; k++) {
      await c.getByRole("button", { name: /alayage/ }).click();
      // Une case touchée par balayage, quelle que soit la position du pont.
      assert.equal(await c.locator(".case.touche").count(), k);
    }
    await c.locator("input").fill("0.8");
    assert.equal(await c.locator(".case.touche").count(), 4);
    await controle(p, `radio-${nom}-echo`);
    assert.equal(indices["pont-trajectoire"].length, 2);
    const vu = await p.evaluate(() => { const r = document.querySelector("#radio"); return [r.scrollHeight, r.clientHeight]; });
    if (process.env.MESURE) console.log(nom, vu);
  }));
});
