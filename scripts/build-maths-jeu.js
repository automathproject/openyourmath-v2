// scripts/build-maths-jeu.js
// Réunit le moteur de vérification et l'analyseur LaTeX en un module sans
// dépendance, pour un jeu de game/ (serveur Node ou navigateur) :
//
//   pnpm build:maths:jeu game/<jeu>/engine/vendor
//
// écrit maths.min.js et la licence de Compute Engine dans ce dossier. Avec
// --saisie, ajoute de quoi monter le champ dans le navigateur : champ.js et
// mathlive.min.js. Rien n'est écrit dans game/ sans cette commande.

import { copyFile, mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { build } from "vite";

const RACINE = path.resolve(import.meta.dirname, "..");
const paquet = (nom) => {
  const { resolve } = createRequire(path.join(RACINE, "package.json"));
  // Ces paquets n'exportent pas leur package.json : partir du dossier installé.
  return resolve.paths(nom).map((d) => path.join(d, nom))[0];
};

export async function construire(dossier, { saisie = false } = {}) {
  await mkdir(dossier, { recursive: true });
  const resultat = await build({
    root: RACINE,
    configFile: false,
    logLevel: "error",
    build: {
      write: false,
      target: "es2022",
      lib: {
        entry: path.join(RACINE, "src/lib/maths/jeu.js"),
        formats: ["es"],
        fileName: "maths",
      },
      // Vite laisse les espaces d'un module ES : le demander à Rolldown.
      rolldownOptions: { output: { minify: true } },
    },
  });
  const [{ output }] = [resultat].flat();
  const dehors = [...output[0].imports, ...output[0].dynamicImports];
  if (output.length !== 1 || dehors.length)
    throw new Error(
      `Module non autonome : ${output.length} fichiers, imports ${dehors.join(", ") || "aucun"}.`,
    );
  await writeFile(path.join(dossier, "maths.min.js"), output[0].code);
  await copyFile(
    path.join(paquet("@cortex-js/compute-engine"), "LICENSE"),
    path.join(dossier, "compute-engine-license.txt"),
  );
  if (saisie) {
    await copyFile(
      path.join(RACINE, "src/lib/maths/champ.js"),
      path.join(dossier, "champ.js"),
    );
    await copyFile(
      path.join(paquet("mathlive"), "mathlive.min.mjs"),
      path.join(dossier, "mathlive.min.js"),
    );
    await copyFile(
      path.join(paquet("mathlive"), "LICENSE.txt"),
      path.join(dossier, "mathlive-license.txt"),
    );
  }
  return output[0].code.length;
}

if (process.argv[1] === import.meta.filename) {
  const dossier = process.argv.slice(2).find((a) => !a.startsWith("--"));
  if (!dossier) {
    console.error("Usage : pnpm build:maths:jeu <dossier> [--saisie]");
    process.exit(1);
  }
  const taille = await construire(path.resolve(dossier), {
    saisie: process.argv.includes("--saisie"),
  });
  console.log(
    `✅ ${path.join(dossier, "maths.min.js")} (${Math.round(taille / 1024)} Ko)`,
  );
}
