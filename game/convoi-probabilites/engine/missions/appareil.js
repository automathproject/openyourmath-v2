// Mission 9, l’appareil de remplacement : choisir entre Tchebychev et le
// théorème central limite. Référence mathématique : exercice Rw8d.
import { integer, random } from "../../../commun/engine/index.js";
import { choix, nombre, pari } from "../etapes.js";
import { ecartType, essais } from "../mesures.js";

export const parametres = { sigma: 2, epsilon: 0.5, rarete: 1 / 500, fond: 0.5 };
const { sigma, epsilon, rarete, fond } = parametres;
// Hauteur du pic : le bruit c(B − p) + G doit garder l’écart type annoncé.
export const pic = Math.sqrt((sigma ** 2 - fond ** 2) / (rarete * (1 - rarete)));
const n = 64;
// Un point pour dix mesures économisées sur 400, moins 60 si la promesse n’est
// pas tenue (D27).
export const points = { sur: 8, gagne: 34, perdu: -26 };

const normale = (r) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
export const bruit = (r, pics) =>
  pics ? pic * ((r() < rarete ? 1 : 0) - rarete) + fond * normale(r) : sigma * normale(r);
const fr = (x, d = 1) =>
  x.toLocaleString("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d });

// Les essais (D64). La cible est à une distance connue : chaque mesure montre une erreur, et
// coûte un point. Le gain moyen culmine vers trois mesures ; au-delà, elles coûtent plus
// qu’elles n’apprennent.
export const cible = essais({ distance: 100, prix: 1 });
const PLACES = 10;
// Ce que les essais du joueur permettaient de conclure.
function lireEssais(data) {
  // Partie commencée avant les essais payants.
  if (!data.releve) return "";
  const v = cible.lire(data), n = v.length;
  if (!n) return "Vous avez choisi sans essayer l’appareil.";
  const ecart = fr(ecartType(v, cible.distance)), prix = `, pour ${n * cible.prix} point${n > 1 ? "s" : ""}`;
  return n === 1
    ? `Votre seule mesure d’essai${prix}, se trompait de ${ecart} m : c’est peu pour reconnaître l’appareil.`
    : `Vos ${n} mesures d’essai${prix}, avaient un écart type de ${ecart} m autour de la vraie distance, pour $2$ m annoncés.`;
}

// Erreur moyenne de séries de 64 mesures, pour les deux sortes d’appareil,
// rangée par pas de 10 cm entre −1 et 2 m.
export function simuler(graine, series = 2000) {
  const r = random(graine);
  const lancer = (pics) => {
    const classes = Array(30).fill(0);
    let hors = 0;
    for (let s = 0; s < series; s++) {
      let k = 0;
      if (pics) for (let i = 0; i < n; i++) k += r() < rarete;
      const erreur = pics
        ? pic * (k / n - rarete) + (fond / Math.sqrt(n)) * normale(r)
        : (sigma / Math.sqrt(n)) * normale(r);
      if (Math.abs(erreur) >= epsilon) hors++;
      classes[Math.min(29, Math.max(0, Math.floor((erreur + 1) * 10)))]++;
    }
    return { classes, risque: hors / series };
  };
  return { series, regulier: lancer(false), rares: lancer(true) };
}

export default {
  id: "appareil",
  numero: 9,
  apres: [7, 8],
  titre: "L’appareil de remplacement",
  resume: "Un nouveau télémètre arrive. Prendre 320 mesures sûres, ou en risquer 64 ?",
  situation:
    "Un nouveau télémètre remplace l’ancien pour la suite de l’itinéraire. Chaque mesure retarde le convoi. Il faut choisir combien en prendre, et quel théorème justifie ce nombre.",
  modele: [
    "Chaque mesure vaut $X_i=d+B_i$, où $d$ est la vraie distance, en mètres.",
    "Les bruits $B_i$ sont indépendants, de même loi, d’espérance $0$ et d’écart type $\\sigma=2$ m. Leur loi n’est pas précisée.",
    "On note $M_n$ la moyenne des $n$ premières mesures. La colonelle veut un risque d’au plus $5$ % de se tromper de $0{,}5$ m ou plus.",
  ],
  repliques: {
    ouverture: {
      qui: "La colonelle",
      texte: "Même exigence qu’au pont. Mais cette fois, chaque mesure nous coûte.",
    },
    "appareil-nombre": {
      qui: "Le sergent",
      texte: "Le théorème central limite demande bien moins de mesures. Sortez-moi le chiffre.",
    },
    "appareil-choix": {
      qui: "L’adjudante",
      texte: "Un écart type de deux mètres peut venir d’un bruit régulier, ou de très rares erreurs énormes. Essayez-le avant de choisir.",
    },
  },
  piece: "Le théorème central limite est vrai à la limite. À 64 mesures, cela dépend de l’appareil.",
  trace: "un itinéraire à reprendre",
  bilans: [
    { seuil: 38, texte: "La distance est fixée, et vous savez ce que vaut votre garantie. Le convoi repart." },
    { seuil: 8, texte: "La distance est fixée. Relisez ce que le théorème central limite promet, et ce qu’il ne promet pas." },
    { seuil: points.perdu, texte: "La promesse n’était pas tenue, et il a fallu tout recommencer. Quelques mesures d’essai laissaient voir le défaut de l’appareil." },
  ],
  simuler,
  etapes: [
    choix({
      id: "appareil-loi",
      points: 10,
      question: "Quand $n$ tend vers l’infini, vers quoi $\\sqrt n\\,(M_n-d)$ converge-t-elle en loi ?",
      propositions: [
        { texte: "Vers une loi normale centrée, de variance $\\sigma^2$." },
        {
          texte: "Vers une loi normale centrée, de variance $\\dfrac{\\sigma^2}{n}$.",
          erreur: "C’est la variance de $M_n$ seule. Une loi limite ne peut pas dépendre de $n$ : que devient la variance quand on multiplie par $\\sqrt n$ ?",
        },
        {
          texte: "Vers la constante $0$.",
          erreur: "C’est la limite de $M_n-d$. Ici, le facteur $\\sqrt n$ agrandit l’écart à mesure qu’il diminue.",
        },
        {
          texte: "Vers rien : sa variance tend vers l’infini.",
          erreur: "Calculez cette variance pour $n$ fixé, à partir de $\\mathrm{V}(M_n)=\\dfrac{\\sigma^2}{n}$. Dépend-elle de $n$ ?",
        },
      ],
      explication: "Les mesures $X_i$ sont indépendantes, de même loi, d’espérance $d$ et de variance finie $\\sigma^2$ : les hypothèses du théorème central limite sont vérifiées. Il affirme que $\\sqrt n\\,(M_n-d)$ converge en loi vers une loi normale centrée, de variance $\\sigma^2$. Le facteur $\\sqrt n$ compense exactement la baisse de la variance : $\\mathrm{V}\\left(\\sqrt n\\,(M_n-d)\\right)=n\\times\\dfrac{\\sigma^2}{n}=\\sigma^2$ pour tout $n$.",
    }),
    nombre({
      id: "appareil-nombre",
      points: 10,
      contexte: "Le sergent traite $M_n$ comme une variable normale, d’espérance $d$ et d’écart type $\\dfrac{\\sigma}{\\sqrt n}$. Une variable normale s’écarte de son espérance de moins de $2$ écarts types avec une probabilité d’environ $95$ %.",
      question: "Avec cette approximation, combien de mesures au moins faut-il pour que $2$ écarts types ne dépassent pas $0{,}5$ m ?",
      // 65 vient d’une inégalité stricte, 62 du quantile 1,96 : méthodes justes.
      champ: {
        ...integer(),
        valid: (x) => Number.isFinite(x) && x > 0,
        correct: (a, x) => x === a || (a === n && (x === 62 || x === 65)),
      },
      unite: "mesures",
      attendu: n,
      pieges: [
        {
          valeur: 16,
          erreur: "Avec $16$ mesures, un seul écart type vaut déjà $0{,}5$ m. Il en faut deux.",
        },
        {
          valeur: 32,
          erreur: "Vous avez doublé le nombre de mesures. Mais l’écart type diminue comme $\\dfrac{1}{\\sqrt n}$ : le facteur $2$ passe au carré.",
        },
        {
          valeur: 8,
          erreur: "Vous avez trouvé $\\sqrt n$. Il reste à élever au carré.",
        },
        {
          valeur: 320,
          erreur: "C’est le nombre donné par Tchebychev. Ici, on utilise l’approximation normale.",
        },
      ],
      autre(x) {
        if (!Number.isInteger(x)) return "On demande un nombre entier de mesures.";
        const deux = fr((2 * sigma) / Math.sqrt(x), 2);
        return x < n
          ? `Trop peu : avec ${x} mesures, deux écarts types valent ${deux} m.`
          : `Cela suffit, mais avec des mesures en trop : deux écarts types valent ${deux} m.`;
      },
      explication: "On veut que $M_n$ soit à moins de $0{,}5$ m de $d$ avec une probabilité d’environ $95$ %. C’est le cas si $2$ écarts types de $M_n$ ne dépassent pas $0{,}5$ : $\\dfrac{2\\sigma}{\\sqrt n}\\le 0{,}5$. Avec $\\sigma=2$, cela donne $\\sqrt n\\ge\\dfrac{4}{0{,}5}=8$, soit $n\\ge 64$. Tchebychev en demandait $320$, cinq fois plus. Avec $1{,}96$ écart type au lieu de $2$, on trouverait $62$.",
    }),
    pari({
      id: "appareil-choix",
      points: points.gagne,
      // Une chance sur deux de recevoir l’appareil à pics rares.
      tirer(r) {
        const pics = r() < 0.5;
        return { pics, releve: Array.from({ length: PLACES }, () => Math.round(10 * (cible.distance + bruit(r, pics))) / 10) };
      },
      mesures: cible,
      // Dans un défi, le même appareil pour tous.
      commun: "Dans ce défi, tous les joueurs reçoivent le même appareil.",
      contexte: "Il existe deux sortes d’appareils, en nombre égal, tous d’écart type $2$ m. Les uns se trompent un peu à chaque mesure. Les autres sont presque toujours très précis, mais font de rares erreurs énormes. Avant de choisir, vous pouvez essayer le vôtre sur une cible placée à $100$ m exactement, pour deviner sa sorte. Chaque mesure d’essai coûte $1$ point.",
      question: "Quel nombre de mesures choisissez-vous pour cet appareil ?",
      options: [
        "$320$ mesures, avec la garantie de Tchebychev.",
        "$64$ mesures, avec l’approximation du théorème central limite.",
      ],
      notes: [
        `${points.sur} points à coup sûr.`,
        `${points.gagne} points si le risque réel de votre appareil ne dépasse pas $5$ %, $${points.perdu}$ points sinon.`,
      ],
      gain: ({ pics }, x) => (x === 0 ? points.sur : pics ? points.perdu : points.gagne),
      explication: (data, x) => {
        const { pics } = data;
        const appareil = pics
          ? `Cet appareil est très précis, sauf une mesure sur $500$ en moyenne, fausse de plus de $40$ m. Une telle mesure décale à elle seule la moyenne de $64$ mesures d’environ $0{,}6$ m, et il y en a au moins une avec la probabilité $1-\\left(\\frac{499}{500}\\right)^{64}\\approx 0{,}12$. Le risque réel est de $11$ %.`
          : `Le bruit de cet appareil est normal, donc $M_{64}$ aussi, avec un écart type de $\\frac{2}{8}=0{,}25$ m. Une erreur de $0{,}5$ m représente $2$ écarts types : le risque réel est de $4{,}6$ %.`;
        const verdict = x === 0
          ? pics
            ? "Tchebychev, valable pour toutes les lois, vous a protégé."
            : "Votre choix était sûr, mais $64$ mesures auraient suffi : la prudence a un prix."
          : pics
            ? "La promesse des $5$ % n’est pas tenue."
            : "La promesse des $5$ % est tenue.";
        return [lireEssais(data), appareil, verdict].filter(Boolean).join(" ");
      },
    }),
    choix({
      id: "appareil-portee",
      points: 10,
      question: "Pour un appareil quelconque d’écart type $2$ m, le théorème central limite garantit-il un risque d’au plus $5$ % avec $64$ mesures ?",
      propositions: [
        { texte: "Non : il décrit la limite quand $n$ tend vers l’infini, sans dire à partir de quand l’approximation est bonne." },
        {
          texte: "Oui : $64$ est plus grand que $30$.",
          erreur: "« Plus de $30$ » est un usage, pas un théorème. Pensez à un bruit fait de très rares erreurs énormes.",
        },
        {
          texte: "Oui : les bruits sont indépendants, de même loi et de variance finie.",
          erreur: "Ces hypothèses assurent la convergence. Disent-elles quelle est l’erreur pour un $n$ donné ?",
        },
        {
          texte: "Non : il ne s’applique qu’aux bruits de loi normale.",
          erreur: "La conclusion est juste, mais pas la raison : le théorème vaut pour toute loi de variance finie.",
        },
      ],
      explication: "Le théorème central limite est une convergence en loi. Pour un $n$ donné, l’erreur dépend de la loi du bruit : avec des pics d’une mesure sur $500$, la moyenne de $64$ mesures est encore loin d’être normale. Tchebychev demande plus de mesures, mais sa garantie vaut pour tout $n$ et toute loi de variance finie.",
    }),
  ],
};
