import { createPlayer } from "./engine/audio/player.js";
import { speak as say } from "./engine/audio/speech.js";
import { ambience, cue as playCue } from "./game/sounds.js";

const player = createPlayer();
export const { enabled, unlock, stop } = player;
export const toggle = (theme) =>
  player.toggle((note, tick) => ambience(theme, note, tick));
export const retheme = (theme) =>
  player.retheme((note, tick) => ambience(theme, note, tick));
export const cue = (type) => playCue(player.note, type);
export const speak = (text) => say(enabled() ? text : null);
