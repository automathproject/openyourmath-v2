// Le cache enregistre chaque frappe. Une seule file envoie les modifications
// d’un poste, y compris les anciennes saisies locales à la première ouverture.
const defaultSteps = (view) => view.route.map((id) => ({ id, editable: true }));
export function syncProgress({
  auth,
  data,
  read,
  save,
  forget,
  call,
  notify,
  steps = defaultSteps,
}) {
  let available;
  const versions = new Map(),
    pending = new Map();
  let timer, running;
  const key = (i) => auth.token + "." + i;
  const book = (i) => auth.token + ".clues." + i;
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  function enqueue(id, task) {
    pending.set(id, task);
    clearTimeout(timer);
    timer = setTimeout(flush, 300);
  }
  function draft(i, values) {
    if (!available.get(i)?.editable || data.status !== "live") return;
    save(key(i), values);
    save(key(i) + ".pending", versions.get(i) ?? 0);
    enqueue(key(i), { action: "saveDraft", i, values });
  }
  function discover(i, ids) {
    save(book(i), ids);
    if (available.get(i)?.collect && data.status !== "closed")
      enqueue(book(i), { action: "collect", i, ids });
  }
  function accept(i, d) {
    versions.set(i, d.version);
    save(key(i) + ".version", d.version);
    save(key(i), d.values);
    forget(key(i) + ".pending");
  }
  function update(fresh) {
    data = fresh;
    available = new Map(steps(fresh).map((step) => [step.id, step]));
    for (const [k, task] of pending) {
      const step = available.get(task.i);
      if (
        fresh.status === "closed" ||
        !(task.action === "collect" ? step?.collect : step?.editable)
      )
        pending.delete(k);
    }
    for (const [i, { editable, complete, collect, fields }] of available) {
      const ids = fresh.progress?.clues?.[i] ?? [];
      const local = read(book(i)) ?? [];
      const merged = [...new Set([...ids, ...local])];
      if (!same(merged, local)) save(book(i), merged);
      if (
        merged.length > ids.length &&
        !pending.has(book(i)) &&
        collect &&
        fresh.status !== "closed"
      )
        discover(i, merged);
      if (pending.has(key(i))) continue;
      const remote = fresh.progress?.drafts?.[i];
      const cached = read(key(i));
      const dirty = read(key(i) + ".pending");
      const version = remote?.version ?? 0;
      versions.set(i, version);
      if (complete) {
        forget(key(i));
        forget(key(i) + ".pending");
        continue;
      }
      if (
        cached &&
        (dirty === version ||
          (!remote && dirty === null && read(key(i) + ".version") === null)) &&
        fresh.status === "live" &&
        editable
      ) {
        if (!same(cached, remote?.values)) {
          // Un ancien formulaire peut contenir des champs désormais retirés.
          const valid = Object.entries(cached).filter(
            ([k, v]) =>
              (!fields || fields.includes(k)) &&
              typeof v === "string" &&
              v.length <= 128,
          );
          draft(i, Object.fromEntries(valid));
        } else forget(key(i) + ".pending");
      } else if (remote) {
        if (dirty !== null && !same(cached, remote.values))
          notify(
            "Brouillon modifié sur un autre poste. Sa version a été conservée.",
          );
        accept(i, remote);
      }
    }
  }
  async function drain() {
    while (pending.size) {
      const [id, task] = pending.entries().next().value;
      const { i, action } = task;
      const result = await call({
        code: auth.code,
        token: auth.token,
        ...task,
        version: versions.get(i) ?? 0,
      });
      if (action === "saveDraft") {
        if (result.conflict) {
          pending.delete(id);
          accept(i, result.current ?? { version: 0, values: {} });
          notify(
            "Brouillon modifié sur un autre poste. Rouvrez la partie pour le consulter.",
          );
          continue;
        }
        versions.set(i, result.version);
        if (pending.get(id) !== task) {
          save(id + ".pending", result.version);
          continue;
        }
        accept(i, result);
      } else if (pending.get(id) === task) save(id, result.ids);
      if (pending.get(id) === task) pending.delete(id);
    }
  }
  function flush() {
    clearTimeout(timer);
    if (!running && pending.size)
      running = drain()
        .catch((e) => {
          notify("Synchronisation en attente. " + e.message);
          return false;
        })
        .finally(() => {
          running = null;
        });
    return running ?? Promise.resolve(true);
  }
  update(data);
  return { draft, discover, update, flush };
}
