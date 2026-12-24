// Fonctions de répartition tracées après coup : elles ne montrent que des
// résultats déjà donnés au joueur.
import { fr } from "./kit/forms.js";
import { math } from "./kit/math.js";

const L = 560, H = 250, g = 46, d = 14, h = 14, bas = 34;
const Y = (p) => h + (1 - p) * (H - h - bas);

// f : courbe théorique sur [0, fin]. simulees : valeurs triées, tracées en escalier.
function trace({ debut = 0, fin, niveaux, courbes, simulees = [], releves = [], extra, description, echelle = 1, graduation = (t) => t, axe = [0, 1, 2, 3, 4, 5].map((k) => (k * fin) / 5) }) {
  const X = (t) => g + ((t - debut) / (fin - debut)) * (L - g - d);
  const ligne = (points, classe) =>
    `<polyline class="${classe}" points="${points.map(([t, p]) => X(t).toFixed(1) + "," + Y(p).toFixed(1)).join(" ")}"/>`;
  const axes =
    niveaux.map((p) => `<path class="grille" d="M${X(debut)} ${Y(p)}H${X(fin)}"/><text text-anchor="end" x="${g - 7}" y="${Y(p) + 5}">${(p * echelle).toLocaleString("fr-FR")}</text>`).join("") +
    axe.map((t) => `<text text-anchor="${t === fin ? "end" : "middle"}" x="${X(t) + (t === fin ? d : 0)}" y="${H - 12}">${graduation(t)}</text>`).join("");
  const escaliers = simulees.map((valeurs) => {
    const n = valeurs.length;
    const pas = valeurs.flatMap((t, k) => (t > fin ? [] : [[t, k / n], [t, (k + 1) / n]]));
    return ligne(pas, "simulee");
  }).join("") + releves.map((points) => ligne(points, "simulee")).join("");
  const theorie = courbes.map(({ f, classe }) =>
    ligne(Array.from({ length: 121 }, (_, k) => [Math.max(debut, 0) + (k * (fin - Math.max(debut, 0))) / 120, f(Math.max(debut, 0) + (k * (fin - Math.max(debut, 0))) / 120)]), "theorie " + classe)).join("");
  return `<svg viewBox="0 0 ${L} ${H}" role="img" aria-label="${description}">${axes}${escaliers}${theorie}${extra?.(X, ligne) ?? ""}</svg>`;
}
const figure = (svg, legende) =>
  `<figure>${svg}<figcaption>${math(legende)}</figcaption></figure>`;
const part = (k, n) => fr((100 * k) / n, 1) + " %";

const attente = (bilan, aire) =>
  trace({
    debut: -5,
    fin: 50,
    niveaux: [0, 0.4, 1],
    courbes: [{ f: (t) => 1 - 0.6 * Math.exp(-t / 10), classe: "" }],
    simulees: bilan ? [bilan.attentes] : [],
    description: `Fonction de répartition de l’attente : nulle avant 0, elle saute à 0,4 en 0 puis croît vers 1.${bilan ? " La courbe simulée la suit de près." : ""}`,
    extra: (X, ligne) =>
      (aire ? `<polygon class="zone pleine" points="${[[0, 1], ...Array.from({ length: 51 }, (_, t) => [t, 1 - 0.6 * Math.exp(-t / 10)]), [50, 1]].map(([t, p]) => X(t).toFixed(1) + "," + Y(p).toFixed(1)).join(" ")}"/><text class="or" x="${X(3)}" y="${Y(0.87)}">aire = 6</text>` : "") +
      ligne([[-5, 0], [0, 0]], "theorie") +
      `<path class="saut" d="M${X(0)} ${Y(0)}V${Y(0.4)}"/><circle class="ouvert" cx="${X(0)}" cy="${Y(0)}" r="4"/><circle class="plein" cx="${X(0)}" cy="${Y(0.4)}" r="4"/>` +
      (bilan
        ? `<path class="seuil" d="M${X(-5)} ${Y(0.95)}H${X(bilan.marge)}V${Y(0)}"/><text class="or" x="${X(bilan.marge) + 6}" y="${Y(0.06)}">marge</text><text class="or" x="${X(-5) + 5}" y="${Y(0.95)}" dy="1.15em">0,95</text>`
        : ""),
  });
const alertes = (bilan) =>
  trace({
    fin: 50,
    niveaux: [0, 0.5, 1],
    courbes: [
      { f: (t) => 1 - Math.exp(-t / 6), classe: "premiere" },
      { f: (t) => (1 - Math.exp(-t / 10)) * (1 - Math.exp(-t / 15)), classe: "" },
    ],
    simulees: bilan ? [bilan.premieres, bilan.dernieres] : [],
    description: `Fonctions de répartition de la première alerte et de l’instant où les deux balises ont émis. La première est toujours au-dessus de la seconde.${bilan ? " Les courbes simulées les suivent de près." : ""}`,
  });
