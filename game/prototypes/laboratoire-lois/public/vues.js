// Ce que montre chaque étape ouverte.
// bouton : son essai. exige : [variable indispensable, message]. rappel(atelier) : une ligne d’énoncé.
// essayer(f) : l’expérience ; dessiner(zone, essai, atelier) : ses figures.
import { lire, VARIABLES } from "./formule.js";
import { aireSousCourbe, courbeRepartition, histogramme, horsCadre, intervalles, inverser, lectureInverse, moyennesCourantes, nuage } from "./figures.js";
import { attente, cauchy, densiteNormale, ecartNormal, integrale, largeurCentrale, moyennes, repartitionNormale, resumes } from "./lois.js";
import { math } from "./kit/math.js";

const TIRAGES = 10_000;
const entier = (n) => n.toLocaleString("fr-FR");
const fr = (x, n = 2) => (Number.isFinite(x) ? x.toLocaleString("fr-FR", { minimumFractionDigits: n, maximumFractionDigits: n }).replace(/^-(?=0(,0*)?$)/, "") : "non définie");
const pourcent = (p, n = 1) => fr(100 * p, n) + " %";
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

const repartition = {
  bouton: "Tracer la courbe",
  rappel: ({ situation }) => `Densité : $${situation.densiteTex}$`,
  dessiner(zone, essai) {
    zone.innerHTML = `<figure><figcaption>${essai ? `Votre courbe : ${math(essai.tex)}` : "Votre courbe s’affichera ici"}</figcaption>${courbeRepartition(essai?.f)}</figure>
 ${essai ? tableau(null, [0, 3].map((t) => [`Valeur en t = ${t}`, fr(essai.f(t), 3)])) : ""}`;
  },
};

let u = 0.6;
const simulateur = {
  bouton: `Tirer ${entier(TIRAGES)} attentes`,
  exige: ["U", "Votre formule ne contient pas $U$ : elle donnerait toujours la même valeur."],
  essayer: (f) => ({ valeurs: Array.from({ length: TIRAGES }, () => f(Math.random())) }),
  dessiner(zone, essai, atelier) {
    const { densite, esperance } = atelier.situation;
    const F = lire(formuleDe(atelier, "repartition"), VARIABLES.t).evaluer;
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

// ---- Atelier 2 ------------------------------------------------------------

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

// ---- Atelier 3 ------------------------------------------------------------

// La courbe, ses bornes, la hauteur du rectangle et la valeur de contrôle.
let cible;
const cibleDe = ({ situation: { h: texte, bornes } }) => {
  if (cible) return cible;
  const h = lire(texte, { lettres: ["x"], ailleurs: {} }).evaluer, [a, b] = bornes;
  return (cible = { h, bornes, m: h(b), aire: (b - a) * h(b), I: integrale(h, a, b) });
};
// Une vingtaine de relevés entre deux puissances de 10.
const RANGS = [...new Set(Array.from({ length: 61 }, (_, k) => Math.round(10 ** (1 + k / 20))))];
const estimateur = {
  bouton: `Tirer ${entier(TIRAGES)} valeurs`,
  exige: simulateur.exige,
  essayer: (f) => {
    const suites = Array.from({ length: 3 }, () => {
      let s = 0, k = 0;
      return RANGS.map((n) => {
        while (k < n) {
          s += f(Math.random());
          k++;
        }
        return s / n;
      });
    });
    return { suites };
  },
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
 ${choisirN(TAILLES_I, nI)}${intervalles(vus, I, demi)}${legende(["c", `I ≈ ${fr(I)}`], essai && ["a", "contient I"], essai && ["d", `manque I : ${manques} sur ${VUES}`])}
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

export const vues = { repartition, simulateur, standardiser, borne, cauchy: duel, estimateur, intervalle, rejet };
