// L’écran de jeu tient dans la fenêtre, sans défilement. En haut, les repères : où
// l’on est, ce qui est fait, ce qui reste. À gauche, le volet (scène, énoncé, essais).
// À droite, une seule page à la fois. Sur téléphone, le volet et la page alternent.
import { esc } from "./kit/forms.js";

export function ecran({ reperes, pages, retour, change = (_) => {} }) {
  const corps = document.body;
  const etroit = matchMedia("(max-width:859px)");
  let page, volet;
  const boutons = () => reperes.querySelectorAll("[data-aller],[data-volet]");
  function marquer() {
    const couvert = etroit.matches && corps.classList.contains("volet-ouvert");
    // La radio n’a pas de bouton dans les repères : l’étape reste marquée.
    const horsRepere = volet === "radio";
    for (const b of boutons()) {
      const ici = b.dataset.volet ? (couvert || !etroit.matches) && b.dataset.volet === volet : (!couvert || horsRepere) && b.dataset.aller === page;
      if (ici) b.setAttribute("aria-current", b.dataset.aller ? "step" : "true");
      else b.removeAttribute("aria-current");
    }
  }
  // Une page trop haute se resserre par paliers : texte un peu plus petit, figures
  // réduites, puis répliques et contexte repliés, qu’un clic rouvre.
  function ajuster() {
    if (!corps.classList.contains("jeu")) return;
    for (const p of document.querySelectorAll("#ecran [data-page]:not([hidden]),#infos,#essais,#mesures,#radio")) {
      delete p.dataset.serre;
      const replis = p.querySelectorAll("details.repli");
      for (const d of replis) d.open = true;
      if (!p.clientHeight) continue;
      for (let k = 1; k <= 4 && p.scrollHeight > p.clientHeight + 1; k++) {
        p.dataset.serre = Math.min(k, 3);
        if (k > 2) for (const d of replis) if (k === 4 || d.classList.contains("replique")) d.open = false;
      }
    }
  }
  new ResizeObserver(ajuster).observe(document.querySelector("#ecran"));
  document.fonts?.ready.then(ajuster);
  etroit.addEventListener("change", marquer);
  // change(page) : prévenu à chaque changement de page ou de volet.
  // ouvert : sur téléphone, le volet passe devant la page.
  function montrerVolet(id, ouvert = true) {
    volet = corps.dataset.volet = id;
    corps.classList.toggle("volet-ouvert", ouvert);
    marquer();
    ajuster();
    change(page);
  }
  function montrer(id) {
    page = id;
    corps.classList.remove("volet-ouvert");
    for (const p of pages.querySelectorAll("[data-page]")) p.hidden = p.dataset.page !== id;
    marquer();
    ajuster();
    change(id);
  }
  // nav : { aller | volet, nom, court, etat, inactif, seul }. seul : inutile sur grand
  // écran, où le volet reste visible.
  function presenter({ surtitre, titre, id, score, nav, sortie, avatar = "" }) {
    corps.classList.add("jeu");
    reperes.innerHTML = `${sortie ? `<button type="button" class="plain retour-salle" aria-label="Salle de veille">←<span> Salle de veille</span></button>` : avatar}
<div class="lieu"><p class="kicker">${surtitre}</p><h1 id="${id}" tabindex="-1">${esc(titre)}</h1></div>
<nav aria-label="Progression">${nav.map((n) => `<button type="button" class="${[n.etat, n.seul && "seul", n.volet && "volet"].filter(Boolean).join(" ")}" ${n.inactif ? "disabled" : n.volet ? `data-volet="${n.volet}"` : `data-aller="${n.aller}"`} ${n.dit ? `aria-label="${esc(n.dit)}"` : ""}>${esc(n.nom)}</button>`).join("")}</nav>
<p class="score">${score}</p>`;
    for (const b of boutons()) b.onclick = () => (b.dataset.volet ? montrerVolet(b.dataset.volet) : montrer(b.dataset.aller));
    if (sortie) reperes.querySelector(".retour-salle").onclick = retour;
  }
  return {
    presenter,
    ajuster,
    montrer,
    volet: montrerVolet,
    ou: () => ({ page, volet, ouvert: corps.classList.contains("volet-ouvert") }),
    etroit: () => etroit.matches,
    quitter() {
      corps.classList.remove("jeu", "volet-ouvert");
      reperes.innerHTML = "";
      page = undefined;
    },
  };
}
