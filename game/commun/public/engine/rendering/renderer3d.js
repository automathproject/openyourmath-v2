import * as T from "../../three.module.min.js";

import { resources } from "./resources.js";
import { createCamera } from "./camera.js";
import { bindPicking } from "../interactions/picking.js";
import { animate } from "../graphics/animations.js";

export function render3d(host, pose, build, interactions) {
  const scene = new T.Scene();
  const renderer = new T.WebGLRenderer({
    antialias: true,
    powerPreference: "low-power",
  });
  const assets = resources();
  const clock = [];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cleanup = [];
  const dispose = () => {
    while (cleanup.length) cleanup.pop()();
  };
  cleanup.push(() => {
    assets.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    renderer.domElement.remove();
  });
  try {
    renderer.setPixelRatio(Math.min(1.5, devicePixelRatio));
    host.replaceChildren(renderer.domElement);
    const release = build({
      scene,
      clock,
      reduce,
      assets,
      // Finesse de l'image, à changer depuis clock : l'image est redessinée ensuite.
      sharpness: (ratio) =>
        renderer.setPixelRatio(Math.min(1.5, devicePixelRatio, ratio)),
      // Ombres d'un décor fixe : calculées une seule fois, à la première image.
      stillShadows() {
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = T.PCFShadowMap;
        renderer.shadowMap.autoUpdate = false;
        renderer.shadowMap.needsUpdate = true;
      },
    });
    if (release) cleanup.push(release);
    // Lance d'avance la compilation de toutes les matières : le pilote les traite
    // en parallèle, au lieu d'une par une pendant la première image.
    renderer.compile(scene, new T.PerspectiveCamera());
    const motion = createCamera(host, renderer, pose, reduce, (camera) =>
      renderer.render(scene, camera),
    );
    cleanup.push(motion.dispose);
    // Copie de l'image courante, pour un fondu vers l'écran suivant : rendue
    // et copiée dans la même tâche, avant que le navigateur n'efface le tampon.
    host.capture = () => {
      const { domElement: from } = renderer;
      if (!from.width || !from.height) return null;
      motion.update();
      renderer.render(scene, motion.camera);
      const copy = document.createElement("canvas");
      copy.width = from.width;
      copy.height = from.height;
      copy.getContext("2d").drawImage(from, 0, 0);
      return copy;
    };
    cleanup.push(() => delete host.capture);
    if (interactions)
      cleanup.push(
        bindPicking(
          host,
          renderer.domElement,
          scene,
          motion.camera,
          motion,
          interactions,
        ),
      );
    cleanup.push(
      animate((t) => {
        for (const fn of clock) fn(t);
        motion.update();
        renderer.render(scene, motion.camera);
        interactions?.project?.(motion.camera);
        host.dataset.triangles = String(renderer.info.render.triangles);
      }, reduce, pose.interval, pose.covered),
    );
    return dispose;
  } catch (error) {
    dispose();
    throw error;
  }
}
