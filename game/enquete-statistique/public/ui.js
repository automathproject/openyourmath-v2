import { clues, hintFor } from "./clues.js";
import * as audio from "./ambience.js";
import icons from "./icons.js";
import { call, offline } from "./access.js";
const $ = (s) => document.querySelector(s);
const root = $("#game");
const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const fr = (x, n = 4) =>
  typeof x === "number"
    ? x.toLocaleString("fr-FR", {
        maximumFractionDigits: n,
        useGrouping: false,
      })
    : String(x);
const val = (x) =>
  x > 0 && x < 0.0001 ? x.toExponential(3).replace(".", ",") : fr(x);
// Seuil de risque du dossier, tiré pour chaque élève et fourni par le serveur.
const threshold = (c) => fr(c.params.alpha * 100) + " %";
const parse = (x) => Number(String(x).trim().replace(",", "."));
const fmtTime = (t) =>
  Math.floor(t / 60000) +
  " min " +
  String(Math.floor(t / 1000) % 60).padStart(2, "0") +
  " s";
const date = (t) => new Date(t).toLocaleString("fr-FR");
const b = (act, label, icon = "", cls = "", attrs = "") =>
  `<button type="button" class="${cls}" data-act="${act}" ${attrs}>${icons[icon] || ""}${label}</button>`;
const submit = (label, icon = "Check") =>
  `<button class="primary" type="submit">${icons[icon]}${label}</button>`;
const title = [
  "",
  "Les pertes de matériel",
  "Dumont Armement",
  "Les alertes radar",
];
const topic = [
  "",
  "Cour de la base · Registres de nuit",
  "Stand de mesure · Contrôle du lot",
  "Station radar · Journal de veille",
];
const stories = [
  "",
  "Des radios, des jumelles et des batteries disparaissent lors des exercices de nuit. Je soupçonne la deuxième compagnie. Les registres justifient-ils cette accusation ?",
  "Le contrat fixe à 12 cm l’écart moyen maximal au centre à 100 m. Le fournisseur garantit la conformité du lot, mais le sergent en doute. Faut-il refuser la livraison ?",
  "Le manuel prévoit autant d’alertes à toute heure. Un analyste soupçonne une interférence à heure fixe. Avez-vous assez de preuves pour la signaler ?",
];
const instructions = [
  "",
  "Comparez les deux tableaux au seuil de {seuil}. Explorez la cour pour retrouver la fiche de service et vérifier les témoignages.",
  "Calculez l’intervalle bilatéral à 95 % sur les 20 premières mesures. Fixez ensuite la taille finale de votre échantillon avant de calculer la p-valeur. Au seuil de {seuil}, les mesures permettent-elles de conclure que la moyenne dépasse 12 cm ? L’écart-type de la population est inconnu.",
  "Les 120 alertes sont-elles réparties comme le prévoit le manuel ? Examinez les six tranches au seuil de {seuil} avant de conclure.",
];
const slots = [
  "0 h – 4 h",
  "4 h – 8 h",
  "8 h – 12 h",
  "12 h – 16 h",
  "16 h – 20 h",
  "20 h – 24 h",
];
const labels = {
  x: "Statistique du test",
  df: "Degrés de liberté",
  p: "p-valeur",
  x2: "Statistique · T2",
  df2: "Degrés de liberté · T2",
  p2: "p-valeur · T2",
  lo: "Borne basse (cm)",
  hi: "Borne haute (cm)",
  t: "Statistique du test",
  test: "Tableau 1",
  test2: "Tableau 2",
  cause: "Facteur explicatif",
  final: "Verdict",
  why: "Que permet un échantillon plus grand à seuil fixé ?",
  peak: "Signalement",
};
const opts = {
  test: {
    depend: "Rejeter l’indépendance",
    keep: "Ne pas rejeter l’indépendance",
  },
  cause: {
    company: "La compagnie",
    time: "Le créneau horaire",
    random: "Le hasard",
  },
  why: {
    alpha: "Augmenter le seuil de risque",
    power: "Mieux détecter un dépassement réel",
    truth: "Garantir une décision sans erreur",
  },
  peak: { none: "Rien à signaler", ...slots },
};
opts.test2 = opts.test;
const final = [
  null,
  {
    accuse: "Accuser la deuxième compagnie",
    clear: "Ne pas retenir l’accusation",
  },
  { accept: "Accepter le lot", reject: "Refuser le lot" },
  { reject: "Rejeter la loi uniforme", keep: "Ne pas rejeter la loi uniforme" },
];
const choice = (i, k, v) => (k === "final" ? final[i] : opts[k])[v];
const ids = [1, 2, 3],
  prefix = "enquete.v1.";
const save = (k, v) => localStorage.setItem(prefix + k, JSON.stringify(v));
const read = (k) => JSON.parse(localStorage.getItem(prefix + k) || "null");
const forget = (k) => localStorage.removeItem(prefix + k);
const credentials = () => read("accounts") || [];
let data = null,
  auth = null,
  page = "home",
  current = 1,
  selected = null,
  busy = false,
  tipTimer;
root.innerHTML =
  '<main></main><footer><div class="wrap"><a href="/">Catalogue des jeux</a> <span aria-hidden="true">·</span> <a href="https://openyourmath.org/" target="_blank" rel="noopener noreferrer">openyourmath.org</a> <span aria-hidden="true">–</span> <span>Mis à jour le <time datetime="2026-12-18">18 décembre 2026</time></span></div></footer><dialog aria-labelledby="modal-title"></dialog><div class="toast" role="status" hidden></div>';
const main = $("main"),
  dialog = $("dialog");
let dispose,
  effects = false;
const places = [
  "Bureau de la colonelle",
  "Cour de la base",
  "Stand de mesure",
  "Station radar",
];
const soundButton = () =>
  b(
    "sound",
    effects ? "Couper les effets" : "Effets sonores",
    effects ? "Volume2" : "VolumeX",
    "small",
  );
const notebookKey = (i) => auth.token + ".clues." + i;
const found = (i) =>
  (read(notebookKey(i)) || []).filter((id) => Object.hasOwn(clues[i], id));
const progress = (i) => found(i).length + "/" + Object.keys(clues[i]).length;
const notebookButton = (i) =>
  b(
    "notes:" + i,
    'Carnet <span data-count="' + i + '">' + progress(i) + "</span>",
    "BookOpen",
    "small",
  );
const visitView = (i) =>
  b("world:" + i, "Explorer en 3D", "Eye", "small") + notebookButton(i);
function line(i, id) {
  const clue = clues[i][id];
  const { name, text, person, topic } = clue;
  const record = data.cases[i - 1];
  const hint = topic && record ? hintFor(clue, record) : "";
  return (
    '<b class="gold">' +
    esc(name) +
    "</b> · " +
    (person ? "« " + esc(text) + " »" : esc(text)) +
    (hint
      ? '<details class="lead"><summary>Piste · ' +
        esc(topic) +
        "</summary><p>" +
        esc(hint) +
        "</p></details>"
      : "")
  );
}
function notes(i) {
  const ids = found(i);
  show(
    "Carnet · " + places[i],
    '<div class="kicker">Indices relevés · ' +
      progress(i) +
      "</div>" +
      (ids.length
        ? ids
            .map((id) => '<div class="entry">' + line(i, id) + "</div>")
            .join("")
        : "<p>Aucun indice pour le moment. Explorez les lieux pour interroger les témoins et examiner les objets.</p>") +
      '<div class="actions compact">' +
      b("world:" + i, "Explorer en 3D", "Eye", "primary") +
      b("flat:" + i, "Explorer en 2D", "ListChecks") +
      b("dismiss", "Retour", "FolderOpen") +
      "</div>",
    true,
  );
}
function speak(text) {
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  if (!audio.enabled() || !text) return;
  const voice = speechSynthesis
    .getVoices()
    .find((v) => v.localService && v.lang.startsWith("fr"));
  if (voice) {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "fr-FR";
    u.voice = voice;
    speechSynthesis.speak(u);
  }
}
const audioButton = () =>
  b(
    "audio",
    audio.enabled() ? "Couper le son" : "Activer le son",
    audio.enabled() ? "Volume2" : "VolumeX",
    "small",
  );
