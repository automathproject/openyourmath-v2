import * as T from "../../three.module.min.js";

export function createCamera(
  host,
  renderer,
  { position, lookAt, panWidth, fov },
  reduce,
) {
  const camera = new T.PerspectiveCamera(36, 2, 0.1, 140);
  let goal = 0,
    pan = 0;
  const resize = () => {
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = fov ?? 36 * Math.max(1, 1.75 / camera.aspect);
    camera.updateProjectionMatrix();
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
      pan += (goal - pan) * 0.05;
      camera.position.set(
        position[0] + pan * panWidth,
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
