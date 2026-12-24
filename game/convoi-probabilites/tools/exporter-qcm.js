// Exporte les désaccords du jeu (engine/debats.js) au format des qcm
// d'openyourmath (content/qcm, syntaxe exo7qcm) : un fichier .tex par désaccord
// dans exercices/qcm/. Le jeu reste la source : modifier engine/debats.js, puis
// relancer `node tools/exporter-qcm.js`. tests/debats.test.js vérifie que les
// fichiers sont à jour.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import debats from "../engine/debats.js";

export const outDir = join(import.meta.dirname, "..", "exercices", "qcm");

// Les identifiants ne changent plus une fois attribués. `hors` réécrit les
// passages qui supposent la mission jouée, pour que le qcm se lise seul.
const LGN = "Lois des grands nombres, théorème central limite";
export const meta = {
  "debat-silence": { uuid: "Dq2m", titre: "Une balise silencieuse : attente restante", sous: "Densité de probabilité", theme: "loi exponentielle, absence de mémoire, probabilité conditionnelle", difficulte: 1 },
  "debat-arret": {
    uuid: "Ab7x", titre: "Arrêt à un barrage : attente moyenne conditionnelle", sous: "Densité de probabilité", theme: "loi mixte, loi exponentielle, espérance conditionnelle à un événement", difficulte: 2,
    hors: [
      ["La voie est libre", "Un convoi doit franchir un barrage. La voie est libre"],
      ["sinon, l’attente est exponentielle, de moyenne $10$ minutes.", "sinon, l’attente est exponentielle, de moyenne $10$ minutes. Sur l’ensemble des passages, l’attente moyenne est donc de $6$ minutes."],
      ["On l’a calculée : l’attente", "L’attente"],
    ],
  },
  "debat-variance": {
    uuid: "Vc4s", titre: "Variance d'une somme et covariance nulle", sous: "Densité de probabilité", theme: "couple de variables aléatoires, covariance, indépendance, variance d'une somme", difficulte: 2,
    hors: [
      ["La cible est uniforme dans le demi-disque. Ses coordonnées $X$ et $Y$", "Une cible est placée selon la loi uniforme sur le demi-disque $\\{x^2+y^2\\leq 1,\\ y\\geq 0\\}$. Ses coordonnées $X$ et $Y$"],
      ["La mission vient de montrer que ces deux coordonnées sont dépendantes.", "L’énoncé précise que ces deux coordonnées sont dépendantes."],
    ],
  },
  "debat-pluie": {
    uuid: "Pt6w", titre: "Durée d'un trajet : effet d'une covariance positive", sous: "Densité de probabilité", theme: "variance d'une somme, covariance, écart type", difficulte: 2,
    hors: [
      ["Les deux étapes de route durent $T_1$ et $T_2$, d’écarts types $3$ et $4$ minutes.", "Un trajet comporte deux étapes, de durées $T_1$ et $T_2$, d’écarts types $3$ et $4$ minutes. D’habitude, ces durées sont indépendantes et l’écart type de la durée totale est de $5$ minutes."],
      [" La durée annoncée de $78{,}2$ minutes ne tient plus ses $5$ %.", ""],
    ],
  },
  "debat-borne": {
    uuid: "Bn3z", titre: "Ce que dit la borne de Tchebychev", sous: LGN, theme: "inégalité de Tchebychev, majoration d'une probabilité", difficulte: 2,
    hors: [["Le temps presse : on n’a pris que $100$ mesures au pont. Elles sont", "On mesure la position d’un pont par la moyenne de $n=100$ mesures. Elles sont"], ["pour une erreur d’au moins $0{,}5$ m", "pour une erreur d’au moins $\\varepsilon=0{,}5$ m"]],
  },
  "debat-mediane": {
    uuid: "Md5r", titre: "Estimer une distance quand l'espérance est infinie", sous: LGN, theme: "espérance infinie, médiane, loi des grands nombres", difficulte: 3,
    hors: [
      ["Un autre émetteur balaie la route de la même façon, vers l’est, mais à une distance $d$ inconnue. Son impact est", "Un émetteur, placé à une distance $d$ inconnue d’une route droite, envoie des éclairs vers elle dans des directions aléatoires. La position de l’impact sur la route est"],
      ["On dispose d’autant d’éclairs qu’on veut.", "L’espérance de $X$ est infinie. On dispose d’autant d’éclairs indépendants qu’on veut."],
      ["Cette fois, elle se stabilisera.", "Elle se stabilisera."],
      ["Qu’avons-nous vu quand le nombre d’éclairs augmente ?", "Que devient-elle quand le nombre d’éclairs augmente ?"],
    ],
  },
  "debat-cloche": {
    uuid: "Hg8c", titre: "Histogramme des données et histogramme des moyennes", sous: LGN, theme: "théorème central limite, hypothèses, histogramme", difficulte: 2,
    hors: [["attentes au barrage de la mission 2, indépendantes. Quatre sur dix environ sont nulles, les autres suivent une loi exponentielle.", "attentes à un barrage, indépendantes et de même loi. Quatre sur dix environ sont nulles, les autres suivent une loi exponentielle de moyenne $10$ minutes."], ["Qu’en dit chacun ?", "Quelle forme auront-ils ?"]],
  },
  "debat-volume": {
    uuid: "Vm9t", titre: "Méthode de Monte Carlo : d'une surface à un volume", sous: LGN, theme: "méthode de Monte Carlo, inégalité de Tchebychev, dimension", difficulte: 2,
    hors: [
      ["Au-dessus du terrain flotte un nuage de fumée. On veut estimer la part $p$ d’un cube de $1$ km de côté qu’il occupe, avec des points uniformes dans le cube. On sait encore que $p\\le 0{,}1$. On veut la même garantie : une erreur de moins de $0{,}01$, avec un risque d’au plus $5$ %.", "Pour estimer la part d’un terrain carré occupée par une zone, on a tiré des points indépendants, uniformes sur le terrain, et calculé la proportion $M_n$ de ceux qui tombent dans la zone. On savait que cette part ne dépasse pas $0{,}1$. L’inégalité de Tchebychev a donné $18\\,000$ points pour garantir une erreur de moins de $0{,}01$, avec un risque d’au plus $5$ %. On estime maintenant de la même façon la part $p$ d’un cube occupée par un nuage de fumée, avec des points uniformes dans le cube. On sait encore que $p\\le 0{,}1$, et on veut la même garantie."],
    ],
  },
};

