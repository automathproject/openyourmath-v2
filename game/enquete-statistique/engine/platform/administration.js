import { must, record, start, close } from "./sessions.js";
import { unique } from "./players.js";
import { adjustScore } from "./scores.js";

// Appelé après contrôle du rôle. Les interventions du scénario reçoivent
// le même journal que les opérations de gestion communes.
export function administer(
  session,
  q,
  now,
  { points, onStart = undefined, onAction = undefined },
) {
  must(!session.solo && session.status !== "closed");
  if (q.action === "start") {
    start(session, now);
    return onStart?.(session);
  }
  if (q.action === "close") return close(session, now);
  const player = session.players.find((p) => p.id === q.id);
  const audit = record(session, now, player);
  if (q.action === "remove") {
    must(player);
    audit("Exclusion", player.name, "—");
    session.players = session.players.filter((p) => p !== player);
  } else if (q.action === "rename") {
    must(player && unique(session, q.name, player), "Nom non disponible.");
    audit("Nom", player.name, q.name);
    player.name = q.name.trim();
  } else if (q.action === "score") {
    must(player);
    adjustScore(player, points(session, player), q, now, audit);
  } else {
    must(onAction);
    onAction(session, q, player, audit);
  }
}
