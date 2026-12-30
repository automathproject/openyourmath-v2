import { patrol } from "./views/patrol.js";
import { esc } from "./kit/forms.js";
import { accessController } from "./controllers/access.js";
import { teacherController } from "./controllers/teacher.js";
import { playerController } from "./controllers/player.js";
import { liveSession } from "./kit/controllers/live.js";
import { challenges, linked, unlink } from "./kit/platform/challenge.js";
import { title as titles, ids } from "./story.js";
import { investigationSteps } from "./game/progress.js";
import { library } from "./kit/platform/library.js";
import { parties } from "./kit/platform/parties.js";
import { syncProgress } from "./kit/platform/progress.js";
import { b } from "./kit/components/controls.js";
import { notifications } from "./kit/components/notifications.js";
import { modal } from "./kit/components/modal.js";
import { bindNavigation, display } from "./kit/components/navigation.js";
import { exploration } from "./views/exploration.js";
import { immersive } from "./kit/components/immersive.js";
import { createSceneManager } from "./kit/engine/scenes/manager.js";
import { lobby } from "./views/lobby.js";
import { examView } from "./views/exams.js";
import { dossierView, briefcaseView, missionView } from "./views/worksheet.js";
import { reportAction } from "./charts.js";
import { lexicon } from "./lexicon.js";
import * as audio from "./ambience.js";
import { call, offline } from "./kit/access.js";
const tour = patrol();
const immersion = immersive();
const $ = (s) => document.querySelector(s);
const root = $("#game");
const prefix = "enquete.v1.";
const games = library(prefix);

const { save, read } = games.local;
const cache = () => (auth?.temporary ? games.temporary : games.local);
let sync = null;
let sharedDevice = false;
let data = null,
  auth = null,
  page = "home",
  current = 1;
root.innerHTML =
  '<main></main><footer><div class="wrap"><a href="/">Catalogue des jeux</a> <span aria-hidden="true">·</span> <a href="https://openyourmath.org/" target="_blank" rel="noopener noreferrer">openyourmath.org</a> <span aria-hidden="true">–</span> <span>Mis à jour le <time datetime="2026-12-30">30 décembre 2026</time></span></div></footer><dialog aria-labelledby="modal-title"></dialog><div class="toast" role="status" hidden></div>';
const main = $("main"),
  dialog = $("dialog");
