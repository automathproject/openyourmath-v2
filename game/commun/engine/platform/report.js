// Le suivi et le bilan des réponses d’un défi, pour son organisateur. N’importe qui peut
// organiser un défi, et y jouer : le bilan ne doit donc rien apprendre à un joueur
// avant la fin, ni donner la solution d’une question que personne n’a traitée.
import { must } from "./sessions.js";

const settled = ["first", "later", "missed"];

// Où en est chaque joueur, partie par partie. L’organisateur peut jouer lui-même :
// on compte les questions terminées, sans dire si elles sont justes.
export function progress(s, who, scenario) {
  must(who.host, "Seul l’organisateur peut suivre les joueurs.");
  must(scenario.challenge.report, "Ce jeu ne propose pas de suivi.");
  must(s.status !== "waiting", "Le défi n’a pas commencé.");
  const groups = new Map();
  for (const q of scenario.challenge.report(s))
    if (!q.optional) groups.set(q.group, [...(groups.get(q.group) ?? []), q]);
  return {
    groups: [...groups].map(([title, list]) => ({ title, total: list.length })),
    players: Object.fromEntries(
      s.players.filter((p) => !p.spectator).map((p) => [
        p.id,
        [...groups.values()].map((list) => {
          const marks = list.map((q) => q.answer(p)?.mark).filter(Boolean);
          const done = marks.filter((m) => m !== "pending").length;
          return { done, started: marks.length > 0 };
        }),
      ]),
    ),
  };
}

// « full » à la fin ; « partial » pendant la partie, pour qui ne joue pas.
export function reportAccess(s, who, scenario) {
  if (!who.host || !scenario.challenge.report) return;
  if (s.status === "closed") return "full";
  if (s.status === "live" && who.spectator) return "partial";
}

export function report(s, who, scenario) {
  must(who.host, "Seul l’organisateur peut lire le bilan.");
  must(scenario.challenge.report, "Ce jeu ne propose pas de bilan.");
  const access = reportAccess(s, who, scenario);
  must(access, "Le bilan s’ouvre à la fin du défi.");
  const full = access === "full";
  const players = s.players.filter((p) => !p.spectator);
  const answers = new Map(players.map((p) => [p.id, {}]));
  const questions = scenario.challenge.report(s).map(({ answer, ...question }) => {
    const count = { first: 0, later: 0, missed: 0, pending: 0, given: 0 };
    const errors = new Map(), solutions = new Set();
    for (const p of players) {
      const a = answer(p);
      if (!a) continue;
      count[a.mark]++;
      answers.get(p.id)[question.id] = a;
      if (settled.includes(a.mark)) solutions.add(a.solution);
      // Un joueur qui répète la même erreur ne compte qu’une fois.
      for (const text of new Set(a.tries.filter((t) => !t.ok).map((t) => t.text)))
        errors.set(text, (errors.get(text) ?? 0) + 1);
    }
    // Des données propres à chaque joueur donnent des solutions différentes :
    // leurs erreurs ne se comparent pas, elles se lisent joueur par joueur.
    const shared = solutions.size === 1;
    return {
      ...question,
      ...count,
      ...(full && solutions.size > 1 && { varies: true }),
      ...(full && shared && {
        solution: [...solutions][0],
        errors: [...errors].map(([text, n]) => ({ text, n })).sort((a, b) => b.n - a.n).slice(0, 5),
      }),
    };
  });
  for (const list of answers.values())
    // Une réponse en cours n’a pas livré sa solution au joueur.
    for (const a of Object.values(list)) if (!settled.includes(a.mark)) delete a.solution;
  return {
    access,
    players: players.length,
    questions,
    ...(full && { answers: Object.fromEntries(answers) }),
  };
}
