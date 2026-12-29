// Les anciennes clés restent lisibles. Un seul accès par joueur et par séance
// est présenté, même après une reprise par code sur le même navigateur.
export function library(prefix) {
  function storage(store) {
    return {
      read: (k) => JSON.parse(store.getItem(prefix + k) || "null"),
      save: (k, v) => store.setItem(prefix + k, JSON.stringify(v)),
      forget: (k) => store.removeItem(prefix + k),
    };
  }
  const local = storage(localStorage);
  const temporary = storage(sessionStorage);
  const { read, save, forget } = local;
  const credentials = () => read("accounts") || [];
  const solos = () =>
    [read("solo"), ...(read("otherSolos") || [])].filter(Boolean);
  function setSolos(items) {
    if (items.length) save("solo", items[0]);
    else forget("solo");
    save("otherSolos", items.slice(1));
  }
  function remember(auth, data) {
    if (auth.temporary) return;
    const entry = { ...auth, updated: Date.now() };
    if (!auth.teacher)
      Object.assign(entry, {
        id: data.me.id,
        name: data.me.name,
        score: data.me.score,
        done: data.me.done,
        total: data.route.length,
        status: data.status,
        title: data.challenge?.title,
      });
    const keep = (a) =>
      a.token !== auth.token &&
      !(
        a.code === auth.code &&
        (data.solo ||
          (a.teacher && auth.teacher) ||
          (entry.id && a.id === entry.id))
      );
    if (data.solo) setSolos([entry, ...solos().filter(keep)]);
    else save("accounts", [entry, ...credentials().filter(keep)]);
  }
  function clearCache(token, store) {
    for (const k of Object.keys(store))
      if (k.startsWith(prefix + token + ".")) store.removeItem(k);
  }
  // Une partie mémorisée après coup garde ses brouillons.
  function adopt(token) {
    for (const k of Object.keys(sessionStorage))
      if (k.startsWith(prefix + token + ".")) {
        localStorage.setItem(k, sessionStorage.getItem(k));
        sessionStorage.removeItem(k);
      }
  }
  function remove(key) {
    if (!key.temporary) {
      setSolos(solos().filter((a) => a.token !== key.token));
      save(
        "accounts",
        credentials().filter((a) => a.token !== key.token),
      );
      clearCache(key.token, localStorage);
    }
    clearCache(key.token, sessionStorage);
  }
  function list() {
    return [
      ...solos().map((a) => ({ ...a, solo: true })),
      ...credentials().filter((a) => !a.teacher),
    ].sort((a, b) => (b.updated || 0) - (a.updated || 0));
  }
  return { local, temporary, credentials, remember, adopt, remove, list };
}