// Lecture sur la courbe : les quatre fonctions de répartition, sans légende. Le curseur
// montre où passe chaque courbe, sans écrire les probabilités : c’est au joueur de lire.
const FIN = 50, lois = [
  (t) => 1 - Math.exp(-t / 6),
  (t) => 1 - Math.exp(-t / 10),
  (t) => 1 - Math.exp(-t / 15),
  (t) => (1 - Math.exp(-t / 10)) * (1 - Math.exp(-t / 15)),
];
const dixiemes = [0.1, 0.3, 0.5, 0.7, 0.9];
const quatre = ({ solution } = {}) =>
  trace({
    fin: FIN,
    niveaux: [0, 0.2, 0.4, 0.6, 0.8, 1],
    courbes: lois.map((f, k) => ({ f, classe: solution && k === 3 ? "premiere" : "" })),
    description: solution
      ? "Les quatre fonctions de répartition. Celle de V est la plus basse ; elle atteint 0,9 vers 38 minutes."
      : "Quatre fonctions de répartition croissantes, sans légende, de 0 à 50 minutes.",
    extra: (X) =>
      dixiemes.map((p) => `<path class="grille" d="M${X(0)} ${Y(p)}H${X(FIN)}"/>`).join("") +
      (solution
        ? `<path class="seuil" d="M${X(0)} ${Y(0.9)}H${X(38)}V${Y(0)}"/>`
        : `<g class="curseur"><path class="seuil"/>${lois.map(() => `<circle class="lu" r="5"/>`).join("")}</g>`),
  });
// Glisser sur la figure ou déplacer le curseur remplit le champ, de demi en demi.
// lire : de l’abscisse du dessin à la valeur.
function suivre({ svg, curseur, champ, max, lire }) {
  const choisir = (t) => {
    champ.value = String(Math.round(2 * Math.min(max, Math.max(0, t))) / 2).replace(".", ",");
    champ.dispatchEvent(new Event("input", { bubbles: true }));
  };
  curseur.oninput = (ev) => {
    ev.stopPropagation();
    choisir(Number(curseur.value));
  };
  const viser = (ev) => choisir(lire(new DOMPoint(ev.clientX, ev.clientY).matrixTransform(svg.getScreenCTM().inverse()).x));
  svg.onpointerdown = (ev) => {
    svg.setPointerCapture(ev.pointerId);
    viser(ev);
  };
  svg.onpointermove = (ev) => svg.hasPointerCapture(ev.pointerId) && viser(ev);
}
// La halte du convoi, mission 3 : la route de 0 à 8 km, le convoi et la zone où un éclair
// le révèle. Le risque n’est jamais écrit : c’est au joueur de le calculer.
const GLISSER = "Faites glisser le convoi le long de la route.";
const HALTE = { max: 8, portee: 0.5, route: 2 };
const enX = (km) => 44 + 61 * km;
const camion = `<rect x="-17" y="-17" width="21" height="13" rx="2"/><path d="M6 -14h6l5 6v4H6z"/><circle cx="-10" cy="-3" r="4"/><circle cx="10" cy="-3" r="4"/>`;
const route = (y, contenu, nom) => `<svg viewBox="0 0 560 ${y + 36}" role="img" aria-label="${nom}">${contenu}<path class="pont" d="M${enX(0)} ${y}H556"/><path class="colline" d="M0 ${y}Q14 ${y - 34} 30 ${y - 14}T${enX(0)} ${y}Z"/>${Array.from({ length: HALTE.max + 1 }, (_, k) => `<path class="pont" d="M${enX(k)} ${y - 4}v8"/><text text-anchor="middle" x="${enX(k)}" y="${y + 28}">${k === HALTE.max ? k + " km" : k || "O"}</text>`).join("")}</svg>`;
// Étapes qui se lisent sur une figure : le curseur et le champ se suivent.
export const lectures = {
  "faisceau-halte": {
    nom: "Votre choix, au curseur ou au clavier",
    html: () => `<div class="lecture halte"><p class="regle"><b>20 points</b> au départ · <b>− 2</b> par kilomètre · <b>− 6</b> par tranche de 10 % de risque</p>${route(46, `<g class="convoi"><rect class="alerte" x="${-61 * HALTE.portee}" y="-34" width="${122 * HALTE.portee}" height="40"/><g class="camion">${camion}</g></g>`, "La route à l’est de O, de 0 à 8 km, et le convoi. Un éclair dans la bande colorée le révèle.")}<input type="range" min="0" max="${HALTE.max}" step="0.5" value="0" aria-label="Distance du convoi à O, en kilomètres"><p class="cout">${GLISSER}</p></div>`,
    brancher(racine, champ) {
      const svg = racine.querySelector("svg"), curseur = racine.querySelector("[type=range]");
      const placer = () => {
        const x = Number(champ.value.replace(",", ".")), choisi = champ.value.trim() !== "" && x >= 0 && x <= HALTE.max;
        svg.querySelector(".convoi").setAttribute("transform", `translate(${enX(choisi ? x : 0)} 46)`);
        svg.querySelector(".convoi").classList.toggle("attente", !choisi);
        curseur.value = choisi ? x : 0;
        const perdus = HALTE.route * x, texte = !choisi ? GLISSER
          : `${x ? `À ${fr(x, 1)} km de O : ${fr(perdus, 0)} point${perdus > 1 ? "s" : ""} perdu${perdus > 1 ? "s" : ""} en route` : "En O : rien de perdu en route"}. À vous de calculer le risque.`;
        curseur.setAttribute("aria-valuetext", texte);
        racine.querySelector(".cout").textContent = texte;
      };
      suivre({ svg, curseur, champ, max: HALTE.max, lire: (x) => (x - enX(0)) / 61 });
      champ.addEventListener("input", placer);
      placer();
    },
  },
  "max-lecture": {
    html: () => `<div class="lecture">${quatre()}<input type="range" min="0" max="${FIN}" step="0.5" value="0" aria-label="Durée en minutes, curseur du graphique"></div>`,
    brancher(racine, champ) {
      const svg = racine.querySelector("svg"), curseur = racine.querySelector("[type=range]");
      const X = (t) => g + (t / FIN) * (L - g - d);
      const placer = () => {
        const t = Number(champ.value.replace(",", "."));
        const visible = champ.value.trim() !== "" && t >= 0 && t <= FIN;
        svg.querySelector(".curseur").toggleAttribute("hidden", !visible);
        if (!visible) return;
        curseur.value = t;
        const hauteurs = lois.map((f) => f(t));
        curseur.setAttribute("aria-valuetext", `${fr(t, 1)} minutes ; hauteurs des quatre courbes : ${hauteurs.map((p) => fr(p, 2)).join(" ; ")}`);
        svg.querySelector(".curseur path").setAttribute("d", `M${X(t)} ${Y(0)}V${Y(1)}`);
        svg.querySelectorAll(".lu").forEach((c, k) => {
          c.setAttribute("cx", X(t));
          c.setAttribute("cy", Y(hauteurs[k]));
        });
      };
      suivre({ svg, curseur, champ, max: FIN, lire: (x) => ((x - g) / (L - g - d)) * FIN });
      champ.addEventListener("input", placer);
      placer();
    },
  },
};
const deux = "En jaune, la première alerte. En clair, l’instant où les deux balises ont émis.";

