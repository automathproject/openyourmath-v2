// La barre de suivi de l’élève : étapes de l’atelier, points, défis et indications.
// Elle ne contient que ce que le serveur a déjà envoyé à cet élève.

// En français, le pluriel commence à 2 : « 1,5 point ».
export const nombre = (n) => String(n).replace(".", ",");
export const pluriel = (n, mot) => `${nombre(n)} ${mot}${n >= 2 ? "s" : ""}`;

// Le défi, facultatif, ne compte ni dans l’avancement ni dans les points de l’atelier.
export const requises = (a) => a.etapes.filter((e) => !e.defi);
export const defiDe = (a) => a.etapes.find((e) => e.defi);
export const finies = (a) => requises(a).filter((e) => e.etat === "finie").length;
export const fini = (a) => finies(a) === requises(a).length;
export const gagnes = (a) => requises(a).reduce((n, e) => n + (e.points ?? 0), 0);

// Quand le temps manque : les trois idées centrales du cours, dans cet ordre.
export const PRIORITAIRES = ["attente", "moyenne", "integrale"];
export const aFaireDabord = (a) => PRIORITAIRES.includes(a.id) && !fini(a);
// Après un atelier : le prochain à finir, les prioritaires d’abord, en reprenant au début après le dernier.
export function suivantDe(ateliers, atelier) {
  const rang = ateliers.indexOf(atelier), autres = [...ateliers.slice(rang + 1), ...ateliers.slice(0, rang)];
  return autres.find(aFaireDabord) ?? autres.find((a) => !fini(a));
}

// D’où viennent les points d’une étape finie : « 7 points · 1 erreur · 2 indications ».
export const detail = ({ points, errors, indicationsVues: aides }) =>
  [points ? pluriel(points, "point") : "Corrigée, 0 point", errors && pluriel(errors, "erreur"), aides && pluriel(aides, "indication")].filter(Boolean).join(" · ");

function puce(e, k) {
  const [classe, signe, etat] =
    e.etat === "finie" ? [e.points ? "ok" : "ko", e.points ? "✓" : "–", detail(e)]
    : e.etat === "ouverte" ? ["ici", "", `${e.defi ? "à relever" : "à faire"}, ${pluriel(e.enJeu, "point")} en jeu`]
    : ["", "", "pas encore ouvert" + (e.defi ? "" : "e")];
  const nom = `${e.defi ? "Défi" : `Étape ${k + 1}`} : ${etat}`;
  return `<li><button type="button" class="${classe}" data-etape="${e.id}" aria-label="${nom}" title="${nom}"${e.etat === "fermee" ? " disabled" : ""}>${signe || (e.defi ? "★" : k + 1)}</button></li>`;
}

// atelier : celui qui est affiché ; sans lui, le bilan de tous les ateliers.
export function barre({ ateliers }, atelier) {
  const toutes = ateliers.flatMap((a) => a.etapes), somme = (liste, f) => liste.reduce((n, x) => n + (f(x) ?? 0), 0);
  const defis = toutes.filter((e) => e.defi && e.etat === "finie");
  const faits = `${ateliers.filter(fini).length} / ${ateliers.length}`;
  const mesures = [
    atelier ? ["Points de l’atelier", `<b id="score">${nombre(gagnes(atelier))}</b> / ${atelier.sur}`] : ["Ateliers terminés", `<b>${faits}</b>`],
    ["Total des points", `<b id="total">${nombre(somme(ateliers, gagnes))}</b> / ${somme(ateliers, (a) => a.sur)}`],
    defis.length && ["Points des défis", `<b>${nombre(somme(defis, (e) => e.points))}</b> / ${10 * defis.length}`],
    ["Indications", `<b id="vues">${somme(toutes, (e) => e.indicationsVues)}</b>`],
  ].filter(Boolean);
  return `<div class="suivi" role="navigation" aria-label="Ma progression">${
    atelier ? `<button type="button" id="tous" aria-label="Tous les ateliers">←<span> Tous les ateliers</span></button><ol>${atelier.etapes.map(puce).join("")}</ol>` : ""
  }<dl>${mesures.map(([nom, valeur]) => `<div${nom === "Points des défis" ? ' class="defis"' : ""}><dt>${nom}</dt><dd>${valeur}</dd></div>`).join("")}</dl></div>`;
}
