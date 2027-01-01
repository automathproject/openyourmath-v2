// Le personnage d’un joueur, sans effet sur le jeu. Il voyage en treize signes, un par
// réglage : le rang du choix en base 36, dans l’ordre de CHOIX (public/personnage.js).
// Un test compare les deux listes. Un jeu le branche avec setAvatar (voir contracts.js). Une liste ne peut que s’allonger : les parties
// enregistrées gardent leurs rangs.
import { random } from "./random.js";
import { must } from "./platform/sessions.js";

export const tailles = {
  indicatif: 12, visage: 6, coiffure: 9, couleur: 6, yeux: 6, teint: 6,
  barbe: 3, lunettes: 3, coiffe: 5, tenue: 2, grade: 14, camion: 6, embleme: 8,
};
const ASPIRANT = 9;
// Le premier choix de ces listes est « Aucune » : le tirage le favorise.
const rares = { barbe: 0.3, lunettes: 0.35, coiffe: 0.55 };

/** Un personnage déduit de l’identifiant du joueur : rien à enregistrer tant qu’il le garde. */
export function tirage(graine) {
  const de = random(graine + "/personnage");
  return Object.entries(tailles).map(([cle, n]) => {
    const present = de() < (rares[cle] ?? 1), k = Math.floor(de() * n);
    return (cle === "grade" ? ASPIRANT : present ? k : 0).toString(36);
  }).join("");
}
const connu = (code) =>
  typeof code === "string" && /^[0-9a-z]+$/.test(code) && code.length === Object.keys(tailles).length &&
  Object.values(tailles).every((n, k) => parseInt(code[k], 36) < n);
export const personnage = (p) => (connu(p.avatar) ? p.avatar : tirage(p.id));
export function choisir(p, code) {
  must(connu(code), "Personnage inconnu.");
  p.avatar = code;
}
