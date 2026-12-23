// Les fiches du carnet : une par mission, remise avec le bilan. La phrase de la mission
// (piece) sert de titre ; la fiche dit d’où elle vient, ce qu’il faut retenir et
// l’hypothèse à vérifier avant de réutiliser le résultat.
export const fiches = {
  balises: {
    contexte: "Deux balises émettent après des attentes exponentielles. On cherche l’instant de la première alerte, puis celui où les deux ont émis.",
    retenir: [
      "Minimum : partir de $\\mathrm{P}(\\min>t)={\\mathrm{P}(T_A>t)}\\,{\\mathrm{P}(T_B>t)}$. Il suit une loi exponentielle de paramètre $\\lambda_A+\\lambda_B$.",
      "Maximum : partir de $\\mathrm{P}(\\max\\le t)={\\mathrm{P}(T_A\\le t)}\\,{\\mathrm{P}(T_B\\le t)}$, puis dériver pour obtenir la densité.",
      "Première arrivée : $\\mathrm{P}(T_A<T_B)=\\dfrac{\\lambda_A}{\\lambda_A+\\lambda_B}$.",
    ],
    verifier: "Les deux attentes sont-elles indépendantes ? Sinon, la probabilité du « et » n’est pas le produit.",
  },
  barrage: {
    contexte: "Le convoi passe sans attendre quatre fois sur dix. Sinon, son attente est exponentielle, de moyenne $10$ minutes.",
    retenir: [
      "La fonction de répartition saute en $0$ de la probabilité $\\mathrm{P}(T=0)$ : $F(t)=1-0{,}6\\,e^{-t/10}$ pour $t\\ge 0$.",
      "Variable positive, même sans densité : $\\mathrm{E}(T)=\\int_0^{+\\infty}(1-F(t))\\,dt$, soit ici $6$ minutes.",
      "Marge suffisante dans $95$ % des cas : résoudre $F(m)=0{,}95$.",
    ],
    verifier: "Une valeur a-t-elle à elle seule une probabilité non nulle ? Si oui, la loi n’a pas de densité : on travaille avec $F$.",
  },
  faisceau: {
    contexte: "Un émetteur à $1$ km de la route envoie des éclairs dans une direction uniforme $\\Theta$. Ils touchent la route à la distance $X=\\tan\\Theta$.",
    retenir: [
      "Changer de variable : $\\mathrm{P}(X\\le x)=\\mathrm{P}(\\Theta\\le\\arctan x)=\\dfrac{2}{\\pi}\\arctan x$ pour $x\\ge 0$, puis dériver.",
      "$f(x)=\\dfrac{2}{\\pi(1+x^2)}$ est bien une densité, et pourtant $\\mathrm{E}(X)=+\\infty$.",
      "Un quantile existe toujours : $90$ % des éclairs tombent à moins de $6{,}3$ km environ.",
    ],
    verifier: "L’intégrale de $|x|f(x)$ converge-t-elle ? À contrôler avant de parler de moyenne.",
  },
  cible: {
    contexte: "Une cible est uniforme dans un demi-disque de rayon $1$. La covariance de ses coordonnées est nulle, mais savoir que $X=0{,}8$ impose $Y\\le 0{,}6$.",
    retenir: [
      "Loi uniforme sur un domaine : la densité du couple vaut $1$ divisé par l’aire dans le domaine, et $0$ dehors.",
      "Marginale : on intègre la densité du couple sur l’autre variable.",
      "Indépendance : la densité du couple est le produit des marginales. Elle entraîne une covariance nulle, mais la réciproque est fausse.",
    ],
    verifier: "Le domaine est-il un rectangle ? Sinon, connaître une coordonnée limite l’autre : elles ne sont pas indépendantes.",
  },
  depart: {
    contexte: "On additionne deux attentes exponentielles, puis deux durées de route de lois normales, d’écarts types $3$ et $4$ minutes.",
    retenir: [
      "Densité d’une somme de variables positives : $f_S(t)=\\int_0^t f_X(x)\\,f_Y(t-x)\\,dx$.",
      "Fonction caractéristique d’une somme : ${\\varphi_{X+Y}=\\varphi_X\\,\\varphi_Y}$. Elle détermine la loi.",
      "Deux lois normales : les espérances et les variances s’ajoutent. Ici $3^2+4^2=5^2$, donc un écart type de $5$ minutes.",
    ],
    verifier: "Les variables sont-elles indépendantes ? Et a-t-on bien ajouté les variances, pas les écarts types ?",
  },
  simulateur: {
    contexte: "On rejoue la nuit sur ordinateur, à partir de tirages uniformes sur $]0,1[$. Une formule plausible peut donner une loi fausse.",
    retenir: [
      "Inversion : on résout $F(x)=U$. Pour une loi exponentielle, $x=-\\dfrac{1}{\\lambda}\\ln(1-U)$.",
      "Point uniforme dans un disque de rayon $1$ : le rayon est $\\sqrt U$, car $\\mathrm{P}(R\\le r)=r^2$. Avec $U$, les points s’entassent au centre.",
    ],
    verifier: "La fonction de répartition simulée est-elle la bonne ? Et y a-t-il un tirage distinct pour chaque variable indépendante ?",
  },
  pont: {
    contexte: "On mesure une distance $d$ avec un bruit d’écart type $2$ m et de loi inconnue. Un écho touche le pont de plus en plus rarement, mais une fois à chaque balayage.",
    retenir: [
      "Moyenne de $n$ mesures : $\\mathrm{E}(M_n)=d$ et ${V(M_n)=\\dfrac{\\sigma^2}{n}}$.",
      "Tchebychev : $\\mathrm{P}(|M_n-d|\\ge\\varepsilon)\\le\\dfrac{\\sigma^2}{n\\,\\varepsilon^2}$, quelle que soit la loi du bruit.",
      "L’écho devient rare à l’instant $n$ : convergence en probabilité. Il revient pourtant toujours : pas de convergence presque sûre.",
    ],
    verifier: "Les mesures sont-elles indépendantes, de variance finie ? Et parle-t-on d’un instant donné, ou de toute la suite ?",
  },
  menteur: {
    contexte: "La moyenne des impacts du faisceau ne se stabilise jamais. On accusait l’appareil ; c’est la loi des grands nombres qui ne s’appliquait pas.",
    retenir: [
      "Loi des grands nombres : pour des variables indépendantes de même loi, si $\\mathrm{E}(|X|)$ est finie, la moyenne converge presque sûrement vers $\\mathrm{E}(X)$.",
      "Ici $\\mathrm{E}(X)=+\\infty$ : la moyenne tend presque sûrement vers $+\\infty$, avec de brusques sauts.",
      "Sans espérance finie, on résume la loi par des quantiles, comme la médiane.",
    ],
    verifier: "L’espérance est-elle finie ? Si elle ne l’est pas, prendre plus de mesures ne calme pas la moyenne.",
  },
  appareil: {
    contexte: "Deux appareils ont le même écart type. L’un a un bruit régulier, l’autre de rares erreurs énormes. Suffit-il de $64$ mesures ?",
    retenir: [
      "Théorème central limite : $\\sqrt n\\,(M_n-d)$ converge en loi vers $\\mathcal N(0,\\sigma^2)$.",
      "Pour $n$ grand, $M_n$ s’écarte de $d$ de moins de $\\dfrac{2\\sigma}{\\sqrt n}$ dans environ $95$ % des cas.",
      "C’est une approximation. Tchebychev demande plus de mesures, mais donne une garantie.",
    ],
    verifier: "$n$ est-il assez grand pour cette loi ? Des erreurs rares et énormes ralentissent la convergence.",
  },
  materiel: {
    contexte: "On compte des balises en panne ($n=500$, $p=0{,}004$) et des caisses abîmées ($n=225$, $p=0{,}2$). Une même approximation ne convient pas aux deux.",
    retenir: [
      "$n$ grand et $p$ petit : la loi binomiale est proche de la loi de Poisson de paramètre $np$.",
      "$np$ et $n(1-p)$ grands : elle est proche de la loi normale d’espérance $np$ et de variance $np(1-p)$.",
      "Correction de continuité : $\\mathrm{P}(C\\le k)\\approx\\Phi\\!\\left(\\dfrac{k+0{,}5-np}{\\sqrt{np(1-p)}}\\right)$.",
    ],
    verifier: "L’événement est-il rare, ou l’effectif attendu est-il grand ? C’est $np$ qui décide, pas $n$ seul.",
  },
  croissant: {
    contexte: "On estime l’aire d’une zone sans formule, par la proportion $M_n$ de points tirés au hasard qui y tombent.",
    retenir: [
      "Une variable qui vaut $0$ ou $1$ a pour variance $p(1-p)$, toujours au plus $\\dfrac14$.",
      "Tchebychev : $\\mathrm{P}(|M_n-p|\\ge\\varepsilon)\\le\\dfrac{p(1-p)}{n\\,\\varepsilon^2}$. Comme $p$ est inconnu, on majore $p(1-p)$.",
      "Une précision dix fois plus fine demande cent fois plus de tirages.",
    ],
    verifier: "Les points sont-ils indépendants et uniformes sur tout le terrain ? Et la majoration de $p$ est-elle sûre ?",
  },
};