let effects = false;
// Onglet du dossier (décision D18) : Terrain (décor) ou Analyse (documents et fiche).
let view = "terrain";
const scenes = createSceneManager(() => dialog.open);
// Un seul bouton de son dans tout le jeu : il règle l’ambiance, les voix et
// les effets (sonnerie d’un nouveau dossier, tampon).
const soundButton = () => stage.audioButton();
const { toast, error } = notifications($(".toast"), dialog);
const show = modal(dialog, {
  beforeShow() {
    myGames.hide();
    admin.stopTimer();
    if (dialog.open) audio.speak();
    scenes.close();
    delete dialog.dataset.exam;
    delete dialog.dataset.ambience;
  },
  onClose() {
    myGames.hide();
    admin.concealCode();
    const secret = dialog.querySelector('input[name="secret"]');
    if (secret) secret.value = "";
    scenes.close();
    // Le son reste réglé : seule la voix s'interrompt à la fermeture.
    audio.retheme(stage.sound() ?? "outside");
    audio.speak();
  },
});
const myGames = parties({
  title: "L’Enquête de la base",
  library: games,
  show,
  call,
  dialog,
  confirmAction,
  enter,
  home: () => handle("disconnected"),
  shared: () => sharedDevice,
  async syncSaved(key) {
    const data = await call({
      action: "state",
      code: key.code,
      token: key.token,
    });
    const old = syncProgress({
      steps: investigationSteps,
      auth: key,
      data,
      ...games.local,
      call,
      notify: toast,
    });
    if ((await old.flush()) === false)
      throw Error(
        "La synchronisation a échoué. Rouvrez la partie avant de la transférer.",
      );
  },
  getAuth: () => auth,
  toast,
});
const getData = () => data;
const stage = exploration({
  root,
  show,
  getData,
  token: () => auth.token,
  read: (k) => cache().read(k),
  save: (k, v, i) => (sync ? sync.discover(i, v) : cache().save(k, v)),
  refresh: () => render(false),
  briefcase: (i, shown, readonly) => briefcaseView(data, i, shown, readonly),
});
const { nav, home, hub, about, me } = lobby({
  getData,
  getPage: () => page,
  shared: () => sharedDevice,
  read: (k) => (sharedDevice ? null : read(k)),
  show,
  offline,
  hubView: stage.hubView,
  soundButton,
  tools: (owner) => stage.toolButtons(owner),
});
function help() {
  show(
    "Règles du jeu",
    `<ol><li><b>Rejoignez le sergent, la caisse Dumont ou l’analyste. À proximité, utilisez E ou le bouton d’interaction.</b> En solo, terminez chaque enquête pour débloquer la suivante. En classe, l’enseignant décide de l’ordre.</li><li><b>Cherchez des indices.</b> Chaque dossier s’ouvre dans son décor. Cliquez sur les personnages et les objets. Le sergent et le caporal, le compteur de mesures ou la console vous remettent les relevés. Ils se rangent dans le porte-documents (touche P), où « Tout ouvrir sans explorer » les affiche directement. Le bureau de la colonelle est un onglet du décor. Le carnet (touche C) regroupe vos découvertes du dossier et du bureau, à côté du décor ou de la fiche. La mission (touche M) rappelle l’étape en cours, et F passe du terrain à la fiche. Passez en 2D pour explorer au clavier. Dépliez « Piste » sous un indice pour obtenir une aide facultative sans perdre de points. Les témoins peuvent se tromper.</li><li><b>Identifiez la méthode.</b> Examinez les relevés, puis proposez le nom du test adapté. Les essais sont sans pénalité. Le lexique est disponible en cas de doute.</li><li><b>Analysez vos données.</b> Copiez le tableau dans Excel ou LibreOffice. Effectuez vos calculs au seuil de risque indiqué dans le dossier : il varie d’un dossier et d’un élève à l’autre.</li><li><b>Rendez votre verdict.</b> Une décision est définitive. Une erreur de calcul entraîne une seule reprise (−${data?.rules.retry ?? 5} points). Les valeurs sont acceptées à 0,05 près, les p-valeurs des dossiers 2 et 3 à 0,01 près et les degrés de liberté doivent être exacts.</li>${data && !data.examTotal ? "" : "<li><b>Passez les examens de grade.</b> Après chaque verdict, la colonelle pose cinq questions dans son bureau. Une bonne réponse rapporte 5 points, soit 75 points au total. Chaque réponse est définitive.</li>"}<li><b>Montez en grade.</b> Les calculs, la décision et l’interprétation rapportent des points. En cas d’égalité, le moins d’erreurs de décision ${data?.timing === "none" ? "l’emporte." : "puis le meilleur temps l’emportent."}</li></ol><p>Dans « Ma partie », conservez votre code personnel. Pour continuer ailleurs, ouvrez « Mes parties » et saisissez ce code. En classe, votre enseignant peut le renouveler. Sur un poste partagé, déconnectez-vous avant de partir.</p>`,
  );
}
function lex() {
  show("Lexique", lexicon);
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    admin.concealCode();
    myGames.hide();
  }
});
const draftKey = () => auth.token + "." + current;
const { openExam, fillExam, reviewExam } = examView({
  dialog,
  show,
  scenes,
  getData,
  effectsEnabled: () => effects,
});
const dossier = () =>
  dossierView(data, current, {
    hub,
    me,
    stageView: stage.stageView,
    documents: stage.documents,
    tools: (owner) => stage.toolButtons(owner),
    view,
  });