// Zones de la mission 4 : un carré de 240 de côté représente [-1, 1] × [-1, 1].
const zone = (gauche, titre, contenu) => {
  const x = (v) => (gauche + 120 + 120 * v).toFixed(1), y = (v) => (154 - 120 * v).toFixed(1);
  return `<text text-anchor="middle" x="${x(0)}" y="22">${titre}</text><rect class="zone" x="${x(-1)}" y="${y(1)}" width="240" height="240"/>${contenu(x, y)}`;
};
const dome = (x, y) => `<path class="zone pleine" d="M${x(-1)} ${y(0)}A120 120 0 0 1 ${x(1)} ${y(0)}Z"/>`;
const repere = (x, y, valeur, droite) => `<circle class="point" cx="${x(0.8)}" cy="${y(0.8)}" r="5"/><text class="or" text-anchor="${droite ? "start" : "end"}" x="${x(droite ? 0.87 : 0.72)}" y="${y(0.8)}" dy=".35em">${valeur}</text>`;
const temoin = () =>
  `<svg viewBox="0 0 560 290" role="img" aria-label="Le point de coordonnées 0,8 et 0,8 est hors du demi-disque. Le produit des marginales est positif dans toute la moitié nord du carré.">${
    zone(20, "Densité du couple", (x, y) => dome(x, y) + repere(x, y, "0", true))
  }${
    zone(300, "Produit des marginales", (x, y) => `<rect class="zone pleine" x="${x(-1)}" y="${y(1)}" width="240" height="120"/>` + repere(x, y, "0,292"))
  }</svg>`;
const proche = (b) => ([x]) => Math.abs(x - b.releve) < 0.1;
const nuage = (b, points) => (x, y) =>
  points.map((p) => `<circle class="${proche(b)(p) ? "point" : "tir"}" cx="${x(p[0])}" cy="${y(p[1])}" r="${proche(b)(p) ? 3 : 2}"/>`).join("");
const nuages = (b) =>
  `<svg viewBox="0 0 560 290" role="img" aria-label="Deux nuages de points. Quand X est proche de 0,8, Y parcourt tout le carré, mais ne dépasse pas 0,72 dans le demi-disque.">${
    zone(20, "Carré", nuage(b, b.carre))
  }${zone(300, "Demi-disque", (x, y) => dome(x, y) + nuage(b, b.demi)(x, y))}</svg>`;
function covariance(points) {
  const m = (f) => points.reduce((s, p) => s + f(p), 0) / points.length;
  return fr(m(([x, y]) => x * y) - m(([x]) => x) * m(([, y]) => y), 2).replace("-0", "−0").replace(/^−0$/, "0");
}

