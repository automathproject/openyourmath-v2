// « Sur le terrain » : ce que montre le lieu une fois la mission finie. Ces textes
// n’utilisent que le bilan envoyé par le serveur ; la scène est dans scene/reactions.js.
import { fr } from "./kit/forms.js";

const part = (k, n, d = 0) => fr((100 * k) / n, d) + " %";
const milliers = (n) => n.toLocaleString("fr-FR");
export const terrain = {
  balises: (b) =>
    `${b.nuits.length} nuits simulées. Chaque nuit compte à l’instant de la première alerte : en jaune si elle vient de A, en bleu si elle vient de B. La part de jaune reste proche de 60 % dans les premières colonnes, puis varie quand il reste peu de nuits. L’heure de l’alerte ne dit pas quelle balise l’a donnée.`,
  barrage: (b) =>
    `${b.attentes.length} passages simulés. La colonne jaune, à part, compte les attentes nulles : une seule valeur porte toute cette probabilité, ce qu’une densité ne peut pas faire. Le mur est votre marge : ${part(b.attentes.filter((t) => t > b.marge).length, b.attentes.length, 1)} des convois, en rouge, attendent plus longtemps.`,
  faisceau: () =>
    "Dix-huit éclairs, un tous les 5°. Les angles sont réguliers, les impacts non : les neuf premiers, en jaune, tombent tous à moins de 1 km de $O$. Les neuf autres, en bleu, s’étalent de plus en plus loin, et les derniers sortent de l’image.",
  cible: (b) =>
    `${b.demi.length} cibles dans le demi-disque. Au bord, les colonnes bleues comptent chaque coordonnée seule : ce sont les marginales. En jaune, on ne garde que les cibles où $X$ est proche de 0,8 : les grandes valeurs de $Y$ disparaissent. Connaître $X$ change la loi de $Y$, alors que leur covariance est nulle.`,
  depart: () =>
    "Chaque carré a pour côté un écart type et pour aire une variance. Les 9 cubes de la première étape et les 16 de la seconde remplissent exactement un carré de côté 5. Pour des étapes indépendantes, ce sont les variances qui s’ajoutent, pas les écarts types : 5 minutes, et non 7.",
  simulateur: (b) => {
    const proches = (l) => part(l.filter(([x, y]) => Math.hypot(x, y) <= 0.5).length, l.length);
    return `Les mêmes tirages, deux formules pour le rayon. En jaune, les cibles à moins de 500 m du centre : ${proches(b.juste)} avec $\\sqrt U$, ${proches(b.sergent)} avec $U$. Cette petite zone n’occupe qu’un quart de l’aire : elle doit donc recevoir un quart des points.`;
  },
  pont: () =>
    "Un étage par balayage, du plus large au plus fin. La case allumée est l’écho ; elle reste jaune quand elle a touché le pont. À l’étage $n$, le pont a une chance sur $n$ d’être touché : c’est de plus en plus rare. Pourtant, chaque étage a sa case jaune : l’écho revient toujours.",
  menteur: (b) =>
    `De gauche à droite, de 1 à ${milliers(b.n)} mesures. Derrière, en bleu, la moyenne des impacts : un éclair très lointain suffit à la relancer, elle finit à ${fr(b.moyennes.at(-1)[1], 1)} km. Devant, en clair, un capteur ordinaire se stabilise à 1 km. Le voyant passe au vert : l’appareil n’a pas menti.`,
  appareil: (b) =>
    `${milliers(b.series)} moyennes de 64 mesures par appareil. Les murs marquent 0,5 m d’erreur, au-delà c’est rouge. Derrière, le bruit normal : ${part(b.regulier.risque, 1, 1)} hors des murs. Devant, les pics rares : ${part(b.rares.risque, 1, 1)}, en paquets séparés selon le nombre de pics. Même écart type, mais 64 mesures ne suffisent pas à rendre cette moyenne normale.`,
  materiel: (b) =>
    `La probabilité de chaque nombre de caisses abîmées. Le mur est votre stock, ${b.stock} caisses : en vert, il suffit ; en rouge, il manque des caisses. Le stock dépasse la moyenne, 45, car il doit couvrir au moins 95 % des cas.`,
  croissant: (b) =>
    `Les ${milliers(b.points.length)} premiers points, en jaune dans la zone, et le rectangle de la carte. Au fond, la proportion au fil des ${milliers(b.n)} tirages : elle hésite, puis se cale entre les deux barres, à 0,01 de la vraie valeur (écarts grossis). Compter des points a suffi pour mesurer une aire sans formule.`,
};