async function world(i, flat = false) {
  const c = i ? data.cases[i - 1] : null;
  const r = data.cases.filter((c) => c?.result).at(-1)?.result;
  const prompt =
    "Interrogez les personnages et examinez les objets en cliquant dessus.";
  show(
    places[i],
    `<div class="vista" style="--still:url(${i ? "d" + i : "base"}.webp)"><span>Chargement du décor…</span></div>
    <div class="discovery" role="status"><div class="kicker">Recherche d’indices</div><div class="witness">${prompt}</div></div>
    <div class="actions compact">${notebookButton(i)}<span id="mode">${b("flat:" + i, "Explorer en 2D", "ListChecks")}</span><span id="audio">${audioButton()}</span>${b("dismiss", "Retour", "FolderOpen", "primary")}</div>`,
    true,
  );
  dialog.classList.add("theater");
  const host = $(".vista");
  const seen = new Set(found(i));
  const describe = (id) => (seen.has(id) ? "✓ " : "") + clues[i][id].name;
  function inspect(id) {
    const status = $(".discovery .kicker");
    const message = $(".witness");
    if (!id) {
      status.textContent = "Rien à signaler ici";
      message.textContent = prompt;
      speak();
      return;
    }
    const fresh = !seen.has(id);
    if (fresh) {
      seen.add(id);
      save(notebookKey(i), [...new Set([...found(i), id])]);
      for (const count of root.querySelectorAll('[data-count="' + i + '"]'))
        count.textContent = progress(i);
      audio.cue("mark");
    }
    status.textContent = !fresh
      ? "Déjà dans le carnet"
      : seen.size === Object.keys(clues[i]).length
        ? "Dernier indice · Lieu exploré"
        : "Indice ajouté au carnet";
    message.innerHTML = line(i, id);
    const clue = clues[i][id];
    speak(clue.person ? clue.text : null);
  }
  function showFlat(fallback = false) {
    host.classList.add("flat");
    host.replaceChildren();
    for (const [id, clue] of Object.entries(clues[i])) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.innerHTML =
        icons[clue.person ? "UserRound" : "Eye"] + "<span></span>";
      const label = btn.querySelector("span");
      label.textContent = describe(id);
      btn.onclick = () => {
        inspect(id);
        label.textContent = describe(id);
      };
      host.append(btn);
    }
    host.querySelector("button").focus({ preventScroll: true });
    $(".witness").textContent =
      (fallback ? "3D indisponible. " : "") +
      "Choisissez une personne à interroger ou un objet à examiner.";
    $("#mode").innerHTML = fallback
      ? ""
      : b("world:" + i, "Explorer en 3D", "Eye");
  }
  if (flat) return showFlat();
  try {
    if (!window.WebGL2RenderingContext) throw Error();
    const { mount } = await import("./scene.js");
    if (!dialog.open || !host.isConnected) return;
    dispose = mount(
      host,
      {
        i,
        values: c?.values,
        done: data.me.done,
        remaining: data.remaining,
        approved: r?.correct && !r.failed.length && r.bonus,
      },
      audio.cue,
      { describe, inspect },
    );
  } catch {
    if (dialog.open && host.isConnected) showFlat(true);
  }
}
dialog.addEventListener("close", () => {
  concealCode();
  const secret = dialog.querySelector('input[name="secret"]');
  if (secret) secret.value = "";
  dispose?.();
  dispose = undefined;
  audio.stop();
  if ("speechSynthesis" in window) speechSynthesis.cancel();
});

function toast(msg) {
  const t = $(".toast");
  t.hidden = false;
  t.textContent = msg;
  clearTimeout(tipTimer);
  tipTimer = setTimeout(() => (t.hidden = true), 4200);
}
function show(heading, html, wide = false) {
  clearTimeout(concealTimer);
  if (dialog.open) speak();
  if (dispose) {
    dispose();
    dispose = undefined;
    audio.stop();
  }
  delete dialog.dataset.exam;
  dialog.className = wide ? "wide" : "";
  dialog.innerHTML = `<div class="row heading"><h2 id="modal-title">${heading}</h2>${b("dismiss", "", "X", "plain", 'aria-label="Fermer"')}</div>${html}<p class="error" role="alert"></p>`;
  if (!dialog.open) dialog.showModal();
  else dialog.querySelector("button")?.focus({ preventScroll: true });
  dialog.scrollTop = 0;
}
function error(msg) {
  if (dialog.open) dialog.querySelector(".error").textContent = msg;
  else toast(msg);
}
const nav =
  () => `<header><div class="wrap row">${page === "home" ? '<a class="brand plain" href="/" aria-label="Retour au catalogue des jeux">' : '<button class="brand plain" data-act="home" aria-label="Accueil de L’Enquête de la base">'}<img src="favicon.svg" alt=""><span><span class="gold">GAME·</span>OPENYOURMATH</span>${page === "home" ? "</a>" : "</button>"}<nav>
${page === "home" ? b("help", "<span>Règles du jeu</span>", "CircleHelp", "plain", 'aria-label="Règles du jeu"') : b("hub", "<span>" + (data.teacher ? "Séance" : "Bureau") + "</span>", "House", "plain", 'aria-label="Bureau"')}
${b("lex", "<span>Lexique</span>", "BookOpen", "plain", 'aria-label="Lexique"')}
${page === "home" ? (offline ? "" : b("teacher", "<span>Espace enseignant</span>", "GraduationCap", "ghost", 'aria-label="Espace enseignant"')) : b("ranking", "<span>Classement</span>", "Trophy", "ghost", 'aria-label="Classement"')}
</nav></div></header>`;
function cards(lobby = false) {
  return `<section class="files wrap"><div class="section-title">${icons.FolderOpen}<h2>Dossiers d’enquête</h2><i></i></div><div class="cards">${ids
    .map((i) => {
      const done = !lobby && data.cases[i - 1]?.result,
        locked =
          !lobby && !data.open.includes(i) && !done && data.status !== "closed";
      return `<button class="card ${locked ? "locked" : ""}" data-act="${lobby ? "about" : "case"}:${i}" style="--art:url('d${i}.webp')">
 <span class="tag">Dossier 0${i}</span>${locked ? '<span class="state">' + icons.LockKeyhole + " Fermé</span>" : done ? '<span class="state">' + icons.CircleCheck + " Traité</span>" : ""}
 <span class="cardtext"><strong>${title[i]}</strong><small>${topic[i]}</small></span></button>`;
    })
    .join("")}</div></section>`;
}
function home() {
  const resume = read("solo");
  return `<div class="landscape"></div>${nav()}<div class="wrap hero">
 <div class="kicker"><i></i> Jeu d’enquête statistique</div>
 <h1>L’enquête<br><em>de la base</em></h1>
 <p>Analysez les données, déjouez les pièges et rendez<br class="desktop"> votre verdict dans trois affaires militaires.</p>
 <div class="actions">${b(resume ? "resumeSolo" : "solo", resume ? "Reprendre en solo" : "Jouer en solo", "Play", "primary")}${offline ? "" : b("join", "Rejoindre une séance", "Users", "secondary")}</div>
 ${resume ? b("newSolo", "Nouvelle partie", "RotateCcw", "new plain") : ""}</div>${cards(true)}`;
}
function help() {
  show(
    "Règles du jeu",
    `<ol><li><b>Ouvrez un dossier.</b> En solo, terminez chaque enquête pour débloquer la suivante. En classe, l’enseignant décide de l’ordre.</li><li><b>Cherchez des indices.</b> Dans chaque lieu, cliquez sur les personnages et les objets. Ouvrez le carnet pour relire vos découvertes ou choisir l’exploration en 2D au clavier. Dépliez « Piste » sous un indice pour obtenir une aide facultative sans perdre de points. Les témoins peuvent se tromper.</li><li><b>Identifiez la méthode.</b> Examinez les relevés, puis proposez le nom du test adapté. Les essais sont sans pénalité. Le lexique est disponible en cas de doute.</li><li><b>Analysez vos données.</b> Copiez le tableau dans Excel ou LibreOffice. Effectuez vos calculs au seuil de risque indiqué dans le dossier : il varie d’un dossier et d’un élève à l’autre.</li><li><b>Rendez votre verdict.</b> Une décision est définitive. Une erreur de calcul entraîne une seule reprise (−${data?.rules.retry ?? 5} points). Les valeurs sont acceptées à 0,05 près, les p-valeurs des dossiers 2 et 3 à 0,01 près et les degrés de liberté doivent être exacts.</li>${data && !data.examTotal ? "" : "<li><b>Passez les examens de grade.</b> Après chaque verdict, la colonelle pose cinq questions dans son bureau. Une bonne réponse rapporte 5 points, soit 75 points au total. Chaque réponse est définitive.</li>"}<li><b>Montez en grade.</b> Les calculs, la décision et l’interprétation rapportent des points. En cas d’égalité, le moins d’erreurs de décision puis le meilleur temps l’emportent.</li></ol><p>En classe, pour récupérer votre place depuis un autre navigateur, fermez d’abord l’ancien et attendez 45 secondes avant de ressaisir le même nom.</p><p>Votre progression est enregistrée automatiquement. Utilisez le même navigateur pour reprendre.</p>`,
  );
}
const definitions = (entries) =>
  "<dl>" +
  Object.entries(entries)
    .map(([k, v]) => "<dt>" + k + "</dt><dd>" + v + "</dd>")
    .join("") +
  "</dl>";
