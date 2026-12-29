import { call } from "./kit/access.js";
import { esc, fieldsMarkup, readFields } from "./kit/forms.js";
import { library } from "./kit/platform/library.js";
import { syncProgress } from "./kit/platform/progress.js";
import { liveSession } from "./kit/controllers/live.js";
import { balance } from "./balance.js";

const $ = (s) => document.querySelector(s);
const book = library("oym.balance.");
let auth, data, sync, cache;
const notify = (text) => ($("#notice").textContent = text);
const flush = () => sync?.flush();
const live = liveSession({
  state: () => ({ auth, data }),
  call,
  apply,
  flush,
  disconnect: home,
  toast: notify,
  error: notify,
});
function command(fn) {
  return live.run(async () => {
    notify("");
    await fn();
  });
}
function home() {
  if (auth?.temporary) book.remove(auth);
  auth = data = sync = cache = undefined;
  $("footer").hidden = $("#secret").hidden = true;
  $("output").textContent = "";
  const recent = [
    ...book.list(),
    ...book.credentials().filter((a) => a.teacher),
  ];
  $("#game").innerHTML = `
 <h1>La balance</h1>
 <p>Trouve la masse d’une boîte pour équilibrer les deux plateaux.</p>
 <button class="primary" id="solo">Jouer en solo</button>
 <label class="save"><input id="remember" type="checkbox"> Mémoriser sur cet appareil privé</label>
 ${recent.length ? `<h2>Mes parties</h2>` : ""}
 <div id="recent"></div>
 <details><summary>Rejoindre une séance</summary>
 <form id="join"><label>Code de séance<input name="code" required maxlength="6"></label>
 <label>Pseudonyme<input name="name" required maxlength="32"></label><button>Rejoindre</button></form></details>
 <details><summary>Reprendre avec un code</summary>
 <form id="resumePlayer"><label>Code de reprise<input name="secret" autocomplete="off" required></label><button>Reprendre</button></form></details>
 <details><summary>Espace enseignant</summary>
 <button id="create">Créer une séance</button>
 <form id="resumeTeacher"><label>Code de séance<input name="code" required maxlength="6"></label>
 <label>Code confidentiel<input name="secret" autocomplete="off" required></label><button>Reprendre la séance</button></form></details>`;
  for (const key of recent) {
    const row = document.createElement("div");
    const open = document.createElement("button"),
      remove = document.createElement("button");
    open.textContent =
      (key.teacher ? "Enseignant" : key.name + " · " + key.score + " pts") +
      " · " +
      key.code;
    open.onclick = () =>
      enter({ action: "state", code: key.code, token: key.token });
    remove.textContent = "Oublier";
    remove.onclick = () => {
      book.remove(key);
      home();
    };
    row.append(open, remove);
    $("#recent").append(row);
  }
  for (const action of ["solo", "create"])
    $("#" + action).onclick = () => enter({ action });
  for (const form of document.forms)
    form.onsubmit = (e) => {
      e.preventDefault();
      const q = Object.fromEntries(new FormData(form));
      if (q.code) q.code = q.code.trim().toUpperCase();
      enter({ ...q, action: form.id });
    };
}
function enter(q) {
  command(async () => {
    const fresh = await call(q);
    auth = {
      code: fresh.code,
      token: fresh.token ?? q.token,
      teacher: fresh.teacher,
      temporary: !q.token && !$("#remember").checked,
    };
    cache = auth.temporary ? book.temporary : book.local;
    if (!auth.teacher)
      sync = syncProgress({
        auth,
        data: fresh,
        ...cache,
        call,
        notify,
        steps: (d) =>
          d.route.map((id) => ({
            id,
            fields: ["x"],
            editable: !d.me.done,
            complete: !!d.me.done,
          })),
      });
    $("footer").hidden = false;
    apply(fresh);
  });
}
function apply(fresh) {
  const previous = data;
  data = fresh;
  if (previous) sync?.update(data);
  book.remember(auth, data);
  // Un sondage de classe ne doit pas interrompre la saisie.
  if (
    previous &&
    previous.status === data.status &&
    (data.teacher
      ? JSON.stringify(previous.players) === JSON.stringify(data.players)
      : previous.me.errors === data.me.errors &&
        previous.me.done === data.me.done &&
        previous.me.score === data.me.score &&
        (!$("#answer") ||
          $("#answer").elements.x.value ===
            (cache.read(auth.token + "." + data.route[0])?.x ?? "")))
  )
    return;
  if (data.teacher) return dashboard();
  if (data.status === "waiting") {
    $("#game").innerHTML =
      "<h1>La balance</h1><p>En attente du démarrage par l’enseignant.</p>";
    return;
  }
  player();
}
function dashboard() {
  const action = data.status === "waiting" ? "start" : "close";
  $("#game").innerHTML = `<h1>Séance <span id="code">${data.code}</span></h1>
 ${data.status === "closed" ? "<p>Séance terminée</p>" : `<button id="manage" class="primary">${action === "start" ? "Démarrer" : "Clôturer"}</button>`}
 <table><thead><tr><th>Élève</th><th>Erreurs</th><th>Points</th></tr></thead>
 <tbody>${data.players.map((p) => `<tr><td>${esc(p.name)}</td><td>${p.errors}</td><td>${p.done ? p.score : "En cours"}</td></tr>`).join("")}</tbody></table>`;
  if ($("#manage"))
    $("#manage").onclick = () =>
      command(async () => apply(await call({ ...auth, action })));
}
function player() {
  const {
    problem,
    feedback,
    me,
    route: [id],
    status,
  } = data;
  const editable = status === "live" && !me.done;
  const focused = document.activeElement?.name === "x";
  $("#game").innerHTML =
    `<h1>${me.done ? "Équilibre trouvé !" : "La balance"}</h1>
 <p>Les boîtes ont la même masse. Trouve sa valeur en kilogrammes entiers.</p>
 <figure>${balance(problem, feedback?.tilt)}<figcaption>${esc(problem.sheet.instruction)}</figcaption></figure>
 <p role="status">${esc(feedback?.message)}</p>
 ${
   editable
     ? `<form id="answer">${fieldsMarkup(problem.sheet)}<button class="primary">Vérifier</button></form>
 <small>10 points au départ. Chaque erreur coûte 2 points, avec un minimum de 2 points en cas de réussite.</small>`
     : `<h2>Score · ${me.score} points</h2>`
 }
 ${status === "closed" ? "<p>Séance terminée</p>" : ""}`;
  if (!editable) return;
  const form = $("#answer"),
    input = form.elements.x;
  input.value = cache.read(auth.token + "." + id)?.x ?? "";
  input.maxLength = 12;
  if (focused || feedback) input.select();
  input.setAttribute("aria-describedby", "notice");
  input.oninput = () => sync.draft(id, { x: input.value });
  form.onsubmit = (e) => {
    e.preventDefault();
    command(async () => {
      const values = readFields(form);
      if ((await flush()) === false) return;
      apply(await call({ ...auth, action: "answer", i: id, values }));
    });
  };
}
$("#home").onclick = () =>
  command(async () => {
    if ((await flush()) !== false) home();
  });
$("#personal").onclick = () =>
  command(async () => {
    const el = $("#secret");
    if (!el.hidden) {
      el.hidden = true;
      return;
    }
    if ((await flush()) === false) return;
    const { secret } = await call({
      ...auth,
      action: auth.teacher ? "teacherCode" : "playerCode",
    });
    $("output").textContent = secret;
    el.hidden = false;
  });
home();
