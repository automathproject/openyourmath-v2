import { checkState, stamp } from "./versions.js";
import { administer } from "./administration.js";
import { must, createSession } from "./sessions.js";
import { join, addPlayer, findPlayer, setClass } from "./players.js";
import { pulse } from "./timing.js";
import { collect, saveDraft } from "./progress.js";
import { isTeacher } from "../teacher.js";
import * as challenge from "./challenge.js";
import { progress, report } from "./report.js";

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
    const expired = !!state && challenge.expire(state, now);
    if (action === "invitation") {
      must(state, "Séance introuvable ou expirée.");
      return {
        state,
        write: expired,
        response: challenge.invitation(state, now, scenario),
      };
    }
    if (!state) {
      must(
        ["create", "solo", "createChallenge"].includes(action),
        "Séance introuvable ou expirée.",
      );
      const solo = action === "solo";
      state = createSession(solo);
      stamp(state, format);
      const contest = action === "createChallenge";
      if (contest) challenge.openChallenge(state, q, scenario);
      scenario.setup(state);
      who =
        solo || contest
          ? addPlayer(
              state,
              solo ? scenario.soloName : q.name,
              now,
              scenario.initialize,
            )
          : state;
      if (contest) {
        challenge.appoint(who, q.plays);
        challenge.enroll(state, who, q.team);
        if (state.challenge.open) challenge.launch(state, now, scenario);
      }
      if (solo && state.timing === "active") pulse(who, now);
      issued = who === state ? state.teachers[0] : who.token;
    } else if (action === "join") {
      const { challenge: contest } = state;
      must(
        !contest || findPlayer(state, token) || challenge.hasRoom(state),
        "Ce défi est complet.",
      );
      const known = findPlayer(state, token);
      who = join(state, q, now, scenario.initialize);
      if (scenario.classes && q.classe !== undefined)
        setClass(state, who, q.classe);
      if (contest && known !== who) {
        challenge.enroll(state, who, q.team);
        challenge.tell(state, now, "join", { who: who.id });
      }
      issued = findPlayer(state, token) === who ? token : who.token;
    } else {
      const teacher = isTeacher(state, token);
      who = teacher ? state : findPlayer(state, token);
      must(who, "Accès expiré. Rejoignez à nouveau la séance.");
      if (action === "state") {
        write = !teacher && state.status !== "closed" && now - who.seen > 12000;
        if (write) who.seen = now;
        write ||= expired;
      } else if (action === "report" || action === "progress") {
        must(state.challenge, "Cette action est réservée aux défis.");
        const read = action === "report" ? report : progress;
        return { state, write: expired, response: read(state, who, scenario) };
      } else {
        must(
          state.status !== "closed",
          state.challenge ? "Le défi est terminé." : "La séance est terminée.",
        );
        if (state.challenge && challenge.challengeActions.has(action)) {
          const response = challenge.challengeAct(state, who, q, now, scenario);
          if (response) return { state, write: false, response };
          who.seen = now;
        } else if (teacher) administer(state, q, now, scenario);
        else {
          if (state.timing === "active" && state.status === "live") {
            const complete = scenario.complete(state, who);
            if (!complete) pulse(who, now, action === "pause");
            if (action === "pulse" || action === "pause")
              return { state, write: !complete, response: { ok: true } };
          }
          must(!who.spectator, "Vous organisez ce défi sans y jouer.");
          if (action === "collect") {
            must(scenario.canCollect?.(state, who, i));
            return { state, write: true, response: collect(who, i, q.ids) };
          }
          // Sans effet sur la partie : le choix est permis dès la salle d’attente.
          if (action === "avatar") {
            must(scenario.setAvatar, "Ce jeu n’a pas de personnages.");
            scenario.setAvatar(state, who, q);
          } else if (action === "classe") {
            must(scenario.classes, "Ce jeu ne demande pas la classe.");
            setClass(state, who, q.classe);
          } else {
            must(
              state.status === "live",
              state.challenge
                ? "Le défi n’a pas commencé."
                : "La séance n’a pas démarré.",
            );
            if (action === "saveDraft") {
              const fields = scenario.draftFields?.(state, who, i);
              must(fields, "Activité inaccessible.");
              const response = saveDraft(who, i, q, fields);
              return { state, write: !("conflict" in response), response };
            }
            challenge.announced(state, who, now, scenario, () =>
              scenario.act(state, who, q, now),
            );
          }
          who.seen = now;
        }
      }
    }
    const response = scenario.view(state, who, now);
    if (state.challenge) {
      const absent = state.players.filter((p) => p.spectator).map((p) => p.id);
      response.board = response.board.filter((p) => !absent.includes(p.id));
      response.challenge = challenge.challengeView(state, who, now, scenario);
    }
    if (issued) response.token = issued;
    return { state, response, write };
  }
}
