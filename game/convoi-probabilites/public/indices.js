// Indices visuels : le joueur manipule la situation. Ils ne montrent ni la formule
// cherchée, ni la valeur attendue. Rien ici ne dépend du serveur ni de la partie.
import { esc, fr } from "./kit/forms.js";
import { math } from "./kit/math.js";

const L = 560;
const svg = (h, nom, contenu) => `<svg viewBox="0 0 ${L} ${h}" role="img" aria-label="${esc(nom)}">${contenu}</svg>`;
const mot = (x, y, texte, classe = "", ancre = "middle") => `<text class="${classe}" text-anchor="${ancre}" x="${x.toFixed(1)}" y="${y}">${texte}</text>`;
const trait = (d, classe) => `<path class="${classe}" d="${d}"/>`;
const rond = (x, y, classe, r = 5) => `<circle class="${classe}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}"/>`;
const minutes = (t) => fr(t, 1) + (t < 2 ? " minute" : " minutes");

// Barrage, étape 5 : la même surface, comptée nuit par nuit ou instant par instant.
// Vingt nuits typiques : huit sans attente, douze réparties comme la loi exponentielle.
const NUITS = Array.from({ length: 20 }, (_, k) => {
  const r = (k * 7 + 3) % 20;
  return r < 8 ? 0 : -10 * Math.log(1 - (r - 7.5) / 12);
});
const RANGEES = NUITS.map((_, k) => k).sort((a, b) => NUITS[a] - NUITS[b]);
const nuits = {
  guide: "Chaque barre est l’attente d’une nuit. Mises bout à bout, elles donnent l’attente totale. Rangez les nuits, puis déplacez $t$ : comment retrouver la même surface, instant par instant ?",
  creer: () => ({ t: 5, rangees: false }),
  reglage: { cle: "t", nom: "Instant t", min: 0, max: 34, pas: 0.5, lire: minutes },
  pointer: (x) => (x - 40) / 14.5,
  actions: (e) => [{ nom: e.rangees ? "Remettre dans l’ordre des nuits" : "Ranger les nuits par attente", faire: (v) => (v.rangees = !v.rangees), anime: true }],
  dessiner({ t, rangees }, anime) {
    const X = (v) => 40 + 14.5 * v, haut = 34, pas = 11, bas = haut + 20 * pas;
    const place = (k, oui) => (oui ? RANGEES.indexOf(k) : k);
    return svg(bas + 52, `Vingt nuits. À l’instant ${fr(t, 1)}, ${NUITS.filter((v) => v > t).length} attendent encore.`,
      NUITS.map((v, k) => {
        const y = haut + pas * place(k, rangees), de = pas * (place(k, !rangees) - place(k, rangees));
        const glisse = anime ? ` class="range" style="--de:${de}px"` : "";
        return `<g${glisse}>${v ? `<rect class="nuit${v > t ? " encore" : ""}" x="40" y="${y + 1}" width="${(14.5 * v).toFixed(1)}" height="${pas - 2}"/>` : rond(40, y + pas / 2, "sim", 3)}</g>`;
      }).join("") +
      trait(`M40 ${bas}H548`, "axe") + trait(`M40 ${bas}V${haut - 6}`, "axe") + trait(`M${X(t)} ${bas}V${haut - 8}`, "pont") +
      mot(Math.min(500, Math.max(60, X(t))), 18, `t = ${fr(t, 1)}`, "or") +
      [0, 10, 20, 30].map((v) => mot(X(v), bas + 22, v)).join("") + mot(540, bas + 46, "minutes", "", "end"));
  },
  dire: ({ t }) => {
    const n = NUITS.filter((v) => v > t).length;
    return `À l’instant $t=${fr(t, 1).replace(",", "{,}")}$, ${n} ${n > 1 ? "nuits attendent" : "nuit attend"} encore, sur 20.`;
  },
};

