// Les mesures d’essai de la mission 9 : le télémètre vise la mire, le faisceau s’épaissit,
// et la valeur s’écrit au-dessus de la cible.
import * as T from "../kit/three.module.min.js";

const metres = (x) => x.toLocaleString("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + " m";

// faisceau : le rayon de repos du repère ; x, y : le dessus de la mire, dans son axe.
export function creerMesures(g, { axe, faisceau, x, y, reduce }) {
  const toile = document.createElement("canvas");
  toile.width = 384;
  toile.height = 144;
  const texture = new T.CanvasTexture(toile);
  texture.colorSpace = T.SRGBColorSpace;
  const face = new T.SpriteMaterial({ map: texture, depthTest: false, fog: false });
  g.liberer(texture);
  g.liberer(face);
  const etiquette = new T.Sprite(face);
  etiquette.scale.set(1.9, 0.71, 1);
  etiquette.position.set(x, y, 0);
  etiquette.renderOrder = 6;
  etiquette.visible = false;
  axe.add(etiquette);
  function ecrire({ valeurs: v, distance }) {
    const c = toile.getContext("2d");
    c.fillStyle = "#0b1a33";
    c.fillRect(0, 0, 384, 144);
    c.strokeStyle = v.length ? "#ffca61" : "#5b6b82";
    c.lineWidth = 8;
    c.strokeRect(4, 4, 376, 136);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = "#f7f6ef";
    c.font = "700 42px Barlow, sans-serif";
    c.fillText(v.length ? `Cible à ${distance} m` : "Cible", 192, 42, 360);
    c.fillStyle = "#ffca61";
    c.font = "700 58px Barlow, sans-serif";
    c.fillText(v.length ? metres(v.at(-1)) : `à ${distance} m`, 192, 100, 360);
    texture.needsUpdate = true;
  }
  let etat, tir;
  const viser = (oui) => faisceau.scale.set(1, oui ? 2.6 : 1, oui ? 2.6 : 1);
  return {
    // e : l’état publié par le serveur, rien quand le volet est fermé.
    montrer(e, t) {
      const neuve = etat && e && e.valeurs.length > etat.valeurs.length;
      etat = e;
      etiquette.visible = !!e;
      tir = neuve && !reduce ? t : undefined;
      viser(tir !== undefined);
      if (e && tir === undefined) ecrire(e);
    },
    avancer(t) {
      if (tir === undefined || t < tir + 0.45) return;
      tir = undefined;
      viser(false);
      ecrire(etat);
    },
  };
}