function lex() {
  show(
    "Lexique",
    `<h3>Notions</h3>${definitions({
      "Hypothèse nulle (H₀)":
        "Modèle de référence soumis au test. Ne pas le rejeter ne prouve pas qu’il est vrai.",
      "Seuil α": "Risque maximal admis de rejeter à tort H₀. Il est indiqué dans la consigne de chaque dossier.",
      "p-valeur":
        "Sous H₀, probabilité d’obtenir une statistique au moins aussi extrême dans le sens du test.",
      "Khi deux d’adéquation":
        "Compare les effectifs observés d’une variable à leur répartition théorique.",
      "Khi deux d’indépendance":
        "Évalue le lien entre deux variables qualitatives dans un tableau croisé.",
      "Test de comparaison de deux moyennes":
        "Compare les moyennes de deux populations à partir de deux échantillons.",
      "Degrés de liberté":
        "Nombre de valeurs pouvant varier indépendamment des contraintes du modèle.",
      "Effectif attendu (ou théorique)":
        "Effectif qu’on prévoirait dans une case si le modèle de H₀ était exact. Il n’est pas forcément entier : on le garde exact.",
      "Statistique de test":
        "Nombre calculé sur les données qui mesure l’écart au modèle de H₀, par exemple une somme de contributions (observé − attendu)² / attendu.",
      "Valeur critique":
        "Seuil que la statistique de test ne dépasse qu’avec une probabilité α sous H₀. Au-delà, on rejette H₀.",
      "Quantile d’ordre q":
        "Valeur que la variable ne dépasse qu’avec une probabilité q. Le quantile d’ordre 0,975 laisse 2,5 % à sa droite.",
      "Test unilatéral ou bilatéral":
        "Un test unilatéral ne cherche un écart que d’un côté (moyenne trop grande, par exemple). Un test bilatéral rejette des deux côtés et partage α entre les deux extrémités.",
      "Écart-type corrigé s":
        "Écart-type estimé sur un échantillon en divisant la somme des carrés des écarts par n − 1 au lieu de n.",
      "Intervalle de confiance à 95 %":
        "Sur de nombreux échantillons, environ 95 % des intervalles construits ainsi contiendraient le vrai paramètre.",
      "Test de Student":
        "Compare une moyenne à une référence lorsque la dispersion de la population est inconnue.",
      "Erreur de première espèce": "Rejeter H₀ alors qu’elle est vraie.",
      "Erreur de seconde espèce": "Ne pas rejeter H₀ alors qu’elle est fausse.",
      Puissance:
        "Probabilité de rejeter H₀ pour une alternative donnée. Elle vaut 1 − β, où β est le risque de seconde espèce.",
      "Facteur de confusion":
        "Variable liée aux deux phénomènes comparés, susceptible d’expliquer une association.",
    })}<h3>Au tableur</h3><p>Fonctions de LibreOffice Calc et d’Excel en français. Le nom anglais est entre parenthèses. Séparez les arguments par un point-virgule.</p>${definitions({
      "Moyenne et écart-type corrigé":
        "<code>MOYENNE(plage)</code> et <code>ECARTYPE.STANDARD(plage)</code> (STDEV.S).",
      "Valeur critique d’un khi deux":
        "<code>LOI.KHIDEUX.INVERSE.DROITE(α; ddl)</code> (CHISQ.INV.RT) laisse α à droite : 0,05 pour un seuil de 5 %, 0,01 pour 1 %.",
      "p-valeur d’un khi deux":
        "<code>LOI.KHIDEUX.DROITE(statistique; ddl)</code> (CHISQ.DIST.RT) donne la probabilité à droite.",
      "Quantile de Student pour un intervalle à 95 %":
        "<code>LOI.STUDENT.INVERSE.BILATERALE(0,05; ddl)</code> (T.INV.2T) donne le quantile d’ordre 0,975.",
      "p-valeur d’un test de Student":
        "À droite : <code>LOI.STUDENT.DROITE(t; ddl)</code> (T.DIST.RT). À gauche : <code>LOI.STUDENT.N(t; ddl; VRAI)</code> (T.DIST). Bilatéral : <code>LOI.STUDENT.BILATERALE(ABS(t); ddl)</code> (T.DIST.2T). Choisissez selon H₁.",
      "Racine carrée": "<code>RACINE(x)</code> (SQRT).",
    })}`,
  );
}
function login(teacher) {
  const accounts = credentials().filter((a) => a.teacher === teacher);
  const saved = accounts.length
    ? '<h3>Sur ce navigateur</h3><div class="actions compact">' +
      accounts
        .map((a) =>
          b(
            "resume:" + credentials().findIndex((x) => x.token === a.token),
            esc(a.code + (teacher ? "" : " · " + a.name)),
            "RotateCcw",
          ),
        )
        .join("") +
      "</div><hr>"
    : "";
  const codeField =
    '<label>Code de séance<input name="code" maxlength="6" minlength="6" required style="text-transform:uppercase" autocapitalize="characters" placeholder="6 caractères" spellcheck="false"></label>';
  if (!teacher)
    return show(
      "Rejoindre une séance",
      saved +
        `<form data-form="join">${codeField}<label>Nom ou pseudonyme<input name="name" maxlength="32" required placeholder="Votre nom"></label>${submit("Rejoindre", "Users")}</form>`,
    );
  show(
    "Espace enseignant",
    saved +
      `
 <p>Partagez le code avec votre classe et ouvrez les dossiers à votre rythme. Chaque élève mène sa propre enquête.</p>
 ${b("create", "Créer une séance", "Plus", "primary")}
 <hr>
 <h3>Reprendre avec mes codes</h3>
 <p>Sur le premier poste, ouvrez « Accès enseignant » dans le tableau de bord pour obtenir le code confidentiel.</p>
 <form data-form="resumeTeacher" autocomplete="off">
 ${codeField}
 <label>Code confidentiel enseignant<input name="secret" type="password" maxlength="32" minlength="12" placeholder="12 caractères, avec ou sans tirets" required autocomplete="off" spellcheck="false" autocapitalize="characters"></label>
 <label class="check"><input type="checkbox" name="remember">Mémoriser l’accès sur ce poste personnel</label>
 ${submit("Reprendre la séance", "LockKeyhole")}
 </form>`,
  );
}
let concealTimer;
function concealCode() {
  clearTimeout(concealTimer);
  const field = dialog.querySelector("#private-code");
  if (!field) return;
  field.textContent = "••••-••••-••••";
  const actions = dialog.querySelector("#private-actions");
  actions.innerHTML = b("revealCode", "Afficher le code", "Eye", "small");
}
function teacherAccessPanel(renewed = false) {
  show(
    "Accès enseignant",
    `
 <p>Sur l’autre poste, ouvrez ce même site, puis « Espace enseignant » et « Reprendre avec mes codes ».</p>
 <div class="access-box">
 <div class="kicker">Code de séance · à partager</div><strong>${esc(data.code)}</strong>
 <hr>
 <div class="kicker">Code confidentiel · enseignant</div>
 <p>Arrêtez la projection avant de l’afficher. Toute personne disposant des deux codes peut piloter la séance.</p>
 ${renewed ? '<p class="gold" role="status">Code renouvelé. Les autres accès enseignants ont été déconnectés.</p>' : ""}
 <output id="private-code"></output>
 <div id="private-actions" class="actions compact"></div></div>
 <div class="actions compact">${b("renewCode", "Renouveler le code", "RotateCcw")}${b("dismiss", "Retour", "FolderOpen", "primary")}</div>`,
  );
  concealCode();
}
async function revealCode() {
  const field = dialog.querySelector("#private-code");
  const { secret } = await call({ ...auth, action: "teacherCode" });
  if (!dialog.open || !field?.isConnected || document.hidden) return;
  field.textContent = secret;
  dialog.querySelector("#private-actions").innerHTML =
    b("hideCode", "Masquer", "LockKeyhole") + b("copySecret", "Copier", "Copy");
  concealTimer = setTimeout(concealCode, 30000);
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) concealCode();
});
function forgetAccess(key) {
  save(
    "accounts",
    credentials().filter((a) => a.token !== key.token),
  );
}
function about(i) {
  show(
    "Dossier 0" + i,
    `<img class="scene" src="d${i}.webp" alt=""><h2>${title[i]}</h2><p class="gold">${topic[i]}</p><p>${stories[i]}</p><p>En solo, les dossiers s’ouvrent dans l’ordre. En classe, suivez les consignes de votre enseignant.</p><div class="actions">${b(read("solo") ? "resumeSolo" : "solo", read("solo") ? "Reprendre en solo" : "Jouer en solo", "Play", "primary")}${offline ? "" : b("join", "Rejoindre", "Users")}</div>`,
  );
}
function identity() {
  return `<div class="row identity"><div><div class="kicker">${data.solo ? "Partie solo" : "Séance " + data.code}</div><h2>${esc(data.me.name)}</h2></div><div class="medal">${icons.Medal}<div>${data.me.grade}<strong>${data.me.score} pts</strong></div></div></div>`;
}
function hub() {
  const closed = data.status === "closed",
    waiting = data.status === "waiting";
  return `<div class="wrap">${identity()}<section class="brief"><div class="kicker">Bureau de la colonelle</div><h1>${closed ? "Séance terminée" : waiting ? "En attente du départ" : data.me.done === 3 && data.me.examDone === data.examTotal ? "Enquêtes terminées" : "Vos missions"}</h1>
 <p>${closed ? "Les scores sont figés. Vous pouvez relire vos dossiers." : waiting ? "La séance démarrera dès que l’enseignant donnera le signal." : data.me.done === 3 ? (data.me.examDone < data.examTotal ? "Vos trois verdicts sont enregistrés. Terminez les examens de grade encore ouverts." : "Vos trois verdicts sont enregistrés. Retrouvez vos corrections dans chaque dossier.") : "Ouvrez un dossier pour recevoir vos instructions. Préparez votre tableur."}</p>
 ${
   data.examTotal && data.me.done
     ? `<div class="actions compact exams"><b>Examens de grade · ${data.me.examPoints} / 75 pts</b>${ids
         .map((i) => {
           const e = data.cases[i - 1]?.exam;
           return e?.next
             ? b(
                 "exam:" + i,
                 "Dossier " + i + " · " + e.history.length + "/5",
                 "GraduationCap",
                 "primary",
               )
             : e?.history.length
               ? b("review:" + i, "Bilan " + i, "BookOpen")
               : "";
         })
         .join("")}</div>`
     : ""
 }
 <div class="actions">${visitView(0)}${soundButton()}${b("help", "Règles du jeu", "CircleHelp", "plain")}</div></section></div>${cards()}`;
}
function tables(i, c) {
  if (i === 1)
    return [
      [
        "Tableau 1 · Compagnie et issue",
        ["Compagnie", "Perdu", "Non perdu"],
        ...c.company.map((r, j) => ["Compagnie " + (j + 1), ...r]),
      ],
      [
        "Tableau 2 · Créneau et issue",
        ["Créneau", "Perdu", "Non perdu"],
        ...c.time.map((r, j) => [
          ["22 h – 0 h", "0 h – 2 h", "2 h – 4 h", "4 h – 6 h"][j],
          ...r,
        ]),
      ],
    ];
  if (i === 2)
    return [
      [
        "Écarts au centre",
        ["N°", "Écart (cm)"],
        ...c.values.map((x, j) => [j + 1, x]),
      ],
    ];
  return [
    [
      "Journal des alertes",
      ["Tranche horaire", "Nombre d’alertes"],
      ...c.counts.map((n, j) => [slots[j], n]),
    ],
  ];
}
function tableMarkup(i, c, tools = true) {
  return tables(i, c)
    .map(
      ([name, ...rows], j) =>
        `<div class="tablebox"><h3>${name}</h3><div class="scroll"><table><thead><tr>${rows[0].map((x) => "<th>" + x + "</th>").join("")}</tr></thead><tbody>${rows
          .slice(1)
          .map(
            (row) =>
              "<tr>" +
              row.map((x) => "<td>" + fr(x) + "</td>").join("") +
              "</tr>",
          )
          .join(
            "",
          )}</tbody></table></div>${tools ? `<div class="actions compact">${b("copy:" + j, "Copier", "Copy")}${b("csv:" + j, "Télécharger en CSV", "Download")}</div>` : ""}</div>`,
    )
    .join("");
}
function sample(c) {
  // Paramètres publics du dossier, fournis par le serveur (engine/cases/batch.js).
  const { power: powers, sizes, defective, sigma } = c.params,
    n = c.values.length,
    power = powers[n],
    { cost, truth, fine2 } = data.rules;
  const canBuy =
    n < sizes.max &&
    !c.result &&
    !c.retry &&
    data.remaining >= cost &&
    data.status === "live";
  return `<aside class="sample"><div class="row"><strong>${n} mesures sur ${sizes.max}</strong><span>Réserve · ${data.remaining} pts</span></div><div class="meter"><div style="width:${power}%"></div></div>
  <b>Puissance estimée à ${power} %</b> au seuil de ${threshold(c)}, pour μ = ${defective} cm et σ = ${fr(sigma)} cm.
  ${
    c.result
      ? ""
      : `<p>La réserve restante s’ajoute à votre score. Une décision conforme à la qualité réelle du lot rapporte ${truth} pts. Une erreur coûte ${fine2} pts.</p>
  ${
    canBuy
      ? `<p>À ${n + sizes.step} mesures, la puissance passe à ${powers[n + sizes.step]} %. Sur votre série, la p-valeur peut aussi bien monter que baisser.</p>
  ${b("buy", "10 mesures de plus · −" + cost + " pts", "Plus")}`
      : ""
  }`
  }
  </aside>`;
}
function compareSteps(c) {
  if (!c.steps || c.steps.length < 2) return "";
  const { power: powers, defective, sigma } = c.params;
  const rise = c.steps.findIndex(
    (step, j) => j > 0 && step.p > c.steps[j - 1].p,
  );
  const example =
    rise > 0
      ? `Entre ${c.steps[rise - 1].n} et ${c.steps[rise].n} mesures, votre p-valeur a augmenté. Cela peut arriver même quand la puissance augmente.`
      : "Sur cette série, la p-valeur n’a pas augmenté. Une autre série aurait pu donner une hausse.";
  return `<h3>Évolution de votre échantillon</h3><div class="scroll"><table><thead><tr><th>Mesures</th><th>Puissance¹</th><th>p-valeur</th><th>Test à ${threshold(c)}</th></tr></thead><tbody>${c.steps.map(({ n, p, decision }) => `<tr><td>${n}</td><td>${powers[n]} %</td><td>${val(p)}</td><td>${final[2][decision]}</td></tr>`).join("")}</tbody></table></div>
  <small>¹ Puissance estimée au seuil de ${threshold(c)} pour μ = ${defective} cm et σ = ${fr(sigma)} cm.</small>
  <p>${example} La puissance estime la fréquence de détection d’un dépassement réel pour des lots de moyenne ${defective} cm. La p-valeur dépend des mesures observées. Seule la dernière ligne compte pour votre test.</p>`;
}
function field(key, caption = labels[key]) {
  return `<label>${caption}<input name="${key}" required placeholder="Votre valeur" inputmode="decimal" autocomplete="off"></label>`;
}
function select(k, text, i) {
  const list = k === "final" ? final[i] : opts[k];
  return `<label>${text}<select name="${k}" required><option value="">Choisir…</option>${Object.entries(
    list,
  )
    .map(([v, s]) => `<option value="${v}">${s}</option>`)
    .join("")}</select></label>`;
}
const draftKey = () => auth.token + "." + current;
function mystery(i, method) {
  return `<form data-form="method">
 <div class="kicker">${icons.LockKeyhole} Énigme · Dossier 0${i}</div>
 <h2>Quelle méthode choisir ?</h2>
 <p>« Observez les données et la question posée. Quel test statistique utiliseriez-vous${i === 1 ? " pour les deux tableaux" : ""} ? »</p>
 ${method.hint ? `<p class="method-hint" role="status"><b>Indice de la colonelle</b><br>${esc(method.hint)}</p>` : ""}
 <label>Nom du test<input required maxlength="120" type="text" name="method" autocomplete="off" placeholder="Votre proposition" aria-describedby="method-help"></label>
 <p id="method-help">Indiquez seulement le nom et le type du test. Vous pouvez réessayer sans perdre de points.${method.revealable ? "" : " Après trois essais, vous pourrez demander la réponse à la colonelle (−" + data.rules.reveal + " pts au verdict)."}</p>
 <div class="actions compact">${submit("Vérifier la méthode")}${b("lex", "Lexique", "BookOpen", "plain")}${method.revealable ? b("reveal", "Demander la réponse · −" + data.rules.reveal + " pts", "Eye", "plain") : ""}</div></form>`;
}
function verdict(i, c) {
  if (c.method && !c.method.solved) return mystery(i, c.method);
  const guidance =
    i === 1
      ? "Pour chaque tableau, comparez la statistique calculée à la valeur critique au seuil de " + threshold(c) + "."
      : "Utilisez des p-valeurs entre 0 et 1. Les virgules et les points sont acceptés.";
  const part = (k) =>
    `<h3>Tableau ${k || 1} · ${k ? "Créneau" : "Compagnie"}</h3><div class="fields two">${field("x" + k, "Statistique du test")}${field("df" + k, "Degrés de liberté")}</div>${select("test" + k, "Décision au seuil de " + threshold(c), i)}`;
  return `<form data-form="verdict">${c.method?.revealed ? '<div class="kicker method-ok">' + icons.Eye + " Méthode révélée · " + esc(c.method.name) + " (−" + data.rules.reveal + " pts)</div>" : c.method?.solved ? '<div class="kicker method-ok">' + icons.CircleCheck + " Méthode identifiée</div>" : ""}<h2>Fiche de verdict</h2>${c.retry && !c.retry.failed.length ? '<p class="notice">Vos quatre calculs sont corrects. Confirmez sans pénalité. Vos décisions sont figées.</p>' : c.retry ? '<p class="notice">Reprise unique (−' + data.rules.retry + " points). Vérifiez ces calculs : " + c.retry.failed.map((k) => labels[k]).join(", ") + ". Vos décisions sont figées.</p>" : "<p>" + guidance + "</p>"}
 ${i === 1 ? part("") + part("2") + select("cause", "Quel facteur explique le mieux les pertes ?", i) + select("final", "Votre verdict", i) : i === 2 ? `<h3>Intervalle à 95 % · 20 premières mesures</h3><div class="fields two">${field("lo")}${field("hi")}</div><h3>Décision · ${c.values.length} mesures</h3><div class="fields two">${field("t")}${field("p")}</div>${select("final", "Votre verdict", i)}${select("why", labels.why, i)}` : `<div class="fields">${field("x")}${field("df")}${field("p")}</div>${select("final", "Décision au seuil de " + threshold(c), i)}${select("peak", "Quelle tranche signaler selon sa contribution à la statistique ?", i)}`}
 <p>Votre décision sera définitive.${c.retry ? "" : " Une seule reprise des calculs est possible (−" + data.rules.retry + " pts)."}</p>${submit(c.retry ? "Valider la reprise" : "Rendre mon verdict", "ShieldCheck")}</form>`;
}
function answers(c, i) {
  const sol = c.answer,
    r = c.result;
  return `<div class="scroll"><table><thead><tr><th>Élément</th>${r ? "<th>Réponse</th>" : ""}<th>Attendu</th></tr></thead><tbody>${[
    "numbers",
    "choices",
  ]
    .map((type) =>
      Object.entries(sol[type])
        .map(([k, v]) => {
          const convert = (y) =>
            type === "numbers" ? val(y) : choice(i, k, y);
          const wrong =
            r &&
            (type === "numbers" ? r.failed.includes(k) : r.choices[k] !== v);
          return (
            "<tr><td>" +
            labels[k] +
            "</td>" +
            (r
              ? '<td class="' +
                (wrong ? "bad" : "good") +
                '">' +
                convert(r[type][k]) +
                "</td>"
              : "") +
            "<td>" +
            convert(v) +
            "</td></tr>"
          );
        })
        .join(""),
    )
    .join(
      "",
    )}</tbody></table></div>${i === 2 ? "<p>Moyenne réelle du lot : " + sol.truth + " cm.</p>" : ""}`;
}
function examLink(i, exam) {
  if (!exam) return "";
  const n = exam.history.length;
  return `<div class="exam-link"><div class="row"><strong class="gold">Examen de grade</strong><b>${exam.points} / ${exam.total * 5} pts</b></div>
 ${exam.next ? "<p>La colonelle vous attend dans son bureau. Une seule tentative par question, 5 points par bonne réponse.</p>" : ""}
 <div class="actions compact">${exam.next ? b("exam:" + i, n ? "Reprendre · " + n + " / " + exam.total : "Passer l’examen", "GraduationCap", "primary") : ""}
 ${n ? b("review:" + i, "Relire les réponses · " + n + "/" + exam.total, "BookOpen") : ""}
 ${!exam.next && n < exam.total ? "<small>Examen fermé</small>" : ""}</div></div>`;
}
function examFeedback(item) {
  return `<div class="exam-feedback"><strong class="${item.delta ? "gold" : "bad"}">${item.delta ? "Bonne réponse · +5 pts" : "Réponse incorrecte · 0 pt"}</strong>
 ${item.delta ? "" : "<p>Réponse choisie · " + esc(item.selected) + "</p>"}
 <p><b>Réponse attendue</b> · ${esc(item.correct)}</p><p>${esc(item.explanation)}</p></div>`;
}
function examHistory(exam) {
  if (!exam?.history.length) return "";
  return (
    `<h3>Examen de grade · ${exam.points} / ${exam.total * 5} pts</h3>` +
    exam.history
      .map(
        (item, k) =>
          `<details class="exam-review"><summary>${k + 1}. ${esc(item.question)} <b class="${item.delta ? "gold" : "bad"}"> · ${item.delta} pts</b></summary>${examFeedback(item)}</details>`,
      )
      .join("")
  );
}
async function openExam(i) {
  if (!data.cases[i - 1]?.exam?.next) return;
  show(
    "Examen de grade · Dossier 0" + i,
    `<div class="exam-layout"><aside>
 <div class="vista exam-office" style="--still:url(base.webp)" aria-hidden="true"></div>
 <div class="exam-caption"><div class="kicker">Bureau de la colonelle</div><p id="reaction"></p><strong id="exam-score"></strong></div>
 </aside><section id="exam-body" tabindex="-1"></section></div>`,
    true,
  );
  dialog.dataset.exam = i;
  dialog.classList.add("exam");
  fillExam(i);
  const host = $(".exam-office");
  if (!window.WebGL2RenderingContext) return;
  try {
    const { mount } = await import("./scene.js");
    if (!dialog.open || !host.isConnected) return;
    dispose = mount(
      host,
      { i: 0, done: data.me.done, portrait: true },
      audio.cue,
    );
  } catch {
    host.replaceChildren();
  }
}
function fillExam(i, feedback = false) {
  const exam = data.cases[i - 1].exam;
  const { next, history, total, points } = exam;
  const last = history.at(-1),
    n = history.length;
  const step = feedback ? n : n + 1;
  const body = $("#exam-body");
  $("#reaction").textContent = feedback
    ? last.delta
      ? "« Bon travail, officier. »"
      : "« Reprenez votre cours. »"
    : "« Une seule réponse par question. Prenez le temps de réfléchir. »";
  $("#exam-score").textContent =
    points + " / " + total * 5 + " pts · " + data.me.grade;
  const progress = `<div class="row"><div class="kicker">Question ${step} / ${total}</div><b>${data.me.score} pts au total</b></div>
 <div class="exam-progress" aria-hidden="true">${Array.from({ length: total }, (_, j) => '<i class="' + (j < n ? (history[j].delta ? "right" : "wrong") : j === step - 1 ? "active" : "") + '"></i>').join("")}</div>`;
  if (feedback) {
    body.innerHTML =
      progress +
      `<h3>${esc(last.question)}</h3>${examFeedback(last)}
  <div class="actions compact">${next ? b("nextQuestion:" + i, "Question suivante", "ChevronRight", "primary") : b("review:" + i, "Bilan de l’examen", "BookOpen", "primary")}${b("dismiss", "Retour au dossier")}</div>`;
    if (last.delta) $(".exam-office").dispatchEvent(new Event("nod"));
    if (effects) audio.cue(last.delta ? "stamp" : "mark");
  } else {
    body.innerHTML =
      progress +
      `<form data-form="exam" data-case="${i}" data-id="${esc(next.id)}">
  <fieldset><legend>${esc(next.question)}</legend>
  ${next.options.map((option, j) => `<label class="exam-option"><input name="choice" type="radio" value="${j}" required><b>${"ABCD"[j]}</b><span>${esc(option)}</span></label>`).join("")}</fieldset>
  ${submit("Valider ma réponse")}<small>Une seule tentative · 5 pts</small></form>`;
  }
  dialog.querySelector(".error").textContent = "";
  body.focus({ preventScroll: true });
  dialog.scrollTop = 0;
}
function reviewExam(i) {
  const exam = data.cases[i - 1].exam;
  show(
    "Bilan · " + title[i],
    examHistory(exam) +
      `<div class="actions compact">${exam.next ? b("exam:" + i, "Reprendre l’examen", "GraduationCap", "primary") : nextCase(i)}${b("dismiss", "Fermer")}</div>`,
    true,
  );
}
function nextCase(i) {
  return i < 3 && data.open.includes(i + 1)
    ? b("case:" + (i + 1), "Dossier suivant", "FolderOpen", "primary")
    : b("hub", "Retour au bureau", "House", "primary");
}

