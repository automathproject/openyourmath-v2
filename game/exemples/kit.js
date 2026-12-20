// Adaptateur local des exemples. Aucun import du scénario de l’enquête.
/** @typedef {import("../enquete-statistique/engine/contracts.js").Player} Player */
export { activity } from "../enquete-statistique/engine/activities/activity.js";
export { integer } from "../enquete-statistique/engine/answers.js";
export { createGame } from "../enquete-statistique/engine/platform/game.js";
export { executeSession } from "../enquete-statistique/engine/platform/service.js";
export { must } from "../enquete-statistique/engine/platform/sessions.js";
export {
  rank,
  totalScore,
} from "../enquete-statistique/engine/platform/scores.js";
export { setDraft } from "../enquete-statistique/engine/platform/progress.js";
