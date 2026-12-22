import * as T from "../../three.module.min.js";
import { mergeGeometries } from "../vendor/BufferGeometryUtils.js";

// Fusionne par matériau les maillages fixes d'un groupe : un appel de dessin
// par matériau au lieu d'un par boîte. Les cibles interactives et les
// maillages animés par squelette restent séparés. À appeler une fois le groupe
// construit et placé ; les nouveaux maillages sont exprimés dans son repère.
export function mergeStatic(root, assets) {
  root.updateMatrixWorld(true);
  const inverse = root.matrixWorld.clone().invert();
  const buckets = new Map();
  const meshes = [];
  root.traverse((o) => {
    if (!o.isMesh || o.isSkinnedMesh) return;
    for (let a = o; a && a !== root; a = a.parent)
      if (a.userData.interaction) return;
    meshes.push(o);
  });
  for (const mesh of meshes) {
    const geometry = mesh.geometry.index
      ? mesh.geometry.toNonIndexed()
      : mesh.geometry.clone();
    for (const name of Object.keys(geometry.attributes))
      if (!["position", "normal", "uv"].includes(name))
        geometry.deleteAttribute(name);
    if (!geometry.attributes.uv)
      geometry.setAttribute(
        "uv",
        new T.Float32BufferAttribute(geometry.attributes.position.count * 2, 2),
      );
    geometry.applyMatrix4(
      new T.Matrix4().multiplyMatrices(inverse, mesh.matrixWorld),
    );
    if (!buckets.has(mesh.material)) buckets.set(mesh.material, []);
    buckets.get(mesh.material).push(geometry);
    mesh.removeFromParent();
  }
  let n = 0;
  for (const [material, list] of buckets) {
    const merged = mergeGeometries(list);
    for (const geometry of list) geometry.dispose();
    assets.geos.set("fusion:" + root.uuid + ":" + n++, merged);
    root.add(new T.Mesh(merged, material));
  }
  return n;
}