function correction(i, c) {
  const r = c.result;
  const explanation =
    i === 1
      ? "Les deux tests rejettent l’indépendance. La deuxième compagnie assure davantage de gardes dans les créneaux à risque. Dans ce registre simulé, seul le créneau modifie le risque de perte. Les tableaux seuls ne prouvent pas la cause des pertes. Faute de preuves suffisantes, on ne retient pas l’accusation."
      : i === 2
        ? (r.truth
            ? "Votre décision correspond à la qualité réelle du lot."
            : c.answer.truth > c.params.limit
              ? "Erreur de seconde espèce : vous avez accepté un lot non conforme."
              : "Erreur de première espèce : vous avez refusé un lot conforme.") +
          " Un test correctement mené peut se tromper. À seuil fixé, un échantillon plus grand augmente ici la puissance sans garantir une p-valeur plus faible. La borne inférieure de l’intervalle bilatéral à 95 % correspond à un test unilatéral à 2,5 %, et non au test unilatéral à " + threshold(c) + " de votre dossier."
        : c.answer.choices.final === "keep"
          ? "Le pic visible est compatible avec les fluctuations d’un tirage uniforme. Le test ne justifie pas de signalement. Il ne prouve pas l’uniformité."
          : "Le test rejette l’uniformité. La tranche " +
            slots[c.answer.choices.peak] +
            " contribue le plus au khi deux. Le scénario simulé comportait bien une interférence.";
  return `<div class="stamp">Verdict enregistré</div><div class="row"><h2>Rapport de la colonelle</h2><strong class="gold">${r.delta > 0 ? "+" : ""}${r.delta} pts</strong></div><h3>${r.correct && !r.failed.length && r.bonus ? "« Bon travail, officier. »" : "« Reprenez le dossier. »"}</h3>${c.method?.name ? "<strong>Méthode · " + esc(c.method.name) + "</strong>" : ""}<p>${explanation}</p>${examLink(i, c.exam)}${i === 2 ? compareSteps(c) : ""}${answers(c, i)}
 ${Object.entries(r.breakdown)
   .map(
     ([label, v]) =>
       '<div class="row"><span>' +
       (i === 2 && label === "Enquête" ? "Taille de l’échantillon" : label) +
       "</span><b>" +
       (v > 0 ? "+" : "") +
       v +
       " pts</b></div>",
   )
   .join("")}<hr>
 ${c.exam?.next ? b("exam:" + i, "Examen de grade", "GraduationCap", "primary") : nextCase(i)}`;
}
function dossier() {
  const i = current,
    c = data.cases[i - 1];
  if (!c || (!data.open.includes(i) && !c.result && data.status !== "closed"))
    return hub();
  return `<div class="wrap">${identity()}<div class="briefing" style="--art:url(d${i}.webp)"><div class="kicker">Dossier 0${i} · Mission de la colonelle</div><h1>${title[i]}</h1><p>« ${stories[i]} »</p><div class="actions compact scene-actions">${visitView(i)}${b("world:0", "Bureau en 3D", "House", "small")}${soundButton()}</div></div>
 <div class="work"><section class="panel"><h2>Données de l’enquête</h2><p>${instructions[i].replaceAll("{seuil}", threshold(c))}</p>
 <p>Ne faites aucun arrondi dans les calculs intermédiaires. Donnez les résultats finaux à <strong>3 décimales</strong>.${i === 2 ? "" : " Indiquez les degrés de liberté en nombres entiers."}</p>
 ${i === 2 ? sample(c) : ""}
 ${tableMarkup(i, c)}
 ${i === 2 ? '<label class="check"><input id="comma" type="checkbox" checked>Copier avec une virgule décimale</label>' : ""}</section>
 <section class="panel">${c.result ? correction(i, c) : data.status === "closed" ? "<h2>Séance terminée</h2><p>Vous n’avez pas rendu de verdict.</p>" : verdict(i, c)}</section></div></div>`;
}
function hydrate() {
  const f = $('[data-form="verdict"]');
  if (!f) return;
  const retry = data.cases[current - 1].retry,
    draft = { ...retry?.numbers, ...read(draftKey()), ...retry?.choices };
  for (const el of f.elements)
    if (el.name) {
      if (draft[el.name] !== undefined)
        el.value =
          typeof draft[el.name] === "number"
            ? fr(draft[el.name], 10)
            : draft[el.name];
      if (el.tagName === "SELECT" && retry) el.disabled = true;
    }
}
function board(admin = false) {
  return `<div class="scroll"><table><thead><tr><th>Rang</th><th>Enquêteur</th><th>Grade</th><th>Points</th><th>Dossiers</th>${data.examTotal ? "<th>QCM</th>" : ""}<th>Erreurs</th><th>Temps</th>${admin ? "<th>Suivi</th>" : ""}</tr></thead><tbody>${data.board.map((p, j) => `<tr><td class="gold">${j + 1}</td><td><strong>${esc(p.name)}</strong></td><td>${p.grade}</td><td>${p.score}</td><td>${p.done} / 3${admin && p.done < 3 ? " · N° " + p.current : ""}</td>${data.examTotal ? `<td>${p.examDone}/${data.examTotal} · ${p.examPoints} pts</td>` : ""}<td>${p.errors}</td><td>${fmtTime(p.time)}</td>${admin ? "<td>" + b("manage:" + p.id, "Détails", "Eye", "small") + "</td>" : ""}</tr>`).join("")}</tbody></table>${!data.board.length ? "<p>En attente des premiers enquêteurs.</p>" : ""}</div>`;
}
const status = () =>
  ({ waiting: "En attente", live: "En cours", closed: "Terminée" })[
    data.status
  ];
