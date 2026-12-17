import { play } from "./game.js";
import { teacherAccess, invalidCodes } from "./teacher.js";
const accessActions = new Set([
  "resumeTeacher",
  "teacherCode",
  "renewTeacherCode",
  "logoutTeacher",
]);
// Les écritures concurrentes sont sérialisées par comparaison de révision.
export async function execute(store, q) {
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
          : "Séance introuvable ou expirée.",
      );
    const previous = row ? JSON.parse(row.state) : null;
    const { state, response, write, error, issued } = accessActions.has(
      q.action,
    )
      ? await teacherAccess(previous, q, Date.now())
      : play(previous, q);
    const expires = state.closed
      ? state.closed + 30 * 86400000
      : state.solo
        ? Date.now() + 30 * 86400000
        : null;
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
