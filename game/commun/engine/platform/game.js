import { checkState, stamp } from "./versions.js";
import { administer } from "./administration.js";
import { must, createSession } from "./sessions.js";
import { join, addPlayer, findPlayer } from "./players.js";
import { pulse } from "./timing.js";
import { collect, saveDraft } from "./progress.js";
import { isTeacher } from "../teacher.js";

// Le scénario fournit les règles. Seule sa vue sort du moteur.
/** @param {import("../contracts.js").Scenario} scenario */
export function createGame(scenario) {
  const { format } = scenario;
  must(
    format?.gameId &&
      Number.isInteger(format.schemaVersion) &&
      Number.isInteger(format.scenarioVersion),
    "Version de jeu manquante.",
  );
  return Object.assign(play, { format });
  function play(state, q, now = Date.now()) {
    if (state) checkState(state, format);
    const { action, token, i } = q;
    let who,
      issued,
      write = true;
    if (!state) {
      must(
        action === "create" || action === "solo",
        "Séance introuvable ou expirée.",
      );
      const solo = action === "solo";
      state = createSession(solo);
      stamp(state, format);
      scenario.setup(state);
      who = solo
        ? addPlayer(state, scenario.soloName, now, scenario.initialize)
        : state;
      if (solo && state.timing === "active") pulse(who, now);
      issued = solo ? who.token : state.teachers[0];
    } else if (action === "join") {
      who = join(state, q, now, scenario.initialize);
      issued = findPlayer(state, token) === who ? token : who.token;
    } else {
      const teacher = isTeacher(state, token);
      who = teacher ? state : findPlayer(state, token);
      must(who, "Accès expiré. Rejoignez à nouveau la séance.");
      if (action === "state") {
        write = !teacher && state.status !== "closed" && now - who.seen > 12000;
        if (write) who.seen = now;
      } else {
        must(state.status !== "closed", "La séance est terminée.");
        if (teacher) administer(state, q, now, scenario);
        else {
          if (state.timing === "active" && state.status === "live") {
            const complete = scenario.complete(state, who);
            if (!complete) pulse(who, now, action === "pause");
            if (action === "pulse" || action === "pause")
              return { state, write: !complete, response: { ok: true } };
          }
          if (action === "collect") {
            must(scenario.canCollect?.(state, who, i));
            return { state, write: true, response: collect(who, i, q.ids) };
          }
          must(state.status === "live", "La séance n’a pas démarré.");
          if (action === "saveDraft") {
            const fields = scenario.draftFields?.(state, who, i);
            must(fields, "Activité inaccessible.");
            const response = saveDraft(who, i, q, fields);
            return { state, write: !("conflict" in response), response };
          }
          scenario.act(state, who, q, now);
          who.seen = now;
        }
      }
    }
    const response = scenario.view(state, who, now);
    if (issued) response.token = issued;
    return { state, response, write };
  }
}
