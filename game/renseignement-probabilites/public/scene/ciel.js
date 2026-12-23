// Le fond de la vallée : dégradé du ciel, lune et chaîne de montagnes enneigées.
import * as T from "../kit/three.module.min.js";

const NUIT = { haut: 0x061236, milieu: 0x123a86, bas: 0x2a65a8 };
const AUBE = { haut: 0x5b7fb4, milieu: 0xe0a184, bas: 0xf6c48e };

export function ciel(scene, garder) {
  const voute = new T.SphereGeometry(150, 24, 24), n = voute.attributes.position.count;
  voute.setAttribute("color", new T.Float32BufferAttribute(new Float32Array(3 * n), 3));
  const peinture = new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false });
  const dome = new T.Mesh(voute, peinture);
  dome.renderOrder = -2;
  scene.add(dome);

  // Lune : disque pâle et halo.
  const toile = document.createElement("canvas");
  toile.width = toile.height = 256;
  const c = toile.getContext("2d"), g = c.createRadialGradient(128, 128, 40, 128, 128, 126);
  g.addColorStop(0, "rgba(190,214,255,.55)");
  g.addColorStop(1, "rgba(120,165,240,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, 256, 256);
  c.fillStyle = "#f6ecd0";
  c.beginPath();
  c.arc(128, 128, 48, 0, 7);
  c.fill();
  c.fillStyle = "rgba(196,186,166,.55)";
  for (const [x, y, r] of [[112, 112, 13], [140, 134, 17], [118, 148, 9], [148, 106, 8], [100, 132, 6]]) {
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
  }
  const image = new T.CanvasTexture(toile);
  image.colorSpace = T.SRGBColorSpace;
  const matiereLune = new T.SpriteMaterial({ map: image, fog: false, depthWrite: false, transparent: true });
  const lune = new T.Sprite(matiereLune);
  lune.position.set(13, 33, -118);
  lune.scale.setScalar(24);
  lune.renderOrder = -1;
  scene.add(lune);

  // Deux plans de montagnes : larges facettes, versant éclairé côté lune, neige en haut.
  let graine = 23;
  const alea = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);
  const pos = [], teintes = [], t = new T.Color();
  const tri = (a, b, d, couleur) => {
    pos.push(...a, ...b, ...d);
    t.set(couleur);
    for (let k = 0; k < 3; k++) teintes.push(t.r, t.g, t.b);
  };
  const entre = (p, q, u, dz = 0) => p.map((v, i) => v + (q[i] - v) * u + (i === 2 ? dz : 0));
  for (const [z, base, haut, pas, neige, clair, moyen, sombre] of [
    [-104, 9, 21, 19, true, 0x3f6cb4, 0x2c5297, 0x1c3a78],
    [-90, 5, 10, 13, false, 0x24508f, 0x1c4280, 0x163568],
  ]) {
    for (let x = -140; x <= 140; x += pas) {
      const h = base + haut * (0.5 + 0.5 * alea()), l = pas * (0.95 + 0.35 * alea()), dx = pas * 0.3 * (alea() - 0.5);
      const cime = [x + dx, h, z - 3 * alea()], g = [x - l, -10, z + 1], d = [x + l, -10, z + 1];
      const arete = [x + dx + l * 0.18, h * 0.42, z + 4], bas = [x - l * 0.1, -10, z + 7];
      const epaule = [x - l * 0.42, h * 0.52, z + 1.5];
      tri(cime, epaule, arete, sombre);
      tri(epaule, g, bas, moyen);
      tri(epaule, bas, arete, sombre);
      tri(cime, arete, d, clair);
      tri(arete, bas, d, moyen);
      if (!neige) continue;
      const e = 0.12, n1 = entre(cime, epaule, 0.55, e), n2 = entre(cime, arete, 0.62, e), n3 = entre(cime, d, 0.34, e);
      const c1 = entre(entre(cime, epaule, 0.3), entre(cime, arete, 0.3), 0.5, e), c2 = entre(entre(cime, arete, 0.3), entre(cime, d, 0.17), 0.5, e);
      const s = entre(cime, cime, 0, e);
      tri(s, n1, c1, 0x86a9e2);
      tri(s, c1, n2, 0x86a9e2);
      tri(s, n2, c2, 0xe2ecff);
      tri(s, c2, n3, 0xe2ecff);
    }
  }
  const crete = new T.BufferGeometry();
  crete.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  crete.setAttribute("color", new T.Float32BufferAttribute(teintes, 3));
  const roche = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, fog: false });
  scene.add(new T.Mesh(crete, roche));
  for (const r of [voute, peinture, image, matiereLune, crete, roche]) garder(r);

  const a = new T.Color(), b = new T.Color(), v = voute.attributes;
  const melange = (cle, j, sortie) => sortie.set(NUIT[cle]).lerp(b.set(AUBE[cle]), j);
  const bas = new T.Color(), milieu = new T.Color(), haut = new T.Color();
  // j : 0 la nuit, 1 à l’aube.
  function eclairer(j) {
    melange("bas", j, bas);
    melange("milieu", j, milieu);
    melange("haut", j, haut);
    for (let k = 0; k < n; k++) {
      const u = v.position.getY(k) / 150;
      if (u < 0.22) a.copy(bas).lerp(milieu, Math.max(0, u / 0.22));
      else a.copy(milieu).lerp(haut, Math.min(1, (u - 0.22) / 0.4));
      v.color.setXYZ(k, a.r, a.g, a.b);
    }
    v.color.needsUpdate = true;
    matiereLune.opacity = 1 - 0.85 * j;
    roche.color.setRGB(1 + 0.5 * j, 1 + 0.15 * j, 1);
  }
  eclairer(0);
  return { eclairer };
}
