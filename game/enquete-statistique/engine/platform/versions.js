import { must } from "./sessions.js";

// Une ancienne ligne sans métadonnées n’est admise que si le scénario
// reconnaît explicitement sa structure. Ne jamais rétrograder une version.
export function checkState(state, format) {
  const keys = ["gameId", "schemaVersion", "scenarioVersion"];
  if (keys.every((k) => !Object.hasOwn(state, k)) && format.legacy?.(state))
    return;
  must(
    keys.every((k) => state[k] === format[k]),
    "Partie incompatible avec cette version du jeu.",
  );
}

export function stamp(state, { gameId, schemaVersion, scenarioVersion }) {
  Object.assign(state, { gameId, schemaVersion, scenarioVersion });
}