const tchebychev = (b) =>
  trace({
    fin: 400,
    niveaux: [0, 0.5, 1],
    courbes: [{ f: (n) => Math.min(1, 16 / n), classe: "" }],
    releves: [b.risques],
    description: "Risque d’erreur selon le nombre de mesures. Le risque observé reste sous la borne de Tchebychev et devient presque nul bien avant 320 mesures.",
    extra: (X) => `<path class="seuil" d="M${X(320)} ${Y(1)}V${Y(0)}"/><text class="or" text-anchor="end" x="${X(320) - 6}" y="${Y(0.8)}">320 mesures</text>`,
  });
// Un balayage par ligne : la case jaune est celle qui recouvre le pont.
const balayages = (u = 0.37, n = 12) => {
  const x = (v) => (40 + 500 * v).toFixed(1), y = (k) => 12 + (k - 1) * 20;
  const lignes = Array.from({ length: n }, (_, i) => i + 1).map((k) =>
    `<text text-anchor="end" x="32" y="${y(k) + 13}">${k % 2 ? k : ""}</text>` +
    Array.from({ length: k }, (_, j) => `<rect class="case ${Math.floor(u * k) === j ? "touche" : ""}" x="${x(j / k)}" y="${y(k)}" width="${(500 / k).toFixed(1)}" height="16"/>`).join("")).join("");
  return `<svg viewBox="0 0 560 ${y(n) + 28}" role="img" aria-label="Douze balayages de plus en plus fins. Sur chaque ligne, une seule case recouvre la position du pont.">${lignes}<path class="pont" d="M${x(u)} 4V${y(n) + 24}"/></svg>`;
};

// Mission 3 : huit angles régulièrement espacés de 10°, vus de l’émetteur.
const rayons = () => {
  const x = (v) => 50 + 80 * v, impacts = [1, 2, 3, 4, 5, 6, 7, 8].map((k) => Math.tan((k * Math.PI) / 18));
  return `<svg viewBox="0 0 560 176" role="img" aria-label="Huit éclairs partent de l’émetteur avec des angles réguliers. Leurs impacts sur la route sont serrés près de O, puis de plus en plus espacés.">
<path class="grille" d="M${x(0)} 40V120"/>${impacts.map((v) => `<path class="rayon" d="M${x(0)} 40L${x(v).toFixed(1)} 120"/><circle class="plein" cx="${x(v).toFixed(1)}" cy="120" r="4"/>`).join("")}<path class="pont" d="M20 120H545"/><circle class="plein" cx="${x(0)}" cy="40" r="6"/><text x="${x(0) + 12}" y="30">émetteur</text>${[0, 1, 2, 3, 4, 5, 6].map((k) => `<text text-anchor="middle" x="${x(k)}" y="146">${k || "O"}</text>`).join("")}<text text-anchor="end" x="545" y="168">km</text></svg>`;
};
// Histogramme en densité : l’aire compte aussi les valeurs hors du cadre.
const barres = (X, valeurs, debut, largeur, nombre, echelle = 1) =>
  Array.from({ length: nombre }, (_, k) => {
    const a = debut + k * largeur;
    const h = valeurs.filter((v) => v >= a && v < a + largeur).length / (valeurs.length * largeur * echelle);
    return `<rect class="barre" x="${X(a).toFixed(1)}" y="${Y(h).toFixed(1)}" width="${(X(a + largeur) - X(a)).toFixed(1)}" height="${(Y(0) - Y(h)).toFixed(1)}"/>`;
  }).join("");
const impacts = (b) =>
  trace({
    fin: 10,
    niveaux: [0, 0.5, 1],
    courbes: [{ f: (x) => 2 / (Math.PI * (1 + x * x)), classe: "" }],
    description: "Histogramme des impacts simulés et densité théorique. Les impacts sont nombreux près de O, puis de plus en plus rares, jusque très loin.",
    extra: (X) =>
      barres(X, b.impacts, 0, 0.5, 20) +
      `<path class="seuil" d="M${X(6.3138)} ${Y(1)}V${Y(0)}"/><text class="or" text-anchor="end" x="${X(6.3138) - 6}" y="${Y(0.8)}">90 % des éclairs</text>`,
  });

// Mission 8 : l’échelle verticale suit le plus haut saut de la moyenne.
const derive = (b) => {
  const haut = Math.max(...b.moyennes.map(([, m]) => m));
  const echelle = [4, 10, 20, 40, 100, 200, 400, 1000].find((e) => e >= haut) ?? 10 ** Math.ceil(Math.log10(haut));
  const reduire = (points) => points.map(([n, m]) => [Math.log10(n), Math.max(0, m) / echelle]);
  return trace({
    fin: Math.log10(b.n),
    graduation: (t) => (t === 4 ? "" : (10 ** t).toLocaleString("fr-FR")),
    echelle,
    niveaux: [0, 0.5, 1],
    courbes: [],
    releves: [reduire(b.moyennes)],
    description: "Moyennes cumulées selon le nombre de mesures. Celle d’un capteur ordinaire se stabilise à 1 km. Celle des impacts monte par sauts et ne se stabilise pas.",
    extra: (X, ligne) => ligne(reduire(b.temoin), "theorie"),
  });
};

