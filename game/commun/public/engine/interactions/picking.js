import * as T from "../../three.module.min.js";

export function bindPicking(
  host,
  canvas3d,
  scene,
  camera,
  cameraMotion,
  { describe, inspect },
) {
  const tip = document.createElement("span");
  tip.className = "inspect-tip";
  tip.hidden = true;
  tip.setAttribute("aria-hidden", "true");
  host.append(tip);
  const ray = new T.Raycaster(),
    point = new T.Vector2();
  const surfaces = [];
  scene.traverse((obj) => {
    if (obj.isMesh && !obj.material.transparent) surfaces.push(obj);
  });
  function pick(e, dx = 0, dy = 0) {
    const rect = canvas3d.getBoundingClientRect();
    point.set(
      (2 * (e.clientX - rect.left + dx)) / rect.width - 1,
      1 - (2 * (e.clientY - rect.top + dy)) / rect.height,
    );
    ray.setFromCamera(point, camera);
    // Le premier obstacle opaque masque les objets placés derrière lui.
    let obj = ray
      .intersectObjects(surfaces, false)
      .find((hit) => hit.object.visible)?.object;
    while (obj && !obj.userData.interaction) obj = obj.parent;
    return obj?.userData.interaction;
  }
  const leave = () => {
    tip.hidden = true;
    canvas3d.style.cursor = "";
    cameraMotion.reset();
  };
  const move = (e) => {
    if (e.pointerType === "touch") return;
    const id = pick(e);
    cameraMotion.point(id, e.offsetX / canvas3d.clientWidth);
    canvas3d.style.cursor = id ? "pointer" : "";
    tip.hidden = !id;
    if (!id) return;
    showTip(e, id);
  };
  function showTip(e, id) {
    tip.textContent = describe(id);
    tip.style.left =
      Math.max(
        6,
        Math.min(e.offsetX + 14, host.clientWidth - tip.offsetWidth - 6),
      ) + "px";
    tip.style.top = Math.max(6, e.offsetY - tip.offsetHeight - 8) + "px";
  }
  const click = (e) => {
    let id = pick(e);
    if (!id && e.pointerType === "touch") {
      for (const [dx, dy] of [
        [-8, 0],
        [8, 0],
        [0, -8],
        [0, 8],
      ]) {
        id = pick(e, dx, dy);
        if (id) break;
      }
    }
    inspect(id);
    if (id && !tip.hidden) showTip(e, id);
  };
  canvas3d.addEventListener("pointermove", move);
  canvas3d.addEventListener("pointerleave", leave);
  canvas3d.addEventListener("click", click);
  return () => {
    canvas3d.removeEventListener("pointermove", move);
    canvas3d.removeEventListener("pointerleave", leave);
    canvas3d.removeEventListener("click", click);
    tip.remove();
  };
}
