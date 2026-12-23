// Qui parle avec quelle voix, et tout ce qui se dit dans le jeu. Après un changement,
// relancer generer.js.
import { createHash } from "node:crypto";
import missions from "../../engine/missions/index.js";
import debats from "../../engine/debats.js";
import { indices, radio } from "../../engine/indices.js";
import { epilogue } from "../../engine/game.js";
import { ACCUEIL } from "../../public/parole.js";
import { prononcer } from "./lecture.js";

export const DEBIT = "32k";
// alea : variation du rythme. À zéro pour le central, dont la voix traînait par moments.
export const VOIX = {
  "La colonelle": { modele: "fr_FR-siwis-medium", lenteur: 1.05 },
  "Le sergent": { modele: "fr_FR-upmc-medium", locuteur: "pierre", lenteur: 1 },
  "L’adjudante": { modele: "fr_FR-upmc-medium", locuteur: "jessica", lenteur: 1.05 },
  "Le central radio": { modele: "fr_FR-mls-medium", locuteur: "2284", lenteur: 1, alea: 0 },
};
export function repliques() {
  const toutes = [ACCUEIL, epilogue, ...missions.flatMap((m) => [
    ...Object.values(m.repliques),
    ...m.bilans.map(({ texte }) => ({ qui: "La colonelle", texte })),
    ...[...m.etapes, ...debats.filter((d) => d.mission === m.id)].flatMap((e) =>
      radio({ appels: { [e.id]: indices[e.id].length } }, e, { parle: m.repliques[e.id]?.qui }).recus),
  ])];
  return toutes.map((r) => ({ ...r, lu: prononcer(r.texte) })).filter((r) => r.lu);
}
// Le texte lu, la voix et le débit décident du fichier.
export const empreinte = (lu, qui) =>
  createHash("sha256").update(JSON.stringify([lu, VOIX[qui], DEBIT])).digest("hex").slice(0, 8);
