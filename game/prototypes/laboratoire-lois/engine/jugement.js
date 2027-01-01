// Jugement mathématique des formules, sans point ni partie. Tout est déterministe :
// une formule juste ne peut pas être refusée par malchance.
import { lire, VARIABLES } from "../public/formule.js";
import { repartitionNormale } from "../public/lois.js";
import { verifier } from "../public/vendor/maths.min.js";

const N = 10_000;
const uniformes = Float64Array.from({ length: N }, (_, k) => (k + 0.5) / N);
export const TOLERANCE = 0.002;

// La loi de la formule : ses valeurs, rangées, sur une grille régulière de ]0,1[.
export function loi(formule) {
  const valeurs = uniformes.map((u) => formule.evaluer(u));
  if (!valeurs.every(Number.isFinite))
    throw Error("Cette formule n’a pas de valeur pour certains tirages de U. Que calcule-t-elle pour U proche de 0, ou proche de 1 ?");
  return valeurs.sort();
}
export const moyenne = (valeurs) => valeurs.reduce((s, x) => s + x, 0) / valeurs.length;

// Plus grand écart entre la répartition visée et celle de la formule.
export function ecart(valeurs, F) {
  let max = 0;
  const n = valeurs.length;
  for (let i = 0; i < n; ) {
    let j = i;
    while (j < n && valeurs[j] === valeurs[i]) j++;
    const y = F(valeurs[i]);
    // Une valeur isolée porte la masse 1/n : on compare au milieu du saut.
    max = Math.max(max, j - i === 1 ? Math.abs(y - (i + 0.5) / n) : Math.max(Math.abs(y - i / n), Math.abs(y - j / n)));
    i = j;
  }
  return max;
}

// Égalité de deux expressions, par le moteur du site. Rend le verdict, ou undefined si la
// réponse est fausse sans être une erreur prévue : à l’appelant de dire ce qui ne va pas.
function comparer(texte, { attendue, variables, erreurs }) {
  const { statut, message } = verifier(
    { type: "expression", valeur: attendue, variables, pieges: erreurs.map((e) => ({ valeur: e.formule, message: e.message })) },
    texte,
  );
  if (statut === "juste") return { juste: true };
  if (statut !== "faux") throw Error(message);
  if (erreurs.some((e) => e.message === message)) return { juste: false, message };
}

export function jugerSimulateur(texte, { repartition, esperance, erreurs }) {
  const formule = lire(texte, VARIABLES.U);
  if (!formule.contient("U")) throw Error("Votre formule ne contient pas U : elle donnerait toujours la même valeur.");
  const valeurs = loi(formule);
  const F = lire(repartition, VARIABLES.t).evaluer;
  if (ecart(valeurs, (t) => (t < 0 ? 0 : F(t))) <= TOLERANCE) return { juste: true };
  const connue = erreurs.find((e) => ecartRelatif(valeurs, loi(lire(e.formule, VARIABLES.U))) < 0.002);
  if (connue) return { juste: false, message: connue.message };
  if (valeurs[N / 100] < 0) return { juste: false, message: "Votre formule donne des attentes négatives. Quel est le signe de $\\ln$ entre $0$ et $1$ ?" };
  const m = moyenne(valeurs);
  if (Math.abs(m - esperance) < 0.01 * esperance)
    return { juste: false, message: "La moyenne est bonne, mais pas la loi. Comparez la forme de l’histogramme à la densité." };
  return {
    juste: false,
    message: `Vos attentes valent en moyenne ${m.toLocaleString("fr-FR", { maximumFractionDigits: 2 })} min, au lieu de ${esperance.toLocaleString("fr-FR")} min. Repartez de l’équation $F(t)=U$.`,
  };
}
// Compare deux lois par leurs quantiles, extrêmes exclus.
function ecartRelatif(a, b) {
  let max = 0;
  const bord = Math.floor(a.length / 100);
  for (let k = bord; k < a.length - bord; k += Math.ceil(bord / 2))
    max = Math.max(max, Math.abs(a[k] - b[k]) / (0.05 + Math.abs(b[k])));
  return max;
}

// ---- Atelier 1 ------------------------------------------------------------

const lireU = (texte) => {
  const formule = lire(texte, VARIABLES.U);
  if (!formule.contient("U")) throw Error("Votre formule ne contient pas $U$ : elle donnerait toujours la même valeur.");
  return formule;
};
const erreurDeLoi = (valeurs, erreurs) => erreurs.find((e) => ecartRelatif(valeurs, loi(lire(e.formule, VARIABLES.U))) < 0.002);

