import * as T from "../../three.module.min.js";

// Angle vertical qui donne l'angle horizontal voulu ([degrés, min, max]), borné
// pour ne pas écraser la vue d'une scène très large ni l'étirer en portrait.
export function verticalFov([angle, min, max], aspect) {
  const half = (angle * Math.PI) / 360;
  const v = (360 / Math.PI) * Math.atan(Math.tan(half) / aspect);
  return Math.min(max, Math.max(min, v));
}
// pose.hfov peut changer d'une image à l'autre (glissement de caméra) : l'angle
// suit sans redimensionner le rendu.
export function createCamera(host, renderer, pose, reduce, redraw) {
  const { position, lookAt, fov, far = 140 } = pose;
  const camera = new T.PerspectiveCamera(36, 2, 0.1, far);
  let goal = 0,
    pan = 0,
    angle = pose.hfov;
  const lens = () => {
    angle = pose.hfov;
    camera.fov = angle
      ? verticalFov(angle, camera.aspect)
      : (fov ?? 36 * Math.max(1, 1.75 / camera.aspect));
    camera.updateProjectionMatrix();
  };
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    lens();
    // Changer la taille efface l’image : la redessiner aussitôt évite un clignotement.
    redraw?.(camera);
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  return {
    camera,
    reset() {
      goal = 0;
    },
    point(id, x) {
      if (!reduce) goal = id ? pan : (x - 0.5) * 2;
    },
    update() {
      if (pose.hfov !== angle) lens();
      pan += (goal - pan) * 0.05;
      camera.position.set(
        position[0] + pan * (pose.panWidth ?? 0),
        position[1],
        position[2],
      );
      camera.lookAt(...lookAt);
    },
    dispose() {
      observer.disconnect();
    },
  };
}