// Mission 5 : densité de la somme, face à l’exponentielle de même moyenne.
const sommes = () =>
  trace({
    fin: 60,
    axe: [0, 10, 20, 30, 40, 50, 60],
    echelle: 0.05,
    niveaux: [0, 0.5, 1],
    courbes: [
      { f: (t) => Math.exp(-t / 20), classe: "premiere" },
      { f: (t) => (t / 100) * Math.exp(-t / 10) / 0.05, classe: "" },
    ],
    description: "Densité de la somme des deux attentes : nulle en 0, maximale à 10 minutes, puis décroissante. L’exponentielle de moyenne 20, elle, est maximale en 0.",
  });
const durees = (b) =>
  trace({
    debut: 50,
    fin: 90,
    axe: [50, 60, 70, 80, 90],
    echelle: 0.1,
    niveaux: [0, 0.5, 1],
    courbes: [{ f: (t) => Math.exp(-((t - 70) ** 2) / 50) / (5 * Math.sqrt(2 * Math.PI)) / 0.1, classe: "" }],
    description: "Histogramme des durées de route simulées et densité normale d’espérance 70 et d’écart type 5. La durée annoncée est à droite, près de 78 minutes.",
    extra: (X) =>
      barres(X, b.durees, 50, 2, 20, 0.1) +
      `<path class="seuil" d="M${X(b.annonce)} ${Y(1)}V${Y(0)}"/><text class="or" text-anchor="end" x="${X(b.annonce) - 6}" y="${Y(0.92)}">durée annoncée</text>`,
  });
// Mission 10 : loi binomiale exacte en bâtons, approximations par-dessus.
const comptages = (b) => {
  const gauss = (x, m, v) => Math.exp(-((x - m) ** 2) / (2 * v)) / Math.sqrt(2 * Math.PI * v);
  const bande = (haut, titre, valeurs, debut, x, largeur, max, contenu, pas) => {
    const y = (p) => (haut + 120 - (p / max) * 112).toFixed(1);
    return valeurs.map((p, k) => `<rect class="barre" x="${(x(k + debut) - largeur / 2).toFixed(1)}" y="${y(p)}" width="${largeur}" height="${(haut + 120 - y(p)).toFixed(1)}"/>`).join("") +
      contenu(y) + `<path class="pont" d="M20 ${haut + 120}H545"/><text text-anchor="end" x="545" y="${haut + 16}">${titre}</text>` +
      valeurs.map((_, k) => k + debut).filter((k) => k % pas === 0).map((k) => `<text text-anchor="middle" x="${x(k).toFixed(1)}" y="${haut + 140}">${k}</text>`).join("");
  };
  const courbe = (x, y, a, z, m, v, classe) =>
    `<polyline class="theorie ${classe}" points="${Array.from({ length: 101 }, (_, i) => a + (i * (z - a)) / 100).map((t) => x(t).toFixed(1) + "," + y(gauss(t, m, v))).join(" ")}"/>`;
  const xa = (k) => 100 + 56 * k, xb = (k) => 30 + 10 * (k - b.debut);
  let poisson = Math.exp(-2);
  const points = b.balises.map((_, k) => (k ? (poisson *= 2 / k) : poisson));
  return `<svg viewBox="0 0 560 312" role="img" aria-label="En haut, le nombre de balises en panne : la loi de Poisson suit les valeurs exactes, la loi normale s’en écarte et déborde sous zéro. En bas, le nombre de caisses abîmées : la loi normale suit les valeurs exactes.">${
    bande(6, "Balises en panne", b.balises, 0, xa, 40, 0.3, (y) => courbe(xa, y, -1.4, 7, 2, 1.992, "premiere") + points.map((p, k) => `<circle class="plein" cx="${xa(k)}" cy="${y(p)}" r="5"/>`).join(""), 1)
  }${
    bande(162, "Caisses abîmées", b.caisses, b.debut, xb, 9, 0.075, (y) => courbe(xb, y, b.debut, 70, 45, 36, "premiere") + `<path class="seuil" d="M${xb(b.stock + 0.5)} 190V282"/><text class="or" x="${xb(b.stock + 0.5) + 6}" y="212">${b.stock} caisses</text>`, 10)
  }</svg>`;
};
// Mission 6 : ce que produit une formule, face à la loi voulue.
const tirees = {
  attentes: (v) =>
    trace({
      debut: -5,
      fin: 50,
      axe: [0, 10, 20, 30, 40, 50],
      niveaux: [0, 0.4, 1],
      courbes: [{ f: (t) => 1 - 0.6 * Math.exp(-t / 10), classe: "" }],
      simulees: [v],
      description: `Fonction de répartition de ${v.length} attentes simulées, de ${fr(v[0], 1)} à ${fr(v.at(-1), 1)} minutes, face à celle de l’attente au barrage.`,
      extra: (X, ligne) => ligne([[-5, 0], [0, 0], [0, 0.4]], "theorie"),
    }),
  impacts: (v) => {
    const echelle = v.at(-1) > 0.5 ? 1 : 2;
    return trace({
      fin: 10,
      echelle,
      niveaux: [0, 0.5, 1],
      courbes: [{ f: (x) => 2 / (Math.PI * (1 + x * x)) / echelle, classe: "" }],
      description: `Histogramme de ${v.length} impacts simulés, jusqu’à ${fr(v.at(-1), 1)} km, face à la densité de l’impact.`,
      extra: (X) => barres(X, v, 0, 0.5, 20, echelle),
    });
  },
  points: (v) => {
    const x = (t) => (280 + 120 * t).toFixed(1);
    const haut = Math.max(...v.map(([, b]) => b)) > 1 ? 252 : 132;
    const y = (t) => (haut - 120 * t).toFixed(1);
    return `<svg viewBox="0 0 560 ${haut + 10}" role="img" aria-label="${v.length} points simulés, face au demi-disque de rayon 1 km. Le plus lointain est à ${fr(Math.max(...v.map((p) => Math.hypot(...p))), 1)} km du centre.">${dome(x, y)}${v.map((p) => `<circle class="tir" cx="${x(p[0])}" cy="${y(p[1])}" r="2"/>`).join("")}</svg>`;
  },
};
const voulue = {
  attentes: "En clair, la fonction de répartition voulue, en minutes.",
  impacts: "En clair, la densité voulue, par kilomètre.",
  points: "Le demi-disque est la zone de la cible.",
};
export const essai = ({ type, valeurs }) =>
  figure(tirees[type](valeurs), `Votre formule, en bleu, sur ${valeurs.length} tirages. ${voulue[type]}`);
