import assert from "node:assert/strict";
import missions from "../engine/missions/index.js";
import { parcours } from "./navigateur.js";

// Première décision volontairement fausse : trop courte, puis trop prudente.
const ecarts = { marge: 5, "materiel-decision": 200 };

await parcours("Épilogue · partie complète, carte du convoi et nuit finale vérifiées sur mobile et ordinateur.", async ({ page, mobile, controle }) => {
  // Le jeu est joué par le serveur ; seul son affichage est contrôlé ici.
  const a = await mobile();
  await a.click("#solo");
  await a.waitForSelector("#salle");
  await controle(a, "epilogue-0-depart");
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
  const jouer = async (liste) => {
    for (const m of liste)
      for (const e of m.etapes) {
        const c = v.missions.find((x) => x.id === m.id).courante;
        const juste = e.gain ? (e.attendu ?? 0) : (e.attendu ?? c.options.indexOf(e.propositions[0].texte));
        // La première mission est jouée au second essai : le convoi en garde une trace.
        const premier = ecarts[e.id] ?? (m.id === "balises" && c.options ? (juste + 1) % c.options.length : undefined);
        for (const [k, x] of [premier, juste].filter((x) => x !== undefined).entries())
          v = await appel({ ...cle, action: "answer", i: e.id, essai: k + 1, x });
      }
  };
  const reprendre = async (p) => {
    await p.reload();
    await p.getByText("Reprendre avec un code").click();
    await p.fill("#reprise input", code);
    await p.click("#reprise button");
    await p.waitForSelector("#salle");
  };
  // Trois premières étapes et une plus loin : le convoi attend devant la quatrième.
  await jouer([...missions.slice(0, 3), missions[7]]);
  await reprendre(a);
  await a.click("#reperes [data-volet=infos]");
  await a.getByText(/Le convoi attend devant l’étape 4, La cible/).waitFor();
  assert.equal(await a.locator(".etape.n0").count(), 3);
  assert.equal(await a.locator(".etape.n1").count(), 1);
  await a.getByText(/garde des traces : une alerte mal comprise\./).waitFor();
  await controle(a, "epilogue-1-route");
  await jouer(missions.filter((_, k) => k > 2 && k !== 7));
  const b = await page({ width: 1280, height: 900 });
  for (const [p, nom] of [[a, "mobile"], [b, "bureau"]]) {
    await reprendre(p);
    await p.getByText("Le convoi est arrivé").waitFor();
    await p.getByText("Le convoi est au poste isolé.").waitFor({ state: "attached" });
    assert.equal(await p.locator(".decisions li").count(), 7);
    await p.getByText(/suppose les incidents indépendants/).waitFor();
    await controle(p, "epilogue-2-nuit-" + nom);
    await p.click("[data-aller-a=decisions]");
    await p.getByText(/5 minutes, au lieu de 24,/).waitFor();
    await p.getByText("200 caisses, ramené par la colonelle à 55 caisses").waitFor();
    await controle(p, "epilogue-2-" + nom);
  }
});
