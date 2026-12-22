// Calcul saisi dans un champ de réponse : « 10*ln(12) », « 0,05/0,6 », « 2π ».
// Aucun code n’est exécuté. Pas de loi de probabilité ni d’intégrale : ce serait
// faire le travail à la place du joueur.
const fonctions = {
  ln: Math.log,
  exp: Math.exp,
  sqrt: Math.sqrt,
  racine: Math.sqrt,
  "√": Math.sqrt,
  tan: Math.tan,
  arctan: Math.atan,
  atan: Math.atan,
};
const constantes = { pi: Math.PI, "π": Math.PI, e: Math.E };
const connu = (table, nom) => Object.hasOwn(table, nom);
const jeton = /\s*(\d+(?:\.\d*)?|\.\d+|[a-z]+|[π√()+\-*/^])/y;

function decouper(texte) {
  const s = texte
    .toLowerCase()
    .replace(/[\u00a0\u202f]/g, " ")
    .replace(/(\d) (?=\d{3}(?!\d))/g, "$1")
    .replaceAll(",", ".")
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

// Renvoie un nombre fini, ou lève une erreur rédigée pour le joueur.
export function calculer(texte) {
  const jetons = decouper(String(texte));
  if (!jetons.length) throw Error("Saisissez un nombre ou un calcul.");
  let k = 0;
  const prendre = (...signes) => signes.includes(jetons[k]) && jetons[k++];
  function somme() {
    let x = produit();
    for (let s; (s = prendre("+", "-")); )
      x = s === "+" ? x + produit() : x - produit();
    return x;
  }
  function produit() {
    let x = signe();
    for (;;) {
      if (prendre("*")) x *= signe();
      else if (prendre("/")) x /= signe();
      // Produit sous-entendu : 10ln(12), 2π, 3(4+1). Jamais deux nombres de suite.
      else if (k < jetons.length && /^[a-zπ√(]/.test(jetons[k])) x *= puissance();
      else return x;
    }
  }
  function signe() {
    if (prendre("-")) return -signe();
    if (prendre("+")) return signe();
    return puissance();
  }
  function puissance() {
    const x = atome();
    return prendre("^") ? x ** signe() : x;
  }
  function atome() {
    const j = jetons[k++];
    if (j === undefined) throw Error("Ce calcul est incomplet.");
    if (/^[\d.]/.test(j)) return Number(j);
    if (j === "(") return fermer(somme());
    if (connu(constantes, j)) return constantes[j];
    if (connu(fonctions, j)) {
      if (!prendre("(")) throw Error(`Mettez des parenthèses : ${j}(…).`);
      return fonctions[j](fermer(somme()));
    }
    if (/^[a-z]/.test(j))
      throw Error(`« ${j} » n’est pas reconnu. Fonctions possibles : ln, exp, racine, tan, arctan.`);
    throw Error("Ce calcul est mal écrit.");
  }
  function fermer(x) {
    if (!prendre(")")) throw Error("Il manque une parenthèse fermante.");
    return x;
  }
  const x = somme();
  if (k < jetons.length) throw Error("Ce calcul est mal écrit.");
  if (!Number.isFinite(x)) throw Error("Ce calcul n’a pas de valeur.");
  return x;
}

// Touches utiles quand le clavier numérique d’un téléphone n’a pas de lettres.
const touches = [["ln(", "ln"], ["exp(", "exp"], ["√(", "√"], ["tan(", "tan"], ["arctan(", "arctan"], ["π", "π"], ["^", "xʸ"], ["(", "("], [")", ")"], ["+", "+"], ["-", "−"], ["×", "×"], ["/", "÷"]];
const noms = { "√(": "racine", "^": "puissance", "(": "parenthèse ouvrante", ")": "parenthèse fermante", "-": "moins", "/": "divisé par", "×": "fois", "+": "plus" };
export const clavierCalcul = () =>
  `<div class="touches" role="group" aria-label="Touches de calcul">${touches.map(([t, l]) => `<button type="button" data-touche="${t}" ${noms[t] ? `aria-label="${noms[t]}"` : ""}>${l}</button>`).join("")}</div><output class="calcul" aria-live="polite"></output>`;

// Relie le champ à ses touches et affiche la valeur du calcul, sans la juger.
export function brancherCalcul(champ, racine) {
  const sortie = racine.querySelector("output.calcul");
  function afficher() {
    let texte = "";
    if (/[^\d\s.,+-]|\d\s*[+-]/.test(champ.value))
      try {
        const x = calculer(champ.value);
        const nombre = x.toLocaleString("fr-FR", { maximumSignificantDigits: 6 });
        const exact = Number(x.toPrecision(6)) === Number(x.toPrecision(14));
        texte = (exact ? "= " : "≈ ") + nombre;
      } catch {
        // Calcul en cours de saisie : l’erreur n’est dite qu’à la validation.
      }
    sortie.textContent = texte;
  }
  for (const bouton of racine.querySelectorAll("[data-touche]")) {
    // Garder le champ actif, donc le clavier du téléphone ouvert.
    bouton.onpointerdown = (e) => e.preventDefault();
    bouton.onclick = () => {
      const t = bouton.dataset.touche;
      const debut = champ.selectionStart, fin = champ.selectionEnd;
      if (champ.value.length - (fin - debut) + t.length > champ.maxLength) return;
      champ.setRangeText(t, debut, fin, "end");
      champ.focus();
      champ.dispatchEvent(new Event("input", { bubbles: true }));
    };
  }
  champ.addEventListener("input", afficher);
  afficher();
}
