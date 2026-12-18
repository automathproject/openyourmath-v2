// Les jetons identifient les postes. La clé de reprise reste sur le serveur.
// Les anciennes séances ne possèdent que le jeton du poste de création.
export function isTeacher(s, token) {
  return (
    !s.solo &&
    typeof token === "string" &&
    (s.teachers ?? [s.admin]).includes(token)
  );
}
export const invalidCodes =
  "Code de séance ou code confidentiel incorrect, ou séance expirée.";
const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const delay = 60_000;
async function secret(s) {
  const input = new TextEncoder().encode(
    "reprise/" + s.code + "/" + s.accessKey,
  );
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", input));
  return Array.from(bytes.slice(0, 12), (n) => alphabet[n & 31]).join("");
}
function matches(input, expected) {
  if (typeof input !== "string") return false;
  const code = input.toUpperCase().replace(/[\s-]/g, "");
  if (code.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++)
    diff |= code.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}
// Un échec est enregistré par le même contrôle de révision que les verdicts.
// Aucune opération d’accès ne modifie les élèves, le barème ou la clôture.
export async function teacherAccess(state, q, now) {
  const { action, token } = q;
  if (action === "resumeTeacher") {
    if (state.solo || !state.accessKey) throw Error(invalidCodes);
    const locked =
      "Trop d’essais. Attendez une minute avant de reprendre cette séance.";
    if (state.unlockAt > now) throw Error(locked);
    if (!matches(q.secret, await secret(state))) {
      state.failures = (state.failures || 0) + 1;
      if (state.failures >= 5) {
        state.unlockAt = now + delay;
        state.failures = 0;
      }
      return {
        state,
        write: true,
        error: state.unlockAt > now ? locked : invalidCodes,
      };
    }
    delete state.failures;
    delete state.unlockAt;
    const issued = crypto.randomUUID();
    state.teachers.push(issued);
    return { state, write: true, issued };
  }
  if (!isTeacher(state, token))
    throw Error("Accès expiré. Reprenez la séance avec vos deux codes.");
  const legacy = !state.accessKey;
  if (legacy) {
    state.teachers = [token];
    delete state.admin;
    state.accessKey = crypto.randomUUID();
  }
  if (action === "logoutTeacher") {
    state.teachers = state.teachers.filter((t) => t !== token);
    return { state, write: true, response: { ok: true } };
  }
  if (action === "renewTeacherCode") {
    state.accessKey = crypto.randomUUID();
    state.teachers = [token];
    delete state.failures;
    delete state.unlockAt;
    return { state, write: true, response: { ok: true } };
  }
  const code = await secret(state);
  return {
    state,
    write: legacy,
    response: { secret: code.match(/.{4}/g).join("-") },
  };
}
