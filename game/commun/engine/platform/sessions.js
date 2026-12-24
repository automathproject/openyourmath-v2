export function must(condition, message = "Action non autorisée.") {
  if (!condition) throw Error(message);
}

export const randomCode = (length = 6) =>
  Array.from(
    crypto.getRandomValues(new Uint8Array(length)),
    (n) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[n % 32],
  ).join("");

export function createSession(solo) {
  return {
    code: randomCode(),
    ...(!solo
      ? { teachers: [crypto.randomUUID()], accessKey: crypto.randomUUID() }
      : {}),
    solo,
    status: solo ? "live" : "waiting",
    players: [],
    log: [],
  };
}

export function record(session, now, player) {
  return (what, before, after, note = "") =>
    session.log.push({
      at: now,
      name: player?.name || "Séance",
      what,
      before,
      after,
      note,
    });
}

export function start(session, now) {
  must(session.status === "waiting");
  session.status = "live";
  for (const player of session.players) player.started = now;
  record(session, now)("Début", "En attente", "En cours");
}

export function close(session, now) {
  must(session.status === "live");
  session.closed = now;
  session.status = "closed";
  record(session, now)("Clôture", "En cours", "Terminée");
}

const retention = 30 * 86400000;
export function expiresAt(session, now) {
  if (session.status === "closed") return session.closed + retention;
  // Un défi abandonné ne reste pas dans la base : chacun peut en créer un.
  if (session.challenge)
    return session.challenge.endsAt
      ? session.challenge.endsAt + retention
      : now + 7 * 86400000;
  return session.solo ? now + retention : null;
}
