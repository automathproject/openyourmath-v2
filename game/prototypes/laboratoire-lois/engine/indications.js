// Indications de chaque question, de la plus légère à la plus précise. Aucune ne donne la réponse.
// L’élève les ouvre une par une, pour 10 % des points au plus en tout (engine/game.js). Entre `…` : du code.
export const indications = {
  // Atelier 1, Premières lois
  uniforme: [
    "Que doit valoir $X$ quand $U=0$ ? Et quand $U=1$ ?",
    "Étirez d’abord $U$ pour qu’il parcoure un intervalle de la bonne longueur, puis décalez le résultat.",
  ],
  bernoulli: [
    "Calculez la probabilité de contrôler un véhicule pour chaque équipe. La densité de $U$ vaut $1$ entre $0$ et $1$.",
    "$\\mathrm P(c<U<d)$ est une aire sous cette densité : celle d’un rectangle de hauteur $1$. Quelle est sa largeur ?",
  ],
  proportion: [
    "Quelle est la variance d’une variable de Bernoulli de paramètre $p$ ?",
    "Les $n$ variables sont indépendantes : leurs variances s’ajoutent. Vous obtenez la variance de $K$.",
    "$\\mathrm{Var}\\left(\\dfrac Kn\\right)=\\dfrac{\\mathrm{Var}(K)}{n^2}$. Il reste à passer de la variance à l’écart type.",
  ],
  aberrantes: [
    "$F(x)=\\displaystyle\\int_{-\\infty}^x f(s)\\,\\mathrm ds$. Quelle fonction a pour dérivée $\\dfrac{1}{1+s^2}$ ?",
    "Contrôlez votre $F$ : elle tend vers $0$ en $-\\infty$ et vers $1$ en $+\\infty$. Par symétrie, $F(0)=\\frac12$.",
    "Dans l’équation $F(x)=U$, isolez d’abord l’arctangente, puis appliquez la fonction réciproque.",
  ],
  // Atelier 2, Fabriquer une attente
  repartition: [
    "Une attente est positive, donc $F(t)=\\displaystyle\\int_0^t f(s)\\,\\mathrm ds$.",
    "Une primitive de $e^{-2s}$ est $-\\frac12e^{-2s}$. Pensez à retrancher sa valeur en $s=0$.",
  ],
  simulateur: [
    "Déplacez le curseur : il part d’une valeur de $U$, sur l’axe vertical, et lit l’instant $t$ où la courbe de $F$ atteint cette hauteur.",
    "Cette lecture revient à résoudre l’équation $F(t)=U$, d’inconnue $t$.",
    "Isolez l’exponentielle, puis prenez le logarithme des deux membres.",
  ],
  preuve: [
    "Posez $V=1-U$. Dans quel intervalle $V$ se trouve-t-elle ? Calculez $\\mathrm P(V\\le x)$ pour $x$ entre $0$ et $1$.",
    "On applique la même fonction à deux variables. Que faut-il savoir sur elles pour que les résultats aient la même loi ?",
  ],
  // Atelier 3, Moyennes d’attentes
  standardiser: [
    "Pour une seule attente de paramètre $\\lambda$, l’espérance vaut $\\frac1\\lambda$ et l’écart type aussi.",
    "Calculez l’espérance et la variance de $M$. Les attentes sont indépendantes : la variance de leur somme est la somme des variances.",
    "Centrer, c’est retrancher l’espérance de $M$. Réduire, c’est diviser par l’écart type de $M$, et non par sa variance.",
  ],
  borne: [
    "Une attente est toujours positive. Quelle inégalité en déduit-on pour leur moyenne $M$ ?",
    "$Z$ augmente avec $M$. De quelle valeur $Z$ s’approche-t-elle quand $M$ devient aussi petite que possible ?",
  ],
  cauchy: [
    "Écrivez les hypothèses du théorème central limite, puis vérifiez-les une par une.",
    "Quand $x$ est grand, $xf(x)$ se comporte comme $\\dfrac{1}{\\pi x}$. Que peut-on dire de son intégrale jusqu’à $+\\infty$ ?",
  ],
  // Atelier 4, Estimer une intégrale
  estimateur: [
    "Fabriquez d’abord, à partir de $U$, un point $X$ uniforme sur l’intervalle d’intégration $[1,3]$. C’est la première question de l’atelier 1.",
    "Quelle est la densité de $X$ ? Écrivez $\\mathrm E(h(X))$ avec le théorème de transfert et comparez à $I$.",
    "$\\mathrm E(h(X))$ est la hauteur moyenne de la courbe. Comment passe-t-on d’une hauteur moyenne à une aire ?",
  ],
  intervalle: [
    "Si $\\sigma$ est l’écart type de $W$, quel est celui de la moyenne $M$ de $n$ tirages indépendants ?",
    "Pour $n$ grand, $M-I$ divisé par cet écart type suit à peu près la loi $\\mathcal N(0,1)$. Comme $\\sigma$ est inconnu, on le remplace par $S$.",
    "Pour $N$ de loi $\\mathcal N(0,1)$, on cherche $z$ tel que $\\mathrm P(-z\\le N\\le z)=0{,}95$, c’est-à-dire $\\Phi(z)=0{,}975$. Lisez $z$ dans la table.",
  ],
  rejet: [
    "Fixez une abscisse $x$. Le calcul simple utilise directement $h(x)$. Et le rejet, que retient-il du point tiré ?",
    "Les deux méthodes ont la même moyenne. Combien de nombres au hasard chacune utilise-t-elle pour un point ?",
  ],
  // Atelier 5, Viser juste
  distance: [
    "$X$ et $Y$ sont indépendants : la densité du couple est le produit des deux densités. Elle ne dépend que de $x^2+y^2$.",
    "Intégrez sur le disque en coordonnées polaires : $x^2+y^2=s^2$, et $\\mathrm dx\\,\\mathrm dy$ devient $s\\,\\mathrm ds\\,\\mathrm d\\theta$.",
    "La dérivée de $e^{-\\frac{s^2}{2\\sigma^2}}$ est $-\\dfrac{s}{\\sigma^2}\\,e^{-\\frac{s^2}{2\\sigma^2}}$ : la fonction à intégrer lui ressemble beaucoup.",
  ],
  impact: [
    "Pour la distance, utilisez l’inversion de l’atelier 2. Résoudre $G(r)=1-U$ est plus simple que $G(r)=U$, et $1-U$ est uniforme aussi.",
    "La densité du couple est la même dans toutes les directions : l’angle est uniforme sur un tour complet, en radians.",
    "Un point situé à la distance $r$ dans la direction $\\theta$ a pour abscisse $r\\cos\\theta$.",
  ],
  couple: [
    "Comparez les deux nuages. Pour l’équipe B, quelle relation y a-t-il entre $X$ et $Y$ ?",
    "« Tomber à moins de $60$ m » s’écrit $X^2+Y^2\\le 3600$. Peut-on calculer cette probabilité en regardant $X$ seul, puis $Y$ seul ?",
  ],
  // Atelier 6, Lire un programme
  graine: [
    "`rand()` avance dans une suite entièrement fixée par la graine. Notez $u_1,u_2,u_3,\\dots$ les nombres qui suivent `seed(1)`.",
    "Exécutez le programme à la main : quel terme de la suite chaque variable reçoit-elle ?",
  ],
  boucle: [
    "Exécutez le programme à la main pour $n=3$ et $p=0{,}2$, d’abord avec `U = 0.1`, puis avec `U = 0.7`.",
    "Quelles variables changent d’un tour de boucle à l’autre ? Lesquelles devraient changer ?",
  ],
  tableau: [
    "Commencez par l’intérieur : que contient `rand(10000) < 0.2` ?",
    "Dans un calcul, `True` compte pour $1$ et `False` pour $0$. Que vaut `mean([True, False, False, False])` ?",
  ],
  logarithme: [
    "Remplacez `rand()` par $0$ dans chaque ligne, puis par un nombre très proche de $1$.",
    "Une attente exponentielle est positive et peut être aussi longue que l’on veut. Quelles lignes ne respectent pas cela ?",
  ],
  normalisation: [
    "Dans l’atelier 1, vous avez vu la part des valeurs d’une loi de Cauchy qui sortent de $[-20,20]$. Que deviennent-elles sur ce graphique ?",
    "L’aire sous la courbe entre $-20$ et $20$ est la probabilité de tomber dans cet intervalle. Comparez-la à l’aire totale des barres.",
  ],
  cumul: [
    "Prenez `X = array([2, 4, 9])` : `cumsum(X)` contient $2, 6, 15$. Quelles moyennes veut-on obtenir ?",
    "Que contiennent `arange(3)` et `arange(1, 4)` ? Attention à la première valeur et à la dernière.",
  ],
  fonction: [
    "Essayez avec une fonction $g$ constante, égale à $1$, sur $[1,3]$ : que doit renvoyer la fonction ?",
    "Pour $X$ uniforme sur $[a,b]$, écrivez $\\mathrm E(g(X))$ avec le théorème de transfert. Que faut-il faire pour obtenir l’intégrale ?",
  ],
  appels: [
    "Regardez chaque ligne séparément : est-ce bien la formule de Box-Müller, avec ses deux tirages ?",
    "Les deux lignes ont-elles un tirage en commun ? Qu’en déduit-on pour `X` et `Y` ?",
  ],
};
