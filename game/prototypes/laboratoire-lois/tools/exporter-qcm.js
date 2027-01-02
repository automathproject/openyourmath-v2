// Exporte les questions à choix du laboratoire au format des qcm d'openyourmath
// (content/qcm, syntaxe exo7qcm) : un fichier .tex par question dans
// exercices/qcm/. Le jeu reste la source : modifier l'atelier, puis relancer
// `node tools/exporter-qcm.js`. tests/exercices.test.js vérifie que les fichiers
// sont à jour. Les formules et les calculs sont dans exercices/dossiers/.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { atelierDe, etapes } from "../engine/etapes.js";

export const outDir = join(import.meta.dirname, "..", "exercices", "qcm");

const DENSITE = "Densité de probabilité";
const LGN = "Lois des grands nombres, théorème central limite";
const PYTHON = "On suppose que `from pylab import *` a été exécuté. `rand()` donne un nombre de loi uniforme sur $[0,1[$, et `rand(N)` un tableau de $N$ tirages indépendants.";

// Les identifiants ne changent plus une fois attribués. `place` est le
// rang de la bonne réponse ; `hors` réécrit les passages qui renvoient à une figure, à un
// tableau ou à une autre étape du jeu, pour que le qcm se lise seul.
export const meta = {
  bernoulli: {
    uuid: "Hc4f", place: 2, titre: "Trois tests pour une probabilité de 0,2", sous: DENSITE, theme: "simulation de lois, loi uniforme, loi de Bernoulli", difficulte: 1,
    hors: [["Chaque véhicule doit être contrôlé avec la probabilité $0{,}2$. On tire $U$ pour chacun.", "On simule un poste de contrôle où chaque véhicule doit être contrôlé avec la probabilité $0{,}2$. Pour chaque véhicule, on tire un nombre $U$ de loi uniforme sur $]0,1[$."]],
  },
  lecture: {
    uuid: "Uq9n", place: 1, titre: "Pourquoi la méthode de l'inversion fonctionne", sous: DENSITE, theme: "simulation de lois, méthode d'inversion, fonction de répartition, loi exponentielle", difficulte: 2,
    hors: [
      ["La fonction de répartition de $T$ est $F(t)=1-e^{-2t}$ pour $t\\ge 0$. À chaque valeur de $U$, on associe l’instant $t$ où $F(t)=U$. La figure le fait pour $20$ valeurs régulièrement espacées : les instants sont serrés près de $0$, puis de plus en plus écartés. Quand $U$ est tiré au hasard,", "Une attente $T$, en minutes, suit la loi exponentielle de paramètre $2$ : sa fonction de répartition est $F(t)=1-e^{-2t}$ pour $t\\ge 0$. À chaque nombre $U$ de $]0,1[$, on associe l’instant $t$ où $F(t)=U$. Des valeurs de $U$ régulièrement espacées donnent des instants serrés près de $0$, puis de plus en plus écartés. Quand $U$ est tiré au hasard, selon la loi uniforme sur $]0,1[$,"],
      ["cela vient de la courbe : où monte-t-elle le plus vite ?", "cela vient de $F$ : où croît-elle le plus vite ?"],
      ["Là où la courbe monte vite, une même durée", "Là où $F$ croît vite, une même durée"],
      ["Déplacez la fenêtre et comparez avec la bande sur l’axe de $U$.", "Avec quelle probabilité l’instant tombe-t-il entre $a$ et $b$ ?"],
    ],
  },
  preuve: {
    uuid: "Kc9v", place: 3, titre: "Deux formules pour une même loi exponentielle", sous: DENSITE, theme: "simulation de lois, loi exponentielle, loi uniforme, égalité en loi", difficulte: 1,
    hors: [["Une équipe utilise", "Pour simuler une attente $T$, en minutes, de loi exponentielle de paramètre $2$, on dispose d’un nombre $U$ de loi uniforme sur $]0,1[$. Une équipe utilise"]],
  },
  cauchy: {
    uuid: "It3t", place: 1, titre: "Théorème central limite et loi de Cauchy", sous: "Théorème central limite", theme: "théorème central limite, hypothèses, loi de Cauchy, espérance", difficulte: 2,
    hors: [
      ["On remplace les attentes par des tirages indépendants de la loi de Cauchy, de densité $f(x)=\\dfrac{1}{\\pi(1+x^2)}$. Comparez les moyennes $M$ des deux lois quand $n$ grandit. Que dit le théorème central limite pour la loi de Cauchy ?", "On note $M$ la moyenne de $n$ tirages indépendants de la loi de Cauchy, de densité $f(x)=\\dfrac{1}{\\pi(1+x^2)}$ sur $\\mathbb{R}$. Que dit le théorème central limite sur $M$ quand $n$ tend vers $+\\infty$ ?"],
      ["Entre $n=1$ et $n=1\\,000$, les moyennes ne se resserrent pas du tout.", "Par simulation, les moyennes de $1\\,000$ tirages sont aussi dispersées que les tirages eux-mêmes."],
      // La loi de M se démontre dans l'exercice Mc2n.
      ["On peut aller plus loin. Sa fonction caractéristique est $e^{-|t|}$, donc celle de $M$ est $\\left(e^{-|t|/n}\\right)^n=e^{-|t|}$ : $M$ suit la même loi de Cauchy pour tout $n$. Prendre plus de tirages n’apporte aucune précision.", "On peut même démontrer que $M$ suit la même loi de Cauchy pour tout $n$ : prendre plus de tirages n’apporte aucune précision."],
    ],
  },
  rejet: {
    uuid: "Lg5g", place: 2, titre: "Calcul simple ou méthode du rejet", sous: LGN, theme: "méthode de Monte-Carlo, méthode du rejet, variance d'un estimateur", difficulte: 2,
    hors: [
      ["Avec la méthode du rejet, on tire $n$ points uniformes dans le rectangle $[1,3]\\times[0,\\sqrt{28}]$. On estime $I$ par l’aire du rectangle multipliée par la proportion de points sous la courbe.", "On estime $I=\\displaystyle\\int_1^3 h(x)\\,\\mathrm{d}x$, avec $h(x)=\\sqrt{1+x^3}$, de deux façons. Calcul simple : on tire $n$ nombres $X$ uniformes sur $[1,3]$ et on prend la moyenne des valeurs de $2h(X)$. Méthode du rejet : on tire $n$ points uniformes dans le rectangle $[1,3]\\times[0,\\sqrt{28}]$ et on prend l’aire du rectangle multipliée par la proportion de points sous la courbe de $h$."],
      ["ces estimations sont plus de deux fois plus dispersées que celles du calcul simple", "l’écart type du rejet est plus de deux fois plus grand que celui du calcul simple"],
      ["Les deux histogrammes sont centrés sur $I$ : aucune méthode ne se trompe en moyenne.", "Calculez l’espérance des deux estimations : elle vaut $I$ dans les deux cas."],
      ["Dans le tableau, le rapport entre les deux écarts types reste à peu près le même pour tous les $n$ : les deux erreurs diminuent au même rythme.", "Les deux écarts types sont proportionnels à $\\frac1{\\sqrt n}$ : les deux erreurs diminuent au même rythme."],
      ["Comparez avec le rapport du tableau.", "Or il est plus de deux fois trop grand."],
      ["par un tirage « dessous ou dessus » : il ajoute", "par un tirage, qui ne dit que si le point est sous la courbe : il ajoute"],
      // Le calcul des variances est demandé dans l'exercice Ig7m.
      ["Les deux méthodes ont donc la même moyenne, mais $\\mathrm{E}(R^2)=2\\sqrt{28}\\,I\\approx 65{,}9$, contre $\\mathrm{E}(W^2)=2\\displaystyle\\int_1^3(1+x^3)\\,\\mathrm{d}x=44$. En retranchant $I^2\\approx 38{,}8$, on trouve les variances $27{,}1$ et $5{,}2$. Pour", "Les deux méthodes ont donc la même moyenne, mais pas la même variance : environ $\\frac{27{,}1}n$ pour le rejet et $\\frac{5{,}2}n$ pour le calcul simple. Pour"],
    ],
  },
  variance: {
    uuid: "Ft5r", place: 3, titre: "Un intervalle de confiance trompeur", sous: LGN, theme: "méthode de Monte-Carlo, intervalle de confiance, variance infinie, théorème central limite", difficulte: 3,
    hors: [
      ["On contrôle la méthode sur une intégrale connue :", "On contrôle la méthode de Monte-Carlo sur une intégrale connue :"],
      ["La variable $W=\\dfrac1{U^{2/3}}$ a bien pour espérance $L$.", "Si $U$ suit la loi uniforme sur $]0,1[$, la variable $W=\\dfrac1{U^{2/3}}$ a bien pour espérance $L$."],
      ["Dans le tableau, multiplier $n$ par $1000$ ne suffit pas, alors qu’une centaine de tirages convient pour le terrain. Il manque autre chose : quelle hypothèse justifie cet intervalle ?", "Le défaut ne vient pas du nombre de tirages : $10\\,000$ suffiraient largement dans un cas ordinaire. Quelle hypothèse justifie cet intervalle ?"],
    ],
  },
  couple: {
    uuid: "Iz9s", place: 0, titre: "Lois marginales correctes, loi du couple fausse", sous: "Loi conjointe", theme: "couple de variables aléatoires, loi conjointe, lois marginales, méthode de Box-Müller", difficulte: 2,
    hors: [
      ["L’équipe A calcule", "Un colis est largué au-dessus d’un but. Les écarts $X$ et $Y$ entre l’impact et le but, vers l’est et vers le nord, sont indépendants, de même loi normale d’espérance $0$ et d’écart type $40$ m. Pour les simuler, on tire $U$ et $V$, indépendants et de loi uniforme sur $]0,1[$. L’équipe A calcule"],
      ["Regardez le tableau : quand $n$ grandit, l’intervalle de l’équipe B se resserre, mais autour d’une autre valeur.", "Quand $n$ grandit, l’estimation de l’équipe B devient plus précise, mais autour d’une autre valeur."],
      // Le calcul de cette probabilité est demandé dans l'exercice Bx3m.
      ["les impacts sont alignés, donc $D=\\sqrt2\\,|X|$ et $\\mathrm{P}(D\\le 60)=2\\,\\Phi\\left(\\frac{60}{40\\sqrt2}\\right)-1\\approx 0{,}711$. La bonne valeur est $G(60)=1-e^{-1{,}125}\\approx 0{,}675$.", "les impacts sont alignés, et la probabilité de tomber à moins de $60$ m vaut environ $0{,}711$ au lieu de $0{,}675$."],
      ["Comparez plutôt les deux nuages.", "Où se placent les points $(X,Y)$ de l’équipe B ?"],
    ],
  },
  graine: { uuid: "Sr4z", place: 1, titre: "Graine d'un générateur aléatoire", sous: DENSITE, theme: "simulation, Python, générateur pseudo-aléatoire", difficulte: 1 },
  boucle: {
    uuid: "Tp2f", place: 3, titre: "Simuler une loi binomiale : trouver l'erreur", sous: DENSITE, theme: "simulation de lois, Python, loi binomiale, indépendance", difficulte: 1,
    hors: [
      ["Dix appels", "Cette fonction doit simuler le nombre de succès parmi $n$ épreuves indépendantes, chacune de probabilité $p$. Dix appels"],
      ["ont donné $0, 0, 50, 0, 0, 0, 50, 0, 0, 0$", "ont donné huit fois $0$ et deux fois $50$"],
      ["les $50$ véhicules partagent", "les $50$ épreuves partagent"],
      ["il manque un véhicule", "il manque une épreuve"],
    ],
  },
  tableau: { uuid: "Td2w", place: 0, titre: "Estimer une probabilité en une ligne de Python", sous: LGN, theme: "simulation, Python, méthode de Monte-Carlo, fonction indicatrice", difficulte: 1 },
  logarithme: {
    uuid: "Nq6c", place: 2, titre: "Simuler une loi exponentielle sans erreur de calcul", sous: DENSITE, theme: "simulation de lois, Python, loi exponentielle", difficulte: 1,
    hors: [["On simule une attente exponentielle de paramètre $2$.", "On simule une attente $T$, en minutes, de loi exponentielle de paramètre $2$."]],
  },
  normalisation: { uuid: "Wk3x", place: 1, titre: "Comparer un histogramme à une densité", sous: DENSITE, theme: "simulation de lois, Python, histogramme, loi de Cauchy", difficulte: 2 },
  cumul: { uuid: "Un8n", place: 3, titre: "Calculer des moyennes successives en Python", sous: LGN, theme: "simulation, Python, loi des grands nombres, moyenne empirique", difficulte: 1 },
  fonction: { uuid: "Mm2h", place: 2, titre: "Compléter une fonction Monte-Carlo", sous: LGN, theme: "méthode de Monte-Carlo, Python, intervalle de confiance", difficulte: 2 },
  appels: {
    uuid: "Op5r", place: 0, titre: "Simuler un couple de lois normales : quels tirages partager", sous: "Loi conjointe", theme: "simulation de lois, Python, méthode de Box-Müller, indépendance", difficulte: 2,
    hors: [["Une équipe simule les écarts $X$ et $Y$ d’un largage.", "Une équipe simule par la méthode de Box-Müller les écarts $X$ et $Y$ entre un point d’impact et le but visé, en mètres."]],
  },
  memoire: { uuid: "Er8w", place: 1, titre: "Loi simulée par une boucle conditionnelle", sous: DENSITE, theme: "simulation de lois, Python, loi exponentielle, absence de mémoire", difficulte: 2 },
};

