import assert from "node:assert/strict";
import missions from "../engine/missions/index.js";
import debats from "../engine/debats.js";
import { parcours } from "./navigateur.js";

// Joue toutes les étapes, avec une erreur puis la bonne réponse, et mesure sur chaque
// page ce qui dépasse. La fenêtre ne défile jamais ; les repères restent visibles.
const ECRANS = { portable: [1366, 650], panneau: [933, 800], telephone: [390, 750] };
// Dépassement interne toléré, en pixels. Sur téléphone, seul le bilan du croissant,
// avec deux figures, défile un peu dans sa page ; le bouton reste visible.
const TOLERE = { portable: 0, panneau: 0, telephone: 60 };

await parcours("Écran unique · toutes les étapes, erreurs, corrections, bilans et désaccords mesurés sur trois écrans.", async ({ page }) => {
  const trop = [], graves = [], coupures = new Set();
  await Promise.all(Object.entries(ECRANS).map(async ([nom, [width, height]]) => {
    const p = await page({ width, height }, nom === "telephone");
    const lire = async (ou) => {
      const r = await p.evaluate(() => {
        const vu = (x) => x && x.getClientRects().length > 0;
        const cadre = (x) => { const b = x.getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight + 1; };
        const blocs = [...document.querySelectorAll("[data-page],#infos,#essais,#mesures,#radio")].filter(vu);
        return {
          fenetre: document.documentElement.scrollHeight - innerHeight,
          // Dans une salle vide, le titre suffit : il n’y a qu’une page.
          reperes: (!!document.querySelector("#salle") || [...document.querySelectorAll("#reperes nav [aria-current]")].some((x) => vu(x) && cadre(x))) && cadre(document.querySelector("#reperes h1")) && [...document.querySelectorAll("#reperes nav button")].filter(vu).every((x) => x.getBoundingClientRect().right <= innerWidth && x.scrollWidth <= x.clientWidth + 1),
          boutons: [...document.querySelectorAll("[data-page] .pied .primary")].filter(vu).every(cadre),
          // Une formule coupée revient à gauche ; entre parenthèses, c’est une faute.
          coupees: [...document.querySelectorAll(".katex-html")].filter(vu).flatMap((x) => {
            const bases = [...x.querySelectorAll(".katex-base")];
            let p = 0, ou = bases.length ? [] : ["parenthèses"];
            bases.forEach((b, i) => {
              if (i && b.getBoundingClientRect().left < bases[i - 1].getBoundingClientRect().left) ou.push(p > 0 ? "parenthèses" : /[=≤≥<>≈]\s*$/.test(bases[i - 1].textContent) ? "relation" : "opération");
              for (const c of b.textContent) p += "({".includes(c) ? 1 : ")}".includes(c) ? -1 : 0;
            });
            const boite = x.closest(".katex").parentElement.getBoundingClientRect();
            if (boite.right > innerWidth) ou.push("déborde");
            return ou.map((o) => [o, x.previousSibling?.querySelector("annotation")?.textContent]);
          }),
          blocs: blocs.map((b) => [b.dataset.page ?? b.id, b.scrollHeight - b.clientHeight]).filter(([, d]) => d > 1),
        };
      });
      if (!(r.fenetre <= 0)) graves.push(`${nom} ${ou} : la fenêtre défile`);
      if (!(r.reperes)) graves.push(`${nom} ${ou} : repères invisibles`);
      if (!(r.boutons)) graves.push(`${nom} ${ou} : bouton hors de l’écran`);
      for (const [o, tex] of r.coupees) {
        coupures.add(`${nom} · ${o} · ${tex}`);
        if (o === "parenthèses") graves.push(`${nom} ${ou} : formule coupée entre parenthèses, ${tex}`);
      }
      for (const [b, d] of r.blocs) trop.push({ ecran: nom, ou, b, d });
    };
    const attendre = (sel) => p.waitForSelector(sel);
    // La piste, puis la méthode : le pire cas pour le volet, avec les deux textes.
    const ecouter = async (id) => {
      await p.click("[data-page]:not([hidden]) [data-radio]");
      await attendre("#radio blockquote");
      await lire(id + " piste");
      if (await p.locator("#methode").count()) {
        await p.click("#methode");
        await p.waitForFunction(() => document.querySelectorAll("#radio blockquote").length === 2);
        await lire(id + " méthode");
      }
      await p.click("#raccrocher");
    };
    await p.click("#solo");
    await attendre("#salle");
    await lire("salle");
    await p.click("#personal");
    await attendre("#secret:not([hidden])");
    const secret = await p.innerText("#secret output");
    await p.click("#personal");
    const api = async (q) => (await p.request.post(new URL("api", p.url()).href, { data: q })).json();
    let v = await api({ action: "resumePlayer", secret });
    const cle = { code: v.code, token: v.token };
    const repondre = async (e, faux) => {
      const c = [v.missions.find((m) => m.courante?.id === e.id)?.courante, ...v.missions.map((m) => m.bilan?.desaccord?.courante)].find((x) => x?.id === e.id);
      if (e.propositions) {
        // L’erreur au commentaire le plus long : le pire cas pour la place.
        const pire = [...e.propositions].filter((x) => x.erreur).sort((a, b) => b.erreur.length - a.erreur.length)[0];
        const t = faux ? pire.texte : e.propositions.find((x) => !x.erreur).texte;
        await p.locator(`[data-page]:not([hidden]) .option input`).nth(c.options.indexOf(t)).check();
      } else {
        const pire = [...(e.pieges ?? [])].sort((a, b) => b.erreur.length - a.erreur.length)[0];
        await p.fill("[name=x]", String(faux ? pire.valeur : e.attendu).replace("e", "×10^"));
      }
      await p.click("[data-page]:not([hidden]) .pied .primary");
    };
    for (const m of missions) {
      await p.click(`[data-mission=${m.id}]`);
      await lire(m.id + " énoncé");
      if (await p.locator("[data-volet=essais]").count()) {
        await p.click("#reperes [data-volet=essais]");
        const plus = p.locator("#essais button", { hasText: / 200$/ });
        if (await plus.count()) await plus.click();
        // Au barrage, le texte complet n’arrive qu’une fois la file passée.
        await p.waitForFunction(() => !/passent au barrage/.test(document.querySelector("#essais [role=status]").textContent), null, { timeout: 20000 });
        await lire(m.id + " essais");
        const cumul = p.getByRole("button", { name: "Cumuler les colonnes" });
        if (await cumul.count()) {
          await cumul.click();
          await lire(m.id + " essais cumulés");
        }
        await p.click("#reperes [data-volet=infos]");
      }
      if (nom === "telephone") await p.click("#infos .primary");
      for (const e of m.etapes) {
        v = await api({ ...cle, action: "state" });
        await lire(e.id + " question");
        await ecouter(e.id);
        if (e.mesures) {
          if (nom === "telephone") await p.click("[data-essayer]");
          else await p.click("#reperes [data-volet=mesures]");
          await lire(e.id + " essai");
          for (let k = 1; k <= 10; k++) {
            await p.click("[data-mesurer]");
            await p.waitForFunction((n) => document.querySelector("#mesures").dataset.rang === String(n), k + 1);
          }
          await lire(e.id + " dix essais");
          if (process.env.CAPTURES) await p.screenshot({ path: `${process.env.CAPTURES}/essais-${nom}.png` });
          if (nom === "telephone") await p.click("[data-choisir]");
        }
        if (!e.gain && (e.propositions || e.pieges?.length)) {
          await repondre(e, true);
          await attendre("#retour");
          await lire(e.id + " erreur");
        }
        if (e.gain && e.attendu === undefined) { await p.locator(".option input").first().check(); await p.click("[data-page]:not([hidden]) .pied .primary"); }
        else await repondre(e, false);
        await attendre(`[data-page="fini-${e.id}"]:not([hidden])`);
        await lire(e.id + " correction");
        await p.click("[data-page]:not([hidden]) .pied .primary");
      }
      await attendre("[data-page=bilan]:not([hidden])");
      await lire(m.id + " bilan");
      const d = debats.find((x) => x.mission === m.id);
      if (d) {
        await p.click("[data-aller-a=debat]");
        v = await api({ ...cle, action: "state" });
        await lire(d.id + " question");
        await ecouter(d.id);
        await repondre(d, true);
        await attendre("#debat #retour");
        await lire(d.id + " erreur");
        await repondre(d, false);
        await attendre("#debat .reponse");
        await lire(d.id + " correction");
      }
      await p.click(".retour-salle");
      await attendre("#salle");
    }
    for (const x of ["nuit", "decisions", "carnet", "dossiers"]) {
      await p.click(`#reperes [data-aller=${x}]`);
      await lire(x);
      if (x === "carnet")
        for (const m of missions) {
          await p.click(`[data-fiche=${m.id}]`);
          await lire("fiche " + m.id);
          if (process.env.CAPTURES) await p.screenshot({ path: `${process.env.CAPTURES}/fiche-${p.viewportSize().width}-${m.numero}.png` });
        }
    }
  }));
  if (process.env.MESURE) console.log([...coupures].sort().join("\n"));
  if (process.env.MESURE) for (const t of trop.sort((a, b) => b.d - a.d)) console.log(t.ecran.padEnd(10), String(t.d).padStart(4), t.b, "·", t.ou);
  assert.deepEqual(graves, []);
  // Un dessin à manipuler peut défiler un peu dans son volet ; ses boutons restent visibles.
  const refus = trop.filter((t) => t.d > (t.b === "radio" ? 40 : TOLERE[t.ecran]));
  assert.deepEqual(refus, []);
});