// Simulateur, étape 1 : d’une hauteur U à une attente, en passant par la courbe de F.
const F = (t) => 1 - 0.6 * Math.exp(-t / 10);
const attente = (u) => (u <= 0.4 ? 0 : -10 * Math.log((1 - u) / 0.6));
const FIN = 45;
const lecture = {
  guide: "Choisissez une hauteur $U$ sur l’axe vertical. Le trait rejoint la courbe de $F$, puis descend vers une attente. Quelles hauteurs donnent la même attente ?",
  creer: () => ({ U: 0.7, tirages: [] }),
  reglage: { cle: "U", nom: "Hauteur U", min: 0.02, max: 0.98, pas: 0.01, lire: (u) => fr(u, 2) },
  pointer: (_, y) => (206 - y) / 180,
  actions: (e) => [
    ...(e.tirages.length < 60 ? [{ nom: "Tirer 20 nombres au hasard", faire(v, alea) {
      for (let k = 0; k < 20; k++) v.tirages.push((v.U = Math.round(100 * (0.02 + 0.96 * alea())) / 100));
    } }] : []),
    ...(e.tirages.length ? [{ nom: "Effacer", faire: (v) => (v.tirages = []) }] : []),
  ],
  dessiner({ U, tirages }) {
    const X = (t) => 104 + 9.7 * t, Y = (p) => 206 - 180 * p, t = Math.min(FIN, attente(U));
    const courbe = Array.from({ length: 91 }, (_, k) => `${X(k / 2).toFixed(1)} ${Y(F(k / 2)).toFixed(1)}`).join("L");
    // Les attentes obtenues s’empilent sous l’axe ; les nulles se rangent à gauche de 0.
    const piles = {};
    const points = tirages.map((u) => {
      const s = attente(u), c = s === 0 ? "nul" : Math.min(22, Math.floor(s / 2)), n = (piles[c] = (piles[c] ?? 0) + 1) - 1;
      return s === 0 ? rond(X(0) - 5 - 8 * (n % 7), 244 + 8 * Math.floor(n / 7), "or", 3) : rond(X(2 * c + 1), 244 + 8 * n, "sim", 3);
    }).join("");
    return svg(330, `Fonction de répartition de l’attente. La hauteur ${fr(U, 2)} donne une attente de ${minutes(attente(U))}.`,
      [0, 0.4, 1].map((p) => trait(`M46 ${Y(p)}H${X(FIN)}`, "grille") + mot(26, Y(p) + 6, fr(p, 1))).join("") +
      trait(`M46 ${Y(0)}H${X(0)}`, "courbe") + trait(`M${X(0)} ${Y(0)}V${Y(0.4)}`, "saut") + trait("M" + courbe, "courbe") +
      rond(X(0), Y(0), "vide") + rond(X(0), Y(0.4), "plein") +
      trait(`M46 ${Y(U)}H${X(t).toFixed(1)}V${Y(0)}`, "lien") + rond(46, Y(U), "or", 7) + rond(X(t), Y(0), "or", 7) +
      [0, 10, 20, 30, 40].map((v) => mot(X(v), 230, v)).join("") + mot(540, 326, "attente, en minutes", "", "end") + points);
  },
  dire: ({ U, tirages }) => `Hauteur $U=${fr(U, 2).replace(",", "{,}")}$ : attente de ${minutes(attente(U))}.${tirages.length ? ` ${tirages.length} attentes tirées, rangées sous l’axe.` : ""}`,
};

