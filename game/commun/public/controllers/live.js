// Les réponses de sondage antérieures à une commande ne remplacent jamais sa vue.
export function liveSession({
  state,
  call,
  apply,
  disconnect,
  flush,
  toast,
  error,
}) {
  let busy = false;
  async function run(fn) {
    if (busy) return;
    busy = true;
    revision++;
    try {
      await fn();
    } catch (e) {
      error(e.message);
    } finally {
      busy = false;
    }
  }
  // Même exclusion, pour un appelant qui affiche lui-même l’erreur.
  async function attempt(fn) {
    let failure = Error("Une action est déjà en cours. Réessayez.");
    await run(async () => {
      failure = undefined;
      try {
        await fn();
      } catch (e) {
        failure = e;
      }
    });
    if (failure) throw failure;
  }
  let polling = false,
    revision = 0;
  async function refresh() {
    const { auth, data } = state();
    if (!auth || data?.solo || busy || polling || data.status === "closed")
      return;
    polling = true;
    const key = auth,
      started = revision;
    try {
      const fresh = await call({ ...key, action: "state" });
      if (key !== state().auth || busy || started !== revision) return;
      apply(fresh);
    } catch (e) {
      if (key !== state().auth) return;
      if (
        e.message.startsWith("Accès expiré") ||
        e.message.startsWith("Séance introuvable")
      ) {
        disconnect(key);
        toast(e.message);
      } else toast("Connexion interrompue. Nouvelle tentative automatique.");
    } finally {
      polling = false;
    }
  }
  window.addEventListener("pagehide", flush);
  window.addEventListener("online", flush);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) flush();
  });
  function signalTime(paused) {
    const { auth, data } = state();
    if (
      !auth ||
      data?.timing !== "active" ||
      data.status !== "live" ||
      data.teacher
    )
      return;
    call({ ...auth, action: paused ? "pause" : "pulse" }).catch(() => {});
  }
  setInterval(() => {
    if (!document.hidden) signalTime(false);
  }, 15000);
  document.addEventListener("visibilitychange", () =>
    signalTime(document.hidden),
  );
  window.addEventListener("pagehide", () => signalTime(true));
  setInterval(refresh, 3000);

  return { signalTime, run, attempt };
}