export const aChoix = etapes.filter((e) => e.type === "choix");

const ECHAPPE = { "#": "\\#", "%": "\\%", "&": "\\&", _: "\\_", "{": "\\{", "}": "\\}", "^": "\\^{}" };

function latex(texte, e) {
  for (const [de, vers] of meta[e.id].hors ?? []) texte = texte.split(de).join(vers);
  if (/figure|dans le tableau|fenêtre|étape|atelier|défi(?!n)|notebook/i.test(texte)) throw Error(`${e.id} : le qcm renvoie au jeu, « ${texte} »`);
  return texte
    .replaceAll("’", "'")
    .replaceAll("\u00a0", "~")
    .split(/(\$[^$]*\$|`[^`]*`)/)
    .map((bout) => {
      if (bout.startsWith("$")) return bout;
      if (bout.startsWith("`")) return `\\texttt{${bout.slice(1, -1).replace(/[#%&_{}^]/g, (c) => ECHAPPE[c])}}`;
      const reste = bout.replace(/ ?%/g, "~\\%");
      const intrus = reste.replaceAll("\\%", "").match(/[&#_^\\{}$`]/u);
      if (intrus) throw Error(`${e.id} : caractère à réécrire, ${intrus[0]} dans « ${bout} »`);
      return reste;
    })
    .join("");
}

const programme = (code) => {
  if (/%|\\end/.test(code)) throw Error("Le signe % serait lu comme un commentaire : " + code);
  return `\\begin{verbatim}\n${code}\n\\end{verbatim}`;
};

export function qcmTex(e) {
  const m = meta[e.id];
  const python = atelierDe(e.id).id === "programme";
  const contexte = python ? `\\texte{${latex(PYTHON, e)}}\n` : "";
  const enonce = [latex(e.question, e), ...(e.code ? [programme(e.code)] : [])].join("\n\n");
  const corrige = [latex(e.correction.texte, e), ...(python && e.correction.python ? [programme(e.correction.python)] : [])].join("\n\n");
  // Dans le jeu, la première proposition est la bonne et l'ordre est tiré au
  // sort. Sur une feuille imprimée, sa place doit changer d'une question à l'autre.
  const reponses = e.propositions.slice(1).map((p) => `  \\bad{${latex(p.texte, e)} \\feedback{${latex(p.message, e)}}}`);
  reponses.splice(m.place, 0, `  \\good{${latex(e.propositions[0].texte, e)}}`);
  return `% Le laboratoire des lois (jeu de probabilités), question « ${e.titre} ».
% Fichier produit par tools/exporter-qcm.js à partir des ateliers : modifier le jeu, puis relancer l'export.
\\uuid{${m.uuid}}
\\titre{${m.titre}}
\\niveau{L3}
\\module{Probabilité}
\\chapitre{Probabilité continue}
\\sousChapitre{${m.sous}}
\\theme{${m.theme}}
\\auteur{Maxime Nguyen}
\\ia{Claude Opus 5.6 (Anthropic) ; rédaction du qcm et du corrigé ; 2026-12-31}
\\datecreate{2026-12-31}
\\organisation{AMSCC}
\\difficulte{${m.difficulte}}
\\contenu{
${contexte}\\begin{question}
\\qtype{onlyone}
${enonce}
\\begin{answers}
${reponses.join("\n")}
\\end{answers}
\\begin{explanations}
${corrige}
\\end{explanations}
\\end{question}
}
`;
}

// Un passage réécrit doit encore exister dans le jeu.
export function passagesPerdus(e) {
  const tout = [e.question, e.correction.texte, ...e.propositions.flatMap((p) => [p.texte, p.message ?? ""])].join("\n");
  return (meta[e.id].hors ?? []).map(([de]) => de).filter((de) => !tout.includes(de));
}

if (import.meta.main) {
  for (const e of aChoix) for (const de of passagesPerdus(e)) throw Error(`${e.id} : passage introuvable, « ${de} »`);
  mkdirSync(outDir, { recursive: true });
  for (const e of aChoix) writeFileSync(join(outDir, meta[e.id].uuid + ".tex"), qcmTex(e));
  console.log(aChoix.length + " qcm exportés dans", outDir);
}
