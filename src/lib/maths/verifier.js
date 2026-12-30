// src/lib/maths/verifier.js
// Vérification d'une réponse mathématique saisie en LaTeX.
//
//   verifier({ type: 'nombre', valeur: '\\frac{4\\sqrt6}{3}', forme: 'exacte' }, saisie)
//   → { statut, message }
//
// statut :
//   'juste'
//   'faux'
//   'forme'     la valeur convient, pas l'écriture demandée
//   'illisible' saisie vide, incomplète ou ambiguë
// Les deux derniers ne sont pas des erreurs de calcul : ne pas les pénaliser.
//
// Module sans dépendance au navigateur ni à SvelteKit. Une description de
// réponse (`attendu`) est du JSON : elle peut venir d'un fichier ou de la base.
// Référence des types : docs/saisie-mathematiques.md.

import { ErreurSaisie, decouper, lire } from "./lecture.js";
import { controler, evaluer } from "./evaluer.js";
import { comparer, lireEnsemble, lireListe } from "./ensembles.js";
import {
  aDecimales,
  chiffres,
  developpee,
  factorisee,
  irreductible,
} from "./formes.js";
import { egaux, estNul, oppose, produit, rationnel, somme } from "./nombres.js";

const juste = () => ({ statut: "juste", message: "" });
const faux = (message = "") => ({ statut: "faux", message });
const forme = (message) => ({ statut: "forme", message });

// --- Points d'essai -------------------------------------------------------

const ESSAIS = 30;
const ESSAIS_MIN = 8;

/** Suite pseudo-aléatoire fixe : une même réponse reçoit toujours le même verdict. */
function hasard(graine = 20261229) {
  let x = graine;
  return () => (x = (x * 48271) % 2147483647) / 2147483647;
}

/**
 * Valeurs d'essai des variables. Chaque domaine est [min, max] pour un réel,
 * { entier: true, min, max } pour un entier. Les réels sont tirés au millième,
 * donc connus exactement : deux polynômes à coefficients rationnels se
 * comparent sans aucun arrondi.
 */
function essais(variables) {
  const r = hasard();
  const domaines = Object.entries(variables);
  return Array.from({ length: domaines.length ? ESSAIS : 1 }, () =>
    Object.fromEntries(
      domaines.map(([nom, d]) => {
        if (Array.isArray(d))
          return [
            nom,
            rationnel(Math.round((d[0] + (d[1] - d[0]) * r()) * 1000), 1000),
          ];
        const { min = 1, max = 12 } = d;
        return [nom, rationnel(min + Math.floor(r() * (max - min + 1)))];
      }),
    ),
  );
}

/** « x », ['x', 'n'] ou { x: [0, 1] } : domaine par défaut [−3 ; 3]. */
function domaines(variables = {}) {
  const liste = typeof variables === "string" ? [variables] : variables;
  return Array.isArray(liste)
    ? Object.fromEntries(liste.map((x) => [x, [-3, 3]]))
    : liste;
}

// --- Lecture d'une expression ----------------------------------------------

function lireExpression(saisie, attendu, options = {}) {
  const arbre = lire(sansMembreGauche(saisie, attendu.nom));
  const constantes = controler(arbre, {
    variables: Object.keys(domaines(attendu.variables)),
    complexe: attendu.complexe,
    ...options,
  });
  return {
    arbre,
    constantes,
    en: (point) => evaluer(arbre, point, attendu.complexe),
  };
}

/** « F(x) = … » : le membre de gauche rappelle la question, il n'est pas jugé. */
function sansMembreGauche(saisie, nom) {
  const membres = decouper(String(saisie ?? ""), "=");
  if (membres.length !== 2) return saisie;
  const gauche = membres[0].replace(/\\(?:left|right)|[\s{}]/g, "");
  return /^[a-zA-Z](?:_\w+)?(?:\([a-zA-Z](?:[,;][a-zA-Z])*\))?$/.test(gauche) ||
    gauche === nom
    ? membres[1]
    : saisie;
}