function ranking() {
  return `<div class="wrap projection"><div class="row brief"><div><div class="kicker">${data.solo ? "Partie solo" : "Séance " + data.code + " · " + status()}</div><h1>Classement</h1></div>${b("hub", "Retour", "House")}</div><div id="board">${board()}</div><p>À égalité de points, le moins d’erreurs de décision l’emporte, puis le temps le plus court.</p></div>`;
}
function teacher() {
  const closed = data.status === "closed",
    waiting = data.status === "waiting";
  return `<div class="wrap"><div class="row identity teacher-identity"><div><div class="kicker">Code de séance · ${status()}</div><div class="big">${data.code} ${b("code", "", "Copy", "plain", 'aria-label="Copier le code"')}</div></div>
 <div class="actions compact">${b("teacherAccess", "Accès enseignant", "LockKeyhole")}${b("quitTeacher", "Déconnecter ce poste", "LogOut", "plain")}${waiting ? b("rules", "Barème", "Settings2") + b("start", "Démarrer la séance", "Play", "primary") : closed ? b("court", "Ouvrir le tribunal", "Gavel", "primary") : b("close", "Clore la séance", "LockKeyhole")}</div></div>
 <section class="panel"><h2>Dossiers</h2>${waiting ? "<p>Le premier dossier s’ouvrira au démarrage. Vous pourrez ensuite ouvrir ou refermer chaque dossier.</p>" : ""}<div class="actions toggle compact">${ids.map((i) => b("toggle:" + i, i + " · " + title[i], data.open.includes(i) ? "FolderOpen" : "LockKeyhole", data.open.includes(i) ? "on" : "", closed || waiting ? "disabled" : "")).join("")}</div>
 ${!closed && !waiting ? "<small>Cliquez sur un dossier pour modifier son accès. Les verdicts rendus restent consultables.</small>" : ""}</section>
 <div class="row"><h2 id="count">Élèves · ${data.board.length}</h2><div class="actions compact">${b("ranking", "Projeter le classement", "Monitor")}${b("export", "Exporter en CSV", "Download")}${b("log", "Journal", "ClipboardList")}</div></div>
 <div class="panel" id="board">${board(true)}</div>${closed ? "<p>Résultats accessibles en lecture seule pendant 30 jours.</p>" : ""}</div>`;
}
const ruleNames = {
  base1: "Tests du dossier 1",
  base2: "Test du dossier 2",
  base3: "Test du dossier 3",
  bonus1: "Cause identifiée",
  bonus2: "Explication de la puissance",
  bonus3: "Signalement juste",
  fine1: "Accusation à tort",
  fine2: "Erreur sur le lot",
  fine3: "Fausse alerte",
  truth: "Qualité du lot identifiée",
  budget: "Réserve initiale",
  cost: "Coût de 10 mesures",
  retry: "Coût de la reprise",
  reveal: "Méthode révélée",
  g1: "Lieutenant",
  g2: "Capitaine",
  g3: "Commandant",
  g4: "Lieutenant-colonel",
  g5: "Colonel",
};
function rules() {
  show(
    "Barème et grades",
    `<form data-form="rules"><p>Valeurs en points. Entrez les pénalités en valeur positive. Deux achats au maximum. Le barème sera figé au démarrage.</p>${data.examTotal ? "<p>Les trois examens ajoutent jusqu’à 75 points. Chacune des 15 questions rapporte 5 points.</p>" : ""}${[
      [
        "Tests et bonus",
        ["base1", "base2", "base3", "bonus1", "bonus2", "bonus3", "truth"],
      ],
      [
        "Pénalités et réserve",
        ["fine1", "fine2", "fine3", "retry", "reveal", "budget", "cost"],
      ],
      ["Seuils de grade", ["g1", "g2", "g3", "g4", "g5"]],
    ]
      .map(
        ([label, keys]) =>
          "<h3>" +
          label +
          '</h3><div class="fields">' +
          keys
            .map(
              (k) =>
                "<label>" +
                ruleNames[k] +
                '<input type="number" min="0" max="9999" required name="' +
                k +
                '" value="' +
                data.rules[k] +
                '"></label>',
            )
            .join("") +
          "</div>",
      )
      .join("")}${submit("Enregistrer")}</form>`,
    true,
  );
}
const selectedPlayer = () => data.players.find((p) => p.id === selected);
function manage(id) {
  selected = id;
  const p = selectedPlayer(),
    edit = data.status !== "closed";
  if (!p) return;
  show(
    esc(p.name) + " · " + p.score + " pts",
    `<p>${p.grade} · ${p.errors} erreur(s) de décision${data.examTotal ? ` · QCM ${p.examDone}/15 · ${p.examPoints} pts` : ""}</p>
 ${edit ? '<div class="actions compact">' + b("score", "Corriger le score", "PencilLine") + b("rename", "Renommer", "UserRound") + b("remove", "Exclure", "LogOut") + "</div>" : ""}
 <h3>Solutions personnalisées</h3>${ids.map((i) => `<hr><div class="row"><strong>${i} · ${title[i]}</strong>${b("solution:" + i, p.cases[i - 1].result ? "Voir le verdict" : "Voir la solution", "Eye", "small")}</div>`).join("")}`,
    true,
  );
}
function solution(i) {
  const p = selectedPlayer(),
    c = p.cases[i - 1];
  show(
    esc(p.name) + " · Dossier " + i,
    `<p class="break smallprint">Graine · ${esc(c.seed)} · Seuil · ${threshold(c)}</p>${c.method ? `<p>Méthode · ${esc(c.method.name)} · ${c.method.revealed ? "révélée" : c.method.solved ? "validée" : "à trouver"} · ${c.method.attempts} essai(s)</p>` : ""}${examHistory(c.exam)}${answers(c, i)}${tableMarkup(i, c, false)}
 <div class="actions">${b("manage:" + p.id, "Retour", "UserRound")}${c.result && data.status !== "closed" ? b("undo:" + i, "Annuler le verdict", "RotateCcw") : ""}</div>`,
    true,
  );
}
function court() {
  const players = data.board
    .map((x) => data.players.find((p) => p.id === x.id))
    .filter((p) => p.done);
  if (!players.length) return toast("Aucun verdict à défendre.");
  show(
    "Tribunal · Défense du verdict",
    `<p>Le premier du classement ayant rendu un verdict ouvre la défense. Pour le duel, le second élève défend la thèse opposée sur les mêmes données.</p><form data-form="court"><label>Verdict à défendre<select name="case">${players
      .map((p) =>
        ids
          .filter((i) => p.cases[i - 1].result)
          .map(
            (i) =>
              '<option value="' +
              p.id +
              ":" +
              i +
              '">' +
              esc(p.name) +
              " · " +
              title[i] +
              "</option>",
          )
          .join(""),
      )
      .join(
        "",
      )}</select></label><label>Contradicteur<select name="other"><option value="">Sans duel</option>${data.board.map((p) => '<option value="' + p.id + '">' + esc(p.name) + "</option>").join("")}</select></label>${submit("Ouvrir les débats", "Gavel")}</form>`,
    true,
  );
}
function hearing(v) {
  const [id, n] = v.case.split(":"),
    i = +n;
  if (id === v.other) throw Error("Choisissez deux élèves différents.");
  const p = data.players.find((x) => x.id === id),
    c = p.cases[i - 1],
    r = c.result,
    other = data.players.find((x) => x.id === v.other);
  show(
    "Tribunal · " + title[i],
    `<h3>${esc(p.name)} · ${choice(i, "final", r.choices.final)}</h3>${other ? "<p>" + esc(other.name) + " défend le verdict contraire.</p>" : ""}<p>${Object.entries(
      r.numbers,
    )
      .map(([k, x]) => labels[k] + " = " + val(x))
      .join(" · ")}</p>
 ${tableMarkup(i, c, false)}<details><summary>Confronter les décisions au seuil de ${threshold(c)}</summary>${answers(c, i)}<p>${i === 1 ? "Les deux tests permettent-ils d’accuser une compagnie ? Quel rôle joue le créneau horaire ?" : "Que permet d’affirmer la p-valeur ? Que changerait un autre effectif ?"}</p></details><hr>${b("court", "Autre débat", "Gavel")}`,
    true,
  );
}
function confirmAction(label, detail, act) {
  show(
    label,
    `<p>${detail}</p><div class="actions">${b("dismiss", "Annuler")}${b(act, "Confirmer", "Check", "primary")}</div>`,
  );
}
function render(top = true) {
  main.className = page;
  main.innerHTML =
    page === "home"
      ? home()
      : nav() + { hub, dossier, teacher, ranking }[page]();
  if (page === "dossier") hydrate();
  if (top) window.scrollTo(0, 0);
  if (auth)
    sessionStorage.setItem(
      prefix + "active",
      JSON.stringify({ auth, page, current }),
    );
  else sessionStorage.removeItem(prefix + "active");
}
function csv(rows, name) {
  const quote = (x) => {
    let s = fr(x, 10);
    if (typeof x === "string" && /^\s*[=+@-]/.test(s)) s = "'" + s;
    return '"' + s.replaceAll('"', '""') + '"';
  };
  const url = URL.createObjectURL(
    new Blob(
      ["\ufeff" + rows.map((row) => row.map(quote).join(";")).join("\r\n")],
      { type: "text/csv;charset=utf-8" },
    ),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function exportAll() {
  const rows = [
    ["Séance", data.code, status()],
    [
      "Rang",
      "Nom",
      "Grade",
      "Points",
      "Erreurs",
      "Durée",
      "Dossiers traités",
      ...(data.examTotal ? ["QCM traités", "Points QCM"] : []),
    ],
  ];
  data.board.forEach((p, j) =>
    rows.push([
      j + 1,
      p.name,
      p.grade,
      p.score,
      p.errors,
      fmtTime(p.time),
      p.done,
      ...(data.examTotal ? [p.examDone, p.examPoints] : []),
    ]),
  );
  rows.push(
    [],
    [
      "Nom",
      "Dossier",
      "Graine",
      "Seuil",
      "Mesures",
      "Points",
      "Réponses",
      "Correction",
      "Détail des points",
      ...(data.examTotal ? ["Méthode validée", "Essais de méthode"] : []),
    ],
  );
  for (const p of data.players)
    for (const i of ids) {
      const c = p.cases[i - 1],
        r = c.result;
      const describe = (r) =>
        r
          ? Object.entries({ ...r.numbers, ...r.choices })
              .map(
                ([k, v]) =>
                  labels[k] +
                  " = " +
                  (typeof v === "number" ? val(v) : choice(i, k, v)),
              )
              .join(" | ")
          : "";
      rows.push([
        p.name,
        i,
        c.seed,
        threshold(c),
        c.values?.length || "",
        r?.delta ?? "",
        describe(r),
        describe(c.answer) +
          (i === 2 ? " | Moyenne réelle = " + c.answer.truth : ""),
        r ? JSON.stringify(r.breakdown) : "",
        ...(data.examTotal
          ? [c.method?.revealed ? "Révélée" : c.method?.solved ? "Oui" : "Non", c.method?.attempts ?? 0]
          : []),
      ]);
    }
  if (data.examTotal) {
    rows.push(
      [],
      [
        "Nom",
        "Dossier",
        "QCM",
        "Question",
        "Réponse de l’élève",
        "Réponse attendue",
        "Points QCM",
      ],
    );
    for (const p of data.players)
      for (const i of ids)
        for (const item of p.cases[i - 1].exam.history)
          rows.push([
            p.name,
            i,
            item.id,
            item.question,
            item.selected,
            item.correct,
            item.delta,
          ]);
  }
  rows.push(
    [],
    ["Date", "Élève", "Intervention", "Avant", "Après", "Justification"],
  );
  for (const e of data.log)
    rows.push([date(e.at), e.name, e.what, e.before, e.after, e.note]);
  csv(rows, "seance-" + data.code);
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
  auth = {
    code: result.code,
    token: result.token || q.token,
    teacher: result.teacher,
    ...(result.teacher && (temporary || q.temporary)
      ? { temporary: true }
      : {}),
    name: result.me?.name,
  };
  data = result;
  if (data.solo) save("solo", auth);
  else if (!auth.temporary)
    save(
      "accounts",
      [
        auth,
        ...credentials().filter(
          (a) =>
            a.token !== auth.token &&
            !(a.teacher && auth.teacher && a.code === auth.code),
        ),
      ].slice(0, 40),
    );
  dialog.close();
  page =
    restore?.page || (data.teacher ? "teacher" : data.solo ? "dossier" : "hub");
  current = restore?.current || data.current;
  if (page === "dossier" && !data.cases[current - 1]) page = "hub";
  render();
}
async function send(action, params = {}) {
  data = await call({ ...auth, action, ...params });
  dialog.close();
  render(false);
}
async function handle(act) {
  const [a, k] = act.split(":"),
    i = Number(k);
  if (a === "sound") {
    effects = !effects;
    if (effects) {
      await audio.unlock();
      audio.cue("ring");
    } else audio.stop();
    render(false);
    return;
  }
  if (a === "exam") {
    void openExam(i);
    return;
  }
  if (a === "nextQuestion") return fillExam(i);
  if (a === "review") return reviewExam(i);
  if ((a === "case" || a === "hub") && dialog.open) dialog.close();
  if (a === "notes") return notes(i);
  if (a === "world" || a === "flat") {
    if (effects) audio.stop();
    return world(i, a === "flat");
  }
  if (a === "audio") {
    await audio.toggle(
      page === "hub" || $("#modal-title").textContent === places[0]
        ? 0
        : current,
    );
    if (!audio.enabled()) speak();
    $("#audio").innerHTML = audioButton();
    audio.cue("ring");
    return;
  }
  if (a === "dismiss") return dialog.close();
  if (a === "home") {
    effects = false;
    audio.stop();
    auth = null;
    data = null;
    page = "home";
    return render();
  }
  if (a === "lex") return lex();
  if (a === "help") return help();
  if (a === "join" || a === "teacher") return login(a === "teacher");
  if (a === "about") return about(i);
  if (a === "resume") {
    const key = credentials()[i];
    try {
      return await enter({ ...key, action: "state" });
    } catch (e) {
      if (key?.teacher && /expiré|introuvable/.test(e.message)) {
        forgetAccess(key);
        login(true);
      }
      throw e;
    }
  }
  if (a === "resumeSolo")
    return enter({ ...read("solo"), action: "state" }).catch((e) => {
      if (/expirée|introuvable/.test(e.message)) {
        forget("solo");
        render();
      }
      throw e;
    });
  if (a === "solo" || a === "create") return enter({ action: a });
  if (a === "newSolo")
    return confirmAction(
      "Nouvelle enquête",
      "Remplacer la progression de votre partie solo par un nouveau tirage ?",
      "solo",
    );
  if (a === "hub" || a === "ranking") {
    page = a === "hub" && data.teacher ? "teacher" : a;
    return render();
  }
  if (a === "case") {
    if (effects) {
      await audio.unlock();
      audio.cue("ring");
    }
    if (!data.cases[i - 1])
      return toast(
        data.solo
          ? "Terminez le dossier précédent."
          : "L’enseignant doit ouvrir ce dossier.",
      );
    if (data.status === "live" && data.open.includes(i))
      data = await call({ ...auth, action: "visit", i });
    page = "dossier";
    current = i;
    render();
    return;
  }
  if (a === "copy" || a === "csv") {
    const [, ...rows] = tables(current, data.cases[current - 1])[i];
    if (a === "csv")
      return csv(rows, "dossier-" + current + "-tableau-" + (i + 1));
    return copy(
      rows
        .map((row) =>
          row
            .map((x) => ($("#comma")?.checked === false ? x : fr(x)))
            .join("\t"),
        )
        .join("\r\n"),
    );
  }
  if (a === "reveal") {
    if (
      !confirm(
        "La colonelle vous donne le nom du test. Votre verdict perdra " +
          data.rules.reveal +
          " points. Continuer ?",
      )
    )
      return;
    await send("reveal", { i: current });
    return;
  }
  if (a === "buy") {
    if (effects) await audio.unlock();
    const n = data.cases[1].values.length;
    const updated = await call({ ...auth, action: "buy", i: 2, n });
    // L’intervalle garde sa base de 20 mesures. Le test doit être recalculé.
    const { lo, hi, why } = read(draftKey()) || {};
    save(draftKey(), { lo, hi, why });
    data = updated;
    render(false);
    if (effects) audio.cue("mark");
    toast(
      "10 mesures ajoutées. Le test porte désormais sur les " +
        data.cases[1].values.length +
        " mesures.",
    );
    return;
  }
  if (a === "teacherAccess") return teacherAccessPanel();
  if (a === "revealCode") return revealCode();
  if (a === "hideCode") return concealCode();
  if (a === "copySecret") {
    const field = $("#private-code");
    try {
      await navigator.clipboard.writeText(field.textContent);
      if (field.isConnected && $('[data-act="copySecret"]'))
        $('[data-act="copySecret"]').textContent = "Copié";
    } catch {
      const range = document.createRange();
      range.selectNodeContents(field);
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      error("Utilisez Ctrl+C ou ⌘C pour copier le code.");
    }
    return;
  }
  if (a === "renewCode")
    return confirmAction(
      "Renouveler le code confidentiel",
      "L’ancien code ne fonctionnera plus et les autres postes enseignants seront déconnectés. Les élèves resteront connectés.",
      "renewTeacherCode",
    );
  if (a === "renewTeacherCode") {
    await call({ ...auth, action: a });
    if (dialog.open) teacherAccessPanel(true);
    return;
  }
  if (a === "quitTeacher")
    return confirmAction(
      "Déconnecter ce poste",
      "La séance continuera sur les autres postes. Vérifiez que vous avez conservé vos deux codes avant de quitter.",
      "logoutTeacher",
    );
  if (a === "logoutTeacher") {
    await call({ ...auth, action: a });
    save(
      "accounts",
      credentials().filter((a) => !a.teacher || a.code !== auth.code),
    );
    dialog.close();
    await handle("home");
    toast("Poste déconnecté. La séance est conservée.");
    return;
  }
  if (a === "code") return copy(data.code);
  if (a === "rules") return rules();
  if (a === "start") return send(a);
  if (a === "toggle") return send(a, { i });
  if (a === "close")
    return confirmAction(
      "Clore la séance",
      "Les points seront figés et aucun autre verdict ne pourra être envoyé. Le tribunal restera accessible pendant 30 jours.",
      "finish",
    );
  if (a === "finish") return send("close");
  if (a === "manage") return manage(k);
  if (a === "solution") return solution(i);
  if (a === "court") return court();
  if (a === "export") return exportAll();
  if (a === "log")
    return show(
      "Journal des interventions",
      data.log
        .slice()
        .reverse()
        .map(
          (e) =>
            "<p><b>" +
            esc(e.what) +
            " · " +
            esc(e.name) +
            "</b><br>" +
            date(e.at) +
            " · " +
            esc(e.before) +
            " → " +
            esc(e.after) +
            " " +
            esc(e.note) +
            "</p>",
        )
        .join("") || "<p>Aucune intervention.</p>",
    );
  if (a === "remove")
    return confirmAction(
      "Exclure cet élève",
      "Sa progression sera retirée de la séance.",
      "exclude",
    );
  if (a === "exclude") return send("remove", { id: selected });
  if (a === "undo")
    return confirmAction(
      "Annuler ce verdict",
      "L’élève pourra refaire ce dossier. Les achats et les réponses aux QCM sont conservés.",
      "cancel:" + i,
    );
  if (a === "cancel") return send("undo", { id: selected, i });
  if (a === "rename" || a === "score") {
    const p = selectedPlayer();
    show(
      esc(p.name),
      `<form data-form="${a}">${a === "rename" ? '<label>Nouveau nom<input name="name" maxlength="32" required value="' + esc(p.name) + '"></label>' : '<label>Score total<input type="number" min="0" max="99999" name="score" value="' + p.score + '" required></label><label>Justification<input name="note" required maxlength="200"></label>'}${submit("Enregistrer")}</form>`,
    );
  }
}
async function form(f) {
  const v = Object.fromEntries(new FormData(f)),
    a = f.dataset.form;
  if (a === "resumeTeacher") {
    const input = f.elements.secret;
    try {
      return await enter(
        {
          action: "resumeTeacher",
          code: v.code.trim().toUpperCase(),
          secret: v.secret,
        },
        null,
        !v.remember,
      );
    } finally {
      input.value = "";
      if (dialog.open && input.isConnected) input.focus();
    }
  }
  if (a === "join") {
    const code = v.code.trim().toUpperCase(),
      name = v.name.trim();
    const token = credentials().find(
      (x) => x.code === code && x.name?.toLowerCase() === name.toLowerCase(),
    )?.token;
    return enter({ action: "join", code, name, token });
  }
  if (a === "rules")
    return send("rules", {
      rules: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, +x])),
    });
  if (a === "rename") return send("rename", { name: v.name, id: selected });
  if (a === "score")
    return send("score", { score: +v.score, note: v.note, id: selected });
  if (a === "court") return hearing(v);
  if (a === "method") {
    await send("method", { i: current, method: v.method });
    const solved = data.cases[current - 1].method.solved;
    const panel = $(".work .panel:last-child");
    panel.scrollIntoView({ block: "start" });
    if (!solved) {
      const field = panel.querySelector("[name=method]");
      field.value = v.method;
      field.focus({ preventScroll: true });
      field.select();
    } else if (effects) audio.cue("stamp");
    return;
  }
  if (a === "exam") {
    const i = Number(f.dataset.case);
    if (v.choice === undefined) throw Error("Sélectionnez une réponse.");
    data = await call({
      ...auth,
      action: "exam",
      i,
      id: f.dataset.id,
      choice: Number(v.choice),
    });
    render(false);
    if (dialog.open && f.isConnected) fillExam(i, true);
    return;
  }
  if (a === "verdict") {
    const answers = {};
    for (const el of f.elements)
      if (el.name) {
        const value = el.tagName === "SELECT" ? el.value : parse(el.value);
        if (
          !el.value.trim() ||
          (typeof value === "number" && !Number.isFinite(value))
        ) {
          el.focus();
          throw Error("Saisissez un nombre valide.");
        }
        answers[el.name] = value;
      }
    await send("verdict", { i: current, answers });
    const c = data.cases[current - 1];
    if (c.result && effects) {
      await audio.unlock();
      audio.cue("stamp");
    }
    if (c.result) forget(draftKey());
    $(".work .panel:last-child").scrollIntoView({ block: "start" });
    toast(c.result ? "Verdict enregistré." : "Vérifiez les calculs indiqués.");
  }
}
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
root.addEventListener("click", (e) => {
  const el = e.target.closest("[data-act]");
  if (el) run(() => handle(el.dataset.act));
});
root.addEventListener("submit", (e) => {
  e.preventDefault();
  run(() => form(e.target));
});
root.addEventListener("input", (e) => {
  const f = e.target.closest('form[data-form="verdict"]');
  if (f) save(draftKey(), Object.fromEntries(new FormData(f)));
});
dialog.addEventListener("click", (e) => {
  if (e.target === dialog) {
    const rect = dialog.getBoundingClientRect();
    if (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    )
      dialog.close();
  }
});
let polling = false,
  revision = 0;