const bonne = ({ type, valeurs }) =>
  figure(tirees[type](valeurs), `La bonne formule, en bleu, sur ${valeurs.length} tirages. ${voulue[type]}`);
const cibles = (b) =>
  `<svg viewBox="0 0 560 176" role="img" aria-label="Deux nuages de points dans un demi-disque. Avec la racine de U, ils sont répartis partout. Avec U, ils s’entassent près du centre.">${
    [[20, "Rayon √U", b.juste], [300, "Rayon U", b.sergent]].map(([gauche, titre, points]) => {
      const x = (t) => (gauche + 120 + 120 * t).toFixed(1), y = (t) => (164 - 120 * t).toFixed(1);
      return `<text text-anchor="middle" x="${x(0)}" y="24">${titre}</text>${dome(x, y)}${points.map((p) => `<circle class="${Math.hypot(...p) <= 0.5 ? "point" : "tir"}" cx="${x(p[0])}" cy="${y(p[1])}" r="2"/>`).join("")}`;
    }).join("")
  }</svg>`;
const proches = (points) => part(points.filter((p) => Math.hypot(...p) <= 0.5).length, points.length);
// Mission 11 : le terrain de 1 km de côté, la zone et le rectangle de la carte.
const terrain = (points = []) => {
  const x = (t) => (120 + 320 * t).toFixed(1), y = (t) => (328 - 320 * t).toFixed(1);
  const arc = (cy, r, a, b) =>
    Array.from({ length: 61 }, (_, k) => a + (k * (b - a)) / 60).map((t) => {
      const u = 0.5 + r * Math.cos(t);
      return x(u) + "," + y(cy + r * Math.sin(t) + 0.02 * Math.sin(20 * u));
    });
  const a = Math.asin(0.1 / 0.25), b = Math.asin(0.5 / 0.55);
  const bord = [...arc(0.5, 0.25, a, Math.PI - a), ...arc(0.1, 0.55, Math.PI - b, b)].join(" ");
  return `<svg viewBox="0 0 560 336" role="img" aria-label="Terrain carré de 1 km de côté. La zone en croissant tient dans un rectangle de 500 mètres sur 200 mètres.${points.length ? ` ${points.length} points sont répartis au hasard sur le terrain.` : ""}"><rect class="zone" x="${x(0)}" y="${y(1)}" width="320" height="320"/>${points.map(([u, v, oui]) => `<circle class="${oui ? "point" : "tir"}" cx="${x(u / 1000)}" cy="${y(v / 1000)}" r="${oui ? 3 : 1.6}"/>`).join("")}<polygon class="zone pleine" points="${bord}"/><rect class="seuil" x="${x(0.25)}" y="${y(0.775)}" width="160" height="64"/></svg>`;
};
const proportions = (b) => {
  const e = 0.08;
  return trace({
    fin: b.n,
    axe: [0, 6000, 12000, 18000],
    graduation: (t) => t.toLocaleString("fr-FR"),
    echelle: 100 * e,
    niveaux: [0, 0.5, 1],
    courbes: [{ f: () => b.aire / e, classe: "" }],
    releves: [b.releves.map(([n, m]) => [n, Math.min(1, m / e)])],
    description: "Proportion de points dans la zone selon le nombre de tirages. Elle se stabilise près de la vraie valeur, bien à l’intérieur de la marge de 0,01.",
    extra: (X) => [-0.01, 0.01].map((d) => `<path class="seuil" d="M${X(0)} ${Y((b.aire + d) / e)}H${X(b.n)}"/>`).join(""),
  });
};
// Mission 9 : erreur moyenne de 64 mesures, une bande par sorte d’appareil.
const erreurs = (b) => {
  const x = (v) => (20 + ((v + 1) / 3) * 520).toFixed(1);
  const bande = (haut, titre, { classes }) => {
    const y = (c) => ((c / Math.max(...classes)) * 92).toFixed(1);
    return `<text x="${x(0.62)}" y="${haut + 22}">${titre}</text>` +
      classes.map((c, k) => {
        const v = k / 10 - 1;
        const dehors = v >= 0.499 || v < -0.501;
        return c ? `<rect class="${dehors ? "case touche" : "barre"}" x="${x(v)}" y="${(haut + 100 - Math.max(2, y(c))).toFixed(1)}" width="17" height="${Math.max(2, y(c))}"/>` : "";
      }).join("") +
      `<path class="pont" d="M${x(-1)} ${haut + 100}H${x(2)}"/>${[-0.5, 0.5].map((v) => `<path class="seuil" d="M${x(v)} ${haut}V${haut + 100}"/>`).join("")}`;
  };
  return `<svg viewBox="0 0 560 262" role="img" aria-label="Erreurs moyennes de séries de 64 mesures. Avec un bruit normal, presque toutes restent entre moins 0,5 et 0,5 mètre. Avec des pics rares, un second groupe apparaît au-delà de 0,5 mètre.">${bande(4, "Bruit normal", b.regulier)}${bande(126, "Pics rares", b.rares)}${[-1, -0.5, 0, 0.5, 1, 1.5, 2].map((v) => `<text text-anchor="middle" x="${x(v)}" y="248">${v.toLocaleString("fr-FR").replace("-", "−")}</text>`).join("")}</svg>`;
};

