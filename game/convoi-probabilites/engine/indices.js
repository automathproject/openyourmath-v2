// Indices donnés par radio, étape par étape : une piste, puis une méthode. Un désaccord n’a
// qu’une piste. Aucun ne donne la réponse. Mêmes textes que conception/indices.md : un
// test compare les deux.
export const indices = {
  "min-quantite": [
    "La première alerte dépend des deux balises. Quel événement sur $U$ se décrit par ce que fait chacune d’elles ?",
    "Écrivez $\\{U\\le t\\}$ et $\\{U>t\\}$ avec $T_A$ et $T_B$. L’un donne un « ou », l’autre un « et ». Avec des balises qui ne s’influencent pas, lequel mène à un produit ?",
  ],
  "min-hypothese": [
    "Cette égalité transforme un « et » en produit. Est-ce toujours permis ?",
    "Mettez chaque proposition à l’épreuve : imaginez deux balises reliées, qui émettent toujours ensemble. L’égalité est-elle vraie ? La proposition est-elle vérifiée ?",
  ],
  "min-loi": [
    "L’étape 1 donne $\\mathrm{P}(U>t)$, la question porte sur $\\mathrm{P}(U\\le t)$.",
    "Pour une loi exponentielle de moyenne $m$, $\\mathrm{P}(T>t)=e^{-t/m}$. Multipliez les deux termes, additionnez les exposants, puis passez au complémentaire.",
  ],
  "max-quantite": [
    "Refaites le raisonnement de l’étape 1. Pour que les deux balises aient émis, que doit-il s’être passé ?",
    "Écrivez $\\{V\\le t\\}$ et $\\{V>t\\}$ avec $T_A$ et $T_B$, puis gardez celui qui contient un « et ».",
  ],
  "max-repartition": [
    "Reprenez le « et » de l’étape 4. L’indépendance sert encore.",
    "Écrivez $\\mathrm{P}(T\\le t)$ pour chacune des deux balises, puis combinez-les. Vérifiez votre formule en $t=0$ et quand $t\\to+\\infty$.",
  ],
  "max-lecture": [
    "À un même instant, quel événement est le plus rare : A a émis, B a émis, l’une des deux a émis, les deux ont émis ?",
    "Choisissez la courbe avec cette comparaison. Partez ensuite de $0{,}9$ sur l’axe vertical, rejoignez la courbe, puis descendez vers les minutes.",
  ],
  "max-densite": [
    "Comment passe-t-on d’une fonction de répartition à une densité ?",
    "$F_V$ est un produit : appliquez $(uv)'=u'v+uv'$. Une densité est positive, et son intégrale vaut $1$ : utilisez-le pour vérifier.",
  ],
  identification: [
    "La question compare deux attentes. Une seule loi ne suffit pas : il faut les regarder ensemble.",
    "Écrivez la densité du couple $(T_A,T_B)$, puis intégrez-la sur la zone où $T_A<T_B$. À $T_A=t$ fixé, $T_B$ va de $t$ à $+\\infty$.",
  ],
  immediat: [
    "Dans quels cas l’attente est-elle exactement nulle ?",
    "Si la voie est fermée, l’attente suit une loi exponentielle. Quelle est alors la probabilité qu’elle vaille exactement $0$ ? Voyez ce qu’il reste à compter.",
  ],
  repartition: [
    "Deux situations sont possibles au barrage. Traitez-les séparément.",
    "Formule des probabilités totales : pour chaque situation, multipliez sa probabilité par celle d’attendre au plus $t$. Vérifiez la valeur en $t=0$ avec l’étape 1.",
  ],
  nature: [
    "Imaginez le graphe de $F$ : que se passe-t-il en $0$, puis après $0$ ?",
    "Loi discrète : $F$ ne monte que par sauts. Loi absolument continue : $F$ n’a aucun saut. Confrontez votre graphe aux deux définitions.",
  ],
  indicatrice: [
    "Une fois la nuit fixée, $T(\\omega)$ est un simple nombre. Prenez par exemple $7$.",
    "Tracez la fonction de $t$ qui vaut $1$ si $7>t$ et $0$ sinon. L’intégrale est l’aire sous ce tracé. Remplacez ensuite $7$ par $T(\\omega)$.",
  ],
  "formule-esperance": [
    "Que vaut l’espérance d’une indicatrice ?",
    "$\\mathrm{E}(\\mathbf{1}_A)=\\mathrm{P}(A)$. Appliquez-le sous l’intégrale, puis écrivez cette probabilité avec $F(t)$.",
  ],
  moyenne: [
    "La formule de l’étape 5 ne demande que $F$, que vous connaissez.",
    "Calculez $1-F(t)$ pour $t\\ge 0$ avec l’étape 2, puis intégrez de $0$ à $+\\infty$.",
  ],
  marge: [
    "Vous cherchez l’instant où $F$ atteint $0{,}95$.",
    "Résolvez $F(m)=0{,}95$ : isolez l’exponentielle, puis prenez le logarithme. $F$ tient déjà compte des nuits où la voie est libre.",
  ],
  "faisceau-repartition": [
    "On connaît la loi de l’angle, pas celle de la distance. Traduisez $X\\le x$ en condition sur $\\Theta$.",
    "La tangente est croissante sur $\\left]0,\\frac{\\pi}{2}\\right[$ : on peut l’inverser sans changer le sens de l’inégalité. Pour une loi uniforme, une probabilité est un rapport de longueurs.",
  ],
  "faisceau-densite": [
    "Vous avez la fonction de répartition. Il reste une opération.",
    "Dérivez $F$, sans perdre la constante. La dérivée de $\\arctan$ est $x\\mapsto\\dfrac{1}{1+x^2}$.",
  ],
  "faisceau-proche": [
    "À quel angle correspond une distance de $1$ km ?",
    "Calculez $F(1)$, ou comparez cet angle à l’intervalle $\\left]0,\\frac{\\pi}{2}\\right[$ tout entier.",
  ],
  "faisceau-esperance": [
    "Avant de calculer une espérance, il faut vérifier qu’elle existe.",
    "Écrivez la fonction à intégrer, puis simplifiez-la pour $x$ très grand. Comparez-la à une fonction dont vous connaissez l’intégrale.",
  ],
  "faisceau-longueur": [
    "Traduisez : la probabilité que l’éclair tombe avant la longueur $\\ell$ vaut $0{,}9$.",
    "Résolvez $F(\\ell)=0{,}9$. Isolez d’abord l’arctangente. Si vous calculez une tangente, l’angle est en radians.",
  ],
  "faisceau-halte": [
    "Deux choses coûtent des points : la route et le risque. Que devient chacune quand on s’éloigne de $O$ ?",
    "Le convoi est repéré si $g-0{,}5\\le X\\le g+0{,}5$. Écrivez cette probabilité avec $F$, calculez-la pour quelques distances, puis comparez les points.",
  ],
  "carre-densite": [
    "« Uniforme » veut dire que la densité est constante dans la zone.",
    "L’intégrale de la densité vaut $1$ : constante × aire $=1$. Attention à la longueur du côté.",
  ],
  "carre-independance": [
    "Si on connaît $X$, les valeurs possibles de $Y$ changent-elles ?",
    "Calculez les deux marginales, puis comparez leur produit à la densité du couple, dans le carré et en dehors.",
  ],
  "demi-densite": [
    "Même raisonnement qu’à l’étape 1, avec une autre zone.",
    "Calculez l’aire d’un demi-disque de rayon $1$. La constante multipliée par cette aire vaut $1$.",
  ],
  "demi-marginale": [
    "À hauteur $y$ fixée, quelle est la largeur de la zone ?",
    "$f_Y(y)=\\displaystyle\\int f(x,y)\\,dx$. Tirez les bornes de $x^2+y^2\\le 1$ : elles dépendent de $y$.",
  ],
  "demi-covariance": [
    "$\\mathrm{Cov}(X,Y)=\\mathrm{E}(XY)-\\mathrm{E}(X)\\,\\mathrm{E}(Y)$. Avant tout calcul, regardez la forme de la zone.",
    "Que devient la zone si l’on remplace $x$ par $-x$ ? Et le produit $xy$ ? Déduisez-en $\\mathrm{E}(X)$ et $\\mathrm{E}(XY)$.",
  ],
  "demi-independance": [
    "La covariance ne répond pas à cette question : il faut comparer deux fonctions.",
    "Placez-vous dans un coin du rectangle qui entoure le demi-disque. Que vaut la densité du couple ? Que valent les marginales ?",
  ],
  "demi-decision": [
    "$X$ est connue. Le demi-disque limite alors $Y$.",
    "La cible vérifie $X^2+Y^2\\le 1$. Remplacez $X$ par sa valeur, puis isolez $Y$, sans oublier la dernière opération.",
  ],
  "depart-bornes": [
    "Une attente n’est jamais négative.",
    "Le produit $f(x)\\,f(t-x)$ est nul dès qu’un des deux facteurs l’est. Écrivez la condition sur $x$, puis celle sur $t-x$.",
  ],
  "depart-densite": [
    "Écrivez le produit avant d’intégrer, et regardez ce qui dépend encore de $x$.",
    "$f(x)=\\lambda e^{-\\lambda x}$. Regroupez les deux exponentielles, puis intégrez entre les bornes de l’étape 1.",
  ],
  "depart-retard": [
    "« Plus de $20$ minutes » : quelle partie de la densité faut-il intégrer ?",
    "Calculez $\\displaystyle\\int_{20}^{+\\infty}\\lambda^2t\\,e^{-\\lambda t}\\,dt$ par parties, en dérivant le facteur $t$.",
  ],
  "depart-caracteristique": [
    "Revenez à la définition : $\\varphi_X(t)=\\mathrm{E}\\left(e^{itX}\\right)$.",
    "L’exponentielle d’une somme est un produit. À quelle condition l’espérance d’un produit se sépare-t-elle ?",
  ],
  "depart-loi": [
    "Calculez la fonction caractéristique de la somme, puis reconnaissez-la.",
    "Regroupez les termes en $it$, puis les termes en $-\\frac{t^2}{2}$. Comparez avec la forme rappelée : le coefficient de $-\\frac{t^2}{2}$ est un carré.",
  ],
  "depart-annonce": [
    "Le convoi est en retard si la route dure plus que la durée annoncée $m$.",
    "Traduisez le risque en $\\mathrm{P}(T_1+T_2\\le m)$. Centrez et réduisez avec l’étape 5, puis cherchez dans la table la valeur qui correspond.",
  ],
  "simulateur-attente": [
    "On cherche la valeur de $t$ que $F$ associe à un nombre $U$ tiré entre $0$ et $1$.",
    "Quelles valeurs de $U$ tombent dans le saut de $F$ en $0$ ? Pour les autres, résolvez $F(t)=U$.",
  ],
  "simulateur-impact": [
    "Le hasard du faisceau vient de l’angle. Simulez-le d’abord.",
    "Par quoi multiplier un nombre uniforme sur $]0,1[$ pour qu’il soit uniforme sur $\\left]0,\\frac{\\pi}{2}\\right[$ ? Appliquez ensuite $X=\\tan\\Theta$.",
  ],
  "simulateur-proche": [
    "La cible est uniforme : toutes les zones de même aire ont la même probabilité.",
    "Divisez l’aire de la petite zone par l’aire totale. $500$ mètres font $0{,}5$ km.",
  ],
  "simulateur-rayon": [
    "Refaites l’étape 3 avec une distance $r$ quelconque.",
    "Vous obtenez $\\mathrm{P}(R\\le r)$. Égalez-la à $U$, puis isolez $r$.",
  ],
  "simulateur-couple": [
    "Prenez une valeur de $U$ et placez le point. Recommencez avec une autre.",
    "Fixez l’angle. Combien de distances ce simulateur peut-il encore donner ? Et une cible vraiment uniforme ?",
  ],
  "pont-esperance": [
    "Commencez par l’espérance d’une seule mesure.",
    "L’espérance est linéaire : additionnez les $n$ espérances, puis divisez par $n$.",
  ],
  "pont-variance": [
    "Deux opérations à suivre : additionner $n$ mesures, puis diviser par $n$.",
    "Les bruits sont indépendants, donc les variances s’ajoutent. Puis $\\mathrm{V}(aX)=a^2\\,\\mathrm{V}(X)$, avec $a=\\frac1n$.",
  ],
  "pont-loi": [
    "Deux mots comptent dans la question : « exactement » et « pour tout $n$ ».",
    "Essayez $n=1$ : que dit la question de la loi d’un seul bruit ? Demandez-vous ensuite quand une somme garde cette loi.",
  ],
  "pont-nombre": [
    "Tchebychev borne la probabilité d’un écart à l’aide de la variance. De quelle variable ?",
    "$\\mathrm{P}(\\lvert Z-\\mathrm{E}(Z)\\rvert\\ge\\varepsilon)\\le\\dfrac{\\mathrm{V}(Z)}{\\varepsilon^2}$. Prenez $Z=M_n$ avec les étapes 1 et 2, puis imposez que la borne ne dépasse pas $0{,}05$.",
  ],
  "pont-probabilite": [
    "$E_n$ ne vaut que $0$ ou $1$. Que veut dire « $E_n$ est loin de $0$ » ?",
    "Pendant le balayage $k$, quelle part de l’écran l’écho couvre-t-il ? Que devient cette part quand la nuit avance ?",
  ],
  "pont-trajectoire": [
    "Suivez un seul balayage : combien de fois l’écho passe-t-il sur le pont ?",
    "À quelle condition une suite formée uniquement de $0$ et de $1$ tend-elle vers $0$ ? Comparez avec ce qui se passe à chaque balayage.",
  ],
  "echo-carre": [
    "Combien de fois l’écho apparaît-il en tout : un nombre fini, ou une infinité ?",
    "Pensez au lemme de Borel-Cantelli. Regardez la somme des probabilités, puis laquelle des deux parties du lemme demande l’indépendance.",
  ],
  "echo-unique": [
    "Un seul tirage décide de toute la nuit. Choisissez $R=0{,}3$ et déroulez les premiers tours.",
    "À $R$ fixé, à partir de quel tour l’inégalité $R<\\frac1n$ cesse-t-elle d’être vraie ? Y a-t-il une valeur de $R$ qui fait exception, et avec quelle probabilité ?",
  ],
  "menteur-hypothese": [
    "Écrivez la liste des hypothèses de la loi des grands nombres, puis cochez celles que donne l’énoncé.",
    "Pour celles que l’énoncé ne donne pas, il faut calculer. La densité $f$ est fournie : étudiez $x\\,f(x)$ quand $x$ est grand.",
  ],
  "menteur-plafond": [
    "Le plafond crée deux cas. Que vaut $Y$ dans chacun ?",
    "Ajoutez l’intégrale de $x\\,f(x)$ jusqu’à $10$ et $10\\,\\mathrm{P}(X>10)$. La dérivée de $\\ln(1+x^2)$ vous aidera pour l’intégrale.",
  ],
  "menteur-limite": [
    "Avec un plafond $A$ fixé, la loi des grands nombres s’applique. Que dit-elle ?",
    "La moyenne sans plafond reste au-dessus de la moyenne plafonnée. Que devient $\\mathrm{E}(\\min(X,A))$ quand on relève le plafond ?",
  ],
  "menteur-saut": [
    "« Au moins un » se calcule mieux par son contraire.",
    "Calculez la probabilité qu’un éclair tombe avant $100$ km, puis que les cent y tombent tous.",
  ],
  "menteur-decision": [
    "Quelle question la colonelle se pose-t-elle vraiment : une moyenne, ou un endroit où voir des éclairs ?",
    "Pour chaque recommandation, demandez-vous si la quantité proposée se stabilise quand on relève plus d’éclairs.",
  ],
  "appareil-loi": [
    "$M_n-d$ devient très petit, et $\\sqrt n$ devient très grand. Lequel l’emporte ?",
    "Calculez la variance de $\\sqrt n\\,(M_n-d)$. Dépend-elle de $n$ ? Quel théorème donne alors la loi limite ?",
  ],
  "appareil-nombre": [
    "L’écart type à utiliser est celui de la moyenne, pas celui d’une mesure.",
    "Écrivez que $2$ écarts types de $M_n$ ne dépassent pas $0{,}5$, isolez $\\sqrt n$, puis élevez au carré.",
  ],
  "appareil-choix": [
    "Avant de choisir, mesurez. Les erreurs que vous voyez ressemblent-elles aux $2$ m annoncés ?",
  ],
  "appareil-portee": [
    "« Garantir », c’est être vrai pour tous les appareils d’écart type $2$ m.",
    "Relisez l’énoncé du théorème : parle-t-il d’un nombre de mesures précis ? Comparez avec ce que dit Tchebychev.",
  ],
  "materiel-rare": [
    "Beaucoup de balises, une panne très rare : à quelle approximation cela fait-il penser ?",
    "La loi approchée doit garder la même espérance que $N$. Calculez $np$.",
  ],
  "materiel-aucune": [
    "« Aucune panne » : quelle valeur de $N$ ?",
    "Pour une loi de Poisson de paramètre $\\lambda$, $\\mathrm{P}(N=k)=e^{-\\lambda}\\,\\dfrac{\\lambda^k}{k!}$. Prenez le paramètre de l’étape 1.",
  ],
  "materiel-nombreux": [
    "Ici, une caisse abîmée n’est pas un événement rare.",
    "Comparez $np$ et $n(1-p)$ : sont-ils grands tous les deux ? La loi approchée garde l’espérance $np$ et la variance $np(1-p)$. Ne confondez pas variance et écart type.",
  ],
  "materiel-stock": [
    "$C$ est un nombre entier, la loi normale est continue. Où placer la frontière entre $50$ et $51$ ?",
    "Remplacez $C\\le 50$ par la même condition à mi-chemin, centrez et réduisez avec l’étape 3, puis lisez la table.",
  ],
  "materiel-decision": [
    "C’est l’étape 4 à l’envers : la probabilité est connue, le stock ne l’est pas.",
    "Pour un stock $k$, refaites la correction de continuité, puis choisissez dans la table la valeur qui correspond à $0{,}95$. Un nombre de caisses est entier : dans quel sens arrondir ?",
  ],
  "croissant-variance": [
    "$X_1$ ne vaut que $0$ ou $1$. Que vaut $X_1^2$ ?",
    "$\\mathrm{V}(X_1)=\\mathrm{E}(X_1^2)-\\mathrm{E}(X_1)^2$. Calculez les deux espérances.",
  ],
  "croissant-borne": [
    "Le rectangle donne une information sur $p$. Laquelle ?",
    "Le point est uniforme : $p$ est un rapport d’aires. Étudiez ensuite les variations de $p\\mapsto p(1-p)$ sur les valeurs possibles de $p$.",
  ],
  "croissant-tirages": [
    "On ne connaît pas la variance, mais on sait la majorer.",
    "Appliquez l’inégalité de Tchebychev à $M_n$, avec la majoration de l’étape 2 et $\\varepsilon=0{,}01$. La borne doit rester sous $0{,}05$.",
  ],
  "croissant-lecture": [
    "Qu’est-ce qui est aléatoire : l’aire de la zone, ou les points tirés ?",
    "Imaginez que cent équipes refassent chacune la simulation. Que garantit l’étape 3 sur l’ensemble de ces équipes ? Et sur la vôtre ?",
  ],
  "croissant-precision": [
    "Repérez où la précision $\\varepsilon$ intervient dans la borne de l’étape 3.",
    "Pour garder le même risque, $n\\,\\varepsilon^2$ ne doit pas changer. Que devient $\\varepsilon^2$ quand $\\varepsilon$ est dix fois plus petit ?",
  ],
  "debat-silence": [
    "Écrivez la probabilité d’attendre encore $t$ minutes, sachant que vingt minutes sont passées.",
  ],
  "debat-arret": [
    "Une moyenne change quand on dispose d’une information nouvelle. Laquelle a-t-on ici, et l’énoncé dit-il ce que devient l’attente dans ce cas ?",
  ],
  "debat-variance": [
    "Développez le carré de $(X-\\mathrm{E}(X))+(Y-\\mathrm{E}(Y))$. Quel terme relie $X$ et $Y$ ?",
  ],
  "debat-pluie": [
    "Quand il pleut, les deux étapes ralentissent-elles ensemble ? Regardez le signe de la covariance, puis jusqu’où elle peut aller.",
  ],
  "debat-borne": [
    "Que signifie exactement « au plus » ? Imaginez un bruit très favorable, puis un bruit très défavorable, de même écart type.",
  ],
  "debat-mediane": [
    "L’espérance est infinie. Toutes les autres quantités le sont-elles ? Cherchez-en une que quelques impacts très lointains ne dérangent pas.",
  ],
  "debat-cloche": [
    "Distinguez deux histogrammes : celui des attentes, et celui des moyennes de nombreuses attentes. Duquel parle le théorème ?",
  ],
  "debat-volume": [
    "Que compte chaque tirage : une position, ou seulement « dedans » ou « dehors » ? Où la dimension apparaît-elle dans la borne ?",
  ],
};

