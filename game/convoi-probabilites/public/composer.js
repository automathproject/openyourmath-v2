// Composer son personnage : un aperçu, trois onglets, et rien d’envoyé avant « Garder ».
import { esc } from "./kit/forms.js";
import { camion, changer, CHOIX, grade, indicatif, portrait, rang, tete } from "./personnage.js";

const ONGLETS = {
  Visage: ["visage", "teint", "yeux", "coiffure", "couleur", "barbe", "lunettes"],
  Tenue: ["indicatif", "tenue", "coiffe", "grade"],
  Camion: ["camion", "embleme"],
};
// Sur grand écran, ces réglages vont deux par ligne : tout se voit sans défiler.
const DEMI = ["teint", "yeux", "couleur", "barbe", "lunettes"];
const IMAGES = { visage: tete, embleme: camion };

/** garder(code) : enregistre ; l’erreur reste affichée dans la boîte. */
export function composer({ boite, garder }) {
  let code, nom, onglet = "Visage";
  const $ = (s) => boite.querySelector(s);
  function montrer() {
    $(".figure").innerHTML = portrait(code);
    $(".roulant").innerHTML = camion(code);
    $(".identite").innerHTML = `<b>${esc(grade(code).nom)}${nom ? ` ${esc(nom)}` : ""}</b> ${esc(indicatif(code).nom)}, ${esc(indicatif(code).metier)}`;
    for (const b of boite.querySelectorAll("[data-cle]")) {
      const { cle } = b.dataset, k = +b.dataset.rang, choisi = rang(code, cle) === k;
      b.setAttribute("aria-pressed", String(choisi));
      if (IMAGES[cle]) b.innerHTML = IMAGES[cle](changer(code, cle, k)).replace('role="img"', 'aria-hidden="true"');
    }
    for (const x of boite.querySelectorAll("legend small")) x.textContent = CHOIX[x.dataset.de].choix[rang(code, x.dataset.de)].nom;
  }
  function ouvrirOnglet(o) {
    onglet = o;
    for (const b of boite.querySelectorAll("[data-onglet]")) b.setAttribute("aria-pressed", String(b.dataset.onglet === o));
    $(".groupes").innerHTML = ONGLETS[o].map((cle) => {
      const { nom, choix } = CHOIX[cle], muet = !!IMAGES[cle] || !!choix[0].teinte;
      return `<fieldset class="${muet ? "images" : ""}${DEMI.includes(cle) ? " demi" : ""}"><legend>${nom}${choix[0].teinte || cle === "embleme" ? ` <small data-de="${cle}"></small>` : ""}</legend><div class="choix">${choix.map((c, k) => `<button type="button" data-cle="${cle}" data-rang="${k}"${muet ? ` aria-label="${esc(c.nom)}" title="${esc(c.nom)}"` : ""}>${c.teinte ? `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="${c.teinte}"/></svg>` : muet ? "" : esc(c.nom)}</button>`).join("")}</div></fieldset>`;
    }).join("");
    $(".groupes").scrollTop = 0;
    montrer();
  }
  boite.addEventListener("click", async (ev) => {
    if (ev.target === boite) return boite.close();
    const b = ev.target.closest("button");
    if (!b) return;
    const { cle, onglet: o, geste } = b.dataset;
    if (cle) {
      code = changer(code, cle, +b.dataset.rang);
      montrer();
    } else if (o) ouvrirOnglet(o);
    else if (geste === "hasard") {
      // Le grade se choisit ; il ne se tire pas au sort.
      for (const [c, { choix }] of Object.entries(CHOIX)) if (c !== "grade") code = changer(code, c, Math.floor(Math.random() * choix.length));
      montrer();
    } else if (geste === "annuler") boite.close();
    else if (geste === "garder") {
      b.disabled = true;
      try {
        await garder(code);
        boite.close();
      } catch (e) {
        $("[role=alert]").textContent = e.message;
      }
      b.disabled = false;
    }
  });
  return function ouvrir(depart, pseudonyme) {
    code = depart;
    nom = pseudonyme;
    boite.innerHTML = `<div class="cadre"><div class="apercu"><div class="figure"></div><div><h2 id="composer-titre">Votre personnage</h2><p class="identite" aria-live="polite"></p><div class="roulant"></div></div></div>
<div class="reglages"><div class="onglets">${Object.keys(ONGLETS).map((o) => `<button type="button" data-onglet="${o}">${o}</button>`).join("")}</div><div class="groupes"></div></div>
<p role="alert"></p><p class="bas"><button type="button" data-geste="hasard">Tirer au sort</button><button type="button" class="plain" data-geste="annuler">Annuler</button><button type="button" class="primary" data-geste="garder">Garder</button></p></div>`;
    ouvrirOnglet(onglet);
    boite.showModal();
  };
}