export function jugerUniforme(texte, { bornes: [a, b], erreurs }) {
  const valeurs = loi(lireU(texte));
  if (ecart(valeurs, (x) => Math.min(1, Math.max(0, (x - a) / (b - a)))) <= TOLERANCE) return { juste: true };
  const connue = erreurDeLoi(valeurs, erreurs);
  if (connue) return { juste: false, message: connue.message };
  const [bas, haut] = [valeurs[0], valeurs[N - 1]];
  if (Math.abs(bas - a) < 0.01 * (b - a) && Math.abs(haut - b) < 0.01 * (b - a))
    return { juste: false, message: "Vos heures vont bien de $15$ à $40$, mais elles ne sont pas uniformes : l’histogramme n’est pas plat." };
  return { juste: false, message: `Vos heures vont de ${texteNombre(bas)} à ${texteNombre(haut)}, au lieu de $${a}$ à $${b}$. Que doit valoir $X$ pour $U=0$ ? Et pour $U=1$ ?` };
}

export function jugerEcartProportion(texte, { attendue, erreurs }) {
  const formule = lire(texte, VARIABLES.K);
  const [e1, e100] = [formule.evaluer(1), formule.evaluer(100)];
  if (![e1, e100].every(Number.isFinite)) throw Error("Cette formule n’a pas de valeur pour certains $n$.");
  const verdict = comparer(texte, { attendue, erreurs, variables: { n: { entier: true, min: 1, max: 200 } } });
  if (verdict) return verdict;
  if (e100 <= 0) return { juste: false, message: "Un écart type est positif." };
  if (e100 >= 0.999 * e1) return { juste: false, message: "Votre écart type ne diminue pas quand $n$ augmente. Que devient une proportion observée sur beaucoup de véhicules ?" };
  return { juste: false, message: `Pour $n=100$, votre formule donne ${texteNombre(e100)} : comparez à l’écart type observé dans le tableau. Repartez de la variance de $K$.` };
}

const repartitionCauchy = (x) => 0.5 + Math.atan(x) / Math.PI;
export function jugerCauchy(texte, { degres, erreurs }) {
  const valeurs = loi(lireU(texte));
  // tan(180(U-1/2)) fait 57 demi-tours et un peu plus : sa loi est presque la bonne, par accident.
  if (/180|360/.test(texte)) return { juste: false, message: degres };
  if (ecart(valeurs, repartitionCauchy) <= TOLERANCE) return { juste: true };
  const connue = erreurDeLoi(valeurs, erreurs);
  if (connue) return { juste: false, message: connue.message };
  const [bas, haut] = [valeurs[N / 4], valeurs[(3 * N) / 4]];
  if (Math.abs(bas + 1) < 0.02 && Math.abs(haut - 1) < 0.02)
    return { juste: false, message: "La moitié centrale de vos valeurs est bien placée, mais pas les autres. Comparez les valeurs qui sortent de $[-20,20]$." };
  return { juste: false, message: `La moitié centrale de vos valeurs va de ${texteNombre(bas)} à ${texteNombre(haut)}, au lieu de $-1$ à $1$. Vérifiez $F$, puis la résolution de $F(x)=U$.` };
}

// ---- Atelier 3 ------------------------------------------------------------

// Quantile de N(0,1), par dichotomie. Calculé une fois, au démarrage.
function quantileNormal(p) {
  let a = -8, b = 8;
  while (b - a > 1e-10) {
    const m = (a + b) / 2;
    if (repartitionNormale(m) < p) a = m;
    else b = m;
  }
  return a;
}
const normaux = uniformes.map(quantileNormal);
// Quantiles de la moyenne de n attentes de paramètre 2 (Wilson-Hilferty, erreur en 1/n).
const quantilesMoyenne = (n) => normaux.map((z) => 0.5 * (1 - 1 / (9 * n) + z / (3 * Math.sqrt(n))) ** 3);
const GRANDS = [100, 2500, 250_000];
const moyennesDe = new Map(GRANDS.map((n) => [n, quantilesMoyenne(n)]));
const texteNombre = (x) =>
  Math.abs(x) < 0.005
    ? "$0$"
    : `$${x.toLocaleString("fr-FR", { maximumSignificantDigits: 3, useGrouping: false }).replace("−", "-").replace(",", "{,}")}$`;

