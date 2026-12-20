import { must } from "./sessions.js";

// Après chaque événement le plancher est appliqué, y compris après correction.
export function totalScore(events, initial = 0, floor = 0) {
  return [...events]
    .sort((a, b) => a.at - b.at)
    .reduce((a, e) => Math.max(floor, a + e.delta), initial);
}
export function adjustScore(player, old, { score, note }, now, audit) {
  must(
    Number.isInteger(score) &&
      score >= 0 &&
      score <= 99999 &&
      typeof note === "string" &&
      note.trim() &&
      note.length <= 200,
    "Score ou justification invalide.",
  );
  audit("Score", old, score, note);
  (player.adjustments ??= []).push({ at: now, delta: score - old });
}
export function rank(
  players,
  compare = (a, b) =>
    b.score - a.score || a.errors - b.errors || a.time - b.time,
) {
  return players.sort(compare);
}
