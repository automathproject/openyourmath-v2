import { createPlayer } from "./kit/engine/audio/player.js";
import { createVoices } from "./kit/engine/audio/voices.js";
import { ambience, cue as playCue } from "./game/sounds.js";

const player = createPlayer();
export const { enabled, unlock, stop } = player;
export const toggle = (theme) =>
  player.toggle((note, tick) => ambience(theme, note, tick));
export const retheme = (theme) =>
  player.retheme((note, tick) => ambience(theme, note, tick));
export const cue = (type) => playCue(player.note, type);
// Répliques préenregistrées (public/voices, générées par tools/voices) :
// le radio passe par le filtre de poste radio, le bureau ajoute un écho.
const voices = createVoices(player, "voices/index.json");
export const speak = (key, theme) =>
  voices.say(enabled() ? key : null, {
    radio: key?.endsWith("/radio"),
    echo: theme === "office" ? 0.22 : 0,
  });
