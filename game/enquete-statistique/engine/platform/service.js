import { checkState, stamp } from "./versions.js";
import { expiresAt } from "./sessions.js";
import { teacherAccess, invalidCodes } from "../teacher.js";
import { playerAccess, parseCode, invalidPlayerCode } from "./recovery.js";
const playerActions = new Set([
  "playerCode",
  "resumePlayer",
  "renewPlayerCode",
  "resetPlayerCode",
  "logoutPlayer",
]);
const accessActions = new Set([
  "resumeTeacher",
  "teacherCode",
  "renewTeacherCode",
  "logoutTeacher",
]);
// Les écritures concurrentes sont sérialisées par comparaison de révision.
export async function executeSession(store, q, play) {
  if (q.action === "resumePlayer")
    q = { action: q.action, ...parseCode(q.secret) };
  const fresh = ["solo", "create"].includes(q.action);
  if (
    typeof q.action !== "string" ||
    (!fresh && (typeof q.code !== "string" || !/^[A-Z2-9]{6}$/.test(q.code)))
  )
    throw Error("Code de séance invalide.");
  if (fresh) await store.clean(Date.now());
  for (let n = 0; n < 16; n++) {
    const row = fresh ? null : await store.get(q.code);
    if (!fresh && (!row || (row.expires && row.expires <= Date.now())))
      throw Error(
        q.action === "resumeTeacher"
          ? invalidCodes
          : q.action === "resumePlayer"
            ? invalidPlayerCode
            : "Séance introuvable ou expirée.",
      );
    const previous = row ? JSON.parse(row.state) : null;
    // Les commandes d’accès ne passent pas par play avant l’écriture.
    if (
      previous &&
      (accessActions.has(q.action) || playerActions.has(q.action))
    )
      checkState(previous, play.format);
    const { state, response, write, error, issued } = accessActions.has(
      q.action,
    )
      ? await teacherAccess(previous, q, Date.now())
      : playerActions.has(q.action)
        ? await playerAccess(previous, q, Date.now())
        : play(previous, q);
    if (write && !error) stamp(state, play.format);
    const expires = error ? row.expires : expiresAt(state, Date.now());
    if (
      !write ||
      (await store.save(
        state.code,
        JSON.stringify(state),
        row?.revision,
        expires,
      ))
    ) {
      if (error) throw Error(error);
      if (issued) {
        const result = play(state, { action: "state", token: issued }).response;
        return { ...result, token: issued };
      }
      return response;
    }
    // Après un conflit de révision, décaler les nouvelles tentatives pour
    // éviter que toute la classe ne réessaie en même temps sur le même état.
    if (!fresh && n < 15) {
      const delay = Math.random() * Math.min(800, 25 * 2 ** n);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
  throw Error("Séance occupée, réessayez.");
}