/** Une faute de la description, à corriger par l'auteur : elle ne concerne pas l'élève. */
function lireAttendu(texte, attendu, options) {
  try {
    return lireExpression(texte, attendu, options);
  } catch (err) {
    throw new Error(
      `Réponse attendue illisible « ${texte} » : ${err.message}`,
      { cause: err },
    );
  }
}

function pointsUtiles(E, attendu) {
  const tous = essais(domaines(attendu.variables));
  const utiles = tous.map((p) => ({ p, v: E.en(p) })).filter(({ v }) => v);
  if (utiles.length < Math.min(ESSAIS_MIN, tous.length)) {
    throw new Error(
      `« ${attendu.valeur} » n’est presque jamais définie : précisez le domaine des variables.`,
    );
  }
  return utiles;
}

const memeFonction = (utiles, S) =>
  utiles.every(({ p, v }) => {
    const s = S.en(p);
    return s && egaux(v, s);
  });

/** Message d'une erreur prévue par l'auteur, si la saisie la reproduit. */
function piege(attendu, reproduit) {
  return attendu.pieges?.find((p) => reproduit(p.valeur))?.message;
}

function verifierForme(attendu, S, exactement) {
  const x = Object.keys(domaines(attendu.variables))[0];
  if (attendu.forme === "irreductible") return irreductible(S.arbre);
  if (attendu.forme === "exacte")
    return aDecimales(S.arbre) && !exactement
      ? "Donnez la valeur exacte, sans nombre à virgule."
      : null;
  if (attendu.forme === "developpee") return developpee(S.arbre, x);
  if (attendu.forme === "factorisee")
    return factorisee(S.arbre, x, attendu.complexe);
  if (attendu.forme) throw new Error(`Forme inconnue : ${attendu.forme}`);
  return null;
}

// --- Types de réponse -------------------------------------------------------

function nombre(attendu, saisie) {
  const v = lireAttendu(attendu.valeur, attendu).en({});
  if (!v) throw new Error(`« ${attendu.valeur} » n’a pas de valeur.`);
  const S = lireExpression(saisie, attendu);
  const s = S.en({});
  if (!s)
    return { statut: "illisible", message: "Ce calcul n’a pas de valeur." };
  const ecart = Math.hypot(s.re - v.re, s.im - v.im);
  if (attendu.tolerance !== undefined) {
    if (ecart <= attendu.tolerance + 1e-12) return juste();
  } else if (egaux(v, s)) {
    const manque = verifierForme(attendu, S, Boolean(v.q && s.q));
    return manque ? forme(manque) : juste();
  } else {
    // Un arrondi correct de la bonne valeur n'est pas une erreur de calcul.
    const n = chiffres(S.arbre);
    if (n !== null && n >= 2 && ecart <= 0.5 * 10 ** -n + 1e-12)
      return forme(
        "C’est une bonne valeur approchée. Donnez la valeur exacte.",
      );
  }
  return faux(
    piege(attendu, (p) => {
      const w = lireAttendu(p, attendu).en({});
      return (
        w &&
        (attendu.tolerance === undefined
          ? egaux(w, s)
          : Math.hypot(s.re - w.re, s.im - w.im) <= attendu.tolerance)
      );
    }),
  );
}

function expression(attendu, saisie) {
  const E = lireAttendu(attendu.valeur, attendu);
  const utiles = pointsUtiles(E, attendu);
  const S = lireExpression(saisie, attendu);
  if (memeFonction(utiles, S)) {
    const manque = verifierForme(attendu, S, false);
    return manque ? forme(manque) : juste();
  }
  const message = piege(attendu, (p) => {
    const P = lireAttendu(p, attendu);
    const w = utiles
      .map(({ p: point }) => ({ p: point, v: P.en(point) }))
      .filter(({ v }) => v);
    return (
      w.length >= Math.min(ESSAIS_MIN, utiles.length) && memeFonction(w, S)
    );
  });
  if (message) return faux(message);
  const absents = utiles.filter(({ p }) => !S.en(p)).length;
  return faux(
    absents
      ? "Cette expression n’est pas définie partout où elle devrait l’être."
      : "",
  );
}

