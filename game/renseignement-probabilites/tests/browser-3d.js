import assert from "node:assert/strict";
import missions from "../engine/missions/index.js";
import { parcours } from "./navigateur.js";

await parcours("Vue 3D · vallée, clic sur un lieu, dossier de près, bascule 2D, convoi, mode allégé et repli sans WebGL vérifiés.", async ({ page, mobile, controle }) => {
  const prete = (p) => p.waitForSelector("#scene[data-pret] canvas", { state: "attached", timeout: 25000 });
  const pause = (p, ms) => p.waitForTimeout(ms);
  const a = await page({ width: 1280, height: 860 });
  await a.click("#solo");
  await prete(a);
  // Une partie neuve s’ouvre sur le départ du convoi ; toucher la scène l’abrège.
  const depart = a.locator("#scene[data-depart]");
  await depart.waitFor({ state: "attached", timeout: 3000 });
  await pause(a, 700);
  await controle(a, "3d-0-depart");
  await a.locator("#scene canvas").click({ position: { x: 200, y: 60 } });
  await depart.waitFor({ state: "detached", timeout: 2000 });
  await a.click("#revoir");
  await depart.waitFor({ state: "attached", timeout: 2000 });
  // Sans geste, la caméra s’élève d’elle-même.
  await depart.waitFor({ state: "detached", timeout: 20000 });
  await pause(a, 4500);
  await controle(a, "3d-1-ensemble");
  const triangles = Number(await a.locator("#scene").getAttribute("data-triangles"));
  assert(triangles > 5000 && triangles < 160000, "triangles : " + triangles);
  // Le survol nomme le lieu ; le clic ouvre son dossier.
  const boite = await a.locator("#scene canvas").boundingBox();
  let trouve;
  for (let y = 0.25; y < 0.95 && !trouve; y += 0.06)
    for (let x = 0.08; x < 0.95 && !trouve; x += 0.05) {
      await a.mouse.move(boite.x + x * boite.width, boite.y + y * boite.height);
      const tip = a.locator(".inspect-tip:not([hidden])");
      if (await tip.count() && (await tip.innerText()).startsWith("2. Le barrage")) trouve = [x, y];
    }
  assert(trouve, "le barrage est introuvable dans la vallée");
  await a.mouse.click(boite.x + trouve[0] * boite.width, boite.y + trouve[1] * boite.height);
  await a.getByRole("heading", { name: "Le barrage" }).waitFor();
  await a.waitForSelector("#scene.proche");
  await pause(a, 2500);
  await controle(a, "3d-2-barrage");
  // Bascule en 2D et retour, dans le dossier puis dans la salle.
  await a.click("#relief");
  await a.waitForSelector("#scene", { state: "hidden" });
  assert.equal(await a.locator("#scene canvas").count(), 0);
  await a.click(".retour-salle");
  await a.waitForSelector(".carte-convoi");
  await a.click("#relief");
  await prete(a);
  assert.equal(await a.locator(".carte-convoi").count(), 0);
  assert.equal(await a.locator("#scene[data-depart]").count(), 0, "le départ ne se rejoue pas tout seul");

  // Chaque lieu de près, puis la vallée quand le convoi est arrivé.
  const b = await mobile();
  await b.emulateMedia({ reducedMotion: "reduce" });
  await b.click("#solo");
  await prete(b);
  await pause(b, 800);
  await b.click("#reperes [data-volet=infos]");
  await pause(b, 500);
  await controle(b, "3d-3-mobile");
  await b.click("#reperes [data-aller=dossiers]");
  for (const m of process.env.CAPTURES ? missions : missions.slice(0, 2)) {
    await b.click(`[data-mission=${m.id}]`);
    await pause(b, 500);
    if (process.env.CAPTURES) await b.locator("#scene").screenshot({ path: `${process.env.CAPTURES}/3d-lieu-${String(m.numero).padStart(2, "0")}.png` });
    await b.click(".retour-salle");
  }
  await b.click("#personal");
  await b.waitForSelector("#secret:not([hidden])");
  const code = await b.innerText("#secret output");
  const appel = async (q) => (await b.request.post(new URL("api", b.url()).href, { data: q })).json();
  let v = await appel({ action: "resumePlayer", secret: code });
  const cle = { code: v.code, token: v.token };
  const jouer = async (liste) => {
    for (const m of liste) for (const e of m.etapes) {
      const c = v.missions.find((x) => x.id === m.id).courante;
      v = await appel({ ...cle, action: "answer", i: e.id, essai: 1, x: e.gain ? (e.attendu ?? 0) : (e.attendu ?? c.options.indexOf(e.propositions[0].texte)) });
    }
  };
  const reprendre = async (nom) => {
    await a.goto(a.url());
    await a.emulateMedia({ reducedMotion: "reduce" });
    await a.reload();
    await a.getByText("Reprendre avec un code").click();
    await a.fill("#reprise input", code);
    await a.click("#reprise button");
    await prete(a);
    await pause(a, 800);
    await controle(a, nom);
  };
  await jouer(missions.slice(0, 5));
  await reprendre("3d-4-milieu");
  await jouer(missions.slice(5));
  await reprendre("3d-5-aube");
  // Le récit de la nuit montre le poste de près ; les dossiers, toute la vallée.
  const detail = async () => Number(await a.locator("#scene").getAttribute("data-triangles"));
  const poste = await detail();
  await a.click("#reperes [data-aller=dossiers]");
  await pause(a, 700);
  assert((await detail()) > poste * 1.15, "la vallée entière compte plus d’objets que le poste");
  await controle(a, "3d-13-vallee-aube");
  await a.click("#reperes [data-aller=nuit]");
  await pause(a, 700);
  assert.equal(await detail(), poste);
  await a.setViewportSize({ width: 375, height: 760 });
  await a.click("#reperes [data-volet=infos]");
  await pause(a, 700);
  await controle(a, "3d-14-aube-mobile");
  // Le bouton rejoue l’arrivée ; il disparaît si le joueur a demandé moins d’animations.
  assert(!(await a.locator("#revoir").isVisible()));
  const r = await page({ width: 1280, height: 860 });
  await r.getByText("Reprendre avec un code").click();
  await r.fill("#reprise input", code);
  await r.click("#reprise button");
  await prete(r);
  // Rouge du ciel, à gauche : il monte avec le jour.
  const ciel = () => r.evaluate(() => {
    const c = document.querySelector("#scene").capture();
    return c.getContext("2d").getImageData(Math.round(c.width * 0.1), Math.round(c.height * 0.27), 1, 1).data[0];
  });
  const leve = async () => {
    let avant = -1, ici = await ciel();
    for (let k = 0; k < 40 && (ici !== avant || ici < 180); k++) {
      await pause(r, 700);
      [avant, ici] = [ici, await ciel()];
    }
    assert.equal(ici, avant, "le jour finit de se lever");
    return ici;
  };
  const jour = await leve();
  await r.click("#revoir");
  await pause(r, 300);
  assert((await ciel()) < jour - 25, "le bouton ramène avant l’aube");
  await controle(r, "3d-15-revoir");
  assert.equal(await leve(), jour);
  await r.click("#reperes [data-aller=dossiers]");
  await pause(r, 600);
  const vallee = Number(await r.locator("#scene").getAttribute("data-triangles"));
  await r.click("#revoir");
  await pause(r, 600);
  assert(Number(await r.locator("#scene").getAttribute("data-triangles")) < vallee, "depuis les dossiers, le bouton ramène au poste");

  // Sans WebGL, le jeu reste entier.
  const c = await page({ width: 1024, height: 800 });
  await c.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...r) { return /webgl/.test(type) ? null : get.call(this, type, ...r); };
    // Three.js signale lui-même l’échec dans la console : c’est attendu ici.
    console.error = () => {};
  });
  await c.reload();
  await c.click("#solo");
  await c.getByText("Le jeu continue en 2D.").waitFor();
  await c.waitForSelector(".carte-convoi");
  // Appareil trop lent, simulé : la scène s’allège seule et le jeu continue.
  const lent = await page({ width: 1366, height: 900 });
  await (await lent.context().newCDPSession(lent)).send("Emulation.setCPUThrottlingRate", { rate: 6 });
  await lent.click("#solo");
  await lent.waitForSelector("#scene[data-leger]", { state: "attached", timeout: 40000 });
  await lent.waitForTimeout(1500);
  assert(Number(await lent.locator("#scene").getAttribute("data-triangles")) > 5000);
  await lent.click("[data-mission=barrage]");
  await lent.waitForSelector("#reperes [data-volet=essais]");
  await controle(lent, "3d-12-allege");
}, { relief: true });
