import { must } from "./sessions.js";
// Sans politique enregistrée, les anciennes parties conservent le temps écoulé.
export function elapsed(session, player, end) {
  if (session.timing === "none") return 0;
  if (session.timing === "active") return player.activeTime ?? 0;
  return Math.max(0, end - (player.started ?? end));
}

// Le navigateur signale sa visibilité toutes les 15 s. Le serveur date les
// signaux et ignore les longs silences (perte du réseau ou fermeture brutale).
export function pulse(player, now, pause = false) {
  const gap = now - player.lastPulse;
  if (gap > 0 && gap <= 30000)
    player.activeTime = (player.activeTime ?? 0) + gap;
  if (pause) delete player.lastPulse;
  else player.lastPulse = now;
}

export function configureTiming(session, mode, audit) {
  must(session.status === "waiting" && ["session", "none"].includes(mode));
  const before = session.timing ?? "session";
  if (mode !== before) audit("Chronomètre", before, mode);
  session.timing = mode;
}