// Le pari de la mission 9 n’a pas de bonne réponse à calculer : une piste, pas de méthode.
export const PISTE = 1, METHODE = 2;
const VOIX = ["Le sergent", "L’adjudante"];
// Qui défend un avis dans une question n’y donne pas d’indice : le central répond à sa
// place. La règle vaut à tort ou à raison, sinon cette voix trahirait la réponse.
const voix = (e, niveau, parle) =>
  e.mission || parle === VOIX[niveau - 1] ? "Le central radio" : VOIX[niveau - 1];

export const recus = (p, e) => p.appels?.[e.id] ?? 0;
// Les textes déjà reçus, et qui peut encore répondre. Le reste ne sort pas du serveur.
// parle : le personnage qui intervient dans l’étape, s’il y en a un.
export function radio(p, e, { parle, bonusEnJeu = false } = {}) {
  const n = recus(p, e), textes = indices[e.id];
  return {
    recus: textes.slice(0, n).map((texte, k) => ({ qui: voix(e, k + 1, parle), texte })),
    ...(textes[n] && {
      suite: { niveau: n + 1, qui: voix(e, n + 1, parle), cout: n + 1 === METHODE && bonusEnJeu },
    }),
  };
}
export function appeler(p, e, niveau) {
  // Un double clic ne doit pas appeler l’adjudante après le sergent.
  if (niveau !== recus(p, e) + 1 || !indices[e.id][niveau - 1]) throw Error("Cet appel est déjà passé.");
  (p.appels ??= {})[e.id] = niveau;
}
// Dans un défi, un autre joueur peut offrir la méthode d’une étape. Elle ne coûte alors
// pas le bonus. Une étape sans méthode (pari, désaccord) ne se prête à aucune aide.
export const offrable = (p, e) => indices[e.id].length >= METHODE && recus(p, e) < METHODE;
export function offrir(p, e) {
  (p.appels ??= {})[e.id] = METHODE;
  (p.offertes ??= {})[e.id] = true;
}
