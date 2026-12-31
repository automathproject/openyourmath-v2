// Lit une formule saisie par l’élève : « -ln(1-U)/2 », « 1-exp(-2t) », « e^(-2t) ».
// Aucun code n’est exécuté : le texte est analysé, puis évalué. Le même module sert
// au navigateur (essais) et au serveur (validation).
const fonctions = {
  ln: Math.log,
  exp: Math.exp,
  sqrt: Math.sqrt,
  racine: Math.sqrt,
  cos: Math.cos,
  sin: Math.sin,
  tan: Math.tan,
  arctan: Math.atan,
};
const constantes = { pi: [Math.PI, "\\pi"], "π": [Math.PI, "\\pi"], e: [Math.E, "e"] };
const conseils = {
  log: "Écrivez ln pour le logarithme népérien.",
  rand: "Écrivez U pour le nombre tiré entre 0 et 1.",
  random: "Écrivez U pour le nombre tiré entre 0 et 1.",
  lambda: "Remplacez λ par sa valeur.",
  "λ": "Remplacez λ par sa valeur.",
};
const connu = (table, nom) => Object.hasOwn(table, nom);
const jeton = /\s*(\d+(?:\.\d*)?|\.\d+|[a-z]+|[πλ√()+\-*/^])/y;
export const LONGUEUR = 128;

function decouper(texte) {
  const s = texte
    .toLowerCase()
    .replace(/[\u00a0\u202f]/g, " ")
    .replaceAll(",", ".")
    .replaceAll("**", "^")
    .replace(/[×·]/g, "*")
    .replace(/[÷:]/g, "/")
    .replace(/[−–]/g, "-")
    .trim();
  const jetons = [];
  jeton.lastIndex = 0;
  while (jeton.lastIndex < s.length) {
    const debut = jeton.lastIndex;
    const m = jeton.exec(s);
    if (!m) throw Error(`Signe non reconnu : « ${s.slice(debut).trim()[0]} ».`);
    jetons.push(m[1]);
  }
  return jetons;
}

// Un nœud : f, la valeur en fonction d’une ou deux variables ; tex, son écriture ; p, sa
// priorité (1 somme, 2 produit, 3 fraction, 4 puissance ou fonction, 5 atome) ;
// noms, les variables rencontrées.
const noeud = (f, tex, p, noms) => ({ f, tex, p, noms });
const union = (a, b) => [...a.noms, ...b.noms];
const par = (n, p) => (n.p < p ? `\\left(${n.tex}\\right)` : n.tex);

