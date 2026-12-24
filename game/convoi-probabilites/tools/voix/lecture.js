// Les formules, dites comme en cours. Une formule absente de la table laisse sa réplique
// muette, et le test des voix la signale.
const LETTRES = { y: "i grec", Y: "i grec", "\\lambda": "lambda", "\\varepsilon": "epsilon", "\\Theta": "thêta", "\\ell": "petit l", "\\arctan": "l’arctangente" };
const FORMULES = {
  // Événements et probabilités
  "\\mathrm{P}(\\tan\\Theta\\le x)": "la probabilité que tangente thêta soit au plus x",
  "\\{U\\le t\\}": "l’événement U inférieur ou égal à t",
  "\\{U>t\\}": "l’événement U supérieur à t",
  "\\{V\\le t\\}": "l’événement V inférieur ou égal à t",
  "\\{V>t\\}": "l’événement V supérieur à t",
  "\\mathrm{P}(U>t)": "la probabilité que U dépasse t",
  "\\mathrm{P}(U\\le t)": "la probabilité que U soit au plus t",
  "\\mathrm{P}(T\\le t)": "la probabilité que T soit au plus t",
  "\\mathrm{P}(R\\le r)": "la probabilité que R soit au plus r",
  "\\mathrm{P}(T>t)=e^{-t/m}": "la probabilité que T dépasse t vaut exponentielle de moins t sur m",
  "\\mathrm{P}(T_1+T_2\\le m)": "probabilité que T 1 plus T 2 soit au plus m",
  "\\mathrm{P}(N=k)=e^{-\\lambda}\\,\\dfrac{\\lambda^k}{k!}": "la probabilité que N égale k vaut exponentielle de moins lambda, fois lambda puissance k, sur factorielle k",
  "10\\,\\mathrm{P}(X>10)": "10 fois la probabilité que X dépasse 10",
  "\\mathrm{P}(\\lvert Z-\\mathrm{E}(Z)\\rvert\\ge\\varepsilon)\\le\\dfrac{\\mathrm{V}(Z)}{\\varepsilon^2}": "La probabilité que l’écart entre Z et son espérance atteigne epsilon est au plus la variance de Z, divisée par epsilon au carré",
  "T_A": "T A", "T_B": "T B", "(T_A,T_B)": "T A, T B", "T_A<T_B": "T A est inférieur à T B", "T_A=t": "T A égal à t",
  "g-0{,}5\\le X\\le g+0{,}5": "X est entre g moins 0,5 et g plus 0,5",
  "X\\le x": "X inférieur ou égal à x", "C\\le 50": "C inférieur ou égal à 50", "R<\\frac1n": "R inférieur à 1 sur n",
  "R=0{,}3": "R égal à 0,3", "7>t": "7 est supérieur à t", "t=0": "t égal 0", "t\\ge 0": "t positif", "n=1": "n égal 1",
  "t\\to+\\infty": "t tend vers plus l’infini", "+\\infty": "plus l’infini", "T(\\omega)": "T de oméga",
  // Répartitions, densités, intégrales
  "F(t)=U": "F de t égale U", "F(t)": "F de t", "1-F(t)": "1 moins F de t", "F(1)": "F de 1",
  "F(m)=0{,}95": "F de m égale 0,95", "F(\\ell)=0{,}9": "F de petit l égale 0,9", "F_V": "F indice V",
  "(uv)'=u'v+uv'": "la dérivée de u v : u prime v, plus u v prime",
  "x\\mapsto\\dfrac{1}{1+x^2}": "la fonction 1 sur 1 plus x au carré",
  "=1": "égale 1", "x\\,f(x)": "x f de x", "f(x)\\,f(t-x)": "f de x, fois f de t moins x", "t-x": "t moins x",
  "f_Y(y)=\\displaystyle\\int f(x,y)\\,dx": "La densité de i grec est l’intégrale, en x, de la densité du couple",
  "f(x)=\\lambda e^{-\\lambda x}": "f de x égale lambda, exponentielle de moins lambda x",
  "\\displaystyle\\int_{20}^{+\\infty}\\lambda^2t\\,e^{-\\lambda t}\\,dt": "l’intégrale, de 20 à plus l’infini, de lambda au carré, t, exponentielle de moins lambda t,",
  "\\left]0,\\frac{\\pi}{2}\\right[": "l’intervalle ouvert de 0 à pi sur 2", "]0,1[": "l’intervalle ouvert de 0 à 1",
  "x^2+y^2\\le 1": "l’inégalité x au carré plus i grec au carré, au plus 1", "X^2+Y^2\\le 1": "X au carré plus i grec au carré, au plus 1",
  "-x": "moins x", "xy": "x i grec", "X=\\tan\\Theta": "X égale tangente thêta", "\\ln(1+x^2)": "logarithme de 1 plus x au carré",
  // Espérances et variances
  "\\mathrm{E}(\\mathbf{1}_A)=\\mathrm{P}(A)": "L’espérance de l’indicatrice de A est la probabilité de A",
  "\\mathrm{Cov}(X,Y)=\\mathrm{E}(XY)-\\mathrm{E}(X)\\,\\mathrm{E}(Y)": "La covariance de X et i grec est l’espérance du produit, moins le produit des espérances",
  "\\mathrm{E}(X)": "l’espérance de X", "\\mathrm{E}(XY)": "celle de X i grec",
  "\\mathrm{E}(\\min(X,A))": "l’espérance du minimum de X et A",
  "\\varphi_X(t)=\\mathrm{E}\\left(e^{itX}\\right)": "phi de t est l’espérance de l’exponentielle de i t X",
  "it": "i t", "-\\frac{t^2}{2}": "moins t au carré sur 2",
  "\\mathrm{V}(aX)=a^2\\,\\mathrm{V}(X)": "la variance de a X est a au carré, fois la variance de X", "a=\\frac1n": "a égal à 1 sur n",
  "\\mathrm{V}(X_1)=\\mathrm{E}(X_1^2)-\\mathrm{E}(X_1)^2": "La variance de X 1 est l’espérance de son carré, moins le carré de son espérance",
  "(X-\\mathrm{E}(X))+(Y-\\mathrm{E}(Y))": "X moins son espérance, plus i grec moins son espérance",
  "X_1": "X 1", "X_1^2": "X 1 au carré",
  // Moyennes et approximations
  "M_n": "M n", "Z=M_n": "Z égal à M n", "M_n-d": "M n moins d", "E_n": "E n",
  "\\sqrt n": "racine de n", "\\sqrt n\\,(M_n-d)": "racine de n, fois M n moins d",
  "np": "n p", "n(1-p)": "n fois 1 moins p", "np(1-p)": "n p, fois 1 moins p", "p\\mapsto p(1-p)": "la fonction p fois 1 moins p",
  "\\varepsilon=0{,}01": "epsilon égal à 0,01", "n\\,\\varepsilon^2": "n fois epsilon au carré", "\\varepsilon^2": "epsilon au carré",
};
export function prononcer(texte) {
  let complet = true;
  const lu = texte.replace(/\$([^$]+)\$/g, (_, f) => {
    if (FORMULES[f]) return FORMULES[f];
    if (LETTRES[f]) return LETTRES[f];
    if (/^[A-Za-z]$/.test(f)) return f;
    if (/^\d+(\{,\}\d+)?$/.test(f)) return f.replace("{,}", ",");
    complet = false;
    return "";
  });
  // Les signes que la voix lirait mal ou oublierait.
  return complet ? lu.replaceAll("×", "fois")
    .replace("l’intervalle l’intervalle", "l’intervalle").replace("de logarithme", "du logarithme")
    .replace(/(\d) (k?)m(?![\p{L}’])/gu, (_, n, k) => `${n} ${k ? "kilo" : ""}mètre${n === "1" ? "" : "s"}`)
   .replace(/[«»]\s?|\s?»/g, "").replace(/\s+/g, " ").trim() : undefined;
}
