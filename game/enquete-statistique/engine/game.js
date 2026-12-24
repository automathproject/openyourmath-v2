import { createGame } from "../../commun/engine/platform/game.js";
import { randomCode } from "../../commun/engine/platform/sessions.js";
import { drawExam, makeExam } from "./exam.js";
import { cases, ids } from "./cases/index.js";
import { defaults } from "./scenario/rules.js";
import { examGroups } from "./scenario/exams.js";
import { complete, points } from "./scenario/results.js";
import { view } from "./scenario/view.js";
import { act } from "./scenario/player.js";
import { teacherAction } from "./scenario/teacher.js";
import { challenge } from "./scenario/challenge.js";
export { grades } from "./scenario/rules.js";
export { rank } from "../../commun/engine/platform/scores.js";
export const newCode = () => randomCode();
function initialize(s, p) {
  Object.assign(p, {
    current: s.current,
    adjust: 0,
    bought: 0,
    spent: 0,
    cases: {},
  });
  for (const i of ids) {
    let seed, data;
    do {
      seed = [s.code, p.id, crypto.randomUUID()].join("/");
      data = cases[i].generate({ seed });
    } while (
      s.players.some(
        (q) => JSON.stringify(q.cases[i].data) === JSON.stringify(data),
      )
    );
    p.cases[i] = { seed, data };
    if (s.questions) {
      p.cases[i].exam = makeExam(s.questions, i);
      p.cases[i].method = { solved: false, attempts: 0 };
    }
  }
}

export const scenario = {
  format: {
    gameId: "enquete-statistique",
    schemaVersion: 1,
    scenarioVersion: 1,
    legacy: (s) =>
      typeof s.solo === "boolean" &&
      Array.isArray(s.open) &&
      s.rules != null &&
      Array.isArray(s.players) &&
      s.players.every((p) => ids.every((id) => p.cases?.[id]?.data)),
  },
  soloName: "Enquêteur",
  setup(s) {
    // Un défi joué chacun à son heure ne se départage pas au temps écoulé.
    s.timing = s.solo ? "active" : s.challenge?.open ? "none" : "session";
    s.rules = { ...defaults };
    s.questions = drawExam(examGroups);
    s.open = s.solo ? [ids[0]] : [];
    s.current = ids[0];
  },
  initialize,
  complete,
  points,
  act,
  view,
  onStart(s) {
    // Un défi ouvre d’emblée tous les dossiers choisis par son organisateur.
    s.open = s.challenge ? [...s.challenge.content] : [ids[0]];
    s.current = s.open[0];
    if (s.challenge) for (const p of s.players) p.current = s.current;
  },
  challenge,
  onAction: teacherAction,
  canCollect(s, p, i) {
    return (
      i === 0 ||
      (ids.includes(i) && (s.open.includes(i) || !!p.cases[i].result))
    );
  },
  draftFields(s, p, i) {
    if (ids.includes(i) && s.open.includes(i) && !p.cases[i].result)
      return [
        ...Object.keys(cases[i].fields),
        ...Object.keys(cases[i].choices),
        ...Object.keys(cases[i].conditions?.options ?? {}).map(
          (k) => "cond_" + k,
        ),
      ];
  },
};
export const play = createGame(scenario);