// variables : { noms: { m: 0, n: 1 }, tex: ["M", "n"], ailleurs: { u: "message" } }
// Les valeurs sont données à evaluer dans l’ordre de tex.
export function lire(texte, variables) {
  if (String(texte).length > LONGUEUR) throw Error("Cette formule est trop longue.");
  const jetons = decouper(String(texte));
  if (!jetons.length) throw Error("Saisissez une formule.");
  let k = 0;
  const prendre = (signe) => jetons[k] === signe && Boolean(++k);
  function somme() {
    let a = produit();
    for (;;) {
      const x = a;
      if (prendre("+")) {
        const b = produit();
        a = noeud((v, w) => x.f(v, w) + b.f(v, w), `${x.tex}+${par(b, 2)}`, 1, union(x, b));
      } else if (prendre("-")) {
        const b = produit();
        a = noeud((v, w) => x.f(v, w) - b.f(v, w), `${x.tex}-${par(b, 2)}`, 1, union(x, b));
      } else return a;
    }
  }
  function fois(a, b) {
    const negatif = a.tex.startsWith("-");
    const gauche = negatif && a.p === 1 ? a.tex : par(a, 2);
    const droite = par(b, 2);
    return noeud(
      (v, w) => a.f(v, w) * b.f(v, w),
      gauche + (/^\d/.test(droite) ? "\\times " : "\\,") + droite,
      negatif ? 1 : 2,
      union(a, b),
    );
  }
  function produit() {
    let a = signe();
    for (;;) {
      const x = a;
      if (prendre("*")) a = fois(x, signe());
      else if (prendre("/")) {
        const b = signe();
        a = noeud((v, w) => x.f(v, w) / b.f(v, w), `\\dfrac{${x.tex}}{${b.tex}}`, 3, union(x, b));
      }
      // Produit sous-entendu : 2t, 3(1-U). Jamais deux nombres de suite.
      else if (k < jetons.length && /^[a-zπλ√(]/.test(jetons[k])) a = fois(x, puissance());
      else return a;
    }
  }
  function signe() {
    if (prendre("+")) return signe();
    if (!prendre("-")) return puissance();
    const a = signe();
    // Une somme garde ses parenthèses : -(1-U).
    return { ...noeud((v, w) => -a.f(v, w), `-${par(a, 2)}`, 1, a.noms) };
  }
  function puissance() {
    const a = atome();
    if (!prendre("^")) return a;
    const b = signe();
    return noeud((v, w) => a.f(v, w) ** b.f(v, w), `${par(a, 5)}^{${b.tex}}`, 4, union(a, b));
  }
  function parenthese() {
    const a = somme();
    if (!prendre(")")) throw Error("Il manque une parenthèse fermante.");
    return a;
  }
  function atome() {
    const j = jetons[k++];
    if (j === undefined) throw Error("Cette formule est incomplète.");
    if (/^[\d.]/.test(j)) {
      const n = Number(j);
      return noeud(() => n, String(n).replace(".", "{,}"), 5, []);
    }
    if (j === "(") {
      const a = parenthese();
      return a;
    }
    if (connu(variables.noms, j)) {
      const rang = variables.noms[j], nom = variables.tex[rang];
      return noeud(rang ? (v, w) => w : (v) => v, nom, 5, [nom]);
    }
    // √n et √(n+1) : le radical porte sur ce qui le suit immédiatement.
    if (j === "√") {
      const a = atome();
      return noeud((v, w) => Math.sqrt(a.f(v, w)), `\\sqrt{${a.tex}}`, 4, a.noms);
    }
    if (connu(constantes, j)) {
      const [n, tex] = constantes[j];
      return noeud(() => n, tex, 5, []);
    }
    if (connu(fonctions, j)) {
      if (!prendre("(")) throw Error(`Mettez des parenthèses après ${j} : ${j}(…).`);
      const f = fonctions[j], a = parenthese();
      const tex = f === Math.sqrt ? `\\sqrt{${a.tex}}` : `\\${j}\\left(${a.tex}\\right)`;
      return noeud((v, w) => f(a.f(v, w)), tex, 4, a.noms);
    }
    if (connu(conseils, j)) throw Error(conseils[j]);
    if (connu(variables.ailleurs, j)) throw Error(variables.ailleurs[j]);
    if (/^[a-zπλ]/.test(j)) throw Error(`Nom inconnu : « ${j} ».`);
    throw Error(`Signe mal placé : « ${j} ».`);
  }
  const lu = somme();
  if (k < jetons.length)
    throw Error(jetons[k] === ")" ? "Il y a une parenthèse fermante en trop." : `Signe mal placé : « ${jetons[k]} ».`);
  return { evaluer: lu.f, tex: lu.tex, contient: (nom) => lu.noms.includes(nom) };
}

const seulementU = "L’ordinateur ne connaît que U. Exprimez le résultat avec U.";
const chiffres = "Remplacez ce symbole par sa valeur.";
const inconnues = { u: "Ici, les variables sont M et n.", t: "Ici, les variables sont M et n.", z: "C’est Z que l’on cherche : écrivez une formule avec M et n.", s: "Exprimez la somme avec M et n.", x: "Ici, les variables sont M et n.", mu: chiffres, sigma: chiffres };
export const VARIABLES = {
  t: { noms: { t: 0, x: 0 }, tex: ["t"], ailleurs: { u: "Ici, la variable est t." } },
  U: { noms: { u: 0 }, tex: ["U"], ailleurs: { t: seulementU, x: seulementU } },
  Mn: { noms: { m: 0, n: 1 }, tex: ["M", "n"], ailleurs: { ...inconnues, mn: "Écrivez M*n pour un produit.", nm: "Écrivez n*M pour un produit." } },
  n: { noms: { n: 0 }, tex: ["n"], ailleurs: { m: "La borne ne doit dépendre que de n. Quelles valeurs M peut-elle prendre ?", z: "La borne ne doit dépendre que de n." } },
};