// Pont, étapes 5 et 6 : l’écho visite les cases, un balayage après l’autre.
// Quatre balayages seulement : au joueur d’imaginer la suite.
const BALAYAGES = 4, TOURS = (BALAYAGES * (BALAYAGES + 1)) / 2;
const cases = (n) => Array.from({ length: n }, (_, k) => Array.from({ length: k + 1 }, (_, j) => [k + 1, j])).flat();
const echo = {
  guide: "Placez le pont, puis lancez les balayages un par un. À chaque tour, l’écho couvre une case. Que devient la largeur des cases ? Et la suite des $E_n$ ?",
  creer: () => ({ pont: 0.37, faits: 0 }),
  reglage: { cle: "pont", nom: "Position du pont", min: 0.01, max: 0.99, pas: 0.01, lire: (u) => fr(u, 2) },
  pointer: (x) => (x - 40) / 500,
  actions: (e) => [e.faits < BALAYAGES
    ? { nom: e.faits ? "Balayage suivant" : "Lancer un balayage", faire: (v) => v.faits++, anime: true }
    : { nom: "Recommencer", faire: (v) => (v.faits = 0) }],
  dessiner({ pont, faits }, anime) {
    const l = cases(faits), avant = (faits * (faits - 1)) / 2, Y = (k) => 30 + 25 * (k - 1);
    const touche = ([k, j]) => Math.floor(pont * k) === j;
    // Les cases du dernier balayage arrivent une par une.
    const delai = (i) => (anime && i >= avant ? ` arrive" style="--rang:${i - avant}` : "");
    const bas = 30 + 25 * BALAYAGES, un = bas + 42, zero = bas + 96;
    const pas = 500 / TOURS, N = (i) => 40 + (i + 0.5) * pas;
    return svg(bas + 138, `${faits} balayages. Le pont est à la position ${fr(pont, 2)}.`,
      Array.from({ length: BALAYAGES }, (_, k) => trait(`M40 ${Y(k + 1)}h500v21h-500z`, "vierge") + mot(26, Y(k + 1) + 17, k + 1)).join("") +
      l.map(([k, j], i) => `<rect class="case${touche([k, j]) ? " touche" : ""}${delai(i)}" x="${(41 + (500 * j) / k).toFixed(1)}" y="${Y(k)}" width="${(500 / k - 2).toFixed(1)}" height="21"/>`).join("") +
      trait(`M${40 + 500 * pont} 22V${bas + 2}`, "pont") + mot(Math.min(510, Math.max(70, 40 + 500 * pont)), 16, "pont", "or") +
      trait(`M40 ${zero}H548`, "axe") + mot(26, zero + 6, "0") + mot(26, un + 6, "1") + trait(`M40 ${un}H540`, "grille") +
      l.map((c, i) => `<g class="tige${delai(i)}">${touche(c) ? trait(`M${N(i).toFixed(1)} ${zero}V${un}`, "haute") : ""}${rond(N(i), touche(c) ? un : zero, touche(c) ? "or" : "sim", 5)}</g>`).join("") +
      [1, 5, 10].map((n) => mot(N(n - 1), bas + 120, n)).join("") + mot(540, bas + 26, "Eₙ, tour après tour", "", "end"));
  },
  dire: ({ faits }) => (faits ? `${faits} ${faits > 1 ? "balayages" : "balayage"}, ${(faits * (faits + 1)) / 2} ${faits > 1 ? "tours" : "tour"}.` : "Aucun balayage pour l’instant."),
};

export const INDICES = { "formule-esperance": nuits, "simulateur-attente": lecture, "pont-probabilite": echo, "pont-trajectoire": echo };

// Installe un indice dans hote. Curseur, boutons et glissement sur le dessin font la même chose.
export function indice(hote, id, alea = Math.random) {
  const x = INDICES[id], e = x.creer(), r = x.reglage;
  hote.classList.add("indice");
  hote.innerHTML = `<p>${math(x.guide)}</p><div class="dessin"></div><p class="dit" aria-live="polite"></p>
<label>${esc(r.nom)} <output></output><input type="range" min="${r.min}" max="${r.max}" step="${r.pas}"></label><div class="actions"></div>`;
  const $ = (s) => hote.querySelector(s), curseur = $("input"), dessin = $(".dessin");
  let noms;
  function montrer(anime = false) {
    dessin.innerHTML = x.dessiner(e, anime);
    $(".dit").innerHTML = math(x.dire(e));
    curseur.value = e[r.cle];
    $("output").textContent = r.lire(e[r.cle]);
    curseur.setAttribute("aria-valuetext", r.lire(e[r.cle]));
    const actions = x.actions?.(e) ?? [], cle = actions.map((a) => a.nom).join("|");
    if (cle === noms) return;
    noms = cle;
    const actif = $(".actions").contains(document.activeElement);
    $(".actions").innerHTML = actions.map((a) => `<button type="button">${esc(a.nom)}</button>`).join("");
    hote.querySelectorAll(".actions button").forEach((b, k) => (b.onclick = () => {
      const a = x.actions(e)[k];
      a.faire(e, alea);
      montrer(!!a.anime);
    }));
    if (actif) $(".actions button")?.focus({ preventScroll: true });
  }
  curseur.oninput = () => { e[r.cle] = Number(curseur.value); montrer(); };
  const glisser = (ev) => {
    if (ev.type === "pointerdown") dessin.setPointerCapture(ev.pointerId);
    else if (!ev.buttons) return;
    // Un dessin réduit en hauteur laisse des marges : on passe par le repère du SVG.
    const q = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(dessin.firstElementChild.getScreenCTM().inverse());
    const v = x.pointer(q.x, q.y);
    e[r.cle] = Math.min(r.max, Math.max(r.min, Math.round(v / r.pas) * r.pas));
    montrer();
  };
  dessin.addEventListener("pointerdown", glisser);
  dessin.addEventListener("pointermove", glisser);
  montrer();
}
