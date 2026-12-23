// Mission 7, le pont : moyenne, Tchebychev, convergences en probabilité et
// presque sûre. Référence mathématique : exercice Vt6p.
import { integer, random } from "../../../commun/engine/index.js";
import { choix, nombre } from "../etapes.js";

export const parametres = { sigma: 2, epsilon: 0.5, risque: 0.05 };
const { sigma, epsilon, risque } = parametres;
export const borne = (n) => Math.min(1, sigma ** 2 / (n * epsilon ** 2));
const mesures = sigma ** 2 / (risque * epsilon ** 2);
const pourcent = (x) =>
  (100 * x).toLocaleString("fr-FR", { maximumFractionDigits: 1 }) + " %";

// Bosses glissantes : le balayage k découpe [0, 1[ en k cases, une par tour.
// Renvoie, pour chaque tour, si la case recouvre la position u.
export function bosses(u, balayages) {
  const tours = [];
  for (let k = 1; k <= balayages; k++)
    for (let j = 0; j < k; j++) tours.push(Math.floor(u * k) === j);
  return tours;
}

// Part des séries simulées dont la moyenne s’écarte d’au moins epsilon, selon
// le nombre de mesures. Bruit gaussien, tiré par Box-Müller.
export function simuler(graine, series = 300, fin = 400, pas = 10) {
  const r = random(graine);
  const ecarts = Array(fin / pas).fill(0);
  for (let s = 0; s < series; s++) {
    let somme = 0;
    for (let n = 1; n <= fin; n++) {
      somme += sigma * Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
      if (n % pas === 0 && Math.abs(somme / n) >= epsilon) ecarts[n / pas - 1]++;
    }
  }
  return { series, risques: ecarts.map((e, k) => [(k + 1) * pas, e / series]) };
}

