// Passage d'une scène à l'autre (patrouille, lieu d'un dossier, bureau) :
// la dernière image de la scène quittée reste par-dessus la nouvelle jusqu'à
// sa première image, puis s'efface en fondu. « from » dit d'où l'on vient
// (numéro du lieu, 0 pour le bureau), pour que la patrouille fasse glisser la
// caméra du cadrage du lieu jusqu'aux yeux du joueur.
let pending = null;

// Garde l'image de la scène affichée dans host (renderer3d.js), si elle existe.
export function hold(host, from = null) {
  const image = host?.capture?.() ?? null;
  pending = image || from !== null ? { image, from } : null;
}

// Lieu d'où l'on revient, une seule fois.
export function origin() {
  const from = pending?.from ?? null;
  if (pending) pending.from = null;
  return from;
}

// Pose l'image gardée sur host, la nouvelle scène, et l'efface dès que la
// scène a rendu sa première image (data-triangles), ou tout de suite (now).
export function cover(host, now = false) {
  const image = pending?.image;
  pending = null;
  const parent = host?.parentElement;
  if (!image || !parent) return;
  image.className = "scene-cover";
  image.setAttribute("aria-hidden", "true");
  Object.assign(image.style, {
    left: host.offsetLeft + "px",
    top: host.offsetTop + "px",
    width: host.offsetWidth + "px",
    height: host.offsetHeight + "px",
  });
  // Juste après la scène : les commandes posées dessus restent au-dessus.
  host.after(image);
  const start = performance.now();
  const fade = () => {
    image.classList.add("gone");
    setTimeout(() => image.remove(), 450);
  };
  (function wait() {
    if (!image.isConnected) return;
    if (now || host.dataset.triangles || !host.isConnected || performance.now() - start > 4000)
      return fade();
    requestAnimationFrame(wait);
  })();
}

// Glissement de caméra entre deux poses {position, lookAt, hfov} : progress
// reçoit la pose intermédiaire à chaque image. Résout à la fin.
export function glide(from, to, duration, progress) {
  return new Promise((resolve) => {
    const start = performance.now();
    const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    (function step(now) {
      const u = Math.min(1, (now - start) / duration);
      const t = u * u * (3 - 2 * u);
      progress({
        position: mix(from.position, to.position, t),
        lookAt: mix(from.lookAt, to.lookAt, t),
        hfov: mix(from.hfov, to.hfov, t),
      });
      if (u < 1) requestAnimationFrame(step);
      else resolve();
    })(start);
  });
}