// Correction de la halte : les points selon la distance, puis 200 éclairs sur la route.
const compromis = ({ x, portee, notes, impacts }) => {
  const y = (s) => 118 - 9 * s, note = notes.find(([g]) => g === x)[1], base = 268;
  const vus = impacts.filter((v) => Math.abs(v - x) <= portee).length, loin = impacts.filter((v) => v > 8.2).length;
  const svg = route(base, `<rect class="bonne" x="${enX(2.5)}" y="14" width="${enX(4) - enX(2.5)}" height="${y(-11) - 8}"/>${[-10, 0, 10].map((s) => `<path class="grille" d="M${enX(0)} ${y(s)}H${enX(8)}"/><text text-anchor="end" x="${enX(0) - 6}" y="${y(s) + 5}">${String(s).replace("-", "−")}</text>`).join("")}
<polyline class="theorie" points="${notes.map(([g, s]) => enX(g) + "," + y(s).toFixed(1)).join(" ")}"/>${notes.map(([g, s]) => `<circle class="note" cx="${enX(g)}" cy="${y(s).toFixed(1)}" r="3"/>`).join("")}<path class="seuil" d="M${enX(x)} ${y(note).toFixed(1)}V${base}"/><circle class="choix" cx="${enX(x)}" cy="${y(note).toFixed(1)}" r="7"/>
${impacts.filter((v) => v <= 8.2).map((v) => `<path class="eclair ${Math.abs(v - x) <= portee ? "vu" : ""}" d="M${enX(v).toFixed(1)} ${base - 34}V${base - 2}"/>`).join("")}`, `Points selon la distance de la halte : ${notes.map(([g, s]) => `${fr(g, 1)} km, ${fr(s, 1)}`).join(" ; ")}.`);
  return figure(svg, `En haut, les points selon la distance ; le point jaune est votre choix, la bande claire les meilleures places. Sur la route, $200$ éclairs simulés : $${vus}$ auraient révélé le convoi (en jaune), ${loin ? `$${loin}$ sont tombés trop loin pour figurer ici` : "aucun n’est tombé au-delà du dessin"}.`);
};

