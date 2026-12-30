// src/lib/maths/champ.js
// Champ de saisie mathématique : MathLive réglé pour un cours en français.
//
// Sans framework, pour servir aussi hors de SvelteKit. L'appelant charge
// MathLive (230 Ko compressés) quand il en a besoin et le passe en argument ;
// la page doit fournir les polices de KaTeX (katex.min.css), que MathLive partage.

const vide = "\\placeholder{}";

/** Gabarit d'une réponse : matrice ou couple dont l'élève remplit les cases. */
export function gabarit(saisie = {}) {
  if (saisie.lignes) {
    const ligne = Array(saisie.colonnes).fill(vide).join("&");
    return `\\begin{pmatrix}${Array(saisie.lignes).fill(ligne).join("\\\\")}\\end{pmatrix}`;
  }
  if (saisie.coordonnees)
    return `\\left(${Array(saisie.coordonnees).fill(vide).join(";")}\\right)`;
  return "";
}

const chiffres = [
  ["7", "8", "9", { latex: "\\frac{#@}{#?}", class: "small" }],
  ["4", "5", "6", { latex: "\\cdot", label: "×" }],
  ["1", "2", "3", "-"],
  ["0", { label: ",", key: "," }, { insert: "#@^{#?}", latex: "x^n" }, "+"],
];

const accolades = { insert: "\\left\\lbrace#0\\right\\rbrace", label: "{ }" };

// Colonnes de gauche du clavier, selon ce que la question attend.
const outils = {
  calcul: [
    ["(", ")", { latex: "\\sqrt{#0}", class: "small" }],
    ["\\pi", "e", "="],
    [
      { insert: "\\ln\\left(#0\\right)", label: "ln" },
      { insert: "\\exp\\left(#0\\right)", label: "exp" },
      { latex: "\\left|#0\\right|", class: "small" },
    ],
  ],
  fonctions: [
    [
      { insert: "\\sin\\left(#0\\right)", label: "sin" },
      { insert: "\\cos\\left(#0\\right)", label: "cos" },
      { insert: "\\tan\\left(#0\\right)", label: "tan" },
    ],
  ],
  complexe: [
    [
      "i",
      { latex: "\\overline{#0}", class: "small" },
      { insert: "e^{i#?}", latex: "e^{i\\theta}", class: "small" },
    ],
  ],
  ensemble: [
    ["]", "[", ";"],
    [accolades, "\\infty", "\\sqrt{#0}"],
    ["\\cup", "\\setminus", "\\R"],
  ],
  liste: [[accolades, ";", "\\sqrt{#0}"]],
  couple: [[";", "\\frac{#@}{#?}", "\\sqrt{#0}"]],
};

/** Disposition du clavier virtuel : outils de la question à gauche, chiffres à droite. */
export function clavier({ touches = ["calcul"], lettres = [] } = {}) {
  const gauche = touches.flatMap((nom) => outils[nom] ?? []);
  for (let k = 0; k < lettres.length; k += 3)
    gauche.push(lettres.slice(k, k + 3));
  // Quatre rangées au plus : les suivantes prolongent les premières vers la gauche.
  const rangees = Array.from({ length: 4 }, (_, k) =>
    gauche.filter((_, j) => j % 4 === k).flat(),
  );
  const largeur = Math.max(...rangees.map((r) => r.length));
  return {
    label: "123",
    tooltip: "Clavier de la question",
    rows: rangees.map((r, k) => [
      ...r,
      ...Array.from({ length: largeur - r.length }, () => "[separator]"),
      { class: "separator w5" },
      ...chiffres[k],
      [
        { label: "[backspace]", width: 1 },
        "[left]",
        "[right]",
        { label: "[hide-keyboard]", width: 1 },
      ][k],
    ]),
  };
}

const raccourcis = {
  racine: "\\sqrt{#?}",
  infini: "\\infty",
  union: "\\cup",
  inter: "\\cap",
  prive: "\\setminus",
  ch: "\\cosh",
  sh: "\\sinh",
  th: "\\tanh",
  arctan: "\\arctan",
  arcsin: "\\arcsin",
  arccos: "\\arccos",
  argsh: "\\operatorname{argsh}",
  argch: "\\operatorname{argch}",
  argth: "\\operatorname{argth}",
};

