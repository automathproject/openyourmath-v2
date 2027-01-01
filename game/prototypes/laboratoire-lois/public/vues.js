// Ce que montre chaque étape ouverte.
// bouton : son essai. exige : [variable indispensable, message]. rappel(atelier) : une ligne d’énoncé.
// essayer(f) : l’expérience ; dessiner(zone, essai, atelier) : ses figures.
import { lire, VARIABLES } from "./formule.js";
import { aireSousCourbe, courbeEssai, histogramme, horsCadre, impacts, intervalles, inverser, lectureInverse, lectureReguliere, moyennesCourantes, nuage, terrain, tests } from "./figures.js";
import { attente, cauchy, densiteNormale, ecartNormal, integrale, largeurCentrale, moyennes, normale, repartitionNormale, resumes } from "./lois.js";
import { math } from "./kit/math.js";

const TIRAGES = 10_000;
const entier = (n) => n.toLocaleString("fr-FR");
const fr = (x, n = 2) => (Number.isFinite(x) ? x.toLocaleString("fr-FR", { minimumFractionDigits: n, maximumFractionDigits: n }).replace(/^-(?=0(,0*)?$)/, "") : "non définie");
const pourcent = (p, n = 1) => fr(100 * p, n) + "\u00a0%";
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? "s" : ""}`;
const moyenne = (v) => v.reduce((s, x) => s + x, 0) / (v.length || 1);
const ecartType = (v, m = moyenne(v)) => Math.sqrt(moyenne(v.map((x) => (x - m) ** 2)));
const formuleDe = (atelier, id) => atelier.etapes.find((e) => e.id === id).correction.formule;
const legende = (...lignes) => `<div class="legende">${lignes.filter(Boolean).map(([classe, texte]) => `<span><i class="${classe}"></i>${texte}</span>`).join("")}</div>`;
// lignes : tableaux de cellules ; vue : rang de la ligne affichée ; but : dernière ligne de référence.
const tableau = (entetes, lignes, { vue, but } = {}) => `<div class="tableau"><table class="mesures">${entetes ? `<thead><tr>${entetes.map((t) => `<th>${t}</th>`).join("")}</tr></thead>` : ""}<tbody>${[...lignes, ...(but ? [but] : [])]
  .map((l, k) => `<tr${k === vue ? ' class="vue"' : l === but ? ' class="but"' : ""}>${l.map((c) => `<td>${c}</td>`).join("")}</tr>`)
  .join("")}</tbody></table></div>`;
const dehors = (valeurs, cadre) => {
  const n = horsCadre(valeurs, cadre);
  return n ? `<small>${pluriel(n, "valeur")} hors du cadre, mais dans tous les calculs.</small>` : "";
};

// ---- Atelier 1 ------------------------------------------------------------

const uniforme = {
  bouton: `Tirer ${entier(TIRAGES)} heures`,
  exige: ["U", "Votre formule ne contient pas $U$ : elle donnerait toujours la même valeur."],
  essayer: (f) => ({ valeurs: Array.from({ length: TIRAGES }, () => f(Math.random())) }),
  dessiner(zone, essai, atelier) {
    const [a, b] = atelier.situation.bornes;
    const cadre = { debut: 0, fin: 60, classes: 60, pasX: 10, hauteur: 0.06, plafond: 0.3, support: [a, b], densite: () => 1 / (b - a), nom: "X, en minutes après 8 h", description: "Histogramme de vos heures et densité à obtenir" };
    const finies = essai?.valeurs.filter(Number.isFinite);
    zone.innerHTML = `<figure><figcaption>${essai ? `Vos heures d’arrivée : ${math(essai.tex)}` : "Vos heures d’arrivée s’afficheront ici"}</figcaption>
 ${histogramme(finies, cadre)}${legende(["", "densité à obtenir"], essai && ["b", "vos tirages"])}
 ${essai ? tableau(["", "Vos tirages", "Loi voulue"], [
   ["Plus petite valeur", fr(Math.min(...finies), 1), `≥ ${a}`],
   ["Plus grande valeur", fr(Math.max(...finies), 1), `≤ ${b}`],
   ["Moyenne", fr(moyenne(finies), 1), fr((a + b) / 2, 1)],
   ["Entre 8 h 20 et 8 h 25", pourcent(finies.filter((x) => x >= 20 && x <= 25).length / TIRAGES), pourcent(5 / (b - a))],
 ]) + dehors(finies, cadre) : ""}</figure>`;
  },
};

const EQUIPES = [["A", (u) => u < 0.2], ["B", (u) => u > 0.8], ["C", (u) => u > 0.4 && u < 0.6]];
let vehicules;
const bernoulli = {
  dessiner(zone) {
    vehicules ??= Array.from({ length: TIRAGES }, Math.random);
    zone.innerHTML = `<figure class="etroite"><figcaption>Les mêmes 60 véhicules pour chaque équipe</figcaption>${tests(vehicules.slice(0, 60), EQUIPES)}<small>Point plein : véhicule contrôlé.</small></figure>
 <p>Proportion de véhicules contrôlés :</p>
 ${tableau(["n", "Équipe A", "Équipe B", "Équipe C"], [100, 1000, TIRAGES].map((n) => [entier(n), ...EQUIPES.map(([, test]) => fr(vehicules.slice(0, n).filter(test).length / n, 4))]))}`;
  },
};

// Largeur des classes et bord gauche : chaque classe est centrée sur des proportions possibles.
const PROPORTIONS = new Map([[10, [0.1, -0.05]], [50, [0.02, -0.05]], [100, [0.01, -0.055]], [1000, [0.005, -0.0525]]]);
const TAILLES_K = [...PROPORTIONS.keys()], SIMULATIONS = 5000;
let nK = 50, proportions;
const proportion = {
  bouton: "Comparer aux simulations",
  exige: ["n", "Votre formule ne contient pas $n$ : l’écart type serait le même pour $10$ et pour $1\\,000$ véhicules."],
  essayer: () => ({ tirages: new Map(TAILLES_K.map((n) => [n, Math.floor(SIMULATIONS * Math.random())])) }),
  dessiner(zone, essai, atelier) {
    const { p } = atelier.situation;
    proportions ??= new Map(TAILLES_K.map((n) => [n, moyennes(SIMULATIONS, n, () => (Math.random() < p ? 1 : 0))]));
    const valeurs = proportions.get(nK), [largeur, debut] = PROPORTIONS.get(nK), classes = Math.round((0.6 - 2 * debut) / largeur);
    const cadre = { debut, fin: debut + classes * largeur, classes, pasX: 0.1, hauteur: 2, trait: p, nom: "proportion K/n", description: `Histogramme de ${SIMULATIONS} proportions pour n = ${nK}` };
    const une = essai && valeurs[essai.tirages.get(nK)], sigma = essai?.f(nK);
    zone.innerHTML = `<figure><figcaption>${entier(SIMULATIONS)} simulations de n véhicules</figcaption>
 ${choisirN(TAILLES_K, nK)}${histogramme(valeurs, cadre)}${legende(["b", `proportions pour n = ${entier(nK)}`], ["c", "valeur visée, 0,2"])}
 ${tableau(["n", "Écart type observé", ...(essai ? ["Votre formule", "À moins de 2 σ de 0,2"] : [])], TAILLES_K.map((n) => {
   const v = proportions.get(n), s = essai?.f(n);
   return [entier(n), fr(ecartType(v), 4), ...(essai ? [fr(s, 4), Number.isFinite(s) ? pourcent(v.filter((x) => Math.abs(x - p) <= 2 * s).length / SIMULATIONS) : "–"] : [])];
 }), { vue: TAILLES_K.indexOf(nK) })}
 ${sigma > 0 ? `<p>Une simulation au hasard, n = ${entier(nK)} : proportion ${fr(une, 3)}, soit un écart de ${fr(Math.abs(une - p) / sigma, 1)} fois votre écart type.</p>` : ""}</figure>`;
    brancherN(zone, (n) => {
      nK = n;
      proportion.dessiner(zone, essai, atelier);
    });
  },
};

// ---- Atelier 2 ------------------------------------------------------------

// Vingt valeurs de U régulièrement espacées, lues sur la courbe de F, et une fenêtre d’une demi-minute.
const REGULIERES = Array.from({ length: 20 }, (_, k) => (k + 0.5) / 20), FENETRE = 0.5;
let depart = 0;
const lecture = {
  dessiner(zone, _, atelier) {
    const F = lire(atelier.situation.repartition, VARIABLES.t).evaluer;
    const points = REGULIERES.map((v) => [v, inverser(F, v)]);
    zone.innerHTML = `<figure class="etroite"><figcaption>20 valeurs de U, lues sur la courbe de F</figcaption><div id="reguliere"></div>
 <label for="depart" id="valeurFenetre"></label><input id="depart" type="range" min="0" max="2.5" step="0.1" value="${depart}"></figure>`;
    const curseur = zone.querySelector("#depart");
    const montrer = () => {
      depart = Number(curseur.value);
      const [a, b] = [depart, depart + FENETRE], n = points.filter(([, t]) => t >= a && t < b).length;
      zone.querySelector("#reguliere").innerHTML = lectureReguliere(F, points, [a, b]);
      zone.querySelector("#valeurFenetre").textContent = `De ${fr(a, 1)} à ${fr(b, 1)} min : ${pluriel(n, "instant")} sur 20. Bande sur l’axe de U : de ${fr(F(a))} à ${fr(F(b))}.`;
    };
    curseur.oninput = montrer;
    montrer();
  },
};

let u = 0.6;
const simulateur = {
  bouton: `Tirer ${entier(TIRAGES)} attentes`,
  exige: ["U", "Votre formule ne contient pas $U$ : elle donnerait toujours la même valeur."],
  essayer: (f) => ({ valeurs: Array.from({ length: TIRAGES }, () => f(Math.random())) }),
  dessiner(zone, essai, atelier) {
    const { densite, esperance } = atelier.situation;
    const F = lire(atelier.situation.repartition, VARIABLES.t).evaluer;
    const cadre = { debut: -1, fin: 3, classes: 40, pasX: 0.5, hauteur: 2.25, plafond: 6, support: [0, 3], densite: lire(densite, VARIABLES.t).evaluer, nom: "t, en minutes", description: "Histogramme de vos attentes et densité à obtenir" };
    zone.innerHTML = `<figure><figcaption>${essai ? `Vos attentes : ${math(essai.tex)}` : "Vos attentes s’afficheront ici"}</figcaption>
 ${histogramme(essai?.valeurs, cadre)}${legende(["", "densité à obtenir"], essai && ["b", "vos tirages"])}${essai ? mesuresAttente(essai.valeurs, esperance, F, cadre) : ""}</figure>
 <figure><figcaption>Lire un tirage sur la courbe de F</figcaption><div id="inverse"></div>
 <label for="u" id="valeurU"></label><input id="u" type="range" min="0.01" max="0.99" step="0.01" value="${u}"></figure>`;
    const curseur = zone.querySelector("#u");
    const lireTirage = () => {
      u = Number(curseur.value);
      const t = inverser(F, u);
      zone.querySelector("#inverse").innerHTML = lectureInverse(F, u, t);
      zone.querySelector("#valeurU").textContent = `U = ${fr(u)} : la courbe donne t = ${fr(t)} min${essai ? `, votre formule donne ${fr(essai.f(u))} min` : ""}`;
    };
    curseur.oninput = lireTirage;
    lireTirage();
  },
};
function mesuresAttente(valeurs, esperance, F, cadre) {
  const finies = valeurs.filter(Number.isFinite), n = valeurs.length;
  const part = (test) => pourcent(finies.filter(test).length / n);
  const absentes = n - finies.length;
  return `${tableau(["", "Vos tirages", "Loi voulue"], [
    ["Attente moyenne", fr(moyenne(finies)) + " min", fr(esperance) + " min"],
    ["Attentes de plus de 1 min", part((x) => x > 1), pourcent(1 - F(1))],
    ["Attentes négatives", part((x) => x < 0), pourcent(0)],
  ])}
 ${absentes ? `<p>${pluriel(absentes, "tirage")} sans valeur : la formule n’est pas définie pour tous les U.</p>` : ""}${dehors(finies, cadre)}`;
}

const aberrantes = {
  bouton: `Tirer ${entier(TIRAGES)} mesures`,
  exige: uniforme.exige,
  rappel: () => "Densité : $f(x)=\\dfrac{1}{\\pi(1+x^2)}$ pour $x\\in\\mathbb{R}$",
  essayer: uniforme.essayer,
  dessiner(zone, essai, atelier) {
    const densite = lire(atelier.situation.densiteCauchy, { lettres: ["x"], ailleurs: {} }).evaluer;
    const cadre = { debut: -20, fin: 20, classes: 80, pasX: 5, hauteur: 0.35, plafond: 1.2, densite, nom: "mesure X", description: "Histogramme de vos mesures et densité à obtenir" };
    const finies = essai?.valeurs.filter(Number.isFinite);
    const entre = (m) => finies.filter((x) => Math.abs(x) <= m).length / TIRAGES, exacte = (m) => integrale(densite, -m, m, 4000);
    zone.innerHTML = `<figure><figcaption>${essai ? `Vos mesures : ${math(essai.tex)}` : "Vos mesures s’afficheront ici"}</figcaption>
 ${histogramme(finies, cadre)}${legende(["", "densité à obtenir"], essai && ["b", "vos tirages"])}
 ${essai ? tableau(["", "Vos tirages", "Loi voulue"], [
   ["Valeurs positives", pourcent(finies.filter((x) => x > 0).length / TIRAGES), pourcent(0.5)],
   ["Entre −1 et 1", pourcent(entre(1)), pourcent(exacte(1))],
   ["Hors de [−20 ; 20]", pourcent(1 - entre(20)), pourcent(1 - exacte(20))],
   ["Plus grand écart à 0", fr(Math.max(...finies.map(Math.abs)), 1), "sans limite"],
 ]) : ""}</figure>`;
  },
};

// ---- Atelier 3 ------------------------------------------------------------

const TAILLES = [1, 2, 5, 10, 30, 100];
const CADRE_Z = { debut: -4, fin: 4, classes: 40, hauteur: 0.5, plafond: 2, densite: densiteNormale, nom: "valeur de Z", description: "Histogramme de Z et densité de la loi normale centrée réduite" };
const choisirN = (tailles, n) => `<div class="valeurs" role="group" aria-label="Nombre n de tirages"><span>n =</span>${tailles.map((k) => `<button type="button" data-n="${k}" aria-pressed="${k === n}">${entier(k)}</button>`).join("")}</div>`;
// Redessine à chaque choix de n, sans perdre le clavier.
function brancherN(zone, choisir) {
  for (const b of zone.querySelectorAll("[data-n]"))
    b.onclick = () => {
      choisir(Number(b.dataset.n));
      zone.querySelector(`[data-n="${b.dataset.n}"]`).focus();
    };
}
const attenteMinutes = () => attente() / 2;
const simulerMoyennes = () => new Map(TAILLES.map((n) => [n, moyennes(TIRAGES, n, attenteMinutes)]));

let nZ = 5;
const standardiser = {
  bouton: "Simuler",
  exige: ["M", "Votre formule ne contient pas $M$ : elle ne dépend pas des attentes observées."],
  essayer: (f) => ({ lois: new Map([...simulerMoyennes()].map(([n, ms]) => [n, Array.from(ms, (m) => f(m, n))])) }),
  dessiner(zone, essai, atelier) {
    const valeurs = essai?.lois.get(nZ).filter(Number.isFinite);
    zone.innerHTML = `<figure><figcaption>${essai ? `${entier(TIRAGES)} valeurs de Z : ${math(essai.tex)}` : "Vos valeurs de Z s’afficheront ici"}</figcaption>
 ${choisirN(TAILLES, nZ)}${histogramme(valeurs, CADRE_Z)}${legende(["", "densité de la loi normale N(0, 1)"], essai && ["b", `Z pour n = ${nZ}`])}
 ${essai ? tableau(["n", "Moyenne", "Écart type", "Hors de ±1,96"], TAILLES.map((n) => {
   const toutes = essai.lois.get(n), v = toutes.filter(Number.isFinite);
   return [n, fr(moyenne(v)), fr(ecartType(v)), pourcent(v.filter((z) => Math.abs(z) > 1.96).length / toutes.length)];
 }), { vue: TAILLES.indexOf(nZ), but: ["N(0, 1)", fr(0), fr(1), pourcent(0.05)] }) + dehors(valeurs, CADRE_Z) : ""}</figure>`;
    brancherN(zone, (n) => {
      nZ = n;
      standardiser.dessiner(zone, essai, atelier);
    });
  },
};

let nB = 1, tiragesZ;
const borne = {
  bouton: "Placer la borne",
  dessiner(zone, essai, atelier) {
    const Z = lire(formuleDe(atelier, "standardiser"), VARIABLES.Mn).evaluer;
    tiragesZ ??= new Map([...simulerMoyennes()].map(([n, ms]) => [n, Array.from(ms, (m) => Z(m, n))]));
    const b = essai?.f(nB);
    zone.innerHTML = `<figure><figcaption>${entier(TIRAGES)} valeurs de Z</figcaption>
 ${choisirN(TAILLES, nB)}${histogramme(tiragesZ.get(nB), { ...CADRE_Z, trait: b })}${legende(["", "densité de la loi normale N(0, 1)"], ["b", `Z pour n = ${nB}`], essai && ["c", b < CADRE_Z.debut || b > CADRE_Z.fin ? `votre borne, ${fr(b)}, est hors du cadre` : `votre borne, ${fr(b)}`])}
 <p>Plus grand écart entre P(Z ≤ z) et Φ(z) : <b>${fr(ecartNormal(nB), 3)}</b> pour n = ${nB}.</p>
 ${essai ? tableau(["n", "Votre borne", "Plus petit Z tiré", "Part de N(0, 1) sous la borne"], TAILLES.map((n) => [n, fr(essai.f(n)), fr(Math.min(...tiragesZ.get(n))), Number.isFinite(essai.f(n)) ? pourcent(repartitionNormale(essai.f(n)), 2) : "–"]), { vue: TAILLES.indexOf(nB) }) : ""}</figure>`;
    brancherN(zone, (n) => {
      nB = n;
      borne.dessiner(zone, essai, atelier);
    });
  },
};

const NOMBRE = 2000, GRANDES = [1, 10, 100, 1000];
const LOIS = [
  { titre: "Attentes exponentielles", tirer: attenteMinutes, cadre: { debut: 0, fin: 2, classes: 40, pasX: 0.5, hauteur: 2 } },
  { titre: "Loi de Cauchy", tirer: cauchy, cadre: { debut: -8, fin: 8, classes: 40, pasX: 4, hauteur: 0.35 } },
];
let nC = 1, series;
const duel = {
  dessiner(zone, essai, atelier) {
    series ??= LOIS.map(({ tirer }) => new Map(GRANDES.map((n) => [n, moyennes(NOMBRE, n, tirer)])));
    zone.innerHTML = `${choisirN(GRANDES, nC)}<div class="deux">${LOIS.map(({ titre, cadre }, k) => {
      const complet = { ...cadre, nom: "moyenne M", description: `${titre} : histogramme de ${NOMBRE} moyennes pour n = ${nC}` };
      return `<figure><figcaption>${titre}, n = ${entier(nC)}</figcaption>${histogramme(series[k].get(nC), complet)}${dehors(series[k].get(nC), cadre)}</figure>`;
    }).join("")}</div>
 <p>Largeur de l’intervalle qui contient la moitié centrale des ${entier(NOMBRE)} moyennes :</p>
 ${tableau(["n", ...LOIS.map((l) => l.titre)], GRANDES.map((n) => [entier(n), ...series.map((s) => fr(largeurCentrale(s.get(n))))]), { vue: GRANDES.indexOf(nC) })}`;
    brancherN(zone, (n) => {
      nC = n;
      duel.dessiner(zone, essai, atelier);
    });
  },
};

// ---- Atelier 4 ------------------------------------------------------------

// La courbe, ses bornes, la hauteur du rectangle et la valeur de contrôle.
let cible;
const cibleDe = ({ situation: { h: texte, bornes } }) => {
  if (cible) return cible;
  const h = lire(texte, { lettres: ["x"], ailleurs: {} }).evaluer, [a, b] = bornes;
  return (cible = { h, bornes, m: h(b), aire: (b - a) * h(b), I: integrale(h, a, b) });
};
// Une vingtaine de relevés entre deux puissances de 10.
const RANGS = [...new Set(Array.from({ length: 61 }, (_, k) => Math.round(10 ** (1 + k / 20))))];
// Trois séries : la moyenne des n premiers tirages, pour chaque n de RANGS.
const troisSuites = (tirer) =>
  Array.from({ length: 3 }, () => {
    let s = 0, k = 0;
    return RANGS.map((n) => {
      for (; k < n; k++) s += tirer();
      return s / n;
    });
  });
const estimateur = {
  bouton: `Tirer ${entier(TIRAGES)} valeurs`,
  exige: simulateur.exige,
  essayer: (f) => ({ suites: troisSuites(() => f(Math.random())) }),
  dessiner(zone, essai, atelier) {
    const { h, bornes, I } = cibleDe(atelier);
    zone.innerHTML = `<figure><figcaption>${essai ? `Moyenne des n premiers tirages : ${math(essai.tex)}` : "Vos moyennes s’afficheront ici"}</figcaption>
 ${moyennesCourantes(essai?.suites ?? [], RANGS, I)}${legende(["c", `I ≈ ${fr(I)}`], essai && ["a", "trois séries de tirages"])}
 ${essai ? tableau(["Série", "1", "2", "3", "I"], [[`Moyenne de ${entier(TIRAGES)} tirages`, ...essai.suites.map((s) => fr(s.at(-1))), fr(I)]]) : ""}</figure>
 <figure><figcaption>L’aire à estimer</figcaption>${aireSousCourbe(h, bornes)}</figure>`;
  },
};

const SERIES = 1000, TAILLES_I = [10, 30, 100, 1000], VUES = 100;
let simples, rejets, points, nI = 100;
const calculSimple = (atelier) => {
  const W = lire(formuleDe(atelier, "estimateur"), VARIABLES.U).evaluer;
  return (simples ??= resumes(SERIES, TAILLES_I, () => W(Math.random())));
};
const intervalle = {
  bouton: "Construire les intervalles",
  exige: ["S", "Votre formule ne contient pas $S$ : elle ne tient pas compte de la dispersion observée."],
  dessiner(zone, essai, atelier) {
    const { I } = cibleDe(atelier), series = calculSimple(atelier);
    const avec = (n) => series.get(n).map(({ m, s }) => ({ m, e: essai?.f(s, n) }));
    const vus = avec(nI).slice(0, VUES), manques = vus.filter(({ m, e }) => Math.abs(m - I) > e).length;
    const demi = (5 * moyenne(series.get(nI).map(({ s }) => s))) / Math.sqrt(nI);
    zone.innerHTML = `<figure><figcaption>${essai ? `${VUES} intervalles [M − e, M + e] : e = ${math(essai.tex)}` : `${VUES} valeurs de M, chacune calculée sur n tirages`}</figcaption>
 ${choisirN(TAILLES_I, nI)}${intervalles(vus, I, demi)}${legende(["c", `I ≈ ${fr(I)}`], essai && ["r", "contient I"], essai && ["d", `manque I : ${manques} sur ${VUES}`])}
 ${essai ? `<p>Sur ${entier(SERIES)} séries :</p>${tableau(["n", "Largeur moyenne", "Intervalles qui contiennent I"], TAILLES_I.map((n) => {
   const tous = avec(n);
   return [entier(n), fr(2 * moyenne(tous.map(({ e }) => e))), pourcent(tous.filter(({ m, e }) => Math.abs(m - I) <= e).length / SERIES)];
 }), { vue: TAILLES_I.indexOf(nI) })}` : ""}</figure>`;
    brancherN(zone, (n) => {
      nI = n;
      intervalle.dessiner(zone, essai, atelier);
    });
  },
};

// Largeur des classes, en nombre de points sous la courbe : les estimations par rejet
// ne prennent que des valeurs espacées de aire/n.
const CLASSES = { 10: 1, 30: 1, 100: 2, 1000: 6 };
let nR = 100;
const rejet = {
  dessiner(zone, essai, atelier) {
    const { h, bornes: [a, b], m, aire, I } = cibleDe(atelier), simple = calculSimple(atelier);
    const tirer = () => [a + (b - a) * Math.random(), m * Math.random()];
    points ??= Array.from({ length: 400 }, tirer);
    rejets ??= resumes(SERIES, TAILLES_I, () => {
      const [x, y] = tirer();
      return y <= h(x) ? aire : 0;
    });
    const dessous = points.filter(([x, y]) => y <= h(x)).length;
    const pas = (CLASSES[nR] * aire) / nR, centre = Math.round((I * nR) / aire);
    // Une estimation par rejet n’est jamais négative : le cadre commence au plus tôt à 0.
    const cotes = Math.min(Math.ceil(21 / Math.sqrt(nR) / pas), Math.floor(centre / CLASSES[nR]));
    const debut = (aire / nR) * (centre - 0.5) - cotes * pas;
    const cadre = { debut, fin: debut + (2 * cotes + 1) * pas, classes: 2 * cotes + 1, pasX: nR > 500 ? 0.5 : nR > 50 ? 1 : 2, hauteur: 0.2 * Math.sqrt(nR), trait: I, nom: "estimation de I" };
    const methodes = [["Calcul simple", simple], ["Rejet", rejets]].map(([titre, r]) => [titre, new Map(TAILLES_I.map((n) => [n, r.get(n).map((x) => x.m)]))]);
    const ecarts = (n) => methodes.map(([, r]) => ecartType(r.get(n)));
    zone.innerHTML = `<figure class="etroite"><figcaption>Rejet, avec ${points.length} points</figcaption>${nuage(points, h, [a, b], m)}
 <p>${dessous} points sous la courbe : estimation ${fr(aire)} × ${dessous} / ${points.length} = <b>${fr((aire * dessous) / points.length)}</b>, pour I ≈ ${fr(I)}.</p></figure>
 <p>${entier(SERIES)} estimations de I par chaque méthode, à la même échelle :</p>
 ${choisirN(TAILLES_I, nR)}<div class="deux">${methodes.map(([titre, r]) => `<figure><figcaption>${titre}, n = ${entier(nR)}</figcaption>${histogramme(r.get(nR), { ...cadre, description: `${titre} : histogramme de ${SERIES} estimations pour n = ${nR}` })}</figure>`).join("")}</div>
 ${tableau(["n", "Écart type, calcul simple", "Écart type, rejet", "Rapport"], TAILLES_I.map((n) => {
   const [s, r] = ecarts(n);
   return [entier(n), fr(s), fr(r), fr(r / s, 1)];
 }), { vue: TAILLES_I.indexOf(nR) })}`;
    brancherN(zone, (n) => {
      nR = n;
      rejet.dessiner(zone, essai, atelier);
    });
  },
};

// ---- Atelier 5 ------------------------------------------------------------

// Une variable dont on connaît l’espérance voulue : trois moyennes courantes, puis ce que l’on calcule.
const moyenneVers = ({ nom, unite, cadre, tirer, exige, figure }) => ({
  bouton: estimateur.bouton,
  exige,
  essayer: (f) => ({ suites: troisSuites(() => tirer(f)) }),
  dessiner(zone, essai, atelier) {
    const but = atelier.situation.valeurs[nom];
    zone.innerHTML = `<figure><figcaption>${essai ? `Moyenne des n premiers tirages : ${math(essai.tex)}` : "Vos moyennes s’afficheront ici"}</figcaption>
 ${moyennesCourantes(essai?.suites ?? [], RANGS, but, { ...cadre, nom })}${legende(["c", `${nom} ≈ ${fr(but, 3)} ${unite}`], essai && ["a", "trois séries de tirages"])}
 ${essai ? tableau(["Série", "1", "2", "3", nom], [[`n = ${entier(TIRAGES)}`, ...essai.suites.map((s) => fr(s.at(-1), 3)), fr(but, 3)]]) : ""}</figure>
 ${figure(atelier)}`;
  },
});
const infini = moyenneVers({
  nom: "J",
  unite: "Ah",
  cadre: { haut: 1.2, pasY: 0.2 },
  tirer: (f) => f(Math.random()),
  exige: simulateur.exige,
  figure: ({ situation: { courant } }) =>
    `<figure><figcaption>L’aire à estimer : elle continue jusqu’à l’infini</figcaption>${aireSousCourbe(lire(courant, VARIABLES.t).evaluer, [0, 4], { x: [0, 4], y: [0, 1.2], pasX: 1, pasY: 0.2, nom: "t, en heures", description: "Courant en fonction du temps ; l’aire sous la courbe est la charge J" })}</figure>`,
});
const double = moyenneVers({
  nom: "K",
  unite: "milliers de m³",
  cadre: { haut: 6, pasY: 1 },
  tirer: (f) => f(Math.random(), Math.random()),
  figure: () => `<figure class="etroite"><figcaption>Le terrain vu de dessus : plus c’est clair, plus il y a de terre à enlever</figcaption>${terrain((x, y) => Math.sqrt(1 + x + y), [1, 2])}</figure>`,
});

const TAILLES_L = [10, 100, 1000, 10_000], SERIES_L = 500;
let trompeurs, suitesL, nL = 1000;
const variance = {
  dessiner(zone, essai, atelier) {
    const { K, L } = atelier.situation.valeurs, rare = () => (1 - Math.random()) ** (-2 / 3);
    const sage = lire(formuleDe(atelier, "double"), VARIABLES.UV).evaluer;
    suitesL ??= troisSuites(rare);
    trompeurs ??= [rare, () => sage(Math.random(), Math.random())].map((tirer) => resumes(SERIES_L, TAILLES_L, tirer));
    const avec = (r, n) => r.get(n).map(({ m, s }) => ({ m, e: (1.96 * s) / Math.sqrt(n) }));
    const part = (r, but, n) => pourcent(avec(r, n).filter(({ m, e }) => Math.abs(m - but) <= e).length / SERIES_L, 0);
    const vus = avec(trompeurs[0], nL).slice(0, VUES), manques = vus.filter(({ m, e }) => Math.abs(m - L) > e).length;
    zone.innerHTML = `<div class="deux"><figure><figcaption>Trois séries : moyenne des n premiers tirages</figcaption>${moyennesCourantes(suitesL, RANGS, L, { haut: 6, pasY: 1, nom: "L" })}${legende(["c", "L = 3"], ["a", "trois séries de tirages"])}</figure>
 <figure><figcaption>${VUES} intervalles de confiance « à 95 % », n = ${entier(nL)}</figcaption>${intervalles(vus, L, 3)}${legende(["c", "L = 3"], ["r", "contient L"], ["d", `manque L : ${manques} sur ${VUES}`])}</figure></div>
 ${choisirN(TAILLES_L, nL)}<p>Sur ${entier(SERIES_L)} séries : part des intervalles qui contiennent L, et écart type observé, en moyenne. Pour comparer, la même part pour le terrain de l’étape 2.</p>${tableau(["n", "L", "Écart type", "Terrain"], TAILLES_L.map((n) => [entier(n), part(trompeurs[0], L, n), fr(moyenne(trompeurs[0].get(n).map(({ s }) => s)), 1), part(trompeurs[1], K, n)]), { vue: TAILLES_L.indexOf(nL) })}`;
    brancherN(zone, (n) => {
      nL = n;
      variance.dessiner(zone, essai, atelier);
    });
  },
};

// ---- Atelier 6 ------------------------------------------------------------

const RAYONS = [20, 40, 60, 80, 100, 120], TRACES = 1000;
let largages, cercle = 60;
const distance = {
  bouton: "Comparer aux impacts",
  exige: ["r", "Votre formule ne contient pas $r$ : la probabilité serait la même pour tous les disques."],
  dessiner(zone, essai, atelier) {
    const { sigma } = atelier.situation;
    largages ??= Array.from({ length: TIRAGES }, () => [sigma * normale(), sigma * normale()]);
    const part = (r) => largages.filter(([x, y]) => Math.hypot(x, y) <= r).length / TIRAGES;
    const proba = (p) => (Number.isFinite(p) ? pourcent(p) : "non définie");
    zone.innerHTML = `<figure class="etroite"><figcaption>${entier(TIRAGES)} largages, dont ${entier(TRACES)} affichés</figcaption><div id="impacts"></div>
 <label for="r" id="valeurR"></label><input id="r" type="range" min="5" max="150" step="5" value="${cercle}"></figure>
 ${tableau(["r, en mètres", "Impacts à moins de r", ...(essai ? ["Votre formule"] : [])], RAYONS.map((r) => [r, pourcent(part(r)), ...(essai ? [proba(essai.f(r))] : [])]))}`;
    const curseur = zone.querySelector("#r");
    const tracer = () => {
      cercle = Number(curseur.value);
      zone.querySelector("#impacts").innerHTML = impacts(largages.slice(0, TRACES), cercle, `Impacts autour du but et cercle de rayon ${cercle} mètres`);
      zone.querySelector("#valeurR").textContent = `r = ${cercle} m : ${pourcent(part(cercle))} des impacts sont dans le cercle${essai ? `, votre formule donne ${proba(essai.f(cercle))}` : ""}`;
    };
    curseur.oninput = tracer;
    tracer();
  },
};

const impact = {
  bouton: `Tirer ${entier(TIRAGES)} écarts`,
  essayer: (f) => ({ valeurs: Array.from({ length: TIRAGES }, () => f(Math.random(), Math.random())) }),
  dessiner(zone, essai, atelier) {
    const { sigma } = atelier.situation;
    const cadre = { debut: -160, fin: 160, classes: 40, pasX: 40, hauteur: 0.012, plafond: 0.05, densite: (x) => densiteNormale(x / sigma) / sigma, nom: "écart X, en mètres", description: "Histogramme de vos écarts et densité à obtenir" };
    const finies = essai?.valeurs.filter(Number.isFinite), absentes = essai && essai.valeurs.length - finies.length;
    zone.innerHTML = `<figure><figcaption>${essai ? `Vos écarts : ${math(essai.tex)}` : "Vos écarts s’afficheront ici"}</figcaption>
 ${histogramme(finies, cadre)}${legende(["", "densité à obtenir"], essai && ["b", "vos tirages"])}
 ${essai ? tableau(["", "Vos tirages", "Loi voulue"], [
   ["Moyenne", fr(moyenne(finies), 1) + " m", fr(0, 1) + " m"],
   ["Écart type", fr(ecartType(finies), 1) + " m", fr(sigma, 1) + " m"],
   ["À plus de 80 m vers l’est", pourcent(finies.filter((x) => x > 2 * sigma).length / TIRAGES), pourcent(1 - repartitionNormale(2))],
   ["À plus de 80 m vers l’ouest", pourcent(finies.filter((x) => x < -2 * sigma).length / TIRAGES), pourcent(1 - repartitionNormale(2))],
 ]) + (absentes ? `<p>${pluriel(absentes, "tirage")} sans valeur : la formule n’est pas définie pour tous les U et V.</p>` : "") + dehors(finies, cadre) : ""}</figure>`;
  },
};

const ESSAIS = [100, 1000, 10_000, 100_000];
let equipes;
const couple = {
  dessiner(zone, essai, atelier) {
    const { rayon } = atelier.situation;
    const f = lire(formuleDe(atelier, "impact"), VARIABLES.UV).evaluer;
    const exacte = lire(formuleDe(atelier, "distance"), VARIABLES.r).evaluer(rayon);
    // Un quart de tour en arrière change le cosinus en sinus.
    equipes ??= [["Équipe A : cosinus et sinus", (u, v) => f(u, (v + 0.75) % 1)], ["Équipe B : deux cosinus", f]].map(([titre, second]) => ({
      titre,
      points: Array.from({ length: ESSAIS.at(-1) }, () => {
        const u = Math.random(), v = Math.random();
        return [f(u, v), second(u, v)];
      }),
    }));
    const estimation = (points, n) => {
      const p = points.slice(0, n).filter(([x, y]) => Math.hypot(x, y) <= rayon).length / n;
      return `${fr(p, 3)} ± ${fr(1.96 * Math.sqrt((p * (1 - p)) / n), 3)}`;
    };
    const ecarts = (points) => [0, 1].map((k) => fr(ecartType(points.map((p) => p[k])), 1));
    zone.innerHTML = `<div class="deux">${equipes.map(({ titre, points }) => {
      const [x, y] = ecarts(points);
      return `<figure><figcaption>${titre}</figcaption>${impacts(points.slice(0, TRACES), rayon, `${titre} : impacts et cercle de rayon ${rayon} mètres`)}<small>Écart type de X : ${x} m ; de Y : ${y} m.</small></figure>`;
    }).join("")}</div>
 <p>Probabilité de tomber à moins de ${rayon} m du but, estimée avec son intervalle de confiance à 95 % :</p>
 ${tableau(["n", "Équipe A", "Équipe B"], ESSAIS.map((n) => [entier(n), ...equipes.map(({ points }) => estimation(points, n))]), { but: [`G(${rayon})`, fr(exacte, 3), fr(exacte, 3)] })}`;
  },
};

// ---- Défis ----------------------------------------------------------------
// L’élève voit ce que produit sa formule, jamais la loi à obtenir : il faut calculer.

const sansCible = "La loi à obtenir n’est pas affichée : à vous de la calculer.";
const essaiSeul = ({ bouton, vide, titre, cadre, lignes, note = sansCible }) => ({
  bouton,
  exige: uniforme.exige,
  essayer: uniforme.essayer,
  dessiner(zone, essai, atelier) {
    const finies = essai?.valeurs.filter(Number.isFinite);
    zone.innerHTML = `<figure><figcaption>${essai ? `${titre} : ${math(essai.tex)}` : vide}</figcaption>${histogramme(finies, cadre)}${
      essai ? tableau(...lignes(finies, atelier)) + dehors(finies, cadre) : ""}<p><small>${note}</small></p></figure>`;
  },
});
const extremes = (v, n) => [["Plus petite valeur", fr(Math.min(...v), n)], ["Plus grande valeur", fr(Math.max(...v), n)], ["Moyenne", fr(moyenne(v), n)]];
const dernier = essaiSeul({
  bouton: uniforme.bouton,
  vide: "Vos heures s’afficheront ici",
  titre: "Vos heures",
  cadre: { debut: 0, fin: 60, classes: 60, pasX: 10, hauteur: 0.06, plafond: 0.3, nom: "X, en minutes après 8 h", description: "Histogramme de vos heures" },
  lignes: (v) => [null, extremes(v, 1)],
});
const sachant = essaiSeul({
  bouton: simulateur.bouton,
  vide: "Vos attentes s’afficheront ici",
  titre: "Vos attentes",
  cadre: { debut: -0.5, fin: 2, classes: 50, pasX: 0.5, hauteur: 1.5, plafond: 6, nom: "t, en minutes", description: "Histogramme de vos attentes" },
  lignes: (v) => [null, extremes(v, 2)],
});
const antithetique = essaiSeul({
  bouton: estimateur.bouton,
  vide: "Vos valeurs s’afficheront ici",
  titre: "Vos valeurs",
  note: "But : la même moyenne que W, avec un écart type au moins cinq fois plus petit.",
  cadre: { debut: 0, fin: 14, classes: 56, pasX: 2, hauteur: 0.3, plafond: 5, nom: "valeur de A", description: "Histogramme de vos valeurs" },
  lignes(v, atelier) {
    const { I } = cibleDe(atelier), W = lire(formuleDe(atelier, "estimateur"), VARIABLES.U).evaluer, w = Array.from({ length: TIRAGES }, () => W(Math.random()));
    return [["", "Votre formule", "W"], [["Moyenne", fr(moyenne(v)), fr(moyenne(w))], ["Écart type", fr(ecartType(v)), fr(ecartType(w))], ["Valeur cherchée", fr(I), fr(I)]]];
  },
});
const preferentiel = essaiSeul({
  bouton: estimateur.bouton,
  vide: "Vos valeurs s’afficheront ici",
  titre: "Vos valeurs",
  note: "Avec des points uniformes sur [1, 3], l’écart type d’un tirage vaut 2,28.",
  cadre: { debut: 0, fin: 14, classes: 56, pasX: 2, hauteur: 0.3, plafond: 5, nom: "valeur de W", description: "Histogramme de vos valeurs" },
  lignes: (v) => [["", "Votre formule"], [["Moyenne", fr(moyenne(v))], ["Écart type", fr(ecartType(v))], ["Valeur cherchée", fr(6.23)]]],
});
const maximum = {
  bouton: "Tracer la courbe",
  exige: ["x", "Votre formule ne contient pas $x$ : elle donnerait toujours la même valeur."],
  dessiner(zone, essai) {
    zone.innerHTML = `<figure><figcaption>${essai ? `Votre courbe : ${math(essai.tex)}` : "Votre courbe s’affichera ici"}</figcaption>
 ${courbeEssai(essai?.f, { x: [-4, 8], pasX: 2, nom: "x", description: "Courbe de votre formule entre −4 et 8" })}
 ${essai ? tableau(null, [-4, 0, 8].map((x) => [`Valeur en x = ${String(x).replace("-", "−")}`, fr(essai.f(x), 3)])) : ""}<p><small>${sansCible}</small></p></figure>`;
  },
};
const deux = {
  bouton: "Tracer la courbe",
  exige: ["G", "Votre formule ne contient pas $G$ : la probabilité serait la même pour toutes les distances."],
  dessiner(zone, essai, atelier) {
    const G = lire(formuleDe(atelier, "distance"), VARIABLES.r).evaluer;
    zone.innerHTML = `<figure><figcaption>${essai ? `Votre probabilité de réussite : ${math(essai.tex)}` : "Votre courbe s’affichera ici"}</figcaption>
 ${courbeEssai(essai && ((r) => essai.f(G(r))), { x: [0, 150], pasX: 25, nom: "r, en mètres", description: "Probabilité pour un colis, et la vôtre pour la mission", connue: G })}
 ${legende(["", "un seul colis, G(r)"], essai && ["a", "votre formule"])}
 ${tableau(["r, en mètres", "G(r)", ...(essai ? ["Votre formule"] : [])], RAYONS.map((r) => [r, pourcent(G(r)), ...(essai ? [pourcent(essai.f(G(r)))] : [])]))}<p><small>${sansCible.replace("La loi", "La probabilité")}</small></p></figure>`;
  },
};

export const vues = { uniforme, bernoulli, proportion, lecture, simulateur, aberrantes, standardiser, borne, cauchy: duel, estimateur, intervalle, rejet, infini, double, variance, distance, impact, couple, dernier, sachant, maximum, antithetique, preferentiel, deux };