// Une formule est juste si sa loi se rapproche de N(0,1) : l’écart permis décroît en 1/√n.
// Diviser par M au lieu de 0,5 convient aussi : la loi limite est la même.
export function jugerStandardisation(texte, erreurs) {
  const formule = lire(texte, VARIABLES.Mn);
  if (!formule.contient("M")) throw Error("Votre formule ne contient pas M : elle ne dépend pas des attentes observées.");
  const lois = GRANDS.map((n) => {
    const valeurs = moyennesDe.get(n).map((m) => formule.evaluer(m, n));
    if (!valeurs.every(Number.isFinite)) throw Error("Cette formule n’a pas de valeur pour certaines moyennes M.");
    return { n, valeurs };
  });
  if (lois.slice(1).every(({ n, valeurs }) => ecart(valeurs.slice().sort(), repartitionNormale) <= 0.5 / Math.sqrt(n) + 0.001))
    return { juste: true };
  const connue = erreurs.find((e) => {
    const f = lire(e.formule, VARIABLES.Mn).evaluer;
    return lois.every(({ n, valeurs }) => egales(valeurs, moyennesDe.get(n).map((m) => f(m, n))));
  });
  if (connue) return { juste: false, message: connue.message };
  for (const { n, valeurs } of lois) {
    const m = moyenne(valeurs), s = Math.sqrt(moyenne(valeurs.map((x) => (x - m) ** 2)));
    if (Math.abs(m) > 0.02 || Math.abs(s - 1) > 0.02)
      return {
        juste: false,
        message: `Pour $n=${n}$, votre formule a pour moyenne ${texteNombre(m)} et pour écart type ${texteNombre(s)}, au lieu de $0$ et $1$.${n > GRANDS[0] ? " Elle convient pour certains $n$, pas quand $n$ grandit." : ""}`,
      };
  }
  return { juste: false, message: "Votre formule est presque centrée et réduite. Remplacez les valeurs arrondies par des valeurs exactes." };
}
const egales = (a, b) => a.every((x, k) => Math.abs(x - b[k]) <= 1e-6 * (1 + Math.abs(b[k])));

export function jugerBorne(texte, erreurs) {
  const formule = lire(texte, VARIABLES.n);
  const ns = [1, 2, 3, 5, 10, 30, 100, 1000];
  const valeurs = ns.map((n) => formule.evaluer(n));
  if (!valeurs.every(Number.isFinite)) throw Error("Cette formule n’a pas de valeur pour certains n.");
  const verdict = comparer(texte, { attendue: "-\\sqrt{n}", erreurs, variables: { n: { entier: true, min: 1, max: 200 } } });
  if (verdict) return verdict;
  const bornes = ns.map((n) => -Math.sqrt(n));
  const k = valeurs.findIndex((b, k) => b > bornes[k] * 0.999);
  if (k >= 0) return { juste: false, message: `Pour $n=${ns[k]}$, $Z$ peut passer sous votre borne, qui vaut ${texteNombre(valeurs[k])}.` };
  return { juste: false, message: "$Z$ reste toujours au-dessus de votre borne, mais une borne plus grande conviendrait aussi. Jusqu’où $M$ peut-elle descendre ?" };
}

// ---- Atelier 4 ------------------------------------------------------------

// Espérance de la formule. Le changement u = v²(3-2v) resserre les points près de 0 et de 1 :
// le calcul reste précis à 1e-8 pour une racine ou un logarithme.
export function esperance(formule) {
  let somme = 0;
  for (const v of uniformes) somme += formule.evaluer(v * v * (3 - 2 * v)) * 6 * v * (1 - v);
  return somme / N;
}

// Toute formule d’espérance I convient, quelle que soit sa loi.
// nom : l’intégrale à estimer ; sinon : la fin du message quand l’erreur n’est pas prévue.
const loin = "au lieu de $6{,}23$. Construisez d’abord un point $X$ uniforme sur $[1,3]$, puis calculez l’espérance de $h(X)$.";
export function jugerEstimateur(texte, { reference, erreurs, nom = "I", sinon = loin }) {
  const formule = lire(texte, VARIABLES.U);
  const valeurs = loi(formule);
  if (!formule.contient("U") || valeurs[N - 1] - valeurs[0] < 1e-9)
    throw Error("Votre formule donne la même valeur à chaque tirage. Elle doit dépendre de $U$.");
  const I = esperance(lire(reference, VARIABLES.U)), m = esperance(formule);
  if (Math.abs(m - I) < 1e-6) return { juste: true };
  return { juste: false, message: erreurDeLoi(valeurs, erreurs)?.message ?? autreMoyenne(m, I, nom, sinon) };
}
const autreMoyenne = (m, I, nom, sinon) =>
  Math.abs(m - I) < 0.005 * I
    ? `La moyenne est très proche de $${nom}$, mais pas égale. Remplacez les valeurs arrondies par des valeurs exactes.`
    : `En moyenne, votre formule donne ${texteNombre(m)} ${sinon}`;

