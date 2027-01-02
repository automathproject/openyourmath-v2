import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import references from "../exercices/references.json" with { type: "json" };
import { ecriture, lire, LONGUEUR, VARIABLES } from "../public/formule.js";
import { ecart, esperance, esperanceCouple, loi, loiCouple, moyenne } from "../engine/jugement.js";
import { atelierDe, ateliers, etape, etapes } from "../engine/etapes.js";
import { indications } from "../engine/indications.js";
import { attente, cauchy, ecartNormal, integrale, largeurCentrale, moyennes, normale, repartitionNormale, repartitionSomme, resumes } from "../public/lois.js";
import { random } from "../../../commun/engine/index.js";
import { inverser } from "../public/figures.js";

const u = (texte) => lire(texte, VARIABLES.U);
const t = (texte) => lire(texte, VARIABLES.t);
const { situation } = atelierDe("lecture");
const juger = (id, x) => etape(id).juger([0, 1, 2, 3], x);
const pres = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} au lieu de ${b}`);

test("Lecture : LaTeX du champ, texte de secours et écriture affichée", () => {
  pres(u("-\\frac{\\ln\\left(1-U\\right)}{2}").evaluer(0.3), -0.5 * Math.log(0.7));
  pres(u("-0,5ln(1−U)").evaluer(0.3), -0.5 * Math.log(0.7));
  pres(t("e^{-2t}").evaluer(0.7), Math.exp(-1.4));
  pres(t("e^(-2t)").evaluer(0.7), Math.exp(-1.4));
  assert.equal(u("1-e^(-2U)").tex, "1-e^{-2U}");
  assert.equal(ecriture("\\exponentialE^{ 2 }"), "e^{ 2 }");
});
test("Lecture : aucun code exécuté, messages utiles", () => {
  const refuse = (texte, motif, variable = VARIABLES.U) => assert.throws(() => lire(texte, variable), motif);
  refuse("", /Saisissez/);
  for (const x of ["alert(1)", "constructor", "u.constructor", "__proto__", "$U$<b>", "\\href{x}{U}"]) refuse(x, /./);
  refuse("\\log(U)", /Écrivez ln/);
  refuse("-\\ln(1-U", /parenthèse fermante/);
  refuse("\\frac{U}{\\placeholder{}}", /cases vides/);
  refuse("1/2U", /deux façons/);
  refuse("e^{-2t}", /ne connaît que \$U/);
  refuse("1-e^{-\\lambda t}", /valeurs/, VARIABLES.t);
  refuse("1-u", /variable est \$t/, VARIABLES.t);
  refuse("1".repeat(LONGUEUR + 1), /trop longue/);
});
test("Le TeX porte les calculs, les données et les réponses du jeu", () => {
  // « Lire un programme » n’a que des questions à choix : voir exercices.test.js.
  const avecCalculs = ateliers.filter((a) => a.etapes.some((e) => e.type === "formule"));
  assert.deepEqual(Object.keys(references), avecCalculs.map((a) => a.id));
  const cles = {
    premieres: ["$15+25U$", "$\\displaystyle\\frac{0{,}4}{\\sqrt n}$", "$x=15+25\\sqrt U$"],
    attente: ["$G(U)=-\\frac12\\ln(1-U)$", "$x=\\tan\\left(\\pi\\left(U-\\frac12\\right)\\right)$", "$t=-\\frac12\\ln\\left(1-(1-e^{-2})\\,U\\right)$"],
    moyenne: ["2\\sqrt n\\,(M-0{,}5)$", "$b(n)=-\\sqrt n$", "$M$ suit la même loi de Cauchy", "$H(x)=e^{-e^{-x}}$"],
    integrale: ["$W=2\\,h(1+2U)=2\\sqrt{1+(1+2U)^3}$", "$e=1{,}96\\,\\displaystyle\\frac{S}{\\sqrt n}$", "environ $5{,}2$ fois plus de points", "$A=\\frac{W+W'}{2}=h(1+2U)+h(3-2U)$"],
    tirages: ["$W=\\frac12\\sqrt{1-\\frac12\\ln(1-U)}$", "$W=2\\sqrt{1+U+2V}$", "$X=\\sqrt{1+8U}$"],
    largage: ["$G(r)=1-e^{-r^2/3200}$", "$X=40\\sqrt{-2\\ln U}\\,\\cos(2\\pi V)$", "\\approx 0{,}711$", "=3G^2-2G^3$"],
  };
  for (const { id, etapes } of avecCalculs) {
    const { uuid, taux, bornes, sigma, rayon, etapes: ancres } = references[id];
    const tex = readFileSync(new URL(`../exercices/dossiers/${uuid}.tex`, import.meta.url), "utf8");
    assert.ok(tex.includes(`\\uuid{${uuid}}`));
    const donnees = { premieres: [`$[${bornes}]$`, "la probabilité $0{,}2$"], attente: [`$\\lambda=${taux}$`, "$F(t)=1-e^{-2t}$"], moyenne: [`$\\lambda=${taux}$`], integrale: [`\\int_${bornes?.[0]}^${bornes?.[1]}`], tirages: ["\\sqrt{1+t}\\,e^{-2t}", "\\sqrt{1+x+y}"], largage: [`$\\sigma=${sigma}$`, `\\mathrm{P}(D\\leq ${rayon})`] };
    for (const d of donnees[id]) assert.ok(tex.includes(d), d);
    // Toute formule a sa question ; une question à choix n’y est que si elle donne aussi lieu à un calcul.
    assert.deepEqual(Object.keys(ancres), etapes.filter((e) => e.type === "formule" || ["cauchy", "rejet", "couple"].includes(e.id)).map((e) => e.id));
    const questions = tex.split("\\question{").slice(1);
    assert.equal(questions.length, Object.keys(ancres).length);
    Object.values(ancres).forEach((ancre, k) => assert.ok(questions[k].split("\n")[0].includes(ancre), ancre));
    cles[id].forEach((cle, k) => assert.ok(questions[k].includes(cle), cle));
  }
});
test("Contrôle indépendant : intégrale de la densité, équation F(t)=U, moments", () => {
  const f = t(situation.densite).evaluer, F = t(situation.repartition).evaluer;
  const G = u(etape("simulateur").correction.formule).evaluer;
  for (const b of [0.1, 0.5, 1, 2.5]) {
    const n = 2000, h = b / n;
    let s = f(0) + f(b);
    for (let k = 1; k < n; k++) s += (k % 2 ? 4 : 2) * f(k * h);
    pres((s * h) / 3, F(b), 1e-10);
  }
  for (const v of [0.01, 0.3, 0.5, 0.99]) {
    pres(F(G(v)), v, 1e-12);
    pres(inverser(F, v), G(v), 1e-9);
  }
  pres(moyenne(loi(u("-ln(1-U)/2"))), situation.esperance, 1e-3);
});
test("Lire la courbe : la probabilité d’une fenêtre est la hauteur de la bande, pas la croissance", () => {
  const F = t(situation.repartition).evaluer, G = (v) => inverser(F, v);
  for (const [a, b] of [[0, 0.5], [0.3, 0.8], [1, 2.5]]) {
    const part = (g) => Array.from({ length: 20_000 }, (_, k) => g((k + 0.5) / 20_000)).filter((x) => x > a && x <= b).length / 20_000;
    pres(part(G), Math.exp(-2 * a) - Math.exp(-2 * b), 1e-4);
    // T = U, croissante elle aussi, n’a pas la bonne loi.
    assert.ok(Math.abs(part((v) => v) - part(G)) > 0.05);
  }
});
test("Toutes les écritures justes passent", () => {
  for (const x of ["-ln(1-U)/2", "-ln(U)/2", "-0,5*ln(1-u)", "-\\frac12\\ln(U)", "ln(1/U)/2", "ln(1/racine(U))", "-ln(racine(1-U))"])
    assert.equal(juger("simulateur", x).juste, true, x);
});
test("Chaque erreur prévue reçoit son commentaire, sans la réponse", () => {
  const cas = {
    simulateur: { "1-exp(-2U)": /appliqué/, "exp(-2U)": /résoudre/, "2exp(-2U)": /densité à/, "-2ln(1-U)": /trop étalé/, "-2ln(U)": /trop étalé/, "-ln(1-U)": /paramètre \$1/, "ln(1-U)/2": /négatives/, "ln(U)": /négatives/, "-ln((1-U)/2)": /porte sur/, U: /moyenne est bonne/, "3U": /1,5 min/ },
  };
  for (const [id, liste] of Object.entries(cas))
    for (const [x, motif] of Object.entries(liste)) {
      const { juste, message } = juger(id, x);
      assert.equal(juste, false, x);
      assert.match(message, motif, x);
      assert.ok(!/1-e\^\{-2t\}|-\\frac12\\ln|\\ln\(1-U\)/.test(message), "réponse donnée : " + x);
    }
  for (const id of ["lecture", "preuve"]) for (const e of etape(id).propositions.slice(1)) assert.ok(e.message);
});
test("Une saisie irrecevable n’est pas une erreur de raisonnement", () => {
  for (const x of ["0,5", "ln(U-1)/2", "1/0*U"]) assert.throws(() => juger("simulateur", x), x);
  for (const id of ["lecture", "preuve"]) for (const x of [-1, 4, "0", 0.5, null, undefined]) assert.throws(() => juger(id, x));
});
test("Le seuil sépare des paramètres voisins, y compris pour une loi à valeurs répétées", () => {
  const F = (x) => (x < 0 ? 0 : 1 - Math.exp(-2 * x));
  assert.ok(ecart(loi(u("-ln(1-U)/2")), F) < 1e-9);
  assert.ok(ecart(loi(u("-ln(1-U)/2,05")), F) > 0.002);
  pres(ecart(loi(u("0,5+0*U")), F), 1 - Math.exp(-1), 1e-3);
});

// ---- Atelier 3 ------------------------------------------------------------
test("Deux variables : ordre des valeurs, lettres présentes et conseils", () => {
  const f = (x) => lire(x, VARIABLES.Mn);
  pres(f("\\frac{M-0{,}5}{\\frac{0{,}5}{\\sqrt n}}").evaluer(0.7, 9), 1.2);
  pres(f("2racine(n)(m-0,5)").evaluer(0.7, 9), 1.2);
  assert.deepEqual(["M", "n"].map(f("\\sqrt n").contient), [false, true]);
  assert.throws(() => f("\\sigma M"), /valeurs/);
  assert.throws(() => lire("-M", VARIABLES.n), /que de \$n/);
});
test("Lois : table normale, somme d’attentes et tirages", () => {
  for (const [x, p] of [[0, 0.5], [1, 0.841344746], [1.96, 0.975002105], [-3, 0.001349898]]) pres(repartitionNormale(x), p, 1e-9);
  pres(repartitionSomme(1, 0.7), 1 - Math.exp(-0.7), 1e-12);
  pres(repartitionSomme(3, 2), 1 - Math.exp(-2) * (1 + 2 + 2), 1e-12);
  // Valeurs annoncées dans la correction.
  pres(ecartNormal(1), 0.159, 5e-4);
  pres(ecartNormal(30), 0.024, 5e-4);
  pres(repartitionNormale(-1), 0.159, 5e-4);
  pres(repartitionNormale(-Math.sqrt(10)), 0.0008, 5e-5);
  const r = random("laboratoire");
  const ks = (v, F) => v.sort().reduce((m, x, k) => Math.max(m, Math.abs(F(x) - (k + 0.5) / v.length)), 0);
  assert.ok(ks(moyennes(20_000, 1, () => attente(r)), (x) => 1 - Math.exp(-x)) < 0.012);
  assert.ok(ks(moyennes(20_000, 5, () => attente(r)), (x) => repartitionSomme(5, 5 * x)) < 0.012);
  // La moyenne de n tirages de Cauchy a la loi d’un seul tirage.
  for (const n of [1, 50]) assert.ok(ks(moyennes(20_000, n, () => cauchy(r)), (x) => 0.5 + Math.atan(x) / Math.PI) < 0.012);
  pres(largeurCentrale(moyennes(20_000, 50, () => cauchy(r))), 2, 0.1);
});
test("Centrer et réduire : toute formule de même loi limite passe", () => {
  for (const x of ["2√n(M-0,5)", "(M-0,5)/(0,5/racine(n))", "(n*M-0,5n)/(0,5√n)", "2√n*M-√n", "2n^{0,5}*(M-1/2)", "√n(M-0,5)/M", "2√n(0,5-M)"])
    assert.equal(juger("standardiser", x).juste, true, x);
  for (const x of ["2√30(M-0,5)", "20(M-0,5)", "2√n(M-0,5)*1,02", "2√n(M-0,501)", "2√n(M-0,5)+0,05"])
    assert.equal(juger("standardiser", x).juste, false, x);
  assert.match(juger("standardiser", "20(M-0,5)").message, /n=2500.*écart type \$0\{,\}2\$.*certains/);
  for (const x of ["n", "ln(M-0,5)"]) assert.throws(() => juger("standardiser", x));
});
test("Borne : seule la plus grande convient", () => {
  for (const x of ["-√n", "-racine(n)", "-n^{0,5}", "2√n(0-0,5)", "-n/√n"]) assert.equal(juger("borne", x).juste, true, x);
  assert.match(juger("borne", "-√n+0,1").message, /n=1.*\$-0\{,\}9\$/);
  assert.match(juger("borne", "-√n-1").message, /plus grande/);
  assert.throws(() => juger("borne", "ln(-n)"));
});
test("Atelier 3 : chaque erreur prévue reçoit son commentaire, sans la réponse", () => {
  const cas = {
    standardiser: { "2(M-0,5)": /une seule attente/, "M-0,5": /pas réduite/, "√n(M-0,5)": /bon signe/, "4√n(M-0,5)": /variance d’une attente/, "2n(M-0,5)": /écart type \?/, "4n(M-0,5)": /variance de \$M/, "2√n*M": /centrée/, "2√n(M-2)": /paramètre/, "(M-n/2)/(√n/2)": /somme des/, "(n*M-0,5)/(0,5√n)": /Quelle est celle de la somme/ },
    borne: { "√n": /signe/, "-2√n": /aussi bas/, "-√n/2": /passe sous/, "-n": /trop basse/, "-1": /seulement/, 0: /reste au-dessus/, "-0,5": /facteur/ },
  };
  for (const [id, liste] of Object.entries(cas))
    for (const [x, motif] of Object.entries(liste)) {
      const { juste, message } = juger(id, x);
      assert.equal(juste, false, x);
      assert.match(message, motif, x);
      assert.ok(id === "borne" ? !/-\\sqrt n/.test(message) : !/\\sqrt/.test(message), "réponse donnée : " + x);
    }
  for (const e of etape("cauchy").propositions.slice(1)) assert.ok(e.message);
});

// ---- Atelier 4 ------------------------------------------------------------
test("Intégrale : trois calculs indépendants et valeurs annoncées", () => {
  const { h, bornes: [a, b] } = atelierDe("estimateur").situation;
  const f = lire(h, { lettres: ["x"], ailleurs: {} }).evaluer, W = u(etape("estimateur").correction.formule);
  const I = integrale(f, a, b);
  // Règle du point milieu, écrite sans le moteur de lecture.
  let milieu = 0;
  for (let k = 0; k < 20_000; k++) milieu += Math.sqrt(1 + (1 + (k + 0.5) / 10_000) ** 3) / 10_000;
  pres(I, milieu, 1e-8);
  pres(esperance(W), I, 1e-7);
  pres(I, 6.23, 5e-5);
  const carre = integrale((x) => f(x) ** 2, a, b) * 2, m = Math.sqrt(28);
  pres(carre, 44, 1e-9);
  pres(f(b), m);
  const simple = carre - I * I, rejet = 2 * m * I - I * I;
  pres(2 * m * I, 65.9, 0.05);
  pres(I * I, 38.8, 0.05);
  pres(simple, 5.2, 0.05);
  pres(rejet, 27.1, 0.05);
  pres(rejet / simple, 5.2, 0.05);
  pres(Math.sqrt(rejet / simple), 2.3, 0.05);
  // Espérance d’une formule non bornée : -ln(U) vaut 1 en moyenne.
  pres(esperance(u("-ln(U)")), 1, 1e-7);
});
test("Résumés d’une série : moyenne et écart type des premiers tirages", () => {
  const valeurs = [1, 2, 4, 9];
  let k = 0;
  const r = resumes(1, [2, 4], () => valeurs[k++]);
  pres(r.get(2)[0].m, 1.5);
  pres(r.get(2)[0].s, Math.SQRT1_2);
  pres(r.get(4)[0].m, 4);
  pres(r.get(4)[0].s, Math.sqrt((9 + 4 + 0 + 25) / 3));
});
test("Estimateur : toute formule d’espérance I passe", () => {
  for (const x of ["2racine(1+(1+2U)^3)", "2racine(1+(3-2U)^3)", "racine(1+(1+2U)^3)+racine(1+(3-2U)^3)", "2\\sqrt{1+\\left(1+2U\\right)^3}", "racine(4+4(1+2U)^3)", "4*U*racine(1+(1+2U^2)^3)"])
    assert.equal(juger("estimateur", x).juste, true, x);
  // Une valeur approchée recopiée depuis l’énoncé ne suffit pas.
  assert.match(juger("estimateur", "6,23+U-0,5").message, /valeurs exactes/);
  assert.match(juger("estimateur", "U").message, /0\{,\}5/);
  for (const x of ["6,23", "6,23+0*U", "ln(U-1)"]) assert.throws(() => juger("estimateur", x), x);
});
test("Demi-largeur : 1,96 ou 2 écarts types de M, sous toutes les écritures", () => {
  for (const x of ["1,96S/√n", "2S/√n", "1,96\\frac{S}{\\sqrt n}", "S*1,96/n^{0,5}", "1,96racine(S^2/n)", "1,96S/racine(n-1)"])
    assert.equal(juger("intervalle", x).juste, true, x);
  for (const x of ["1,9S/√n", "2,1S/√n"]) assert.equal(juger("intervalle", x).juste, false, x);
  assert.throws(() => juger("intervalle", "1,96/√n"), /ne contient pas \$S/);
  assert.throws(() => juger("intervalle", "1,96\\sigma/√n"), /inconnu/);
});
test("Atelier 4 : chaque erreur prévue reçoit son commentaire, sans la réponse", () => {
  const cas = {
    estimateur: { "racine(1+U^3)": /entre \$0\$ et \$1/, "2racine(1+U^3)": /restent entre/, "racine(1+(1+2U)^3)": /hauteur moyenne/, "racine(1+(3-2U)^3)": /hauteur moyenne/, "racine(1+(1+2U)^3)/2": /densité/, "3racine(1+(1+2U)^3)": /longueur/, "racine(1+(3U)^3)": /de \$0\$ à \$3/, "2racine(1+(3U)^3)": /commence à/, "3racine(1+(3U)^3)": /entre \$0\$ et \$3/, "2racine(1+(2U)^3)": /point de départ/, "2racine(1+(1+U)^3)": /s’arrêtent/, "racine(1+(1+U)^3)": /entre \$1\$ et \$2/, "2racine(1+(1+3U)^3)": /\$1\$ à \$4/, "1+2racine(1+U^3)": /avant de calculer/ },
    intervalle: { "S/√n": /68/, "1,645S/√n": /90/, "3,92S/√n": /largeur totale/, "2,58S/√n": /99/, "1,96S": /pas leur moyenne/, S: /pas leur moyenne/, "1,96S/n": /trop étroit/, "1,96S^2/√n": /variance \$S/, "S^2/n": /variance \$S/, "1,96racine(S/n)": /sous la racine/, "-1,96S/√n": /positive/, "S*√n": /trop large/, "S/n^2": /trop étroit/, "S/√n+1": /trop large/ },
  };
  for (const [id, liste] of Object.entries(cas))
    for (const [x, motif] of Object.entries(liste)) {
      const { juste, message } = juger(id, x);
      assert.equal(juste, false, x);
      assert.match(message, motif, x);
      assert.ok(!/1\+2U|96|\\sqrt n/.test(message), "réponse donnée : " + x);
    }
  for (const e of etape("rejet").propositions.slice(1)) assert.ok(e.message);
});

// ---- Atelier 5 ------------------------------------------------------------
test("Choisir ses tirages : valeurs annoncées, par des calculs indépendants", () => {
  const { courant, valeurs: { J, K, L } } = atelierDe("infini").situation, deux = (x) => lire(x, VARIABLES.UV);
  const [WJ, WK, WI] = ["infini", "double", "preferentiel"].map((id) => etape(id).correction.formule);
  const exact = integrale(t(courant).evaluer, 0, 30, 20_000);
  // Seconde écriture, après le changement de variable t = s² - 1.
  pres(exact, integrale((s) => 2 * s * s * Math.exp(-2 * (s * s - 1)), 1, 6, 4000), 1e-8);
  pres(J, exact, 5e-6);
  pres(esperance(u(WJ)), exact, 1e-7);
  // Primitive de √(1+x+y) en x et y : (4/15)(1+x+y)^(5/2), prise aux quatre coins.
  const volume = (4 / 15) * (4 ** 2.5 - 2 ** 2.5 - 3 ** 2.5 + 1);
  pres(K, volume, 5e-6);
  pres(esperanceCouple(deux(WK)), volume, 1e-7);
  pres(L, 3);
  const WU = etape("estimateur").correction.formule, I = esperance(u(WU)), sigma = (x) => Math.sqrt(moyenne(loi(u(x)).map((y) => (y - I) ** 2)));
  pres(esperance(u(WI)), I, 1e-7);
  pres(sigma(WI), 0.5, 0.005);
  pres((sigma(WU) / sigma(WI)) ** 2, 21, 0.5);
  // Variance infinie : l’intervalle manque L bien trop souvent, et 10 000 tirages n’y changent rien.
  const r = random("trompeur"), part = (tirer, but, n, series) => resumes(series, [n], tirer).get(n).filter(({ m, s }) => Math.abs(m - but) <= (1.96 * s) / Math.sqrt(n)).length / series;
  const rare = () => (1 - r()) ** (-2 / 3), sage = deux(WK).evaluer;
  for (const [n, series] of [[1000, 2000], [10_000, 600]]) pres(part(rare, L, n, series), 0.77, 0.06);
  pres(part(() => sage(r(), r()), K, 100, 4000), 0.945, 0.015);
});
test("Atelier 5 : toutes les écritures justes passent", () => {
  for (const x of ["racine(1-ln(1-U)/2)/2", "racine(1-ln(U)/2)/2", "(1-U)racine(1-ln(1-U))", "\\frac{1}{2}\\sqrt{1-\\frac{\\ln\\left(1-U\\right)}{2}}", "racine(1+U/(1-U))exp(-2U/(1-U))/(1-U)^2"]) assert.equal(juger("infini", x).juste, true, x);
  for (const x of ["2racine(1+U+2V)", "2racine(1+V+2U)", "2racine(4-U-2V)", "racine(4+4U+8V)", "racine(1+U+2V)+racine(1+U+2(1-V))", "(2/3)((3+U)^(3/2)-(1+U)^(3/2))"]) assert.equal(juger("double", x).juste, true, x);
  for (const [id, x] of [["infini", "0,605"], ["infini", "racine(1+ln(1-U)/2)/2"], ["infini", "racine(1+T)/2"], ["double", "3,13"], ["double", "2racine(1+x+y)"]]) assert.throws(() => juger(id, x), x);
});
test("Atelier 5 : chaque erreur prévue reçoit son commentaire, sans la réponse", () => {
  const cas = {
    infini: { "racine(1-ln(1-U)/2)": /densité est \$2e/, "2racine(1-ln(1-U)/2)": /déjà dans/, "(1-U)racine(1-ln(1-U)/2)": /deux fois/, "(1-U)racine(1-ln(1-U)/2)/2": /deux fois/, "racine(1-ln(U))": /paramètre \$1/, "racine(1-ln(1-U))/2": /paramètre \$1/, "racine(1-2ln(1-U))/2": /\$2\$ en moyenne/, "racine(1+U)exp(-2U)": /manque une partie/, "racine(1+U)/2": /dépasser/, "0,605+U-0,5": /valeurs exactes/, U: /ressemble/ },
    double: { "racine(1+U+2V)": /épaisseur moyenne/, "racine(1+U+2V)/2": /densité/, "3racine(1+U+2V)": /ajouté/, "4racine(1+U+2V)": /aire du rectangle/, "racine(1+U+V)": /carré/, "2racine(1+U+V)": /carré/, "2racine(1+3U)": /diagonale/, "racine(1+3V)": /diagonale/, "2racine(1+2U+2V)": /sortent/, "3,13+U-0,5": /valeurs exactes/, "U+V": /Placez d’abord/ },
  };
  for (const [id, liste] of Object.entries(cas))
    for (const [x, motif] of Object.entries(liste)) {
      const { juste, message } = juger(id, x);
      assert.equal(juste, false, x);
      assert.match(message, motif, x);
      assert.ok(!/\\ln|1\+U|2V/.test(message), "réponse donnée : " + x);
    }
  // La page ne contient pas les formules cherchées.
  for (const nom of ["vues", "figures", "ui"]) assert.ok(!/2 \* Math\.random\(\)|Math\.log\(1|-ln\(/.test(readFileSync(new URL(`../public/${nom}.js`, import.meta.url), "utf8").replace(/.*aire à estimer.*/g, "")), nom);
});

// ---- Atelier 6 ------------------------------------------------------------
const uv = (texte) => lire(texte, VARIABLES.UV);
test("Largage : valeurs annoncées, par des calculs indépendants", () => {
  const G = lire(etape("distance").correction.formule, VARIABLES.r).evaluer;
  // Probabilité du disque, par intégration en coordonnées cartésiennes.
  for (const r of [20, 60, 100]) {
    const phi = (x) => repartitionNormale(x / 40);
    pres(integrale((s) => ((Math.exp(-((r * Math.sin(s)) ** 2) / 3200) / (40 * Math.sqrt(2 * Math.PI))) * (2 * phi(r * Math.cos(s)) - 1)) * r * Math.cos(s), -Math.PI / 2, Math.PI / 2), G(r), 1e-6);
  }
  pres(G(60), 0.675, 5e-4);
  pres(2 * repartitionNormale(1.5 / Math.SQRT2) - 1, 0.711, 5e-4);
  // Couple simulé par les formules du corrigé : bonne probabilité pour A, mauvaise pour B.
  const f = uv(etape("impact").correction.formule).evaluer, r = random("largage"), n = 200_000;
  let a = 0, b = 0, croise = 0;
  for (let k = 0; k < n; k++) {
    const u = r(), v = r(), x = f(u, v), y = f(u, (v + 0.75) % 1);
    pres(y, 40 * Math.sqrt(-2 * Math.log(u)) * Math.sin(2 * Math.PI * v), 1e-6);
    if (Math.hypot(x, y) <= 60) a++;
    if (Math.hypot(x, x) <= 60) b++;
    if (x > 40 && y > 40) croise++;
  }
  pres(a / n, 0.6753, 0.004);
  pres(b / n, 0.7112, 0.004);
  pres(croise / n, (1 - repartitionNormale(1)) ** 2, 0.002);
});
test("Tirage normal de la page : bonne loi, sans formule d’inversion", () => {
  const r = random("normale"), v = Array.from({ length: 40_000 }, () => normale(r)).sort((a, b) => a - b);
  assert.ok(v.reduce((m, x, k) => Math.max(m, Math.abs(repartitionNormale(x) - (k + 0.5) / v.length)), 0) < 0.009);
  for (const nom of ["lois", "vues", "figures", "ui"])
    assert.ok(!/Math\.log\(|cos\(2|3200/.test(readFileSync(new URL(`../public/${nom}.js`, import.meta.url), "utf8").replace("Math.log(x / k)", "")), nom);
});
test("Atelier 6 : toutes les écritures justes passent", () => {
  for (const x of ["1-exp(-r^2/3200)", "1-e^{-\\frac{r^2}{2\\cdot 40^2}}", "1-exp(-(r/40)^2/2)", "1-1/exp(r^2/3200)"]) assert.equal(juger("distance", x).juste, true, x);
  for (const x of ["40racine(-2ln(U))cos(2πV)", "40\\sqrt{-2\\ln U}\\cos(2\\pi V)", "40racine(-2ln(V))sin(2πU)", "-40racine(-2ln(1-U))cos(2πV)", "racine(-3200ln(U))cos(2πV)", "40racine(2ln(1/U))sin(2πV)"])
    assert.equal(juger("impact", x).juste, true, x);
  assert.ok(ecart(loiCouple(uv("40racine(-2ln(U))cos(2πV)")), (x) => repartitionNormale(x / 40)) < 0.0015);
  assert.equal(juger("impact", "41racine(-2ln(U))cos(2πV)").juste, false);
  for (const x of ["40", "40racine(2ln(U))cos(2πV)", "40racine(-2ln(U))cos(θ)"]) assert.throws(() => juger("impact", x), x);
  assert.throws(() => juger("distance", "1-exp(-r^2/(2\\sigma^2))"), /valeurs/);
});
test("Atelier 6 : chaque erreur prévue reçoit son commentaire, sans la réponse", () => {
  const cas = {
    distance: { "exp(-r^2/3200)": /contraire/, "1-exp(-r^2/1600)": /devenu le/, "1-exp(-r^2/80)": /variance/, "1-exp(-r^2/2)": /\$1\$ m/, "1-exp(-r/40)": /exponentielle/, "1-exp(-r/3200)": /pas \$r/, "r/1600*exp(-r^2/3200)": /densité de \$D/, "exp(-r^2/3200)/(3200π)": /densité du couple/, "r^2/3200": /petit seulement/, "0,5": /G\(0\)/, r: /dépasse/, "r/200": /suit pas/, "sin(r)^2/2": /diminue/ },
    impact: { "racine(-2ln(U))cos(2πV)": /écart type \$1/, "1600racine(-2ln(U))cos(2πV)": /variance/, "40racine(-ln(U))cos(2πV)": /28/, "racine(-80ln(U))cos(2πV)": /divisé/, "40racine(-2ln(U))": /distance \$D/, "-80ln(U)cos(2πV)": /revenir/, "40cos(2πV)": /seule la direction/, "40racine(-2ln(U))cos(V)": /même côté/, "40racine(-2ln(U))cos(360V)": /radians/, "40racine(-2ln(U))cos(2πU)": /même nombre/, "69,282(2U-1)": /pas normale/, U: /0\{,\}289/ },
  };
  for (const [id, liste] of Object.entries(cas))
    for (const [x, motif] of Object.entries(liste)) {
      const { juste, message } = juger(id, x);
      assert.equal(juste, false, x);
      assert.match(message, motif, x);
      assert.ok(!/2\\pi|e\^\{-r|sqrt\{-2/.test(message), "réponse donnée : " + x);
    }
  for (const e of etape("couple").propositions.slice(1)) assert.ok(e.message);
});

// ---- Atelier 1 ------------------------------------------------------------
test("Ateliers 1 et 2 : toutes les écritures justes passent", () => {
  const justes = {
    uniforme: ["15+25U", "40-25U", "15+(40-15)U", "25(U+0,6)", "15(1-U)+40U"],
    proportion: ["0,4/√n", "racine(0,16/n)", "racine(0,2*0,8/n)", "\\frac{\\sqrt{0,16n}}{n}", "\\frac{2}{5\\sqrt{n}}"],
    aberrantes: ["tan(π(U-1/2))", "tan(πU-π/2)", "-1/tan(πU)", "tan(πU)", "\\tan\\left(\\pi\\left(U-\\frac12\\right)\\right)", "tan(π(1/2-U))"],
  };
  for (const [id, liste] of Object.entries(justes)) for (const x of liste) assert.equal(juger(id, x).juste, true, id + " " + x);
  for (const [id, x] of [["uniforme", "20"], ["aberrantes", "3"], ["proportion", "racine(p(1-p)/n)"], ["proportion", "K/n"], ["proportion", "1/(n-1)"]]) assert.throws(() => juger(id, x), x);
});
test("Ateliers 1 et 2 : chaque erreur prévue reçoit son commentaire, sans la réponse", () => {
  const cas = {
    uniforme: { "15+40U": /longueur/, "40U": /à 8\sh\./, "25U": /longueur de l’intervalle est/, "40+15U": /8\sh\s40/, "40+25U": /8\sh\s40/, "15+U": /étirer/, "25(15+U)": /décalez avant/, "U/25": /multiplier/, "15+25U^2": /pas plat/, "15+20U": /de \$15\$ à \$35\$/ },
    proportion: { "0,16/n": /variance de \$K\/n/, "0,16n": /variance de \$K\$/, "0,4√n": /écart type de \$K\$/, "0,4/n": /trop vite/, "0,4": /un seul véhicule/, "0,16": /variance pour un seul/, "0,16/√n": /oublié une racine/, "racine(0,2/n)": /manque un facteur/, "0,2/√n": /n’est pas \$p/, "-0,4/√n": /positif/, "n": /diminue pas/, "0,5/√n": /0\{,\}05/ },
    aberrantes: { "arctan(U)/π+1/2": /appliqué \$F/, "arctan(U)/π": /primitive/, "1/(π(1+U^2))": /densité/, "tan(U)": /1\{,\}56/, "tan(U-1/2)": /0\{,\}55/, "tan((U-1/2)/π)": /diviser ou multiplier/, "πtan(U-1/2)": /1\{,\}72/, "tan(πU/2)": /positives/, "arctan(π(U-1/2))": /reste à trouver/, "tan(180(U-1/2))": /radians/, "2tan(π(U-1/2))": /de \$-2\$ à \$2\$/, "4U-2": /moitié centrale de vos valeurs est/ },
  };
  for (const [id, liste] of Object.entries(cas))
    for (const [x, motif] of Object.entries(liste)) {
      const { juste, message } = juger(id, x);
      assert.equal(juste, false, id + " " + x);
      assert.match(message, motif, x);
      assert.ok(!/25U|\\tan|\{,\}4\}?\{?\\sqrt/.test(message), "réponse donnée : " + x);
    }
  for (const e of etape("bernoulli").propositions.slice(1)) assert.ok(e.message);
});
test("Indications : au moins deux par question, sans la réponse", () => {
  assert.deepEqual(Object.keys(indications), etapes.map((e) => e.id));
  const reponses = { uniforme: /15|25/, proportion: /0\{,\}4|0\{,\}16|0\{,\}8/, simulateur: /\\ln/, aberrantes: /\\tan/, standardiser: /0\{,\}5|\\sqrt/, borne: /\\sqrt/, estimateur: /1\+2U|2\\,h/, intervalle: /1\{,\}96/, distance: /1-e|3200/, impact: /\\sqrt|2\\pi/, dernier: /15\+25/, sachant: /\\ln/, maximum: /e\^\{-e/, antithetique: /h\(1\+2U\)\+/, deux: /2G\^3/, infini: /\\ln|\\frac12/, double: /1\+U|2V/, preferentiel: /\\sqrt\{1\+8U\}/ };
  for (const [id, liste] of Object.entries(indications)) {
    assert.ok(liste.length >= 2 && new Set(liste).size === liste.length, id);
    for (const t of liste) {
      assert.equal(t.split("$").length % 2, 1, t);
      assert.equal(t.split("`").length % 2, 1, t);
      if (reponses[id]) assert.doesNotMatch(t, reponses[id], id);
      else assert.ok(!t.includes(etape(id).propositions[0].texte), id);
    }
  }
  assert.deepEqual(Object.keys(reponses).sort(), etapes.filter((e) => e.type === "formule").map((e) => e.id).sort());
  // Celles des défis vont plus loin : trois par question.
  for (const e of etapes.filter((x) => x.defi)) assert.equal(indications[e.id].length, 3, e.id);
});
test("Python : dans les étapes de simulation, jamais avant la correction", () => {
  for (const e of atelierDe("graine").etapes) assert.ok(e.propositions.length === 4 && e.propositions.slice(1).every((p) => p.message), e.id);
  const avec = ateliers.flatMap((a) => a.etapes).filter((e) => e.correction.python).map((e) => e.id);
  assert.deepEqual(avec, ["uniforme", "bernoulli", "proportion", "dernier", "simulateur", "aberrantes", "sachant", "estimateur", "intervalle", "antithetique", "infini", "double", "preferentiel", "impact", "boucle", "normalisation", "appels"]);
  for (const id of avec) assert.ok(!/[−’^π√]|\d,\d/.test(etape(id).correction.python.replace(/#.*/g, "")), id);
});
test("Ateliers 1 et 2 : valeurs annoncées et tirages de la page", () => {
  const f = lire(situation.densiteCauchy, { lettres: ["x"], ailleurs: {} }).evaluer;
  pres(1 - integrale(f, -20, 20, 4000), 1 - (2 / Math.PI) * Math.atan(20), 1e-9);
  pres(1 - integrale(f, -20, 20, 4000), 0.032, 5e-4);
  const r = random("premieres"), v = Array.from({ length: 40_000 }, () => cauchy(r)).sort((a, b) => a - b);
  assert.ok(v.reduce((m, x, k) => Math.max(m, Math.abs(0.5 + Math.atan(x) / Math.PI - (k + 0.5) / v.length)), 0) < 0.009);
  // Proportions simulées à partir du test U < 0,2 : l’écart type du corrigé est le bon.
  const p = moyennes(20_000, 100, () => (r() < 0.2 ? 1 : 0)), m = moyenne([...p]);
  pres(m, 0.2, 0.002);
  pres(Math.sqrt(moyenne([...p].map((x) => (x - m) ** 2))), lire("0,4/√n", VARIABLES.K).evaluer(100), 0.001);
  for (const nom of ["lois", "vues", "figures", "ui"])
    assert.ok(!/Math\.tan|arctan|Math\.atan/.test(readFileSync(new URL(`../public/${nom}.js`, import.meta.url), "utf8")), nom);
});

// ---- Défis ----------------------------------------------------------------
test("Défis : un par atelier, en dernier, sans la loi visée dans la page", () => {
  for (const { id, etapes: liste } of ateliers) assert.deepEqual(liste.map((e) => Boolean(e.defi)), liste.map((_, k) => k === liste.length - 1), id);
  const page = readFileSync(new URL("../public/vues.js", import.meta.url), "utf8");
  const defis = page.slice(page.indexOf("// ---- Défis"), page.indexOf("export const vues"));
  assert.ok(defis.length > 500 && !/densite|support|sqrt|exp\(/.test(defis));
});
test("Défis : toutes les écritures justes passent", () => {
  const justes = {
    dernier: ["15+25racine(U)", "40-25(1-racine(U))", "15+25racine(1-U)", "15+\\sqrt{625U}", "15+25U^{1/2}"],
    sachant: ["-ln(1-(1-exp(-2))U)/2", "-ln(U+(1-U)exp(-2))/2", "-0,5*ln(1-0,8647U)"],
    maximum: ["exp(-exp(-x))", "e^{-e^{-x}}", "1/exp(exp(-x))"],
    antithetique: ["racine(1+(1+2U)^3)+racine(1+(3-2U)^3)", "(2racine(1+(1+2U)^3)+2racine(1+(1+2(1-U))^3))/2", "racine(1+(1+U)^3)+racine(1+(3-U)^3)"],
    preferentiel: ["4racine(1+(1+8U)^(3/2))/racine(1+8U)", "\\frac{4\\sqrt{1+\\sqrt{1+8U}^3}}{\\sqrt{1+8U}}", "4racine(1+racine(9-8U)^3)/racine(9-8U)", "4racine(1/(1+8U)+racine(1+8U))"],
    deux: ["3G^2-2G^3", "G^3+3G^2(1-G)", "1-(1-G)^3-3G(1-G)^2"],
  };
  for (const [id, liste] of Object.entries(justes)) for (const x of liste) assert.equal(juger(id, x).juste, true, id + " " + x);
  for (const [id, x] of [["dernier", "20"], ["antithetique", "6,23+0*U"], ["maximum", "(1-exp(-x)/n)^n"], ["maximum", "ln(x)"], ["deux", "3G(r)^2"], ["deux", "1/G"]]) assert.throws(() => juger(id, x), id + " " + x);
});
test("Défis : chaque erreur prévue reçoit son commentaire, sans la réponse", () => {
  const cas = {
    dernier: { "15+25U": /un seul convoi/, "15+25U^2": /au carré/, "15+25(1-racine(U))": /premier arrivé/, "40-25racine(U)": /premier arrivé/, "40racine(U)": /sortent/, "15+U": /À quelle condition/ },
    sachant: { "-ln(1-U)/2": /sans condition/, U: /uniformes/, "(1-exp(-2U))/(1-exp(-2))": /l’inverse/, "1-exp(-2U)": /appliqué \$F/, "-ln(1-exp(-2)U)/2": /divisé par/, "-(1-exp(-2))ln(1-U)/2": /même proportion/, "-ln(1-(1-exp(-2))U)": /jusqu’à \$2/, "-U": /négatives/, "3U": /dépassent/, "U^2": /quotient/ },
    preferentiel: { "2racine(1+(1+2U)^3)": /pas la densité/, "racine(1+(1+2U)^3)+racine(1+(3-2U)^3)": /pas la densité/, "racine(1+racine(1+8U)^3)": /se débarrasser/, "2racine(1+racine(1+8U)^3)": /points uniformes/, "racine(1+8U)racine(1+racine(1+8U)^3)/4": /multiplié par la densité/, "racine(1+racine(1+8U)^3)/racine(1+8U)": /manque un facteur/, "4racine(1+(1+8U)^3)/(1+8U)": /de \$1\$ à \$9/, "4racine(1+racine(8U)^3)/racine(8U)": /partent de \$0/, "4racine(1+(1+2U)^3)/(1+2U)": /uniformes sur/, U: /Simulez d’abord/ },
    maximum: { "exp(-x)": /dépasse/, "1-exp(-x)": /une seule attente/, "1-exp(-2x)": /une seule attente/, "1-exp(-exp(-x))": /contraire/, "exp(-exp(-2x))": /facteur/, "exp(-exp(x))": /signes/, "exp(exp(-x))": /signes/, x: /sort de/, "1/(1+exp(x))": /diminue/, "1/(1+exp(-x))": /bonne limite/ },
    antithetique: { "2racine(1+(1+2U)^3)": /l’écart type vaut/, "2racine(1+(1+2U)^3)+2racine(1+(3-2U)^3)": /2I/, "2racine(1+(1+2U)^3)-2racine(1+(3-2U)^3)": /nulle/, "(racine(1+(1+2U)^3)+racine(1+(3-2U)^3))/2": /hauteur moyenne/, "6,23+0,01(U-0,5)": /arrondie/, U: /En moyenne/ },
    deux: { "G^2": /d’avance/, "G^3": /Un seul échec/, "1-(1-G)^3": /au moins un/, "3G^2(1-G)": /exactement/, "G^2(1-G)": /choix/, "3G^2": /plusieurs fois/, "2G^2": /sort de/, "G/2": /réussit toujours/, G: /liste des cas/ },
  };
  const reponses = { dernier: /15\+25/, sachant: /\\ln/, maximum: /e\^\{-e/, antithetique: /3-2U/, preferentiel: /1\+8U|dfrac\{4/, deux: /2G\^3/ };
  for (const [id, liste] of Object.entries(cas))
    for (const [x, motif] of Object.entries(liste)) {
      const { juste, message } = juger(id, x);
      assert.equal(juste, false, id + " " + x);
      assert.match(message, motif, id + " " + x);
      assert.doesNotMatch(message, reponses[id], "réponse donnée : " + x);
    }
});
test("Défis : corrections comparées à une simulation directe", () => {
  const r = random("defis"), n = 40_000, T = () => attente(r) / 2;
  const ks = (tirer, F) => Array.from({ length: n }, tirer).sort((a, b) => a - b).reduce((m, x, k) => Math.max(m, Math.abs(F(x) - (k + 0.5) / n)), 0);
  const inverse = (id) => u(etape(id).correction.formule).evaluer;
  // Écart entre la loi de la formule et celle du phénomène simulé sans elle.
  const suit = (id, tirer) => {
    const v = loi(u(etape(id).correction.formule)), F = (x) => v.filter((y) => y <= x).length / v.length;
    const essais = Array.from({ length: n }, tirer);
    for (const k of [0.1, 0.3, 0.5, 0.7, 0.9]) pres(essais.filter((x) => x <= inverse(id)(k)).length / n, F(inverse(id)(k)), 0.012);
  };
  suit("dernier", () => Math.max(15 + 25 * r(), 15 + 25 * r()));
  suit("sachant", () => {
    let t;
    do t = T(); while (t > 1);
    return t;
  });
  const H = lire(etape("maximum").correction.formule, VARIABLES.x).evaluer;
  for (const x of [-1, 0, 1, 3]) pres((1 - Math.exp(-x) / 1e6) ** 1e6, H(x), 1e-5);
  // Programme de l’atelier 7 : sans mémoire.
  assert.ok(ks(() => {
    let t = 0;
    while (t < 1) t = T();
    return t - 1;
  }, (x) => 1 - Math.exp(-2 * x)) < 0.009);
  const P = lire(etape("deux").correction.formule, VARIABLES.G).evaluer;
  let reussites = 0;
  for (let k = 0; k < n; k++) if ([0, 0, 0].filter(() => r() < 0.675).length >= 2) reussites++;
  pres(P(0.675), reussites / n, 0.012);
  pres(P(0.675), 0.75, 0.005);
  // Variables antithétiques : écarts types et gain annoncés.
  const sigma = (x) => { const v = loi(u(x)), m = moyenne(v); return Math.sqrt(moyenne(v.map((y) => (y - m) ** 2))); };
  const [sW, sA] = [sigma(etape("estimateur").correction.formule), sigma(etape("antithetique").correction.formule)];
  pres(sW, 2.28, 0.005);
  pres(sA, 0.21, 0.005);
  pres(sW ** 2 / 2 / sA ** 2, 60, 2);
});
