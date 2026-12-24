import { patrolView } from "./patrol.js";
import { title, topic, stories, ids } from "../story.js";
import { places } from "../game/places.js";
import { esc } from "../kit/forms.js";
import { b } from "../kit/components/controls.js";
import icons from "../kit/icons.js";

export function lobby({
  getData,
  getPage,
  shared,
  read,
  show,
  offline,
  hubView,
  soundButton,
  tools,
}) {
  const nav = () => {
    const page = getPage(),
      data = getData();
    // À gauche, la sortie vers le catalogue de la plateforme, avec sa mascotte ;
    // puis le nom du jeu, qui ramène à son accueil. La progression part au
    // serveur à la fermeture de la page (pagehide) : quitter ne perd rien.
    const name = '<img src="favicon.svg" alt=""><span>L’Enquête <span class="gold">de la base</span></span>';
    return `<header><div class="wrap row"><div class="identity-bar"><a class="exit" href="/" aria-label="Quitter le jeu : catalogue des jeux" title="Quitter le jeu : catalogue des jeux">${icons.ChevronLeft}<img src="catalogue.webp" alt=""><span>Jeux</span></a><i aria-hidden="true"></i>${page === "home" ? '<span class="brand">' + name + "</span>" : '<button class="brand plain" data-act="home" aria-label="Accueil de L’Enquête de la base">' + name + "</button>"}</div><nav>
${page === "home" ? b("help", "<span>Règles du jeu</span>", "CircleHelp", "plain", 'aria-label="Règles du jeu"') : b("hub", "<span>" + (data.teacher ? "Séance" : "Base") + "</span>", "House", "plain", 'aria-label="Retour à la base"')}
${b("lex", "<span>Lexique</span>", "BookOpen", "plain", 'aria-label="Lexique"')}
${page === "home" ? (offline ? "" : b("teacher", "<span>Espace enseignant</span>", "GraduationCap", "ghost", 'aria-label="Espace enseignant"')) : (data.challenge ? "" : b("ranking", "<span>Classement</span>", "Trophy", "ghost", 'aria-label="Classement"'))}
</nav></div></header>`;
  };
  function cards() {
    return `<section class="files wrap"><div class="section-title">${icons.FolderOpen}<h2>Dossiers d’enquête</h2><i></i></div><div class="cards">${ids
      .map((i) => {
        return `<button class="card" data-act="about:${i}" style="--art:url('${places[i].still}')">
 <span class="tag">Dossier 0${i}</span>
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
 ${offline ? "" : b("contest", "Créer un défi à durée limitée", "Trophy", "new plain")}
 ${offline ? "" : b("parties", "Mes parties · Reprendre avec un code", "LockKeyhole", "new plain")} ${resume ? b("newSolo", "Nouvelle partie", "RotateCcw", "new plain") : ""}
 ${offline ? "" : '<label class="check"><input type="checkbox" id="shared" ' + (shared() ? "checked" : "") + ">Je suis sur un ordinateur partagé</label>"}</div>${cards()}`;
  }
  function about(i) {
    show(
      "Dossier 0" + i,
      `<img class="scene" src="${places[i].still}" alt=""><h2>${title[i]}</h2><p class="gold">${topic[i]}</p><p>${stories[i]}</p><p>En solo, les dossiers s’ouvrent dans l’ordre. En classe, suivez les consignes de votre enseignant.</p><div class="actions">${b(read("solo") ? "resumeSolo" : "solo", read("solo") ? "Reprendre en solo" : "Jouer en solo", "Play", "primary")}${offline ? "" : b("join", "Rejoindre", "Users")}</div>`,
    );
  }
  // Enquêteur en une ligne, à droite de la barre de l’écran (décision D18).
  function me() {
    const data = getData();
    return `<div class="me identity"><div class="who"><b>${esc(data.me.name)}</b><small>${data.solo ? "Partie solo" : data.challenge ? "Défi" : "Séance " + data.code}</small></div>${offline ? "" : b("playerAccess", '<span class="sr-label">Ma partie · Code de reprise</span>', "LockKeyhole", "plain player-access", 'title="Ma partie · Code de reprise"')}<div class="medal">${icons.Medal}<div>${data.me.grade}<strong>${data.me.score} pts</strong></div></div></div>`;
  }
  function hub() {
    const data = getData();
    const closed = data.status === "closed",
      waiting = data.status === "waiting";
    return `<div class="wrap fit-screen base-screen"><div class="screen-bar"><div class="screen-title"><div class="kicker">Base 07</div><h1>${closed ? (data.challenge ? "Défi terminé" : "Séance terminée") : waiting ? "En attente du départ" : data.me.done === data.route.length && data.me.examDone === data.examTotal ? "Enquêtes terminées" : "Sur le terrain"}</h1></div>
 <p class="screen-note">${closed ? "Les scores sont figés. Vous pouvez relire vos dossiers." : waiting ? (data.challenge ? "Le défi démarrera au signal de son organisateur." : "La séance démarrera dès que l’enseignant donnera le signal.") : data.me.done === data.route.length ? (data.me.examDone < data.examTotal ? "Vos trois verdicts sont enregistrés. Terminez les examens de grade encore ouverts." : "Vos trois verdicts sont enregistrés. Retrouvez vos corrections dans chaque dossier.") : "Choisissez un lieu pour vous orienter, puis rejoignez-le à pied."}</p>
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
${tools(0)}${b("help", "Règles du jeu", "CircleHelp", "small plain rules")}${me()}</div>
 <div class="screen-body">${hubView(waiting, patrolView(data, soundButton()))}${waiting ? '<div class="actions">' + soundButton() + "</div>" : ""}<aside class="side-panel" id="side-panel" data-owner="0" aria-label="Carnet et porte-documents" hidden tabindex="-1"></aside></div></div>`;
  }
  return { nav, home, hub, about, me };
}