// L’intervalle est jugé pour n grand, par la probabilité 2Φ(e√n/S)-1. On regarde d’abord
// comment e varie avec n et avec S : cela suffit à nommer les confusions courantes.
export function jugerDemiLargeur(texte, messages) {
  const formule = lire(texte, VARIABLES.Sn);
  if (!formule.contient("S")) throw Error("Votre formule ne contient pas $S$ : elle ne tient pas compte de la dispersion observée.");
  const ns = [1e4, 1e6, 1e8], dispersions = [0.5, 2, 8];
  const e = dispersions.map((s) => ns.map((n) => formule.evaluer(s, n)));
  if (!e.flat().every(Number.isFinite)) throw Error("Cette formule n’a pas de valeur pour certains $S$ ou certains $n$.");
  const refus = (message) => ({ juste: false, message });
  if (e.flat().some((x) => x <= 0)) return refus(messages.signe);
  const multiples = e.flatMap((ligne, i) => ligne.map((x, k) => (x * Math.sqrt(ns[k])) / dispersions[i]));
  const [bas, haut] = [Math.min(...multiples), Math.max(...multiples)];
  if (haut / bas < 1.02) {
    const p = 2 * repartitionNormale(multiples.at(-1)) - 1;
    if (Math.abs(p - 0.95) <= 0.005) return { juste: true };
    if (Math.abs(multiples.at(-1) - 1) < 0.02) return refus(messages[68]);
    if (Math.abs(p - 0.9) <= 0.005) return refus(messages[90]);
    if (Math.abs(multiples.at(-1) - 3.92) < 0.09) return refus(messages.double);
    return refus(`Votre demi-largeur vaut ${texteNombre(multiples.at(-1))} fois l’écart type de $M$ : l’intervalle contient $I$ dans environ ${texteNombre(100 * p)} % des cas.`);
  }
  const pente = (a, b, rapport) => Math.log(b / a) / Math.log(rapport);
  const enN = pente(e[1][0], e[1][2], ns[2] / ns[0]), enS = pente(e[0][1], e[2][1], dispersions[2] / dispersions[0]);
  const vaut = (x, y) => Math.abs(x - y) < 0.02;
  if (vaut(enS, 2)) return refus(messages.variance);
  if (vaut(enS, 0.5)) return refus(messages.racine);
  if (vaut(enS, 1) && vaut(enN, 0)) return refus(messages.valeurs);
  if (vaut(enS, 1) && vaut(enN, -1)) return refus(messages.n);
  if (enN > -0.48) return refus("Quand $n$ grandit, votre intervalle est bien trop large. Partez de l’écart type de $M$.");
  if (enN < -0.52) return refus("Quand $n$ grandit, votre intervalle devient trop étroit et manque $I$. Partez de l’écart type de $M$.");
  return refus("La demi-largeur doit être proportionnelle à $S$ : si les valeurs sont deux fois plus dispersées, l’intervalle est deux fois plus large.");
}

// ---- Ateliers 5 et 6 : deux tirages ---------------------------------------

const distances = Array.from({ length: 101 }, (_, k) => 2 * k);
export function jugerRepartitionDistance(texte, { attendue, erreurs }) {
  const formule = lire(texte, VARIABLES.r);
  const valeurs = distances.map((r) => formule.evaluer(r));
  if (!valeurs.every(Number.isFinite)) throw Error("Cette formule n’a pas de valeur pour certaines distances $r\\ge 0$.");
  const verdict = comparer(texte, { attendue, erreurs, variables: { r: [0, 200] } });
  if (verdict) return verdict;
  const refus = (message) => ({ juste: false, message });
  if (Math.abs(valeurs[0]) > 0.001) return refus("Que doit valoir $G(0)$, la probabilité de tomber exactement sur le but ? Et votre formule en $r=0$ ?");
  if (valeurs.some((y, k) => k && y < valeurs[k - 1] - 1e-9)) return refus("Votre formule diminue quand $r$ augmente. Or un disque plus grand est plus facile à atteindre.");
  if (valeurs.some((y) => y > 1.001)) return refus("Votre formule dépasse $1$. Or $G(r)$ est une probabilité.");
  return refus("Votre formule part bien de $0$, mais elle ne suit pas la proportion d’impacts observée. Intégrez la densité du couple sur le disque de rayon $r$, en coordonnées polaires.");
}

