// Depuis la racine du jeu : node tools/portraits/planches.js
// Chaque diptyque montre le repos à gauche et la parole en plein clignement à droite.
import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const navigateur = await chromium.launch();
try {
  const page = await navigateur.newPage();
  for (const nom of ["sergent", "adjudante"]) {
    const png = readFileSync(`conception/portraits/${nom}.png`).toString("base64");
    const webp = await page.evaluate(async ({ nom, png }) => {
      const image = new Image();
      image.src = "data:image/png;base64," + png;
      await image.decode();
      const cote = image.height;
      if (cote !== 887 || image.width !== 2 * cote) throw Error("Dimensions inattendues");
      const toile = (width, height) => Object.assign(document.createElement("canvas"), { width, height }).getContext("2d");
      const source = toile(2 * cote, cote), feuille = toile(860, 642);
      source.drawImage(image, 0, 0);
      feuille.imageSmoothingQuality = "high";
      feuille.drawImage(image, 0, 0, cote, cote, 0, 0, 460, 460);
      const repos = source.getImageData(0, 0, cote, cote);
      const parle = source.getImageData(cote, 0, cote, cote);
      const femme = nom === "adjudante";
      const axe = femme ? 450 : 445, yeux = femme ? 325 : 299, levres = femme ? 481 : 464;
      const fondu = (d, debut, fin) => {
        const t = Math.max(0, Math.min(1, (fin - Math.abs(d)) / (fin - debut)));
        return t * t * (3 - 2 * t);
      };
      // Déformation locale en pleine résolution. Les bords de chaque pièce restent au repos.
      function piece(k, [x, y, w, h], ligne, position) {
        const c = toile(cote, cote), pixels = c.createImageData(cote, cote);
        for (let j = Math.floor(y * cote / 460) - 3; j < (y + h) * cote / 460 + 3; j++) {
          for (let i = Math.floor(x * cote / 460) - 3; i < (x + w) * cote / 460 + 3; i++) {
            const [u, v, poids] = position(i - axe, j);
            const a = i + u, b = j + v, dx = a % 1, dy = b % 1;
            const p = 4 * (Math.floor(b) * cote + Math.floor(a)), q = 4 * (j * cote + i);
            const src = ligne === 460 || k === 2 ? parle.data : repos.data;
            for (let l = 0; l < 3; l++) {
              const lire = (n) => src[n + l] * (1 - dx) + src[n + l + 4] * dx;
              const valeur = lire(p) * (1 - dy) + lire(p + 4 * cote) * dy;
              pixels.data[q + l] = repos.data[q + l] * (1 - poids) + valeur * poids;
            }
            pixels.data[q + 3] = 255;
          }
        }
        c.putImageData(pixels, 0, 0);
        const ratio = cote / 460;
        feuille.drawImage(c.canvas, x * ratio, y * ratio, w * ratio, h * ratio, k * w, ligne, w, h);
      }
      // Largeur des lèvres, hauteur de la cavité, descente de la mâchoire.
      [[1, 0, 0], [1.06, .23, .22], [1, 1, 1], [.72, .72, .6], [1.18, .34, .35]].forEach(([largeur, ouverture, bas], k) => {
        piece(k, [146, 212, 172, 116], 460, (x, y) => {
          const d = y - levres, centre = fondu(x, 60, 92);
          const poids = fondu(x, 92, 143) * fondu(y - 520, 80, 107);
          const u = x * (1 / largeur - 1) * fondu(x, 43, 92) * fondu(d, 22, 48);
          const delta = (1 - bas) * (femme ? 17 : 15);
          const v = k ? Math.max(-18, Math.min(21, (d + delta / 2) / ouverture)) * (1 - ouverture) + delta / 2 : 0;
          return [u, k ? v * centre * fondu(d, 40, 62) + delta * (1 - fondu(d, 40, 62)) * (d > 0) : 0, k ? poids : 0];
        });
      });
      for (let k = 0; k < 4; k++) {
        piece(k, [148, 114, 168, 66], 576, (x, y) => {
          const d = y - yeux, r = Math.abs(x) - 73;
          if (k === 3) return [0, 7, fondu(r, 39, 67) * fondu(d + 32, 9, 20)];
          const poids = fondu(r, 36, 51) * fondu(d, 14, femme ? 22 : 29);
          if (k === 1) return [0, d < 1 ? -13 * Math.max(0, (d + 24) / 25) : -13 * Math.max(0, (13 - d) / 12), fondu(r, 25, 42)];
          return [0, 0, k === 2 ? poids : 0];
        });
      }
      return feuille.canvas.toDataURL("image/webp", .9).split(",")[1];
    }, { nom, png });
    writeFileSync(`public/portraits/${nom}.webp`, Buffer.from(webp, "base64"));
  }
} finally {
  await navigateur.close();
}