/** Une primitive, à une constante près. L'élève peut écrire « + C ». */
function primitive(attendu, saisie) {
  const utiles = pointsUtiles(lireAttendu(attendu.valeur, attendu), attendu);
  const S = lireExpression(saisie, attendu, { libres: true });
  if (S.constantes.length > 1)
    throw new ErreurSaisie("Une seule constante suffit.");
  const convient = [0, 1].every((c) => {
    const extra = Object.fromEntries(
      S.constantes.map((k) => [k, rationnel(c)]),
    );
    let reference;
    return utiles.every(({ p, v }) => {
      const s = S.en({ ...p, ...extra });
      if (!s) return false;
      // Comparer s à v + constante garde la précision propre à chaque point.
      reference ??= somme(s, oppose(v));
      const cible = somme(v, reference);
      return cible && egaux(cible, s);
    });
  });
  return convient ? juste() : faux();
}

/** Équation cartésienne, à un facteur non nul près : { valeur: 'x+y+z-1=0' }. */
function equation(attendu, saisie) {
  const membres = (texte, lecture) => {
    const m = decouper(String(texte ?? ""), "=");
    if (m.length !== 2 || !m[0] || !m[1])
      throw new ErreurSaisie("On attend une équation, avec un signe « = ».");
    const [g, d] = m.map((x) => lecture(x));
    return (p) => {
      const [a, b] = [g.en(p), d.en(p)];
      return a && b && somme(a, oppose(b));
    };
  };
  const E = membres(attendu.valeur, (x) => lireAttendu(x, attendu));
  const S = membres(saisie, (x) =>
    lireExpression(x, { ...attendu, nom: undefined }),
  );
  const valeurs = essais(domaines(attendu.variables)).map((p) => [E(p), S(p)]);
  if (valeurs.filter(([e]) => e).length < ESSAIS_MIN)
    throw new Error("Précisez le domaine des variables.");
  const repere = valeurs.find(([e, s]) => e && s && !estNul(e) && !estNul(s));
  if (!repere) return faux();
  const convient = valeurs.every(([e, s]) => {
    if (!e) return true;
    if (!s) return false;
    const [a, b] = [produit(e, repere[1]), produit(s, repere[0])];
    return a && b && egaux(a, b);
  });
  return convient ? juste() : faux();
}

function ensemble(attendu, saisie) {
  const lireSur = (texte) => {
    try {
      return lireEnsemble(texte);
    } catch (err) {
      throw new Error(
        `Ensemble attendu illisible « ${texte} » : ${err.message}`,
        { cause: err },
      );
    }
  };
  const S = lireEnsemble(saisie);
  const resultat = comparer(lireSur(attendu.valeur), S);
  if (resultat === "egaux") return juste();
  return faux(
    piege(attendu, (p) => comparer(lireSur(p), S) === "egaux") ??
      (resultat === "bornes"
        ? "Les bornes sont bonnes. Vérifiez lesquelles sont comprises dans l’ensemble."
        : ""),
  );
}

/** Ensemble fini de nombres, réels ou complexes, dans un ordre quelconque. */
function liste(attendu, saisie) {
  const valeurs = (texte, lecture) => {
    const lus = lireListe(texte).map((m) => lecture(m).en({}));
    if (lus.includes(null))
      throw new ErreurSaisie("Une de ces valeurs n’existe pas.");
    return lus.filter((v, k) => lus.findIndex((w) => egaux(v, w)) === k);
  };
  const E = valeurs(attendu.valeur, (x) => lireAttendu(x, attendu));
  const S = valeurs(saisie, (x) => lireExpression(x, attendu));
  const bons = S.filter((s) => E.some((e) => egaux(e, s))).length;
  if (bons === E.length && S.length === E.length) return juste();
  if (bons === S.length)
    return faux(bons ? "Il manque au moins une valeur." : "");
  return faux(bons ? "Certaines valeurs conviennent, mais pas toutes." : "");
}

// Couples et matrices : une grille d'expressions.