/** Le clavier virtuel couvre le bas de la page : garder le champ actif au-dessus. */
function degagerChamp() {
  const { visible, boundingRect } = window.mathVirtualKeyboard;
  document.body.style.paddingBottom = visible ? `${boundingRect.height}px` : "";
  const actif = document.activeElement;
  if (!visible || actif?.tagName !== "MATH-FIELD") return;
  const cache =
    actif.getBoundingClientRect().bottom +
    24 -
    (window.innerHeight - boundingRect.height);
  if (cache > 0) window.scrollBy({ top: cache, behavior: "smooth" });
}

let regle = false;
function reglerMathlive(MathfieldElement) {
  if (regle) return;
  regle = true;
  MathfieldElement.fontsDirectory = null;
  MathfieldElement.soundsDirectory = null;
  MathfieldElement.locale = "fr";
  MathfieldElement.decimalSeparator = ",";
  window.mathVirtualKeyboard?.addEventListener("geometrychange", degagerChamp);
}

/**
 * @param {HTMLElement} hote élément qui reçoit le champ
 * @param {object} options
 * @param {any} options.MathfieldElement classe exportée par le module `mathlive`
 * @param {{ touches?: string[], lettres?: string[], lignes?: number, colonnes?: number, coordonnees?: number }} [options.saisie]
 * @param {string} [options.libelle] nom accessible du champ
 * @param {string} [options.valeur]
 * @param {(latex: string) => void} [options.surSaisie]
 * @param {() => void} [options.surValidation] touche Entrée
 */
export function creerChamp(
  hote,
  {
    MathfieldElement,
    saisie = {},
    libelle = "Votre réponse",
    valeur,
    surSaisie,
    surValidation,
  },
) {
  reglerMathlive(MathfieldElement);
  const champ = new MathfieldElement();
  champ.setAttribute("aria-label", libelle);
  hote.replaceChildren(champ);
  champ.menuItems = [];
  champ.popoverPolicy = "off";
  champ.environmentPopoverPolicy = "off";
  champ.mathVirtualKeyboardPolicy = "auto";
  champ.inlineShortcuts = { ...champ.inlineShortcuts, ...raccourcis };
  // « ]0 ; 1[ » : MathLive refermerait de lui-même chaque crochet ouvert.
  if (saisie.touches?.includes("ensemble")) champ.smartFence = false;
  champ.value = valeur || gabarit(saisie);
  const depart = gabarit(saisie) && !valeur ? champ.value : null;

  const disposition = clavier(saisie);
  // Le clavier virtuel est unique dans la page : il suit le champ actif.
  const surEntree = () => {
    if (window.mathVirtualKeyboard)
      window.mathVirtualKeyboard.layouts = [disposition, "alphabetic", "greek"];
    // Gabarit encore vide : commencer par sa première case, où que l'on ait appuyé.
    if (champ.value === depart) {
      requestAnimationFrame(() => {
        champ.executeCommand("moveToMathfieldStart");
        champ.executeCommand("moveToNextPlaceholder");
      });
    }
  };
  const surTouche = (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    e.stopPropagation();
    // MathLive traite les touches en différé : lui laisser finir, puis relire.
    setTimeout(() => {
      surInput();
      surValidation?.();
    });
  };
  const surInput = () => surSaisie?.(champ.value);
  champ.addEventListener("focusin", surEntree);
  champ.addEventListener("keydown", surTouche, { capture: true });
  champ.addEventListener("input", surInput);

  return {
    element: champ,
    get valeur() {
      return champ.value;
    },
    set valeur(latex) {
      champ.value = latex || gabarit(saisie);
      surInput();
    },
    verrouiller(oui) {
      champ.readOnly = oui;
    },
    detruire() {
      if (champ.hasFocus?.()) window.mathVirtualKeyboard?.hide();
      champ.remove();
    },
  };
}
