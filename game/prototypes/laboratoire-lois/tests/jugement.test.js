import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import references from "../exercices/references.json" with { type: "json" };
import { ecriture, lire, LONGUEUR, VARIABLES } from "../public/formule.js";
import { ecart, esperance, loi, moyenne } from "../engine/jugement.js";
import { atelierDe, ateliers, etape } from "../engine/etapes.js";
import { attente, cauchy, ecartNormal, integrale, largeurCentrale, moyennes, repartitionNormale, repartitionSomme, resumes } from "../public/lois.js";
import { random } from "../../../commun/engine/index.js";
import { inverser } from "../public/figures.js";

const u = (texte) => lire(texte, VARIABLES.U);
const t = (texte) => lire(texte, VARIABLES.t);
const { situation } = atelierDe("repartition");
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
test("Le TeX porte les questions, les données et les réponses du jeu", () => {
  assert.deepEqual(Object.keys(references), ateliers.map((a) => a.id));
  const cles = {
    attente: ["=1-e^{-2t}$", "$G(U)=-\\frac12\\ln(1-U)$", "$1-U$ est uniforme"],
    moyenne: ["2\\sqrt n\\,(M-0{,}5)$", "$b(n)=-\\sqrt n$", "n'a donc pas d'espérance"],
    integrale: ["$W=2\\,h(1+2U)=2\\sqrt{1+(1+2U)^3}$", "$e=1{,}96\\,\\displaystyle\\frac{S}{\\sqrt n}$", "environ $5{,}2$ fois plus de points"],
  };
  for (const { id, etapes } of ateliers) {
    const { uuid, taux, bornes, etapes: ancres } = references[id];
    const tex = readFileSync(new URL(`../exercices/dossiers/${uuid}.tex`, import.meta.url), "utf8");
    assert.ok(tex.includes(`\\uuid{${uuid}}`));
    assert.ok(tex.includes(bornes ? `\\int_${bornes[0]}^${bornes[1]}` : `$\\lambda=${taux}$`));
    assert.deepEqual(Object.keys(ancres), etapes.map((e) => e.id));
    const questions = tex.split("\\question{").slice(1);
    Object.values(ancres).forEach((ancre, k) => assert.ok(questions[k].split("\n")[0].includes(ancre), ancre));
    cles[id].forEach((cle, k) => assert.ok(questions[k].includes(cle), cle));
  }
});
test("Contrôle indépendant : intégrale de la densité, équation F(t)=U, moments", () => {
  const f = t(situation.densite).evaluer, F = t(etape("repartition").correction.formule).evaluer;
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
test("Toutes les écritures justes passent", () => {
  for (const x of ["1-exp(-2t)", "1-e^(-2t)", "1 - exp(-2*t)", "1-1/exp(2t)", "1-exp(-t)^2", "-(exp(-2t)-1)"])
    assert.equal(juger("repartition", x).juste, true, x);
  for (const x of ["-ln(1-U)/2", "-ln(U)/2", "-0,5*ln(1-u)", "-\\frac12\\ln(U)", "ln(1/U)/2", "ln(1/racine(U))", "-ln(racine(1-U))"])
    assert.equal(juger("simulateur", x).juste, true, x);
});
test("Chaque erreur prévue reçoit son commentaire, sans la réponse", () => {
  const cas = {
    repartition: { "exp(-2t)": /contraire/, "2exp(-2t)": /densité/, "-exp(-2t)": /primitive/, "1-exp(-t/2)": /pas la moyenne/, "1-2exp(-2t)": /primitive/, "1-exp(-t)": /dérivée/, "0,5+t": /F\(0\)/, "2t": /dépasse/, "t-t^2": /descend/ },
    simulateur: { "1-exp(-2U)": /appliqué/, "exp(-2U)": /résoudre/, "2exp(-2U)": /densité à/, "-2ln(1-U)": /trop étalé/, "-2ln(U)": /trop étalé/, "-ln(1-U)": /paramètre \$1/, "ln(1-U)/2": /négatives/, "ln(U)": /négatives/, "-ln((1-U)/2)": /porte sur/, U: /moyenne est bonne/, "3U": /1,5 min/ },
  };
  for (const [id, liste] of Object.entries(cas))
    for (const [x, motif] of Object.entries(liste)) {
      const { juste, message } = juger(id, x);
      assert.equal(juste, false, x);
      assert.match(message, motif, x);
      assert.ok(!/1-e\^\{-2t\}|-\\frac12\\ln|\\ln\(1-U\)/.test(message), "réponse donnée : " + x);
    }
  for (const e of etape("preuve").propositions.slice(1)) assert.ok(e.message);
});
test("Une saisie irrecevable n’est pas une erreur de raisonnement", () => {
  for (const x of ["0,5", "ln(U-1)/2", "1/0*U"]) assert.throws(() => juger("simulateur", x), x);
  assert.throws(() => juger("repartition", "ln(t)"));
  for (const x of [-1, 4, "0", 0.5, null, undefined]) assert.throws(() => juger("preuve", x));
});
test("Le seuil sépare des paramètres voisins, y compris pour une loi à valeurs répétées", () => {
  const F = (x) => (x < 0 ? 0 : 1 - Math.exp(-2 * x));
  assert.ok(ecart(loi(u("-ln(1-U)/2")), F) < 1e-9);
  assert.ok(ecart(loi(u("-ln(1-U)/2,05")), F) > 0.002);
  pres(ecart(loi(u("0,5+0*U")), F), 1 - Math.exp(-1), 1e-3);
});

// ---- Atelier 2 ------------------------------------------------------------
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
test("Atelier 2 : chaque erreur prévue reçoit son commentaire, sans la réponse", () => {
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

// ---- Atelier 3 ------------------------------------------------------------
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
test("Atelier 3 : chaque erreur prévue reçoit son commentaire, sans la réponse", () => {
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
