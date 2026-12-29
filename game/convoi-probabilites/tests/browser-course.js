import assert from "node:assert/strict";
import missions from "../engine/missions/index.js";
import { parcours } from "./navigateur.js";

await parcours("Course du défi · missions choisies, départ au signal, camions des joueurs et projection vérifiés en 3D, en 2D et sur téléphone.", async ({ page, mobile, controle }) => {
  const creer = async (p, nom, joue, equipes = 0) => {
    await p.click("#creer-defi");
    await p.selectOption(".defi [name=teams]", String(equipes));
    await p.click('.defi [data-defi="none"]');
    for (const id of ["barrage", "cible", "appareil"]) await p.check(`.defi [name=content][value=${id}]`);
    await p.fill(".defi [name=name]", nom);
    if (!joue) await p.uncheck(".defi [name=plays]");
    await p.click(".defi > form [type=submit]");
  await p.click('.defi [data-defi="noted"]');
  };
  const rejoindre = async (p, code, nom) => {
    await p.fill("#rejoindre [name=code]", code);
    await p.fill("#rejoindre [name=name]", nom);
    await p.click("#rejoindre button");
    await p.click(".defi > form [type=submit]");
  await p.click('.defi [data-defi="noted"]');
    await p.getByText("L’organisateur donnera le départ.").waitFor();
    await p.click('.defi [data-defi="close"]');
  };
  // Zoé organise sans jouer ; elle projette la course et le classement.
  const zoe = await page({ width: 1280, height: 800 });
  await creer(zoe, "Zoé", false);
  await zoe.locator("#game.defi-page").waitFor();
  const code = await zoe.locator(".defi-code").innerText();

  const lou = await page({ width: 1280, height: 800 }), sam = await mobile();
  await rejoindre(lou, code, "Lou");
  await rejoindre(sam, code, "Sam <b>");
  // Sam joue en 2D : le signal doit y passer aussi.
  await sam.click("#relief");
  await lou.waitForSelector("#scene[data-pret]", { state: "attached" });
  assert.equal(await lou.locator("#scene[data-depart]").count(), 0, "Le convoi attend le signal");
  await lou.getByText("Les camions partiront au signal").waitFor();
  await zoe.locator(".course li").nth(1).waitFor();
  await zoe.locator('#game [data-defi="launch"]').click();
  await lou.waitForSelector("#scene[data-depart]", { state: "attached" });
  await lou.locator("[data-mission]").nth(2).waitFor();
  assert.equal(await lou.locator("[data-mission]").count(), 3);
  await lou.getByText("Le convoi attend devant l’étape 2, Le barrage.").waitFor();
  await controle(lou, "course-1-depart");

  // Lou répond juste par l’API : son camion avance chez les autres.
  await lou.click("[data-mission=barrage]");
  const cle = await lou.evaluate(() => JSON.parse(sessionStorage.getItem("oym.defi" + location.pathname)));
  const appel = async (q) => (await lou.request.post(new URL("api", lou.url()).href, { data: { code: cle.code, token: cle.token, ...q } })).json();
  let v = await appel({ action: "state" });
  for (const id of ["barrage", "appareil"])
    for (const e of missions.find((m) => m.id === id).etapes) {
      if (e.id === "appareil-choix") break;
      const c = v.missions.find((m) => m.id === id).courante;
      v = await appel({ action: "answer", i: e.id, essai: 1, x: e.attendu ?? c.options.indexOf(e.propositions[0].texte) });
    }
  const part = (p, nom) => p.locator(".course li", { hasText: nom }).evaluate((li) => +li.style.getPropertyValue("--part"));
  await zoe.waitForFunction(() => [...document.querySelectorAll(".course li")].some((li) => +li.style.getPropertyValue("--part") > 0.3));
  assert(Math.abs((await part(zoe, "Lou")) - v.me.score / v.maximum) < 1e-3);
  assert.equal(await part(zoe, "Sam"), 0);
  await zoe.waitForTimeout(1300);
  await controle(zoe, "course-2-projection");
  await sam.click("#reperes [data-volet=infos]");
  await sam.locator(".course li.moi").waitFor();
  assert.equal(await sam.locator("#notice").innerText(), "");
  await controle(sam, "course-3-mobile");

  // À la mission 9, le jeu dit que l’appareil est le même pour tous.
  await lou.reload();
  await lou.click("[data-mission=appareil]");
  await lou.locator('#reperes [data-aller=etape]').last().click();
  await lou.getByText("tous les joueurs reçoivent le même appareil").waitFor();
  await controle(lou, "course-4-appareil");
  await lou.click("#reperes button >> nth=0");
  await lou.locator(".course li.moi").waitFor();
  await controle(lou, "course-5-salle-3d");
  await lou.click("#relief");
  await lou.locator(".carte-convoi").waitFor();
  assert.equal(await lou.locator(".carte-convoi .etape").count(), 3);
  await controle(lou, "course-6-salle-2d");

  // Les trois missions finies, le convoi arrive sans attendre les huit autres.
  for (const id of ["cible", "appareil"])
    for (const e of missions.find((m) => m.id === id).etapes) {
      const c = v.missions.find((m) => m.id === id).courante;
      if (c?.id === e.id) v = await appel({ action: "answer", i: e.id, essai: 1, x: e.gain ? 0 : e.attendu ?? c.options.indexOf(e.propositions[0].texte) });
    }
  await lou.getByText("Le convoi est arrivé").waitFor();
  await lou.getByText("Le convoi est au poste isolé.").waitFor();
  await controle(lou, "course-7-arrivee-2d");
  await lou.click("#relief");
  await lou.waitForSelector("#scene[data-pret]", { state: "attached" });
  await lou.waitForTimeout(5000);
  await controle(lou, "course-8-arrivee-3d");

  await zoe.click('#game [data-defi="askFinish"]');
  await zoe.click('#game [data-defi="finish"]');
  await zoe.click("#home");
  await zoe.click('.defi [data-defi="quit"]');
  await zoe.locator("#creer-defi").waitFor();
  assert.equal(await zoe.locator(".course").count(), 0);
}, { relief: true });
