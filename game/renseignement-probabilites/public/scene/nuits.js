// Les mille nuits, vues de toute la vallée. Les trois premières se suivent une à une ;
// les autres défilent, et une colonne monte à chaque lieu où un incident a eu lieu.
// Rien n’est tiré ici : la scène rejoue la liste envoyée par le serveur.
import * as T from "../kit/three.module.min.js";

const UNE = [11.5, 3.2, 3.2], ATTENTE = 1, PAUSE = 1.1, SUITE = 8.5;
export const DUREE = ATTENTE + UNE.reduce((s, d) => s + d, 0) + SUITE;

// À la date t : nuits finies, et avancée u du convoi dans la nuit en cours, de 0 à 1.
export function calendrier(t, total) {
  if (t >= DUREE) return { vues: total, fini: true };
  let s = Math.max(0, t - ATTENTE);
  for (let k = 0; k < Math.min(UNE.length, total); k++) {
    const route = UNE[k] - PAUSE;
    if (s < route) return { vues: k, nuit: k, u: s / route };
    if (s < UNE[k]) return { vues: k + 1, nuit: k, u: 1 };
    s -= UNE[k];
  }
  const debut = Math.min(UNE.length, total);
  return { vues: debut + Math.floor((total - debut) * Math.min(1, s / SUITE) ** 2), defile: s };
}
// Incidents par lieu et nuits calmes parmi les premières nuits.
export function compter(journal, vues, lieux) {
  const parLieu = Array(lieux).fill(0);
  let sans = 0;
  for (let n = 0; n < vues; n++) {
    if (!journal[n]) sans++;
    for (let i = 0; i < lieux; i++) parLieu[i] += (journal[n] >> i) & 1;
  }
  return { sans, parLieu };
}

const HAUT = 4.2, ROUGE = 0xff7a5c;
export function marques(g, lieux, taille) {
  const groupe = g.group(0, 0, 0);
  groupe.visible = false;
  // k : rang du lieu sur la route.
  const poser = (k) => {
    const [x, z] = lieux[k], toile = document.createElement("canvas");
    toile.width = 256;
    toile.height = 96;
    const texture = new T.CanvasTexture(toile);
    texture.colorSpace = T.SRGBColorSpace;
    const matiere = new T.SpriteMaterial({ map: texture, depthTest: false, fog: false });
    g.liberer(texture);
    g.liberer(matiere);
    const sprite = new T.Sprite(matiere);
    sprite.scale.set(4 * taille, 1.5 * taille, 1);
    sprite.renderOrder = 5;
    groupe.add(sprite);
    const colonne = g.mesh(g.geo(T.BoxGeometry, 0.62, 1, 0.62), g.glow(ROUGE, 0.92), x, 0, z - 0.9, groupe);
    let ecrit;
    return {
      ecrire(texte, fond, encre) {
        if (ecrit === texte + fond) return;
        ecrit = texte + fond;
        const c = toile.getContext("2d");
        c.clearRect(0, 0, 256, 96);
        c.font = "700 58px Barlow, sans-serif";
        c.textAlign = "center";
        c.textBaseline = "middle";
        const l = Math.max(84, c.measureText(texte).width + 44);
        c.beginPath();
        c.roundRect(128 - l / 2, 6, l, 84, 42);
        c.fillStyle = fond;
        c.fill();
        c.lineWidth = 5;
        c.strokeStyle = encre;
        c.stroke();
        c.fillStyle = encre;
        c.fillText(texte, 128, 52);
        texture.needsUpdate = true;
      },
      // De près, une étiquette plus petite, et seulement autour du convoi.
      cadrer(pres, visible) {
        const s = pres ? 0.5 : 1;
        sprite.visible = visible;
        sprite.scale.set(4 * taille * s, 1.5 * taille * s, 1);
      },
      // Sans hauteur, l’étiquette flotte au-dessus du lieu.
      monter(h) {
        colonne.visible = h > 0;
        colonne.scale.y = Math.max(0.001, h);
        colonne.position.y = 0.08 + h / 2;
        sprite.position.set(x, h === undefined ? 3.5 : h + 0.95 * taille, z - (h === undefined ? 1.7 : 0.9));
      },
    };
  };
  const faites = {};
  let data, liste;
  return {
    groupe,
    preparer(d) {
      data = d;
      liste = d.lignes.map((l) => (faites[l.numero] ??= poser(l.numero - 1)));
      groupe.visible = true;
    },
    // Une nuit suivie de près ; passe : dernier point de la route atteint par le convoi.
    suivre(nuit, passe, pres) {
      data.lignes.forEach((l, i) => {
        const vu = passe >= l.numero / (lieux.length + 1), rate = (data.journal[nuit] >> i) & 1;
        liste[i].monter();
        liste[i].cadrer(pres, !pres || Math.abs(passe * (lieux.length + 1) - l.numero) < 1.7);
        if (!vu) liste[i].ecrire(l.numero + "", "#0b1a33", "#f7f6ef");
        else if (rate) liste[i].ecrire(l.numero + " !", "#ff7a5c", "#1c0a08");
        else liste[i].ecrire(l.numero + " ✓", "#7fd6a4", "#0b1a33");
      });
    },
    // Les nuits accumulées : hauteurs dans le même rapport d’un lieu à l’autre.
    empiler(vues) {
      const { parLieu } = compter(data.journal, vues, data.lignes.length);
      const echelle = HAUT / Math.max(0.2 * data.total, ...data.lignes.map((l) => l.nuits));
      parLieu.forEach((n, i) => {
        liste[i].monter(n * echelle);
        liste[i].cadrer(false, true);
        liste[i].ecrire(n + "", "#0b1a33", "#ffb3a0");
      });
    },
  };
}