// Réseau de Fibonacci : des points très réguliers du carré ]0,1[², pour une loi à deux tirages.
const [PAS_F, N2] = [10_946, 17_711];
const couples = Array.from({ length: N2 }, (_, k) => [(k + 0.5) / N2, ((k * PAS_F) % N2 + 0.5) / N2]);
export function loiCouple(formule) {
  const valeurs = Float64Array.from(couples, ([u, v]) => formule.evaluer(u, v));
  if (!valeurs.every(Number.isFinite))
    throw Error("Cette formule n’a pas de valeur pour certains tirages. Que vaut le signe de $\\ln(U)$ entre $0$ et $1$ ?");
  return valeurs.sort();
}
export const TOLERANCE_COUPLE = 0.003;
export function jugerImpact(texte, { sigma, degres, erreurs }) {
  const formule = lire(texte, VARIABLES.UV);
  if (!formule.contient("U") && !formule.contient("V")) throw Error("Votre formule ne contient ni $U$ ni $V$ : elle donnerait toujours la même valeur.");
  const valeurs = loiCouple(formule);
  // cos(360V) fait 57 tours et un peu plus : sa loi est presque la bonne, par accident.
  if (/360/.test(texte)) return { juste: false, message: degres };
  if (ecart(valeurs, (x) => repartitionNormale(x / sigma)) <= TOLERANCE_COUPLE) return { juste: true };
  const connue = erreurs.find((e) => ecartRelatif(valeurs, loiCouple(lire(e.formule, VARIABLES.UV))) < 0.01);
  if (connue) return { juste: false, message: connue.message };
  const m = moyenne(valeurs), s = Math.sqrt(moyenne(valeurs.map((x) => (x - m) ** 2)));
  if (Math.abs(m) > 0.02 * sigma || Math.abs(s - sigma) > 0.01 * sigma)
    return { juste: false, message: `Votre formule a pour moyenne ${texteNombre(m)} et pour écart type ${texteNombre(s)}, au lieu de $0$ et $${sigma}$. Reprenez la distance, puis l’angle.` };
  return { juste: false, message: "La moyenne et l’écart type sont bons, mais la loi n’est pas normale. Comparez la forme de l’histogramme à la densité." };
}

// Espérance d’une formule à deux tirages, sur une grille. Le changement de variable, nul aux bords
// avec sa dérivée, garde une précision meilleure que 1e-7 avec 160 points par axe.
const COTE = 160;
const noeuds = Array.from({ length: COTE }, (_, k) => (k + 0.5) / COTE).map((v) => [v ** 3 * (10 - 15 * v + 6 * v * v), (30 * (v * (1 - v)) ** 2) / COTE]);
export function esperanceCouple(formule) {
  let somme = 0;
  for (const [u, pu] of noeuds) for (const [v, pv] of noeuds) somme += formule.evaluer(u, v) * pu * pv;
  return somme;
}
export function jugerEstimateurCouple(texte, { reference, erreurs, nom, sinon }) {
  const formule = lire(texte, VARIABLES.UV);
  const valeurs = loiCouple(formule);
  if (valeurs.at(-1) - valeurs[0] < 1e-9) throw Error("Votre formule donne la même valeur à chaque tirage. Elle doit dépendre de $U$ et de $V$.");
  const I = esperanceCouple(lire(reference, VARIABLES.UV)), m = esperanceCouple(formule);
  if (Math.abs(m - I) < 1e-5) return { juste: true };
  const connue = erreurs.find((e) => ecartRelatif(valeurs, loiCouple(lire(e.formule, VARIABLES.UV))) < 0.002);
  return { juste: false, message: connue?.message ?? autreMoyenne(m, I, nom, sinon) };
}

// ---- Défis ----------------------------------------------------------------

// repartition : fonction de répartition visée ; sinon : message, à partir des valeurs rangées.
export function jugerLoi(texte, { repartition, erreurs, sinon }) {
  const valeurs = loi(lireU(texte));
  if (ecart(valeurs, repartition) <= TOLERANCE) return { juste: true };
  return { juste: false, message: erreurDeLoi(valeurs, erreurs)?.message ?? sinon(valeurs) };
}