// Figure jointe à l’explication d’une étape terminée.
export const figures = {
  repartition: () => figure(attente(), "La fonction de répartition de l’attente, en minutes."),
  "faisceau-halte": compromis,
  "faisceau-densite": () =>
    figure(rayons(), "Huit éclairs séparés de 10° chacun. Les angles sont réguliers, pas les impacts."),
  "depart-densite": () =>
    figure(sommes(), "En clair, la densité de $S$, par minute. En jaune, l’exponentielle de même moyenne, $20$ minutes."),
  "simulateur-attente": bonne,
  "simulateur-impact": bonne,
  "simulateur-rayon": bonne,
  "simulateur-couple": ({ valeurs }) =>
    figure(tirees.points(valeurs), `Le simulateur du sergent, sur ${valeurs.length} tirages : un seul $U$ pour le rayon et pour l’angle.`),
  "croissant-borne": () =>
    figure(terrain(), "Le terrain, la zone et le rectangle de $500$ m sur $200$ m, en pointillé."),
  "demi-independance": () =>
    figure(temoin(), "Zones où chaque fonction est positive. Au point (0,8 ; 0,8), la densité du couple vaut 0 et le produit des marginales 0,292."),
  "pont-trajectoire": () =>
    figure(balayages(), "Un balayage par ligne, le trait vertical est le pont. L’écho le recouvre (en jaune) une fois par ligne : de plus en plus rarement, mais toujours."),
  moyenne: () => figure(attente(undefined, true), "L’aire colorée, entre $F$ et la hauteur $1$, vaut $\\mathrm{E}(T)=6$ minutes. Elle se prolonge au-delà de $50$ minutes."),
  "max-lecture": () =>
    figure(quatre({ solution: true }), "De gauche à droite : $U$, $T_A$, $T_B$, puis $V$ en jaune, qui atteint $0{,}9$ vers $38$ minutes."),
};
// Figure du bilan d’une mission.
export const bilans = {
  barrage: (b) =>
    figure(attente(b), `En clair, la fonction de répartition. En bleu, ${b.attentes.length} passages simulés : ${part(b.attentes.filter((t) => t > b.marge).length, b.attentes.length)} dépassent la marge, pour 5 % attendus.`),
  pont: (b) =>
    figure(tchebychev(b), `Risque d’une erreur d’au moins 0,5 m selon le nombre de mesures. En clair, la borne de Tchebychev. En bleu, la part observée sur ${b.series} séries simulées, avec un bruit gaussien. La garantie vaut pour toutes les lois du bruit, mais elle est prudente.`),
  faisceau: (b) =>
    figure(impacts(b), `En clair, la densité, par kilomètre. En bleu, ${b.impacts.length} éclairs simulés : ${part(b.impacts.filter((x) => x > 10).length, b.impacts.length)} tombent à plus de 10 km, hors du graphique. Le plus lointain est à ${fr(b.impacts.at(-1), 0)} km.`),
  depart: (b) =>
    figure(durees(b), `En clair, la densité de la durée de route, par minute. En bleu, ${b.durees.length.toLocaleString("fr-FR")} trajets simulés : ${part(b.durees.filter((x) => x > b.annonce).length, b.durees.length)} dépassent la durée annoncée, pour 5 % prévus.`),
  materiel: (b) =>
    figure(comptages(b), `En bleu, les probabilités exactes. En jaune, la loi normale de mêmes espérance et variance ; en clair, la loi de Poisson. Pour les balises, seule la loi de Poisson convient ; pour les caisses, la loi normale suffit.`),
  simulateur: (b) =>
    figure(cibles(b), `${b.juste.length} cibles simulées par formule. En jaune, celles à moins de 500 m du centre : ${proches(b.juste)} avec $\\sqrt U$, ${proches(b.sergent)} avec $U$, pour 25 % prévus.`),
  croissant: (b) =>
    figure(terrain(b.points), `Les ${b.points.length.toLocaleString("fr-FR")} premiers points d’une nouvelle série. En jaune, ceux qui tombent dans la zone.`) +
    figure(proportions(b), `En bleu, la proportion au fil de cette série, en % : ${part(b.touches, b.n)} après ${b.n.toLocaleString("fr-FR")} tirages. En clair, la vraie valeur, ${part(b.aire, 1)}, que l’équipe ne connaît pas. En pointillé, la marge de 0,01, soit un point. L’erreur est bien plus petite que la garantie : Tchebychev est prudent, mais ici cela ne coûte rien.`),
  appareil: (b) =>
    figure(erreurs(b), `Erreur, en mètres, de la moyenne de 64 mesures, sur ${b.series.toLocaleString("fr-FR")} séries simulées par appareil. En jaune, les erreurs d’au moins 0,5 m : ${part(b.regulier.risque * b.series, b.series)} des séries avec un bruit normal, ${part(b.rares.risque * b.series, b.series)} avec des pics rares. Les deux appareils ont pourtant le même écart type.`),
  menteur: (b) =>
    figure(derive(b), `Moyenne, en kilomètres, selon le nombre de mesures, multiplié par dix à chaque graduation. En bleu, les impacts : la moyenne redescend parfois, puis un éclair plus lointain la relance. Après ${b.n.toLocaleString("fr-FR")} éclairs, elle est à ${fr(b.moyennes.at(-1)[1], 1)} km, et le plus lointain est tombé à ${Math.round(b.maximum).toLocaleString("fr-FR")} km. En clair, un capteur ordinaire, qui se stabilise à 1 km. La médiane des impacts, elle, vaut ${fr(b.mediane, 2)} km.`),
  cible: (b) =>
    figure(nuages(b), `${b.carre.length} cibles simulées par zone. En jaune, celles dont $X$ est proche de 0,8 : dans le carré, $Y$ peut prendre toutes ses valeurs ; dans le demi-disque, $Y$ ne dépasse pas 0,72. Covariances simulées : ${covariance(b.carre)} et ${covariance(b.demi)}.`),
  balises: (b) =>
    figure(alertes(b), `${deux} En bleu, ${b.premieres.length} nuits simulées : la balise A émet la première dans ${part(b.deA, b.premieres.length)} des cas, pour 60 % attendus.`),
};
