// Jugement mathématique des formules, sans point ni partie. Tout est déterministe :
// une formule juste ne peut pas être refusée par malchance.
import { lire, VARIABLES } from "../public/formule.js";
import { repartitionNormale } from "../public/lois.js";
import { verifier } from "../public/vendor/maths.min.js";

const N = 10_000;
const uniformes = Float64Array.from({ length: N }, (_, k) => (k + 0.5) / N);
const instants = Array.from({ length: 101 }, (_, k) => k / 20);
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
  for (let i = 0; i < N; ) {
    let j = i;
    while (j < N && valeurs[j] === valeurs[i]) j++;
    const y = F(valeurs[i]);
    // Une valeur isolée porte la masse 1/N : on compare au milieu du saut.
    max = Math.max(max, j - i === 1 ? Math.abs(y - (i + 0.5) / N) : Math.max(Math.abs(y - i / N), Math.abs(y - j / N)));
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

export function jugerRepartition(texte, { attendue, erreurs }) {
  const formule = lire(texte, VARIABLES.t);
  const valeurs = instants.map(formule.evaluer);
  if (!valeurs.every(Number.isFinite)) throw Error("Cette formule n’a pas de valeur pour certains instants t ≥ 0.");
  const verdict = comparer(texte, { attendue, erreurs, variables: { t: [0, 5] } });
  if (verdict) return verdict;
  if (Math.abs(valeurs[0]) > 0.001) return { juste: false, message: "Une attente est toujours positive. Que doit valoir $F(0)$ ? Et votre formule en $t=0$ ?" };
  if (valeurs.some((y, k) => k && y < valeurs[k - 1] - 1e-9)) return { juste: false, message: "Votre courbe descend. Une fonction de répartition est croissante." };
  if (valeurs.some((y) => y > 1.001)) return { juste: false, message: "Votre courbe dépasse $1$. Or $F(t)$ est une probabilité." };
  return { juste: false, message: "Votre courbe part bien de $0$, mais sa dérivée n’est pas la densité de l’énoncé. Dérivez votre formule pour comparer." };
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
  for (let k = N / 100; k < N - N / 100; k += 50)
    max = Math.max(max, Math.abs(a[k] - b[k]) / (0.05 + Math.abs(b[k])));
  return max;
}

// ---- Atelier 2 ------------------------------------------------------------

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
