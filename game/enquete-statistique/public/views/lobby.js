import { title, topic, stories, ids } from "../story.js";
import { places } from "../game/places.js";
import { esc } from "../forms.js";
import { b } from "../components/controls.js";
import icons from "../icons.js";

export function lobby({
  getData,
  getPage,
  shared,
  read,
  show,
  offline,
  visitView,
  soundButton,
}) {
  const nav = () => {
    const page = getPage(),
      data = getData();
    return `<header><div class="wrap row">${page === "home" ? '<a class="brand plain" href="/" aria-label="Retour au catalogue des jeux">' : '<button class="brand plain" data-act="home" aria-label="Accueil de L’Enquête de la base">'}<img src="favicon.svg" alt=""><span><span class="gold">GAME·</span>OPENYOURMATH</span>${page === "home" ? "</a>" : "</button>"}<nav>
${page === "home" ? b("help", "<span>Règles du jeu</span>", "CircleHelp", "plain", 'aria-label="Règles du jeu"') : b("hub", "<span>" + (data.teacher ? "Séance" : "Bureau") + "</span>", "House", "plain", 'aria-label="Bureau"')}
${b("lex", "<span>Lexique</span>", "BookOpen", "plain", 'aria-label="Lexique"')}
${page === "home" ? (offline ? "" : b("teacher", "<span>Espace enseignant</span>", "GraduationCap", "ghost", 'aria-label="Espace enseignant"')) : b("ranking", "<span>Classement</span>", "Trophy", "ghost", 'aria-label="Classement"')}
</nav></div></header>`;
  };
  function cards(lobby = false) {
    const data = getData();
    return `<section class="files wrap"><div class="section-title">${icons.FolderOpen}<h2>Dossiers d’enquête</h2><i></i></div><div class="cards">${ids
      .map((i) => {
        const done = !lobby && data.cases[i - 1]?.result,
          locked =
            !lobby &&
            !data.open.includes(i) &&
            !done &&
            data.status !== "closed";
        return `<button class="card ${locked ? "locked" : ""}" data-act="${lobby ? "about" : "case"}:${i}" style="--art:url('${places[i].still}')">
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
 ${offline ? "" : b("parties", "Mes parties · Reprendre avec un code", "LockKeyhole", "new plain")} ${resume ? b("newSolo", "Nouvelle partie", "RotateCcw", "new plain") : ""}
 ${offline ? "" : '<label class="check"><input type="checkbox" id="shared" ' + (shared() ? "checked" : "") + ">Je suis sur un ordinateur partagé</label>"}</div>${cards(true)}`;
  }
  function about(i) {
    show(
      "Dossier 0" + i,
      `<img class="scene" src="${places[i].still}" alt=""><h2>${title[i]}</h2><p class="gold">${topic[i]}</p><p>${stories[i]}</p><p>En solo, les dossiers s’ouvrent dans l’ordre. En classe, suivez les consignes de votre enseignant.</p><div class="actions">${b(read("solo") ? "resumeSolo" : "solo", read("solo") ? "Reprendre en solo" : "Jouer en solo", "Play", "primary")}${offline ? "" : b("join", "Rejoindre", "Users")}</div>`,
    );
  }
  function identity() {
    const data = getData();
    return `<div class="row identity"><div><div class="kicker">${data.solo ? "Partie solo" : "Séance " + data.code}</div><h2>${esc(data.me.name)}</h2>${offline ? "" : b("playerAccess", "Ma partie · Code de reprise", "LockKeyhole", "plain player-access")}</div><div class="medal">${icons.Medal}<div>${data.me.grade}<strong>${data.me.score} pts</strong></div></div></div>`;
  }
  function hub() {
    const data = getData();
    const closed = data.status === "closed",
      waiting = data.status === "waiting";
    return `<div class="wrap">${identity()}<section class="brief"><div class="kicker">Bureau de la colonelle</div><h1>${closed ? "Séance terminée" : waiting ? "En attente du départ" : data.me.done === data.route.length && data.me.examDone === data.examTotal ? "Enquêtes terminées" : "Vos missions"}</h1>
 <p>${closed ? "Les scores sont figés. Vous pouvez relire vos dossiers." : waiting ? "La séance démarrera dès que l’enseignant donnera le signal." : data.me.done === data.route.length ? (data.me.examDone < data.examTotal ? "Vos trois verdicts sont enregistrés. Terminez les examens de grade encore ouverts." : "Vos trois verdicts sont enregistrés. Retrouvez vos corrections dans chaque dossier.") : "Ouvrez un dossier pour recevoir vos instructions. Préparez votre tableur."}</p>
 ${
   data.examTotal && data.me.done
     ? `<div class="actions compact exams"><b>Examens de grade · ${data.me.examPoints} / ${data.examTotal * data.examPointsPerQuestion} pts</b>${ids
         .map((i) => {
           const e = data.cases[i - 1]?.exam;
           return e?.next
             ? b(
                 "exam:" + i,
                 "Dossier " + i + " · " + e.history.length + "/" + e.total,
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
  return { nav, home, hub, about, identity };
}
