// Le carnet : une fiche par mission terminée, une seule ouverte à la fois.
import { esc } from "./kit/forms.js";
import { math } from "./kit/math.js";

// La fiche ouverte est gardée quand la salle est redessinée.
let ouverte;
export function carnet(page, missions, { revoir, change }) {
  const m = missions.find((x) => x.id === ouverte) ?? missions.at(-1);
  const { piece, fiche } = m.bilan;
  page.innerHTML = `<h2>Carnet</h2><div class="carnet"><nav aria-label="Fiches du carnet">${missions.map((x) => `<button type="button" data-fiche="${x.id}" ${x === m ? `aria-current="true"` : ""}><b>${x.numero}</b><span>${esc(x.titre)}</span></button>`).join("")}</nav>
<article id="fiche" aria-live="polite"><h3>${m.numero}. ${esc(m.titre)}</h3><p class="phrase">${math(piece)}</p>
<h4>Dans la mission</h4><p>${math(fiche.contexte)}</p>
<h4>À retenir</h4><ul>${fiche.retenir.map((x) => `<li>${math(x)}</li>`).join("")}</ul>
<div class="verifier"><h4>À vérifier avant de s’en servir</h4><p>${math(fiche.verifier)}</p></div>
<p><button type="button" data-revoir>Revoir le dossier</button></p></article></div>`;
  for (const b of page.querySelectorAll("[data-fiche]"))
    b.onclick = () => {
      ouverte = b.dataset.fiche;
      carnet(page, missions, { revoir, change });
      change();
    };
  page.querySelector("[data-revoir]").onclick = () => {
    ouverte = m.id;
    revoir(m.id);
  };
}