async function refresh() {
  if (!auth || data?.solo || busy || polling || data.status === "closed")
    return;
  polling = true;
  const key = auth,
    started = revision;
  try {
    const fresh = await call({ ...key, action: "state" });
    if (key !== auth || busy || started !== revision) return;
    const changed =
      JSON.stringify(
        [data.status, data.open, data.me, data.cases, data.rules],
        (k, v) => (k === "time" ? undefined : v),
      ) !==
      JSON.stringify(
        [fresh.status, fresh.open, fresh.me, fresh.cases, fresh.rules],
        (k, v) => (k === "time" ? undefined : v),
      );
    data = fresh;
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
  } catch (e) {
    if (key !== auth) return;
    if (
      e.message.startsWith("Accès expiré") ||
      e.message.startsWith("Séance introuvable")
    ) {
      if (key.teacher) forgetAccess(key);
      dialog.close();
      handle("home");
      toast(e.message);
    } else toast("Connexion interrompue. Nouvelle tentative automatique.");
  } finally {
    polling = false;
  }
}
setInterval(refresh, 3000);
const restore = JSON.parse(sessionStorage.getItem(prefix + "active") || "null");
if (restore)
  enter({ ...restore.auth, action: "state" }, restore).catch((e) => {
    if (restore.auth.teacher && /expiré|introuvable/.test(e.message))
      forgetAccess(restore.auth);
    auth = null;
    page = "home";
    render();
    toast(e.message);
  });
else render();
