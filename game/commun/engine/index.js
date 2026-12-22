// Point d’entrée du moteur commun, sans dépendance à Node : il fonctionne aussi
// dans le navigateur. Un jeu n’importe rien d’un autre jeu.
/** @typedef {import("./contracts.js").Player} Player */
export { activity } from "./activities/activity.js";
export { integer, number, probability } from "./answers.js";
export {
  random,
  integerBetween,
  pick,
  shuffled,
  drawUntil,
} from "./random.js";
export { createGame } from "./platform/game.js";
export { executeSession } from "./platform/service.js";
export { must } from "./platform/sessions.js";
export { rank, totalScore } from "./platform/scores.js";
export { setDraft } from "./platform/progress.js";