const abscisses = Array.from({ length: 121 }, (_, k) => (k - 40) / 10);
export function jugerLimite(texte, { attendue, erreurs }) {
  const valeurs = abscisses.map(lire(texte, VARIABLES.x).evaluer);
  if (!valeurs.every(Number.isFinite)) throw Error("Cette formule n’a pas de valeur pour certains réels $x$.");
  const verdict = comparer(texte, { attendue, erreurs, variables: { x: [-2, 5] } });
  if (verdict) return verdict;
  const refus = (message) => ({ juste: false, message });
  if (valeurs.some((y) => y < -0.001 || y > 1.001)) return refus("Votre formule sort de $[0,1]$. Or $H(x)$ est une probabilité.");
  if (valeurs.some((y, k) => k && y < valeurs[k - 1] - 1e-9)) return refus("Votre formule diminue quand $x$ augmente. Une fonction de répartition est croissante.");
  return refus("Ce n’est pas la bonne limite. Écrivez d’abord $\\mathrm P(2L_n-\\ln n\\le x)$ pour $n$ fixé, puis faites tendre $n$ vers $+\\infty$.");
}

export function jugerAntithetique(texte, { reference, gain, erreurs }) {
  const formule = lireU(texte), valeurs = loi(formule), W = lire(reference, VARIABLES.U);
  if (valeurs[N - 1] - valeurs[0] < 1e-9) throw Error("Votre formule donne la même valeur à chaque tirage. Elle doit dépendre de $U$.");
  const I = esperance(W), m = esperance(formule);
  if (Math.abs(m - I) < 1e-6) {
    const sigma = (v) => Math.sqrt(moyenne(v.map((x) => (x - I) ** 2)));
    const [s, sW] = [sigma(valeurs), sigma(loi(W))];
    if (s <= sW / gain) return { juste: true };
    return { juste: false, message: `L’espérance est la bonne, mais l’écart type vaut ${texteNombre(s)}, contre ${texteNombre(sW)} pour $W$. Cherchez deux termes dont les erreurs se compensent.` };
  }
  const connue = erreurDeLoi(valeurs, erreurs);
  if (connue) return { juste: false, message: connue.message };
  if (Math.abs(m - I) < 0.005 * I) return { juste: false, message: "La moyenne est très proche de $I$, mais pas égale. N’utilisez pas de valeur arrondie." };
  return { juste: false, message: `En moyenne, votre formule donne ${texteNombre(m)} au lieu de $6{,}23$. Quelle est l’espérance de chacun de vos termes ?` };
}

const probabilites = Array.from({ length: 101 }, (_, k) => k / 100);
export function jugerReussite(texte, { attendue, erreurs }) {
  const valeurs = probabilites.map(lire(texte, VARIABLES.G).evaluer);
  if (!valeurs.every(Number.isFinite)) throw Error("Cette formule n’a pas de valeur pour certains $G$ entre $0$ et $1$.");
  const verdict = comparer(texte, { attendue, erreurs, variables: { G: [0, 1] } });
  if (verdict) return verdict;
  if (valeurs.some((y) => y < -0.001 || y > 1.001)) return { juste: false, message: "Votre formule sort de $[0,1]$ pour certaines valeurs de $G$. Or c’est une probabilité." };
  if (Math.abs(valeurs[100] - 1) > 0.001) return { juste: false, message: "Si $G=1$, les trois colis tombent assez près et la mission réussit toujours. Que donne votre formule ?" };
  return { juste: false, message: "Ce n’est pas la bonne probabilité. Dressez la liste des cas de réussite, puis ajoutez leurs probabilités." };
}

// La loi des points est imposée : une autre formule d’espérance I ne suffit pas.
export function jugerPreferentiel(texte, { attendue, erreurs, autreLoi }) {
  const formule = lireU(texte), valeurs = loi(formule), cible = lire(attendue, VARIABLES.U);
  const I = esperance(cible), m = esperance(formule);
  if (Math.abs(m - I) < 1e-6) return ecartRelatif(valeurs, loi(cible)) < 0.002 ? { juste: true } : { juste: false, message: autreLoi };
  return { juste: false, message: erreurDeLoi(valeurs, erreurs)?.message ?? autreMoyenne(m, I, "I", "au lieu de $6{,}23$. Simulez d’abord $X$ à partir de $U$, puis cherchez par quoi corriger $h(X)$.") };
}