export default {
  id: "pont",
  numero: 7,
  titre: "Le pont",
  resume: "Combien de mesures pour connaître la distance d’un pont ? Et l’écho qui brouille l’écran finira-t-il par disparaître ?",
  situation:
    "Le convoi doit franchir un pont. Un télémètre en mesure la distance, mais chaque mesure est bruitée et prend du temps. Des échos parasites apparaissent aussi sur l’écran.",
  modele: [
    "Chaque mesure vaut $X_i=d+B_i$, où $d$ est la vraie distance, en mètres, et $B_i$ un bruit.",
    "Les bruits sont indépendants, de même loi, d’espérance $0$ et d’écart type $\\sigma=2$ m. Leur loi n’est pas connue.",
    "On note $M_n=\\dfrac{X_1+\\dots+X_n}{n}$ la moyenne des $n$ premières mesures.",
  ],
  repliques: {
    ouverture: {
      qui: "La colonelle",
      texte: "Je veux la distance à cinquante centimètres près. Combien de mesures vous faut-il, et que me garantissez-vous ?",
    },
    "pont-nombre": {
      qui: "L’adjudante",
      texte: "Nous ne connaissons pas la loi du bruit. Utilisons une inégalité qui vaut pour toutes les lois.",
    },
    "pont-probabilite": {
      qui: "L’adjudante",
      texte: "Un écho parasite balaie l’écran, de plus en plus fin. Il gêne la mesure quand il passe sur le pont.",
    },
    "pont-trajectoire": {
      qui: "Le sergent",
      texte: "L’écho devient rare, il va finir par disparaître.",
    },
    "echo-unique": {
      qui: "Le sergent",
      texte: "La somme des probabilités est infinie. Celui-là, on l’aura jusqu’au matin.",
    },
  },
  piece: "Rare à chaque instant ne veut pas dire fini.",
  trace: "une distance incertaine au pont",
  bilans: [
    { seuil: 70, texte: "La distance est garantie et vous savez quels échos ignorer. Le convoi s’engage sur le pont." },
    { seuil: 40, texte: "Le convoi s’engage sur le pont. Relisez ce que chaque théorème suppose avant de l’appliquer." },
    { seuil: 0, texte: "Le convoi passe avec les résultats corrigés. Reprenez la variance de la moyenne, puis distinguez ce qui arrive à un tour donné et ce qui arrive sur toute la nuit." },
  ],
  simuler,
  etapes: [
    choix({
      id: "pont-esperance",
      points: 10,
      question: "Quelle est l’espérance de $M_n$ ?",
      propositions: [
        { texte: "$d$" },
        {
          texte: "$\\dfrac{d}{n}$",
          erreur: "La somme de $n$ mesures a pour espérance $nd$. Il faut ensuite la diviser par $n$, une seule fois.",
        },
        {
          texte: "$n\\,d$",
          erreur: "C’est l’espérance de la somme des mesures. Il reste à diviser par $n$.",
        },
        {
          texte: "Elle dépend des mesures obtenues.",
          erreur: "C’est la moyenne $M_n$ qui dépend des mesures. Son espérance est un nombre fixé, qui ne change pas d’une série à l’autre.",
        },
      ],
      explication: "Chaque mesure vaut $X_i=d+B_i$ avec $\\mathrm{E}(B_i)=0$, donc $\\mathrm{E}(X_i)=d$. Par linéarité, $\\mathrm{E}(M_n)=\\dfrac{1}{n}\\left(\\mathrm{E}(X_1)+\\dots+\\mathrm{E}(X_n)\\right)=\\dfrac{nd}{n}=d$. En moyenne, le télémètre ne se trompe pas. Ce calcul ne demande pas l’indépendance.",
    }),
    choix({
      id: "pont-variance",
      points: 10,
      question: "Quelle est la variance de $M_n$ ?",
      propositions: [
        { texte: "$\\dfrac{\\sigma^2}{n}$" },
        {
          texte: "$\\sigma^2$",
          erreur: "C’est la variance d’une seule mesure. Faire la moyenne ne servirait alors à rien.",
        },
        {
          texte: "$\\dfrac{\\sigma^2}{\\sqrt n}$",
          erreur: "Vous mélangez variance et écart type : c’est l’écart type qui est divisé par $\\sqrt n$.",
        },
        {
          texte: "$n\\,\\sigma^2$",
          erreur: "C’est la variance de la somme. En divisant la somme par $n$, on divise sa variance par $n^2$.",
        },
        {
          texte: "$\\dfrac{\\sigma}{n}$",
          erreur: "Vérifiez les unités : une variance s’exprime ici en mètres carrés, votre formule en mètres.",
        },
      ],
      explication: "$d$ est une constante, donc $\\mathrm{V}(X_i)=\\mathrm{V}(B_i)=\\sigma^2$. Les bruits sont indépendants : les variances s’ajoutent, et la somme $X_1+\\dots+X_n$ a pour variance $n\\sigma^2$. Enfin, $\\mathrm{V}(aX)=a^2\\,\\mathrm{V}(X)$ : diviser la somme par $n$ divise sa variance par $n^2$. Donc $\\mathrm{V}(M_n)=\\dfrac{n\\sigma^2}{n^2}=\\dfrac{\\sigma^2}{n}$. Pour ce calcul, des bruits décorrélés suffiraient.",
    }),
    choix({
      id: "pont-loi",
      points: 10,
      question: "Quelle hypothèse garantit que $M_n$ suit exactement une loi normale, pour tout $n$ ?",
      propositions: [
        { texte: "Les bruits sont indépendants et chacun suit une loi normale." },
        {
          texte: "Les bruits sont décorrélés et chacun suit une loi normale.",
          erreur: "Décorrélé ne veut pas dire indépendant. Deux variables normales décorrélées peuvent avoir une somme qui n’est pas normale.",
        },
        {
          texte: "Les bruits sont indépendants et de même loi.",
          erreur: "Prenez $n=1$ : la moyenne est la première mesure, et sa loi est celle du bruit. Rien ne dit qu’elle est normale.",
        },
        {
          texte: "Les bruits ont une espérance nulle et une variance connue.",
          erreur: "L’espérance et la variance ne déterminent pas la loi : une loi uniforme peut avoir les mêmes.",
        },
      ],
      explication: "Une somme de variables normales indépendantes est normale, et le reste quand on la divise par $n$ : $M_n$ suivrait la loi normale d’espérance $d$ et de variance $\\dfrac{\\sigma^2}{n}$. Des bruits normaux seulement décorrélés ne suffisent pas : leur somme peut ne pas être normale. Ici, la loi du bruit n’est pas connue : on ne peut pas s’appuyer sur ce résultat.",
    }),
    nombre({
      id: "pont-nombre",
      points: 20,
      question: "Avec l’inégalité de Tchebychev, quel est le plus petit nombre de mesures $n$ qui garantit $\\mathrm{P}(|M_n-d|\\ge 0{,}5)\\le 0{,}05$ ?",
      // 321 vient de l’inégalité stricte n > 320 : la méthode est juste.
      champ: {
        ...integer(),
        valid: (x) => Number.isFinite(x) && x > 0,
        correct: (n, x) => x === n || (n === mesures && x === n + 1),
      },
      unite: "mesures",
      attendu: mesures,
      pieges: [
        {
          valeur: 160,
          erreur: "Il manque un carré. Dans la borne $\\dfrac{\\sigma^2}{n\\,\\varepsilon^2}$, l’écart type et l’écart toléré sont tous les deux au carré.",
        },
        {
          valeur: 80,
          erreur: "Il manque les carrés : la borne est $\\dfrac{\\sigma^2}{n\\,\\varepsilon^2}$, et non $\\dfrac{\\sigma}{n\\,\\varepsilon}$.",
        },
        {
          valeur: 16,
          erreur: "Avec $16$ mesures, la borne de Tchebychev vaut $1$ : elle ne garantit rien. Où est passé le risque de $5$ % ?",
        },
        {
          valeur: 0.8,
          erreur: "Moins d’une mesure ? Un risque plus faible demande plus de mesures : il faut diviser par $0{,}05$, et non multiplier.",
        },
        {
          valeur: 1,
          erreur: "Une seule mesure, avec un bruit d’écart type $2$ m, pour une précision de $0{,}5$ m ? Un risque plus faible demande plus de mesures : il faut diviser par $0{,}05$, et non multiplier.",
        },
      ],
      autre(x) {
        if (!Number.isInteger(x)) return "On demande un nombre entier de mesures.";
        const b = borne(x);
        if (b === 1) return `Avec ${x} mesures, la borne de Tchebychev dépasse $1$ : elle ne garantit rien.`;
        return b > risque
          ? `Trop peu. Avec ${x} mesures, Tchebychev garantit seulement un risque d’au plus ${pourcent(b)}.`
          : `La garantie est obtenue, mais avec des mesures en trop. Cherchez le plus petit nombre qui suffit.`;
      },
      explication: "Pour une variable $Z$ de variance finie, Tchebychev donne $\\mathrm{P}(|Z-\\mathrm{E}(Z)|\\ge\\varepsilon)\\le\\dfrac{\\mathrm{V}(Z)}{\\varepsilon^2}$. On l’applique à $M_n$, d’espérance $d$ et de variance $\\dfrac{\\sigma^2}{n}$ : $\\mathrm{P}(|M_n-d|\\ge 0{,}5)\\le\\dfrac{\\sigma^2}{n\\,\\varepsilon^2}=\\dfrac{4}{0{,}25\\,n}=\\dfrac{16}{n}$. La garantie est acquise si $\\dfrac{16}{n}\\le 0{,}05$, soit $n\\ge 320$. La borne tend vers $0$ pour tout $\\varepsilon>0$ : $M_n$ converge vers $d$ en probabilité.",
    }),
    choix({
      id: "pont-probabilite",
      points: 10,
      contexte: "L’écran est ramené à $[0,1[$ et le pont y occupe une position $U$, uniforme et fixée pour la nuit. Au balayage $k$, l’écran est découpé en $k$ cases égales, que l’écho visite une par une, une case par tour. On pose $E_n=1$ si l’écho recouvre le pont au tour $n$, et $E_n=0$ sinon.",
      question: "La suite $(E_n)$ converge-t-elle vers $0$ en probabilité ?",
      propositions: [
        { texte: "Oui : $\\mathrm{P}(E_n=1)$ tend vers $0$ quand $n$ tend vers l’infini." },
        {
          texte: "Oui : à partir d’un certain tour, l’écho ne touche plus le pont.",
          erreur: "La conclusion est juste, mais pas la raison. La convergence en probabilité ne parle pas d’une nuit entière : elle regarde $\\mathrm{P}(E_n=1)$, tour par tour.",
        },
        {
          texte: "Non : à chaque tour, $\\mathrm{P}(E_n=1)$ reste strictement positive.",
          erreur: "Une suite de nombres strictement positifs peut tendre vers $0$. Que devient la largeur d’une case ?",
        },
        {
          texte: "Non : la somme des probabilités $\\mathrm{P}(E_n=1)$ diverge.",
          erreur: "La convergence en probabilité ne demande pas que la somme converge, seulement que $\\mathrm{P}(E_n=1)$ tende vers $0$.",
        },
      ],
      explication: "Il faut montrer que $\\mathrm{P}(|E_n|\\ge\\varepsilon)$ tend vers $0$ pour tout $\\varepsilon>0$. Or $E_n$ vaut $0$ ou $1$ : cette probabilité est au plus $\\mathrm{P}(E_n=1)$. Pendant le balayage $k$, l’écho occupe une case de largeur $\\dfrac{1}{k}$, et $U$ est uniforme : $\\mathrm{P}(E_n=1)=\\dfrac{1}{k}$. Quand $n$ tend vers l’infini, $k$ aussi, donc cette probabilité tend vers $0$.",
    }),
    choix({
      id: "pont-trajectoire",
      points: 10,
      contexte: "Fixons maintenant la position du pont et suivons l’écho toute la nuit.",
      question: "La suite des valeurs $E_n$ tend-elle vers $0$ ?",
      propositions: [
        { texte: "Non : l’écho revient sur le pont une infinité de fois." },
        {
          texte: "Oui : la probabilité de l’écho tend vers $0$, donc chaque trajectoire converge.",
          erreur: "C’est passer de « rare à chaque tour » à « terminé un jour ». Suivez un balayage complet : combien de fois l’écho passe-t-il sur le pont ?",
        },
        {
          texte: "Oui : l’écho ne revient qu’un nombre fini de fois, car il devient plus rare.",
          erreur: "Les retours s’espacent, mais s’arrêtent-ils ? Regardez ce qui se passe pendant un balayage complet de l’écran.",
        },
        {
          texte: "Oui, sauf pour un ensemble de positions de probabilité nulle.",
          erreur: "C’est la définition de la convergence presque sûre, mais elle n’est pas vérifiée ici. Trouvez une position du pont que l’écho finirait par éviter.",
        },
      ],
      explication: "Fixons la position du pont. Les $k$ cases d’un balayage recouvrent tout l’écran sans se chevaucher : une seule contient le pont, donc $E_n=1$ exactement une fois par balayage. Il y a une infinité de balayages, donc $E_n=1$ une infinité de fois. Or une suite de $0$ et de $1$ ne tend vers $0$ que si elle est nulle à partir d’un certain rang. C’est vrai pour toute position : aucune trajectoire ne tend vers $0$. La suite converge en probabilité, mais pas presque sûrement.",
    }),
    choix({
      id: "echo-carre",
      points: 10,
      contexte: "Un deuxième écho apparaît au tour $n\\ge 1$ avec la probabilité $\\tfrac{1}{n^2}$. On ne sait pas si les tours sont indépendants.",
      question: "Cet écho finit-il par disparaître presque sûrement ?",
      propositions: [
        { texte: "Oui : la somme des $\\tfrac{1}{n^2}$ converge." },
        {
          texte: "Oui : $\\tfrac{1}{n^2}$ tend vers $0$.",
          erreur: "La conclusion est juste, mais pas la raison. Pour l’écho précédent, la probabilité tendait aussi vers $0$, et il revenait toujours.",
        },
        {
          texte: "On ne peut pas conclure : il faudrait des tours indépendants.",
          erreur: "Relisez le lemme de Borel-Cantelli : l’indépendance n’est demandée que dans l’une de ses deux parties. Laquelle ?",
        },
        {
          texte: "Non : à chaque tour, il a une chance de revenir.",
          erreur: "Une chance à chaque tour ne suffit pas pour revenir une infinité de fois. Combien d’apparitions peut-on espérer au total ?",
        },
      ],
      explication: "Soit $A_n$ l’événement où l’écho apparaît au tour $n$. La première partie du lemme de Borel-Cantelli dit que si $\\sum\\mathrm{P}(A_n)$ converge, alors presque sûrement seul un nombre fini des $A_n$ se produit. Ici, $\\sum\\dfrac{1}{n^2}$ converge : l’écho finit par disparaître. Cette partie du lemme ne demande aucune indépendance.",
    }),
    choix({
      id: "echo-unique",
      points: 10,
      contexte: "Un troisième écho dépend d’un réglage $R$ de l’appareil, uniforme sur $[0,1]$ et tiré une seule fois, au démarrage. Il apparaît au tour $n$ quand $R<\\tfrac{1}{n}$.",
      question: "Que devient cet écho ?",
      propositions: [
        { texte: "Il disparaît presque sûrement : dès que $R>0$, il ne revient qu’un nombre fini de fois." },
        {
          texte: "Il revient une infinité de fois : la somme des $\\tfrac{1}{n}$ diverge.",
          erreur: "Cette partie du lemme de Borel-Cantelli demande des tours indépendants. Ici, tous les tours dépendent du même $R$.",
        },
        {
          texte: "Il disparaît presque sûrement : $\\tfrac{1}{n}$ tend vers $0$.",
          erreur: "La conclusion est juste, mais pas la raison : les bosses glissantes montrent que cela ne suffit pas. Fixez une valeur de $R$ et suivez les tours.",
        },
        {
          texte: "On ne peut rien dire : le lemme de Borel-Cantelli ne s’applique pas.",
          erreur: "Le lemme ne conclut pas, en effet, mais on peut raisonner directement. Prenez $R=0{,}3$ : à quels tours l’écho apparaît-il ?",
        },
      ],
      explication: "Si $R>0$, l’écho n’apparaît que tant que $n<\\dfrac{1}{R}$, donc un nombre fini de fois. Par exemple, si $R=0{,}3$, il apparaît aux tours $1$, $2$ et $3$, puis plus jamais. Comme $\\mathrm{P}(R=0)=0$, il disparaît presque sûrement. Pourtant $\\mathrm{P}\\left(R<\\frac{1}{n}\\right)=\\dfrac{1}{n}$ et $\\sum\\dfrac{1}{n}$ diverge. La seconde partie du lemme de Borel-Cantelli ne s’applique pas : elle demande des tours indépendants, alors qu’ici un seul réglage décide de tous les tours.",
    }),
  ],
};
