// Le son : voix enregistrées, effet radio et bruitages. Coupé à chaque ouverture du jeu ;
// rien ne se charge avant que le joueur l’active. Tout ce qui se dit est aussi écrit.
import { createPlayer } from "./kit/engine/audio/player.js";
import { createVoices } from "./kit/engine/audio/voices.js";
import { cle } from "./diction.js";

const lecteur = createPlayer(), voix = createVoices(lecteur, "voix/index.json");
export const actif = () => lecteur.enabled();
export const taire = () => voix.stop();
// Durée en secondes, une fois la voix lancée ; rien sans son ou sans enregistrement.
export const dire = (qui, texte, radio) => voix.say(cle(qui, texte), { radio });

// Le vent de la nuit : deux souffles lents qui se chevauchent.
const vent = (note, t) => note(260 + 90 * Math.sin(t / 3), 2.2, 0.02 + 0.008 * Math.sin(t / 5), 0, true);
export async function basculer() {
  taire();
  await lecteur.toggle(vent);
  return actif();
}
export function quitter() {
  taire();
  lecteur.stop();
}

const BRUITS = {
  juste: (n) => [660, 880].forEach((f, k) => n(f, 0.35, 0.06, 0.13 * k)),
  faux: (n) => [330, 247].forEach((f, k) => n(f, 0.4, 0.07, 0.16 * k)),
  // Bouton d’émission : un clic, un souffle, un bip.
  radio(n) {
    n(2600, 0.03, 0.12, 0, true);
    n(1500, 0.35, 0.05, 0.03, true);
    n(1250, 0.12, 0.04, 0.2);
  },
  // Moteur : des explosions sourdes, serrées, de plus en plus faibles ou fortes.
  arrive: (n) => moteur(n, 0.9, (p) => 0.4 + 0.6 * p),
  part: (n) => moteur(n, 1.8, (p) => 1 - 0.85 * p),
  barriere(n) {
    for (let k = 0; k < 6; k++) n(900, 0.05, 0.06, 0.07 * k, true);
    n(180, 0.25, 0.12, 0.45, true);
  },
  // Le télémètre : un bip aigu.
  mesure: (n) => n(1760, 0.12, 0.05),
  // Un camion de la file rapide : un souffle court.
  file: (n) => n(420, 0.12, 0.09, 0, true),
};
function moteur(n, duree, force) {
  for (let t = 0; t < duree; t += 0.055) {
    const f = force(t / duree);
    n(170, 0.09, 0.16 * f, t, true);
    n(92, 0.08, 0.07 * f, t);
  }
}
export function bruit(nom) {
  if (actif()) BRUITS[nom](lecteur.note);
}
