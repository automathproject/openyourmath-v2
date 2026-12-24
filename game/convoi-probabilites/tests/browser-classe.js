import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import missions from "../engine/missions/index.js";
import { parcours } from "./navigateur.js";

await parcours("Classe · séance, QR code, ouverture en direct, suivi, erreurs, reprise, correction, export et clôture vérifiés sur ordinateur et mobile.", async ({ page, mobile, controle }) => {
  const prof = await page({ width: 1280, height: 900 });
  await prof.getByText("Espace enseignant").click();
  await controle(prof, "classe-0-accueil");
  await prof.click("#creer");
  const code = await prof.locator("#classe").innerText();
  assert.match(code, /^[A-Z2-9]{6}$/);
  await prof.getByText("Notez le code enseignant avant de quitter").waitFor();
  await prof.click("#code-prof");
  await prof.click("#afficher");
  await prof.locator("#boite output", { hasText: /-/ }).waitFor();
  const secret = await prof.locator("#boite output").innerText();
  await prof.keyboard.press("Escape");
  await prof.click("#projeter");
  await prof.waitForFunction(() => document.querySelector("#boite canvas")?.width >= 200);
  await controle(prof, "classe-1-projection");
  await prof.click("#boite .heading button");

  // Un élève sur téléphone, par le lien du QR code.
  const lou = await mobile();
  await lou.goto(lou.url() + "#rejoindre=" + code);
  await lou.reload();
  await lou.waitForFunction((c) => document.querySelector("#rejoindre [name=code]")?.value === c, code);
  await lou.fill("#rejoindre [name=name]", "Lou");
  await lou.click("#rejoindre button");
  await lou.getByText("Aucun dossier n’est encore ouvert").waitFor();
  await controle(lou, "classe-2-attente");
  const sam = await page({ width: 1024, height: 800 });
  await sam.fill("#rejoindre [name=code]", code.toLowerCase());
  await sam.fill("#rejoindre [name=name]", "Sam <b>");
  await sam.click("#rejoindre button");
  await sam.waitForSelector("#salle");

  await prof.locator("#eleves th button").nth(1).waitFor();
  await prof.click("#bonus");
  await prof.locator("#bonus", { hasText: "désactivé" }).waitFor();
  await prof.click("#bonus");
  await prof.locator("#bonus[aria-pressed=true]").waitFor();
  await prof.click("#ouvrir-balises");
  await prof.locator("#ouvrir-balises", { hasText: "Fermer" }).waitFor();
  await lou.waitForSelector("[data-mission=balises]");
  assert.equal(await lou.locator("[data-mission]").count(), 1);
  await lou.getByText(/Pas encore ouverts : 2\. Le barrage/).waitFor();
  await controle(lou, "classe-3-ouverte");

  // Une réponse en cours de choix survit au sondage de la séance.
  await lou.click("[data-mission=balises]");
  await lou.click("#infos .primary");
  const e = missions[0].etapes[0];
  const fausse = async (p) => {
    const formes = await p.locator(".option").evaluateAll((x) => x.map((o) => o.querySelector("annotation")?.textContent ?? o.textContent));
    return formes.findIndex((f) => e.propositions[1].texte.replaceAll("$", "").includes(f.trim()));
  };
  await lou.locator(".option input").nth(await fausse(lou)).check();
  await lou.waitForTimeout(3600);
  assert.equal(await lou.locator(".option input:checked").count(), 1);
  await lou.click("#reponse .primary");
  await lou.waitForSelector("#retour");
  await sam.click("[data-mission=balises]");
  await sam.locator(".option input").nth(await fausse(sam)).check();
  await sam.click("#reponse .primary");
  await sam.waitForSelector("#retour");
  await prof.getByText("0 sur 2 l’a terminée · 2 en cours").waitFor();
  await prof.click("#voir-balises");
  await prof.getByText("Erreurs les plus fréquentes").waitFor();
  await prof.getByText("(2 fois)").waitFor();
  await controle(prof, "classe-4-reponses");
  await prof.keyboard.press("Escape");

  // Fermeture pendant que l’élève travaille.
  await prof.click("#ouvrir-balises");
  await lou.getByText("Votre enseignant a fermé ce dossier.").waitFor();
  await lou.getByText("Dossier fermé").waitFor();
  await controle(lou, "classe-5-fermee");
  await prof.click("#ouvrir-balises");
  await lou.waitForSelector("#reponse");

  // La suite est jouée par le serveur : une mission entière pour Lou.
  await lou.click("#personal");
  await lou.waitForSelector("#secret:not([hidden])");
  const appel = async (q) => {
    const r = await lou.request.post(new URL("api", lou.url()).href, { data: q });
    assert(r.ok(), await r.text());
    return r.json();
  };
  let v = await appel({ action: "resumePlayer", secret: await lou.innerText("#secret output") });
  const cle = { code: v.code, token: v.token };
  await prof.click("#ouvrir-barrage");
  await prof.locator("#ouvrir-barrage", { hasText: "Fermer" }).waitFor();
  v = await appel({ ...cle, action: "state" });
  await appel({ ...cle, action: "chrono", i: "barrage" });
  for (const x of missions[1].etapes) {
    const c = v.missions[1].courante;
    v = await appel({ ...cle, action: "answer", i: x.id, essai: 1, x: x.attendu ?? c.options.indexOf(x.propositions[0].texte) });
  }
  await prof.getByText("1 sur 2 l’a terminée").waitFor();
  await controle(prof, "classe-6-tableau");
  await prof.locator("#eleves button", { hasText: "Lou" }).click();
  await prof.locator("#boite .marques i").first().waitFor();
  await prof.locator("#boite").getByText("bonus de rapidité + 8").waitFor();
  await controle(prof, "classe-7-eleve");
  await prof.fill("#corriger [name=score]", "77");
  await prof.fill("#corriger [name=note]", "Énoncé ambigu");
  await prof.click("#corriger button");
  await prof.locator("#eleves td", { hasText: /^77$/ }).waitFor();
  await prof.click("#journal");
  await prof.locator("#boite").getByText("Énoncé ambigu").waitFor();
  await prof.keyboard.press("Escape");
  const [fichier] = await Promise.all([prof.waitForEvent("download"), prof.click("#exporter")]);
  const csv = await readFile(await fichier.path(), "utf8");
  assert.match(csv, /"Lou";"77"/);
  assert.match(csv, /Mission 2 · points/);

  // Reprise sur un téléphone, avec les deux codes.
  const autre = await mobile();
  await autre.getByText("Espace enseignant").click();
  await autre.check("#garder-prof");
  await autre.fill("#prof [name=code]", code);
  await autre.fill("#prof [name=secret]", secret);
  await autre.click("#prof button");
  await autre.locator("#eleves th button").first().waitFor();
  await controle(autre, "classe-8-mobile");
  // Séance mémorisée : elle se rouvre sans code.
  await autre.reload();
  await autre.getByText("Espace enseignant").click();
  await autre.click("[data-classe]");
  await autre.locator("#eleves th button").first().waitFor();
  assert.equal(await autre.getByText("Notez le code enseignant").count(), 0);

  await prof.click("#clore");
  await prof.click("#oui");
  await prof.getByText("Les élèves ne peuvent plus répondre.").waitFor();
  assert.equal(await prof.locator("[id^=ouvrir-]").count(), 0);
  await lou.getByText("La séance est terminée. Votre nuit finale").waitFor();
  await lou.click(".retour-salle");
  await lou.getByText("La nuit se termine").waitFor();
  assert.equal(await lou.locator(".decisions li").count(), 1);
  await controle(lou, "classe-9-nuit");
});