function lireGrille(saisie, attendu, options) {
  const sansNom = String(saisie ?? "").replace(
    /^\s*(?:\\overrightarrow\s*\{\w+\}|\\vec\s*\{?\w\}?|[A-Z])\s*=?\s*(?=\\left|\\begin|\()/,
    "",
  );
  const arbre = lire(sansNom);
  let lignes;
  if (arbre?.[0] === "Matrix")
    lignes = arbre[1].slice(1).map((l) => l.slice(1));
  else if (arbre?.[0] === "Delimiter" && arbre[1]?.[0] === "Sequence") {
    if (!/;/.test(sansNom))
      throw new ErreurSaisie(
        "Séparez les coordonnées par des points-virgules.",
      );
    lignes = [arbre[1].slice(1)];
  }
  if (!lignes || lignes.length * (lignes[0]?.length ?? 0) > 64) return null;
  const variables = Object.keys(domaines(attendu.variables));
  return lignes.map((l) =>
    l.map((n) => {
      controler(n, { variables, complexe: attendu.complexe, ...options });
      return { arbre: n, en: (p) => evaluer(n, p, attendu.complexe) };
    }),
  );
}

function memesGrilles(A, B, attendu) {
  return essais(domaines(attendu.variables)).every((p) =>
    A.every((e, k) => {
      const [a, b] = [e.en(p), B[k].en(p)];
      return a ? b && egaux(a, b) : true;
    }),
  );
}

/** Point ou vecteur : « (a ; b ; c) » ou une colonne. `direction` : à un facteur près. */
function vecteur(attendu, saisie) {
  const E = lireGrille(attendu.valeur, attendu)?.flat();
  if (!E) throw new Error(`Vecteur attendu illisible « ${attendu.valeur} ».`);
  const G = lireGrille(saisie, attendu);
  if (!G || (G.length > 1 && G[0].length > 1))
    throw new ErreurSaisie(
      "Écrivez les coordonnées entre parenthèses, séparées par des points-virgules.",
    );
  const S = G.flat();
  if (S.length !== E.length)
    throw new ErreurSaisie(`On attend ${E.length} coordonnées.`);
  if (!attendu.direction) return memesGrilles(E, S, attendu) ? juste() : faux();
  const [e, s] = [E.map((x) => x.en({})), S.map((x) => x.en({}))];
  if (s.includes(null) || s.every(estNul)) return faux();
  const k = e.findIndex((x) => !estNul(x));
  return e.every((x, i) => egaux(produit(x, s[k]), produit(s[i], e[k])))
    ? juste()
    : faux();
}

function matrice(attendu, saisie) {
  const E = lireGrille(attendu.valeur, attendu);
  if (!E) throw new Error(`Matrice attendue illisible « ${attendu.valeur} ».`);
  const S = lireGrille(saisie, attendu);
  if (!S) throw new ErreurSaisie("On attend une matrice.");
  if (S.length !== E.length || S.some((l) => l.length !== E[0].length))
    throw new ErreurSaisie(
      `On attend une matrice à ${E.length} ligne${E.length > 1 ? "s" : ""} et ${E[0].length} colonne${E[0].length > 1 ? "s" : ""}.`,
    );
  return memesGrilles(E.flat(), S.flat(), attendu) ? juste() : faux();
}

/**
 * Solution générale d'une équation différentielle linéaire :
 *   { valeur: '-\\frac{x}{8}…', base: ['e^{-x/2}\\cos x', …], variables: { x: […] } }
 * `valeur` est une solution particulière (0 si l'équation est homogène). L'élève
 * nomme ses constantes comme il veut, et choisit sa propre base.
 */
function famille(attendu, saisie) {
  const particuliere = lireAttendu(attendu.valeur ?? "0", attendu);
  const base = attendu.base.map((b) => lireAttendu(b, attendu));
  const S = lireExpression(saisie, attendu, { libres: true });
  const n = base.length;
  if (S.constantes.length !== n) {
    return S.constantes.length > n
      ? faux("Il y a trop de constantes.")
      : faux(
          `On attend toutes les solutions : elles dépendent de ${n} constante${n > 1 ? "s" : ""}.`,
        );
  }
  const points = essais(domaines(attendu.variables)).filter((p) =>
    [particuliere, ...base].every((f) => f.en(p)),
  );
  if (points.length < 2 * n + ESSAIS_MIN)
    throw new Error("Précisez le domaine des variables.");
  const valeurs = (f) => points.map((p) => f(p)?.re ?? NaN);
  const avec = (constantes) =>
    valeurs((p) =>
      S.en({
        ...p,
        ...Object.fromEntries(
          S.constantes.map((c, k) => [c, rationnel(constantes[k])]),
        ),
      }),
    );
  const moins = (a, b) => a.map((x, k) => x - b[k]);

  const origine = avec(Array(n).fill(0));
  const directions = base.map((_, k) =>
    moins(avec(base.map((__, j) => (j === k ? 1 : 0))), origine),
  );
  const temoin = base.map((_, k) => 2 * k + 3);
  const combine = origine.map(
    (x, i) => x + directions.reduce((t, d, k) => t + temoin[k] * d[i], 0),
  );
  if (!proches(avec(temoin), combine))
    return forme(
      "Les constantes doivent multiplier des solutions de l’équation homogène.",
    );

  const espace = base.map((b) => valeurs((p) => b.en(p)));
  if (!directions.every((d) => dansEspace(d, espace)) || rang(directions) < n)
    return faux("Vérifiez les solutions de l’équation homogène.");
  if (
    !dansEspace(
      moins(
        origine,
        valeurs((p) => particuliere.en(p)),
      ),
      espace,
    )
  )
    return faux("Vérifiez la solution particulière.");
  return juste();
}

const norme = (v) => Math.sqrt(v.reduce((t, x) => t + x * x, 0));
const proches = (a, b) =>
  norme(a.map((x, k) => x - b[k])) <= 1e-8 * Math.max(norme(a), norme(b));
/** Base orthonormée (Gram-Schmidt répété, stable pour ces petites familles). */
function orthonormer(vecteurs) {
  const base = [];
  for (const v of vecteurs) {
    const r = residu(residu(v, base), base);
    if (norme(r) > 1e-7 * norme(v)) base.push(r.map((x) => x / norme(r)));
  }
  return base;
}
function residu(v, base) {
  return base.reduce((r, b) => {
    const c = r.reduce((t, x, k) => t + x * b[k], 0);
    return r.map((x, k) => x - c * b[k]);
  }, v);
}
const rang = (vecteurs) => orthonormer(vecteurs).length;
function dansEspace(v, espace) {
  if (v.some(Number.isNaN)) return false;
  return (
    norme(residu(v, orthonormer(espace))) <=
    1e-7 * Math.max(norme(v), 1e-3 * norme(espace[0]))
  );
}

export const TYPES = {
  nombre,
  expression,
  primitive,
  equation,
  ensemble,
  liste,
  vecteur,
  matrice,
  famille,
};

/**
 * @param {{ type: keyof typeof TYPES, valeur?: string, [cle: string]: any }} attendu
 * @param {string} saisie LaTeX produit par le champ, ou texte tapé
 * @returns {{ statut: 'juste' | 'faux' | 'forme' | 'illisible', message: string }}
 */
export function verifier(attendu, saisie) {
  const type = Object.hasOwn(TYPES, attendu?.type ?? "") && TYPES[attendu.type];
  if (!type) throw new Error(`Type de réponse inconnu : ${attendu?.type}`);
  try {
    return type(attendu, saisie);
  } catch (err) {
    if (err instanceof ErreurSaisie)
      return { statut: "illisible", message: err.message };
    throw err;
  }
}

/**
 * Matrice de nombres saisie par l'élève, pour une question à réponse ouverte
 * (« donnez un exemple de… ») dont le jeu contrôle lui-même la propriété.
 * @returns {number[][]} Lève une ErreurSaisie si la saisie ne convient pas.
 */
export function lireMatrice(saisie, lignes, colonnes) {
  const S = lireGrille(saisie, {});
  if (!S || S.length !== lignes || S.some((l) => l.length !== colonnes))
    throw new ErreurSaisie(
      `On attend une matrice à ${lignes} lignes et ${colonnes} colonnes.`,
    );
  return S.map((l) =>
    l.map((e) => {
      const v = e.en({});
      if (!v) throw new ErreurSaisie("Un des coefficients n’a pas de valeur.");
      return v.re;
    }),
  );
}

export { ErreurSaisie };