const state = () => ({ auth, data, current, effects });
function navigate(next, index = current) {
  // Un dossier s’ouvre sur son décor, sauf si l’on y revient déjà en analyse.
  if (next === "dossier" && (page !== "dossier" || index !== current)) view = "terrain";
  page = next;
  current = index;
  render();
}
const { run, attempt, signalTime } = liveSession({
  state,
  call,
  apply,
  flush: () => sync?.flush(),
  toast,
  error,
  disconnect(key) {
    games.remove(key);
    dialog.close();
    handle("disconnected");
  },
});
// Le défi à durée limitée : son bouton prend place dans l’en-tête à chaque rendu.
const contest = challenges({
  call,
  state,
  contents: ids.map((id) => ({ id, title: titles[id] })),
  words: {
    contents: "Dossiers à jouer",
    progress: "Dossiers",
    tie: "À égalité de points, le moins d’erreurs de décision l’emporte, puis le temps le plus court.",
    gift: "L’indication est le nom du test à utiliser, sans pénalité pour ce joueur. Vous l’offrez si vous l’avez trouvé vous-même.",
    // Le temps écoulé compterait les nuits : il ne départage que les défis joués ensemble.
    open: { tie: "À égalité de points, le moins d’erreurs de décision l’emporte." },
  },
  known: (code) => games.credentials().find((a) => a.code === code && !a.teacher),
  enter: (q, temporary) => {
    if (!temporary && q.token) games.adopt(q.token);
    return enter(q, null, temporary);
  },
  send: (q) => attempt(async () => apply(await call({ ...auth, ...q }))),
});
const organises = () => !!data?.challenge?.me.spectator;
const access = accessController({
  contest,
  games,
  shared: () => sharedDevice,
  setShared: (value) => (sharedDevice = value),
  show,
  confirmAction,
  enter,
  dialog,
  offline,
  render,
});
const admin = teacherController({
  getData,
  getAuth: () => auth,
  call,
  show,
  dialog,
  toast,
  error,
  home: () => handle("home"),
  copy,
  send,
  confirmAction,
  myGames,
  games,
});
const { board, teacher, ranking } = admin;
const player = playerController({
  state,
  setData(value) {
    data = value;
    sync?.update(value);
  },
  navigate,
  render,
  send,
  call,
  toast,
  copy,
  cache,
  draftKey,
  dialog,
  fillExam,
});
function confirmAction(label, detail, act) {
  show(
    label,
    `<p>${detail}</p><div class="actions">${b("dismiss", "Annuler")}${b(act, "Confirmer", "Check", "primary")}</div>`,
  );
}
function render(top = true) {
  tour.close();
  stage.keep(main);
  if (organises()) page = "defi";
  const defi = () => '<div class="wrap"><div id="defi"></div></div>';
  display(main, page, { home, hub, dossier, teacher, ranking, defi }, nav, top);
  contest.update();
  if (page === "defi") contest.mount(main.querySelector("#defi"));
  else main.querySelector("header nav")?.prepend(contest.bar);
  stage.mount(main);
  // Fiche affichée : ses relevés sont vus. Puis panneau latéral et pastilles.
  if (page === "dossier" && view === "analyse") stage.seeDocs(current);
  stage.panels();
  // Dossier et base tiennent sur un écran : le pied de page s’efface (décision D18).
  document.body.classList.toggle("fit", page === "dossier" || page === "hub");
  const base = main.querySelector(".patrol");
  if (base) tour.mount(base, data, dialog);
  // Le mode immersif ne vaut que pour une scène : le quitter ailleurs.
  if (immersion.active() && !main.querySelector(".stage, .patrol")) immersion.exit();
  immersion.sync();
  // Le son reste réglé d'un écran à l'autre ; l'ambiance suit le lieu affiché.
  if (!dialog.open) audio.retheme(stage.sound() ?? "outside");
  if (page === "dossier") player.hydrate();
  if (auth && !offline && !auth.teacher) games.remember(auth, data);
  if (auth)
    sessionStorage.setItem(
      prefix + "active",
      JSON.stringify({ auth, page, current, view }),
    );
  else sessionStorage.removeItem(prefix + "active");
}
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast("Copié dans le presse-papiers.");
  } catch {
    show(
      "Copie manuelle",
      '<p>Sélectionnez le texte et utilisez Ctrl+C ou ⌘C.</p><textarea style="width:100%" rows="8" readonly>' +
        esc(text) +
        "</textarea>",
    );
    dialog.querySelector("textarea").select();
  }
}
async function enter(q, restore, temporary = false) {
  const result = await call(q);
  unlink();
  auth = {
    code: result.code,
    token: result.token || q.token,
    teacher: result.teacher,
    ...(temporary || q.temporary ? { temporary: true } : {}),
    name: result.me?.name,
  };
  tour.reset();
  stage.reset();
  data = result;
  signalTime(document.hidden);
  sync =
    !offline && !data.teacher
      ? syncProgress({
          steps: investigationSteps,
          auth,
          data,
          ...cache(),
          call,
          notify: toast,
        })
      : null;

  if (offline) save("solo", auth);
  else if (data.teacher) games.remember(auth, data);
  dialog.close();
  const resumeSheet =
    data.solo && q.action !== "solo" && data.cases[data.current - 1]?.method?.solved;
  page = restore?.page || (data.teacher ? "teacher" : resumeSheet ? "dossier" : "hub");
  view = resumeSheet && !restore?.page ? "analyse" : restore?.view || "terrain";
  current = restore?.current || data.current;
  if (page === "dossier" && !data.cases[current - 1]) page = "hub";
  render();
  if (!data.challenge && auth.temporary && !auth.teacher && ["solo", "join"].includes(q.action))
    myGames.panel();
}
async function send(action, params = {}) {
  data = await call({ ...auth, action, ...params });
  sync?.update(data);
  dialog.close();
  render(false);
}
// Change d’onglet sans rendre la page : le décor reste monté.
function showView(next) {
  view = next === "analyse" ? "analyse" : "terrain";
  const screen = main.querySelector(".fit-screen[data-view]");
  if (!screen) return;
  screen.dataset.view = view;
  for (const tab of screen.querySelectorAll('[role="tab"]')) {
    const on = tab.dataset.act === "view:" + view;
    tab.setAttribute("aria-selected", String(on));
    tab.classList.toggle("on", on);
  }
  sessionStorage.setItem(prefix + "active", JSON.stringify({ auth, page, current, view }));
  if (view === "analyse") stage.seeDocs(current);
}
async function handle(act) {
  const [a, k] = act.split(":"),
    i = Number(k);
  if (a === "exam") {
    void openExam(i);
    return;
  }
  if (a === "nextQuestion") return fillExam(i);
  if (a === "review") return reviewExam(i);
  if ((a === "case" || a === "hub") && dialog.open) dialog.close();
  // Entrer dans un lieu depuis la base : la caméra y glisse, puis l'image reste
  // le temps que l'écran du lieu s'affiche (transition.js). Au retour, le
  // décor du dossier garde son image et la base fait glisser la caméra.
  if (page === "hub" && main.querySelector(".patrol") && (a === "case" || (a === "place" && i === 0)))
    await tour.leave(i);
  if (a === "hub" && page === "dossier") stage.leaving(current);
  if (a === "immersive") return immersion.toggle();
  if (a === "view") return showView(k);
  if (a === "report" || a === "replay") return reportAction(main, a, k, data);
  if (a === "mission") return show("Mission", missionView(data, i));
  if (a === "verdict") {
    immersion.exit();
    showView("analyse");
    main.querySelector("#verdict")?.scrollIntoView({ block: "start" });
    return;
  }
  // « Tout ouvrir sans explorer », dans la fiche, y reste ; en plein écran et
  // après le verdict, les relevés s’ouvrent dans le panneau du porte-documents.
  if (a === "docs" && !immersion.active() && !data.cases[i - 1]?.result) showView("analyse");
  if (["notes", "place", "world", "flat", "patrol", "docs", "showDocs", "briefcase", "caseAll", "hush", "closePanel"].includes(a)) {
    stage.act(a, i, page === "dossier" ? current : 0);
    if (a === "place" && page === "hub") tour.settle();
    // Changement de lieu : l'ambiance prend le thème du nouveau lieu.
    if (["place", "world", "flat", "patrol"].includes(a))
      audio.retheme(stage.sound() ?? "outside");
    return;
  }
  if (a === "audio" || a === "sound") {
    // L'ambiance suit le lieu affiché ; dehors par défaut dans la patrouille.
    await audio.toggle(dialog.dataset.ambience ?? stage.sound() ?? "outside");
    effects = audio.enabled();
    if (!effects) audio.speak();
    // Mettre à jour les boutons sur place, sans remonter la scène.
    for (const el of document.querySelectorAll('[data-act="audio"]'))
      el.outerHTML = stage.audioButton();
    audio.cue("ring");
    return;
  }
  if (a === "dismiss") return dialog.close();
  if (a === "home" || a === "disconnected") {
    if (a === "home") signalTime(true);
    if (a === "home" && auth?.temporary && !auth.teacher) {
      try {
        await call({ ...auth, action: "logoutPlayer" });
      } catch (e) {
        if (!/expiré|introuvable/.test(e.message))
          toast("Accès local effacé. Déconnexion du serveur non confirmée.");
      }
      games.remove(auth);
    }
    access.reset();
    dialog.close();
    effects = false;
    audio.stop();
    sync = null;
    auth = null;
    data = null;
    page = "home";
    return render();
  }
  if (
    [
      "parties",
      "playerAccess",
      "leave",
      "leaveNow",
      "loadGame",
      "savedCode",
      "forgetGame",
      "forgetNow",
      "rotatePlayer",
      "rotateNow",
      "copyPlayer",
      "downloadPlayer",
      "qrPlayer",
    ].includes(a)
  )
    return myGames.act(a, i);
  if (a === "contest") return contest.create();
  if (a === "lex") return lex();
  if (a === "help") return help();
  if (
    [
      "join",
      "teacher",
      "resume",
      "resumeSolo",
      "solo",
      "create",
      "newSolo",
    ].includes(a)
  )
    return access.action(a, i);
  if (a === "about") return about(i);
  if (a === "hub" || a === "ranking") {
    return navigate(a === "hub" && data.teacher ? "teacher" : a);
  }
  if (data?.teacher) return admin.action(a, k);
  await player.action(a, i);
  // Dossier fermé : on reste dans la base, la caméra revient au joueur.
  if (a === "case" && page === "hub") tour.settle();
}
async function form(f) {
  const v = Object.fromEntries(new FormData(f)),
    a = f.dataset.form;
  if (["resumePlayer", "resumeTeacher", "join"].includes(a))
    return access.form(a, v, f);
  if (data?.teacher) return admin.form(a, v);
  return player.form(a, v, f);
}
bindNavigation(root, {
  action: (act) =>
    run(async () => {
      const ok = await sync?.flush();
      if (
        ok === false &&
        (act.startsWith("savedCode:") || act === "rotateNow" || act === "buy")
      ) {
        throw Error(
          "Synchronisation incomplète. Vérifiez la connexion avant de continuer.",
        );
      }
      if (
        ok === false &&
        act === "leaveNow" &&
        !confirm(
          "Les dernières modifications ne sont pas synchronisées. Quitter quand même ?",
        )
      )
        return;
      if (
        ok === false &&
        act === "home" &&
        auth?.temporary &&
        !confirm(
          "Les dernières modifications ne sont pas synchronisées. Quitter et effacer les données de cet onglet ?",
        )
      )
        return;
      return handle(act);
    }),
  submit: (f) =>
    run(async () => {
      await sync?.flush();
      return form(f);
    }),
});
// La sortie vers le catalogue est un vrai lien. Pendant une partie, elle passe
// d'abord par la fenêtre « Quitter la partie » (code de reprise, poste partagé).
root.addEventListener("click", (e) => {
  if (!e.target.closest("header a.exit") || !auth || offline) return;
  if (e.button || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  void run(async () => {
    await sync?.flush();
    return myGames.act("leave");
  });
});
// Raccourcis de l’enquête (décision D19) : C carnet, P porte-documents,
// M mission, F terrain ou fiche. Ils ne jouent ni dans un champ, ni avec une
// fenêtre ouverte, ni avec Ctrl, Alt ou Cmd. ZQSD, les flèches et E restent
// au déplacement dans la patrouille.
document.addEventListener("keydown", (e) => {
  if (e.altKey || e.ctrlKey || e.metaKey || e.repeat || dialog.open) return;
  if (e.target.closest?.("input, textarea, select, [contenteditable]")) return;
  if (page !== "dossier" && page !== "hub") return;
  const key = e.key.toLowerCase(),
    owner = page === "dossier" ? current : 0;
  // Chaque raccourci suppose la commande correspondante à l’écran.
  const has = (q) => main.querySelector(q);
  let act = null;
  if (key === "c" && has('[data-tool="notes"]')) act = "notes:" + owner;
  else if (key === "p" && has('[data-tool="docs"]')) act = "briefcase:" + owner;
  else if (page === "dossier" && key === "m" && has('[data-act="mission:' + current + '"]')) act = "mission:" + current;
  else if (page === "dossier" && key === "f" && has('[data-act="view:analyse"]'))
    act = view === "analyse" ? "view:terrain" : "verdict:" + current;
  if (!act) return;
  e.preventDefault();
  void handle(act);
});
root.addEventListener("change", (e) => {
  if (e.target.id !== "shared") return;
  sharedDevice = e.target.checked;
  render(false);
  $("#shared").focus({ preventScroll: true });
});
root.addEventListener("input", (e) => {
  const f = e.target.closest('form[data-form="verdict"]');
  if (f) {
    const values = Object.fromEntries(new FormData(f));
    if (sync) sync.draft(current, values);
    else save(draftKey(), values);
  }
});
function apply(fresh) {
  const changed =
    JSON.stringify(
      [data.status, data.open, data.me, data.cases, data.rules],
      (k, v) => (k === "time" ? undefined : v),
    ) !==
    JSON.stringify(
      [fresh.status, fresh.open, fresh.me, fresh.cases, fresh.rules],
      (k, v) => (k === "time" ? undefined : v),
    );
  if (
    changed ||
    JSON.stringify(data.progress) !== JSON.stringify(fresh.progress)
  )
    sync?.update(fresh);
  data = fresh;
  if (!changed || organises()) contest.update();
  if (organises()) return;
  if (changed) {
    if (effects && fresh.status === "live" && fresh.open.length)
      audio.cue("ring");
    if (page === "dossier" && !data.cases[current - 1]) page = "hub";
    const examId = Number(dialog.dataset.exam);
    if (
      data.status === "closed" ||
      (dialog.open && examId && !data.cases[examId - 1]?.exam?.next)
    )
      dialog.close();
    render(false);
  } else if ($("#board")) {
    if ($("#count")) $("#count").textContent = "Élèves · " + data.board.length;
    if (!$("#board").contains(document.activeElement))
      $("#board").innerHTML = board(page === "teacher");
  }
}
// Lien d’un défi, ou d’une séance de classe : le code est déjà saisi.
function follow() {
  const code = linked();
  if (!code) return;
  if (data) return unlink(), toast("Quittez d’abord votre partie, puis ouvrez de nouveau le lien.");
  contest
    .invite(code)
    .then((found) => found || access.action("join", code))
    .catch((e) => toast(e.message));
}
window.addEventListener("hashchange", follow);
const restore = JSON.parse(sessionStorage.getItem(prefix + "active") || "null");
if (
  !offline &&
  (location.hash === "#parties" || location.hash.startsWith("#reprendre="))
) {
  const code = location.hash.split("=")[1] || "";
  history.replaceState(null, "", location.pathname);
  render();
  myGames.open(code);
} else if (location.hash.startsWith("#rejoindre=") && !offline) {
  render();
  follow();
} else if (restore)
  enter({ ...restore.auth, action: "state" }, restore).catch((e) => {
    if (/expiré|introuvable/.test(e.message)) games.remove(restore.auth);
    auth = null;
    page = "home";
    render();
    toast(e.message);
  });
else render();
