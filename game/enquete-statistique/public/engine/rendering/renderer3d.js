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
    const release = build({ scene, clock, reduce, assets });
    if (release) cleanup.push(release);
    const motion = createCamera(host, renderer, pose, reduce);
    cleanup.push(motion.dispose);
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
      }, reduce, pose.interval),
    );
    return dispose;
  } catch (error) {
    dispose();
    throw error;
  }
}