function latex(texte, d) {
  for (const [de, vers] of meta[d.id].hors ?? []) texte = texte.split(de).join(vers);
  // KaTeX et le corps du qcm partagent la même syntaxe, sauf le signe %.
  texte = texte.replace(/ ?%/g, "~\\%").replaceAll("’", "'");
  const reste = texte.replace(/\$[^$]*\$/g, "").replaceAll("\\%", "").match(/[&#_^\\{}$]/u);
  if (reste) throw Error(`Caractère à réécrire : ${reste[0]} dans « ${texte} »`);
  if (/mission/i.test(texte)) throw Error("Le qcm suppose la mission jouée : " + texte);
  return texte;
}

export function qcmTex(d) {
  const m = meta[d.id];
  const lignes = [...d.avis.map((a) => a.qui), "Aucun des trois"].map((qui, k) => {
    const p = d.propositions.find((x) => x.texte === qui);
    const texte = d.avis[k] ? `${qui} : « ${d.avis[k].texte} »` : "Aucun des trois n’a raison.";
    return `  \\${p.erreur ? "bad" : "good"}{${latex(texte, d)}${p.erreur ? ` \\feedback{${latex(p.erreur, d)}}` : ""}}`;
  });
  return `% Le convoi (jeu de probabilités), désaccord « ${d.titre} ».
% Fichier produit par tools/exporter-qcm.js à partir de engine/debats.js : modifier le jeu, puis relancer l'export.
\\uuid{${m.uuid}}
\\titre{${m.titre}}
\\niveau{L3}
\\module{Probabilité et statistique}
\\chapitre{Probabilité continue}
\\sousChapitre{${m.sous}}
\\theme{${m.theme}}
\\auteur{OpenYourMath}
\\ia{Claude Opus 5.6 (Anthropic) ; rédaction du qcm et du corrigé ; 2026-12-22}
\\datecreate{2026-12-22}
\\organisation{OpenYourMath}
\\difficulte{${m.difficulte}}
\\contenu{
\\begin{question}
\\qtype{onlyone}
\\qkeeporder
${latex(d.contexte, d)}

Trois personnes donnent leur avis. Qui a raison ?
\\begin{answers}
${lignes.join("\n")}
\\end{answers}
\\begin{explanations}
${latex(d.explication, d)}
\\end{explanations}
\\end{question}
}
`;
}

if (import.meta.main) {
  for (const d of debats) {
    const tout = [d.contexte, d.explication, ...d.avis.map((a) => a.texte), ...d.propositions.map((p) => p.erreur ?? "")].join("\n");
    for (const [de] of meta[d.id].hors ?? []) if (!tout.includes(de)) throw Error(`${d.id} : passage introuvable, « ${de} »`);
  }
  mkdirSync(outDir, { recursive: true });
  for (const d of debats) writeFileSync(join(outDir, meta[d.id].uuid + ".tex"), qcmTex(d));
  console.log(debats.length + " qcm exportés dans", outDir);
}
