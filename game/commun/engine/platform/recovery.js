import { isTeacher } from "../teacher.js";
import { findPlayer } from "./players.js";
import { must, record } from "./sessions.js";

// Le préfixe public trouve la séance en SQLite. Les 12 caractères privés
// identifient un joueur sans publier son nom, son id ou un jeton de poste.
export const invalidPlayerCode = "Code de reprise incorrect ou partie expirée.";
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
async function secret(session, player) {
  const input = new TextEncoder().encode(
    "joueur/" + session.code + "/" + player.id + "/" + player.recoveryKey,
  );
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", input));
  return Array.from(digest.slice(0, 12), (n) => alphabet[n & 31]).join("");
}
function matches(a, b) {
  let diff = 0;
  for (let i = 0; i < 12; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
export function parseCode(input) {
  const value =
    typeof input === "string" ? input.toUpperCase().replace(/[\s-]/g, "") : "";
  must(/^[A-HJ-NP-Z2-9]{18}$/.test(value), invalidPlayerCode);
  return { code: value.slice(0, 6), secret: value.slice(6) };
}

export async function playerAccess(state, q, now) {
  const { action, token } = q;
  if (action === "resumePlayer") {
    const locked =
      "Trop d’essais. Attendez une minute avant de reprendre une partie.";
    must(!(state.playerUnlockAt > now), locked);
    const candidates = state.players.filter((p) => p.recoveryKey);
    const secrets = await Promise.all(candidates.map((p) => secret(state, p)));
    const player =
      candidates[secrets.findIndex((value) => matches(q.secret, value))];
    if (!player) {
      state.playerFailures = (state.playerFailures || 0) + 1;
      if (state.playerFailures >= 10) {
        state.playerUnlockAt = now + 60000;
        state.playerFailures = 0;
      }
      return {
        state,
        write: true,
        error: state.playerUnlockAt > now ? locked : invalidPlayerCode,
      };
    }
    delete state.playerFailures;
    delete state.playerUnlockAt;
    const issued = crypto.randomUUID();
    (player.devices ??= []).push(issued);
    player.seen = now;
    return { state, write: true, issued };
  }
  const reset = action === "resetPlayerCode";
  if (reset) must(isTeacher(state, token) && state.status !== "closed");
  const player = reset
    ? state.players.find((p) => p.id === q.id)
    : findPlayer(state, token);
  must(player, "Accès expiré. Utilisez votre code de reprise.");
  if (action === "logoutPlayer") {
    if (player.token === token) player.token = crypto.randomUUID();
    player.devices = (player.devices || []).filter((t) => t !== token);
    return { state, write: true, response: { ok: true } };
  }
  const renew = reset || action === "renewPlayerCode";
  if (renew) {
    player.token = reset ? crypto.randomUUID() : token;
    player.devices = [];
    if (reset)
      record(state, now, player)(
        "Code de reprise",
        "Ancien accès",
        "Accès renouvelé",
      );
  }
  const write = renew || !player.recoveryKey;
  if (write) player.recoveryKey = crypto.randomUUID();
  const privatePart = await secret(state, player);
  return {
    state,
    write,
    response: {
      secret: state.code + "-" + privatePart.match(/.{4}/g).join("-"),
    },
  };
}
