import { call } from "./kit/access.js";
import { esc } from "./kit/forms.js";
import { blocPython, texteEtCode } from "./kit/code.js";
import { math as formules } from "./kit/math.js";
import { personnages } from "./kit/portrait.js";
import { avecClasse, brancherClasse, champClasse, maClasse } from "./kit/classe.js";
import { composer, retrouver } from "./kit/composer.js";
import { grade, indicatif, tete } from "./kit/personnage.js";
import { library } from "./kit/platform/library.js";
import { syncProgress } from "./kit/platform/progress.js";
import { liveSession } from "./kit/controllers/live.js";
import { ecriture, lire, LONGUEUR, VARIABLES } from "./formule.js";
import { fermerClavier, monterChamp } from "./saisie.js";
import { aFaireDabord, barre, defiDe, detail, fini, finies, gagnes, nombre, places, pluriel, PRIORITAIRES, requises, suivantDe } from "./suivi.js";
import { vues } from "./vues.js";

const $ = (s) => document.querySelector(s);
const book = library("oym.laboratoire-lois.");
// Textes de la page : $…$ entoure une formule, `…` du code.
const math = (texte) => texteEtCode(texte, formules);
// Les personnages du Convoi. Le sergent est pressé, l’adjudante pèse ses mots.
const { parler, animer, oublier } = personnages(
  {
    "La colonelle": { feuille: "colonelle", rythme: 1 },
    "Le sergent": { feuille: "sergent", rythme: 1.18 },
    "L’adjudante": { feuille: "adjudante", rythme: 0.92 },
  },
  { rendre: math },
);
// Le personnage de l’élève, sans effet sur la partie. Pas de camion ici : ce réglage n’est pas proposé.
const visage = (code) => tete(code).replace('role="img"', 'aria-hidden="true"');
const composerPersonnage = composer({
  boite: $("#composer"),
  onglets: ["Visage", "Tenue"],
  async garder(code) {
    apply(await call({ ...auth, action: "avatar", avatar: code }));
    $("[data-perso]")?.focus({ preventScroll: true });
  },
});
document.addEventListener("click", (ev) => {
  if (ev.target.closest?.("[data-perso]") && data?.me) composerPersonnage(data.me.avatar, data.solo ? "" : data.me.name);
});
// Séance close : le personnage reste affiché, mais ne change plus.
const pastille = () => `<button type="button" class="avatar" data-perso aria-label="Changer de personnage" title="Changer de personnage"${data.status === "closed" ? " disabled" : ""}>${visage(data.me.avatar)}</button>`;
brancherClasse((classe) =>
  command(async () => apply(await call({ ...auth, action: "classe", classe }))),
);
const fiche = () => {
  const { avatar, name } = data.me, { nom, metier } = indicatif(avatar);
  return `<div class="fiche-perso"><span class="avatar">${visage(avatar)}</span><p><b>${data.solo ? `${grade(avatar).nom} ${nom}` : `${grade(avatar).abrege} ${esc(name)}`}</b><small>${data.solo ? "" : `${nom}, `}${metier}</small></p>${data.status === "closed" ? "" : '<button type="button" data-perso>Changer</button>'}${data.solo ? "" : maClasse(data.me, data.status === "closed")}</div>`;
};
// Le classement se met à jour à part : il change sans cesse, et la page ne doit pas être redessinée pour lui.
const PROJETES = 10;
const classement = () => {
  const { lignes, autres } = places(data, data.teacher ? PROJETES : undefined);
  if (!lignes.length) return "<p>Il commencera avec les premiers points.</p>";
  return `<ol>${lignes.map((p) => `<li${p.moi ? ' class="moi"' : ""}><span class="rang">${p.rang ?? "–"}</span><span class="avatar">${visage(p.avatar)}</span><span class="nom">${avecClasse(p)}${p.moi ? " (vous)" : ""}</span><b>${pluriel(p.score, "point")}</b></li>`).join("")}</ol>
 <p class="gris">${autres ? `Et ${pluriel(autres, "autre")} ${autres > 1 ? "élèves" : "élève"}. ` : ""}Points des ateliers et des défis réunis.</p>`;
};
function majClassement() {
  const zone = $("#classement div"), html = classement();
  if (!zone || zone.rendu === html) return;
  zone.innerHTML = zone.rendu = html;
}
const decor = (nom) => `<img class="decor" src="decors/${nom}.webp" alt="" />`;
// Les cartes d’accès : titre et promesse de chaque atelier. Image : decors/<id>-carte.webp.
const CARTES = {
  premieres: ["Premières lois", "Fabriquer une heure d’arrivée et un tirage au sort, puis juger un écart."],
  attente: ["Fabriquer une attente", "Lire une fonction de répartition à l’envers pour simuler un temps d’attente."],
  moyenne: ["Moyennes d’attentes", "Mettre le théorème central limite à l’épreuve."],
  integrale: ["Estimer une intégrale", "Compter les véhicules attendus et dire à combien près."],
  tirages: ["Choisir ses tirages", "Estimer d’autres intégrales et repérer un intervalle trompeur."],
  largage: ["Viser juste", "Simuler un largage autour d’un but."],
  programme: ["Lire un programme", "Trouver les erreurs d’un code Python. À faire en dernier."],
};
const carte = (id, etat = "", classe = "", prioritaire = PRIORITAIRES.includes(id)) => {
  const [titre, promesse] = CARTES[id];
  return `<button type="button" class="carte ${classe}" data-atelier="${id}"><img src="decors/${id}-carte.webp" alt="" width="720" height="480" /><span class="corps">${prioritaire ? '<span class="priorite">Prioritaire</span>' : ""}<b>${Object.keys(CARTES).indexOf(id) + 1}. ${titre}</b><span>${promesse}</span>${etat && `<span class="etat">${etat}</span>`}</span></button>`;
};
const CONSEIL = "Si le temps vous manque, faites d’abord les trois ateliers prioritaires, dans l’ordre, sans leurs défis.";
const cartes = (boutons) => `<ul class="cartes">${boutons.map((b) => `<li>${b}</li>`).join("")}</ul>`;
const codeDe = (e) => (e.code ? blocPython(e.code) : "");
// essais : par étape, la dernière formule expérimentée et ce qu’elle a produit.
// choisi : l’atelier affiché.
const essais = new Map();
let auth, data, sync, cache, affiche, choisi, champ, projete;
const demonter = () => {
  champ?.detruire();
  champ = undefined;
};

const notify = (texte) => ($("#notice").innerHTML = math(texte));
const flush = () => sync?.flush();
const live = liveSession({ state: () => ({ auth, data }), call, apply, flush, disconnect: home, toast: notify, error: notify });
const command = (fn) =>
  live.run(async () => {
    notify("");
    await fn();
  });

function home() {
  if (auth?.temporary) book.remove(auth);
  auth = data = sync = cache = affiche = choisi = projete = undefined;
  essais.clear();
  oublier();
  demonter();
  $("footer").hidden = $("#secret").hidden = true;
  $("output").textContent = "";
  const recent = [...book.list(), ...book.credentials().filter((a) => a.teacher)];
  $("#game").innerHTML = `${decor("simulateur")}<div class="accueil">
 <h1>Sept ateliers de probabilités</h1>
 <p>Le convoi part cette nuit. Avant le départ, l’équipe veut rejouer la nuit sur ordinateur : à vous de programmer le simulateur.</p>
 <p>Écrivez une formule, tirez des milliers de valeurs et regardez si elles se comportent comme prévu. Prévoyez du papier.</p>
 ${recent.length ? '<h2 id="parties">Mes parties</h2><div id="recent"></div>' : ""}
 <h2>${recent.length ? "Nouvelle partie : choisissez un atelier" : "Choisissez un atelier"}</h2>
 <label class="memo"><input id="remember" type="checkbox"> Mémoriser ma partie sur cet appareil</label>
 <p>${CONSEIL}</p>
 ${cartes(Object.keys(CARTES).map((id) => carte(id)))}
 <details><summary>Rejoindre une séance</summary>
 <form id="join"><label>Code de séance<input name="code" required maxlength="6" autocomplete="off"></label>
 <label>Pseudonyme<input name="name" required maxlength="32"></label>
 ${champClasse()}<button>Rejoindre</button></form></details>
 <details id="reprendre"><summary>Reprendre avec un code</summary>
 <form id="resumePlayer"><label>Code de reprise<input name="secret" autocomplete="off" required></label><button>Reprendre</button></form></details>
 <details><summary>Espace enseignant</summary>
 <p><button id="create">Créer une séance</button></p>
 <form id="resumeTeacher"><label>Code de séance<input name="code" required maxlength="6" autocomplete="off"></label>
 <label>Code confidentiel<input name="secret" autocomplete="off" required></label><button>Reprendre la séance</button></form></details>
 <p class="gris"><a href="/">Catalogue des jeux</a> · <a href="https://openyourmath.org/">openyourmath.org</a></p></div>`;
  for (const cle of recent) {
    const ligne = document.createElement("div");
    const ouvrir = document.createElement("button"), oublier = document.createElement("button");
    ouvrir.textContent = `${cle.teacher ? "Enseignant" : `${cle.name} · ${pluriel(cle.score, "point")}`} · ${cle.code}`;
    ouvrir.onclick = () => enter({ action: "state", code: cle.code, token: cle.token });
    oublier.textContent = "Oublier";
    oublier.onclick = () => {
      book.remove(cle);
      home();
    };
    ligne.append(ouvrir, oublier);
    $("#recent").append(ligne);
  }
  $("#create").onclick = () => enter({ action: "create" });
  // Une carte ouvre une partie, directement dans l’atelier choisi.
  for (const b of document.querySelectorAll("[data-atelier]")) b.onclick = () => enter({ action: "solo" }, b.dataset.atelier);
  for (const form of document.forms)
    form.onsubmit = (e) => {
      e.preventDefault();
      const q = Object.fromEntries(new FormData(form));
      if (q.code) q.code = q.code.trim().toUpperCase();
      enter({ ...q, action: form.id });
    };
}

function enter(q, atelier) {
  command(async () => {
    // Le personnage retenu par l’appareil ne sert qu’à une nouvelle partie.
    const recue = await call(q), fresh = ["solo", "join"].includes(q.action) ? await retrouver(recue, call) : recue;
    auth = {
      code: fresh.code,
      token: fresh.token ?? q.token,
      teacher: fresh.teacher,
      temporary: !q.token && !$("#remember").checked,
    };
    cache = auth.temporary ? book.temporary : book.local;
    if (!auth.teacher)
      sync = syncProgress({
        auth, data: fresh, ...cache, call, notify,
        steps: (d) =>
          (d.ateliers ?? [])
            .flatMap((a) => a.etapes)
            .filter((e) => e.type === "formule")
            .map((e) => ({ id: e.id, fields: ["x"], editable: e.etat === "ouverte", complete: e.etat === "finie" })),
      });
    $("footer").hidden = false;
    history.replaceState(null, "");
    if (atelier) aller(atelier);
    apply(fresh);
    scrollTo(0, 0);
  });
}

function apply(fresh) {
  const premier = !data;
  data = fresh;
  if (!premier) sync?.update(data);
  book.remember(auth, data);
  // Un sondage de classe ne redessine la page que si son contenu a changé.
  const { progress, board, ...contenu } = data;
  const signature = JSON.stringify(contenu);
  if (signature === affiche) return void (data.solo || majClassement());
  affiche = signature;
  if (data.teacher) return dashboard();
  if (data.status === "waiting") {
    $("#game").innerHTML = `<h1>Laboratoire des lois</h1><p>En attente du démarrage par l’enseignant.</p>${fiche()}`;
    return;
  }
  player();
}

// ---- Élève ----------------------------------------------------------------

const lecture = (texte, e) => lire(texte, VARIABLES[e.variable]);
function player() {
  demonter();
  const { ateliers, status } = data;
  const jouable = status === "live";
  const atelier = ateliers.find((a) => a.id === choisi);
  if (!atelier) return choix();
  const { situation, etapes } = atelier;
  const ouverte = etapes.find((e) => e.etat === "ouverte");
  // Tant qu’il reste un atelier prioritaire, il passe avant le défi.
  const suivant = suivantDe(ateliers, atelier), presse = suivant && aFaireDabord(suivant);
  const suite = atelier.bilan && suivant ? `<section class="etape" id="suite"><h2>Atelier suivant</h2>${presse && defiDe(atelier).etat !== "finie" ? "<p>Il est prioritaire : le défi ci-dessous peut attendre.</p>" : ""}${carte(suivant.id, avancement(suivant), "seule", presse)}</section>` : "";
  $("#game").innerHTML = `${barre(data, atelier, pastille())}${decor(atelier.id)}
 <div class="situation"><div><h1 tabindex="-1">${esc(atelier.titre)}</h1>${situation.texte.map((p) => `<p>${math(p)}</p>`).join("")}</div></div>
 ${atelier.ouverture ? parler(atelier.ouverture) : ""}
 ${requises(atelier).map((e, k) => section(e, k + 1, jouable)).join("")}
 ${atelier.bilan ? `<section class="etape" id="bilan">${atelier.cloture ? parler(atelier.cloture) : ""}<h2>À rédiger maintenant</h2><p>${math(atelier.bilan)}</p></section>` : ""}
 ${presse ? suite : ""}${section(defiDe(atelier), 0, jouable)}${presse ? "" : suite}
 ${status === "closed" ? "<p>Séance terminée. La partie reste consultable.</p>" : ""}`;
  $("#tous").onclick = () => ouvrir();
  for (const b of document.querySelectorAll("[data-etape]")) b.onclick = () => rejoindre(b.dataset.etape);
  brancherCartes();
  animer($("#game"));
  if (!ouverte || !jouable) return;
  const vue = vues[ouverte.id], zone = $("#figures");
  const dessiner = () => vue?.dessiner(zone, essais.get(ouverte.id), atelier);
  ouverte.type === "choix" ? brancherChoix(ouverte) : brancherFormule(ouverte, vue, dessiner);
  if ($("#indication"))
    $("#indication").onclick = () =>
      command(async () => {
        if ((await flush()) === false) return;
        apply(await call({ ...auth, action: "indication", i: ouverte.id, rang: ouverte.indications.length }));
        $(".appel .parle:last-child")?.focus();
      });
  dessiner();
}

// ---- Choix de l’atelier ---------------------------------------------------

// Depuis la barre de suivi : aller à une étape, au clavier aussi.
function rejoindre(id) {
  const titre = $(`section[data-id="${id}"] h2`);
  titre.tabIndex = -1;
  titre.focus({ preventScroll: true });
  titre.closest("section").scrollIntoView();
}
const avancement = (a) => {
  const commence = requises(a).some((e) => e.etat === "finie" || e.errors || e.indications?.length), defi = defiDe(a), n = requises(a).length;
  const ou = fini(a) ? '<b class="fait">Terminé</b>' : commence ? `En cours, étape ${finies(a) + 1} sur ${n}` : pluriel(n, "étape") + " et un défi";
  const bonus = fini(a) ? `<span class="bonus">${defi.etat === "finie" ? `Défi : ${nombre(defi.points)} / 10` : "Défi à relever"}</span>` : "";
  return `<span>${ou}</span><span>${nombre(gagnes(a))} / ${a.sur} points</span>${bonus}`;
};
function choix() {
  const { ateliers, status } = data, n = ateliers.filter(fini).length;
  $("#game").innerHTML = `${barre(data)}<div class="situation"><div><h1 tabindex="-1">Avant le départ du convoi</h1>
 <p>${n === ateliers.length ? "Les sept ateliers sont terminés : le simulateur est prêt." : ateliers.some(aFaireDabord) ? `Chaque atelier ajoute une pièce au simulateur. ${CONSEIL}` : "Les ateliers prioritaires sont terminés. Choisissez un autre atelier ou relevez un défi ; le dernier atelier relit le travail des autres."}</p></div>${fiche()}</div>
 ${cartes(ateliers.map((a) => carte(a.id, avancement(a), fini(a) ? "finie" : "", aFaireDabord(a))))}
 ${data.solo ? "" : '<section id="classement"><h2>Classement</h2><div></div></section>'}
 ${status === "closed" ? "<p>Séance terminée. La partie reste consultable.</p>" : ""}`;
  brancherCartes();
  majClassement();
}
function brancherCartes() {
  for (const b of document.querySelectorAll("[data-atelier]")) b.onclick = () => ouvrir(b.dataset.atelier);
}
// Le bouton Retour du navigateur ramène aux cartes au lieu de quitter la partie.
function aller(id) {
  choisi = id;
  history.pushState({ atelier: id }, "");
}
function montrer(depuis) {
  notify("");
  player();
  scrollTo(0, 0);
  (choisi ? $("h1") : $(`[data-atelier="${depuis}"]`) ?? $("h1")).focus();
}
function ouvrir(id) {
  const depuis = choisi;
  aller(id);
  montrer(depuis);
}
addEventListener("popstate", (e) => {
  if (!data?.ateliers || data.teacher) return;
  const depuis = choisi;
  choisi = e.state?.atelier;
  montrer(depuis);
});

const onglets = (ateliers) =>
  `<nav aria-label="Ateliers">${ateliers.map((a, k) => `<button data-atelier="${a.id}"${a.id === choisi ? ' aria-current="true"' : ""}>${k + 1}. ${esc(a.titre)}</button>`).join("")}</nav>`;
function brancherOnglets(afficher) {
  for (const b of document.querySelectorAll("[data-atelier]"))
    b.onclick = () => {
      choisi = b.dataset.atelier;
      notify("");
      afficher();
      $("[aria-current]").focus();
    };
}

// Les indications arrivent par radio : le sergent donne une piste, l’adjudante précise la méthode.
const ONDES = `<svg class="ondes" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 15.5a5 5 0 0 1 0-7M15.5 8.5a5 5 0 0 1 0 7M5.5 18.5a9.2 9.2 0 0 1 0-13M18.5 5.5a9.2 9.2 0 0 1 0 13"/><circle cx="12" cy="12" r="2"/></svg>`;
const voix = (rang) => (rang ? "L’adjudante" : "Le sergent");
const aides = ({ indications: vues, indicationsRestantes: reste, coutIndication: cout, defi }) => {
  const n = vues.length;
  return `<div class="aides">${n ? `<section class="appel" aria-label="Indications"><h3>${ONDES}Appel radio</h3>${vues.map((texte, k) => parler({ qui: voix(k), texte })).join("")}</section>` : ""}${
    reste
      ? `<button type="button" id="indication">${ONDES}${n > 1 ? "Rappeler l’adjudante" : n ? "Appeler l’adjudante" : "Appeler le sergent"}</button> <small>${
          defi ? `pour une indication${n ? " plus précise" : ""} : ${cout ? `coûte ${pluriel(cout, "point")}` : "sans autre perte de points"}` : n ? "une autre indication, sans autre perte de points" : `pour une indication : coûte ${pluriel(cout, "point")}, une seule fois pour toute la question`
        }</small>`
      : ""
  }</div>`;
};

function section(e, n, jouable) {
  const titre = (droite = "") => `<div class="titre"><h2>${e.defi ? `<span class="bonus">Défi facultatif</span> ` : `${n}. `}${esc(e.titre)}</h2><span class="gris">${droite}</span></div>`;
  if (e.etat === "fermee") return `<section class="etape fermee">${titre(e.defi ? "après les autres étapes" : "")}</section>`;
  if (e.etat === "finie") {
    const reponse = e.reponse === undefined ? "" : e.type === "choix" ? math(e.reponse) : math(`$${e.membre}${e.reponse}$`);
    return `<section class="etape" data-id="${e.id}">${titre(detail(e))}
 <p>${math(e.question)}</p>${codeDe(e)}
 ${reponse ? `<p>Votre réponse : ${reponse}</p>` : e.type === "choix" && e.refus ? `<p class="refus"><b>Refusée.</b> ${math(e.refus.texte)}<br>${math(e.refus.message)}</p>` : ""}
 <div class="bon"><p>${math(e.correction.texte)}</p>${e.correction.python ? `<p>En Python :</p>${blocPython(e.correction.python)}` : ""}</div></section>`;
  }
  if (!jouable) return `<section class="etape" data-id="${e.id}">${titre()}<p>${math(e.question)}</p>${codeDe(e)}</section>`;
  const refus = e.refus
    ? `<p class="refus" id="refus"><b>Refusée :</b> ${e.type === "choix" ? math(e.refus.texte) + "<br>" : `${math(`$${e.membre}${e.refus.texte}$`)}. `}${math(e.refus.message)}</p>`
    : "";
  if (e.type === "choix")
    return `<section class="etape" data-id="${e.id}">${titre(`${pluriel(e.enJeu, "point")} en jeu`)}<p>${math(e.question)}</p>${codeDe(e)}<div id="figures"></div>${aides(e)}${refus}
 <form id="choix"><fieldset><legend class="gris">Une seule réponse, deux essais au plus.</legend>${e.options
   .map((o, k) => `<label><input type="radio" name="x" value="${k}" required><span>${math(o)}</span></label>`)
   .join("")}</fieldset><button class="primary">Valider</button></form></section>`;
  return `<section class="etape" data-id="${e.id}">${titre(`${pluriel(e.enJeu, "point")} en jeu`)}
 <div class="colonnes"><div>
 <p>${math(e.question)}</p>
 ${vues[e.id].rappel ? `<p>${math(vues[e.id].rappel(data.ateliers.find((a) => a.id === choisi)))}</p>` : ""}
 ${aides(e)}
 <form id="formule"><p class="gris">Votre formule</p>
 <div class="saisie">${math(`$${e.membre}$`)}<div id="champ" class="champ">Chargement du champ…</div></div>
 <p id="aide"><small></small></p>
 <div role="status" id="lecture"></div>
 <div class="actions"><button id="essayer">${vues[e.id].bouton}</button>
 <button type="button" class="primary" id="valider">Valider</button></div></form>
 <p id="regle"><small>Essayer est libre. Une validation refusée coûte 2 points.</small></p>
 <div role="status">${refus}</div>
 ${e.correctionPossible ? '<p><button id="correction">Voir la correction (0 point)</button></p>' : ""}
 </div><div id="figures"></div></div></section>`;
}

const AIDES = {
  maths: "Au clavier : / pour une fraction, ^ pour un exposant, « racine » pour une racine. Les flèches font sortir d’une case.",
  texte: "Champ simplifié. Exemple d’écriture : 3*sqrt(n)/2 ou e^(n+1).",
};
async function brancherFormule(e, vue, dessiner) {
  const libelle = "Votre formule, " + { x: "en fonction de x", G: "en fonction de G", U: "en fonction de U", Mn: "en fonction de M et n", Sn: "en fonction de S et n", n: "en fonction de n", K: "en fonction de n", r: "en fonction de r", UV: "en fonction de U et V" }[e.variable];
  let texte = cache.read(auth.token + "." + e.id)?.x ?? "";
  const dire = (message) => ($("#lecture").innerHTML = message ? `<p class="refus"><b>À reprendre.</b> ${math(message)}</p>` : "");
  // On valide ce que l’on a regardé : la formule doit avoir été essayée telle quelle.
  const actualiser = () => {
    const vu = Boolean(texte) && essais.get(e.id)?.texte === texte;
    $("#valider").disabled = !vu || e.refus?.texte === ecriture(texte);
    $("#valider").title = vu ? "" : "Essayez d’abord cette formule.";
  };
  const essayer = () => {
    try {
      const f = lecture(texte, e);
      if (vue.exige && !f.contient(vue.exige[0])) throw Error(vue.exige[1]);
      essais.set(e.id, { texte, tex: `$${f.tex}$`, f: f.evaluer, ...vue.essayer?.(f.evaluer) });
    } catch (err) {
      return dire(err.message);
    }
    dire("");
    fermerClavier();
    actualiser();
    dessiner();
  };
  $("#formule").onsubmit = (ev) => {
    ev.preventDefault();
    essayer();
  };
  $("#valider").onclick = () => envoyer(e.id, texte);
  if ($("#correction"))
    $("#correction").onclick = () => command(async () => apply(await call({ ...auth, action: "correction", i: e.id })));
  actualiser();
  const pose = await monterChamp($("#champ"), {
    saisie: e.saisie,
    libelle,
    valeur: texte,
    surSaisie(nouveau) {
      if (nouveau === texte) return;
      texte = nouveau;
      dire("");
      if (texte.length <= LONGUEUR) sync.draft(e.id, { x: texte });
      actualiser();
    },
    surValidation: essayer,
  });
  if (!pose) return;
  champ = pose;
  $("#aide small").textContent = AIDES[pose.texte ? "texte" : "maths"];
}

function brancherChoix(e) {
  $("#choix").onsubmit = (ev) => {
    ev.preventDefault();
    envoyer(e.id, Number(new FormData(ev.target).get("x")));
  };
}
function envoyer(i, x) {
  command(async () => {
    if ((await flush()) === false) return;
    apply(await call({ ...auth, action: "answer", i, values: { x } }));
    const suite = $(`#refus`) ?? $(`section[data-id="${i}"]`);
    suite?.scrollIntoView({ block: "nearest" });
  });
}

// ---- Enseignant -----------------------------------------------------------

// À projeter : les premiers seulement, sans le détail du suivi ni les réponses refusées.
function projection() {
  if (!$("#suivi-classe")) {
    $("#game").innerHTML = `<section id="classement" class="projete"><h1>Classement</h1><div></div></section><p><button id="suivi-classe">Revenir au suivi</button></p>`;
    $("#suivi-classe").onclick = () => {
      projete = false;
      dashboard();
      $("#projeter").focus();
    };
  }
  majClassement();
}
function dashboard() {
  demonter();
  if (projete) return projection();
  choisi ??= data.ateliers[0].id;
  const action = data.status === "waiting" ? "start" : "close";
  const { etapes } = data.ateliers.find((a) => a.id === choisi);
  const etape = (id) => etapes.find((e) => e.id === id);
  const reponse = (id, texte) => math(etape(id).type === "choix" ? texte : `$${texte}$`);
  const cellule = ({ id, etat, errors, indications, dernier }) => {
    const erreurs = (errors ? `, ${pluriel(errors, "erreur")}` : "") + (indications ? `, ${pluriel(indications, "indication")}` : "");
    if (etat === "fermee") return "";
    if (etat === "reussie") return `Réussie${erreurs}`;
    if (etat === "corrigee") return `Correction vue${erreurs}`;
    return `${dernier ? "En cours" : "À faire"}${erreurs}${dernier ? `<br><small>${reponse(id, dernier)}</small>` : ""}`;
  };
  const refus = data.refus.filter((r) => etape(r.id)).slice(0, 8);
  $("#game").innerHTML = `<h1>Séance <span id="code">${data.code}</span></h1>
 ${data.status === "closed" ? "<p>Séance terminée.</p>" : `<p><button id="manage" class="primary">${action === "start" ? "Démarrer" : "Clôturer"}</button></p>`}
 <p><button id="projeter">Projeter le classement</button></p>
 ${onglets(data.ateliers)}
 <div class="tableau"><table><thead><tr><th>Élève</th>${etapes.map((e) => `<th>${e.defi ? "Défi : " : ""}${esc(e.titre)}</th>`).join("")}<th>Total, défis compris</th></tr></thead>
 <tbody>${data.players.map((p) => `<tr><td><span class="eleve"><span class="avatar">${visage(p.avatar)}</span><span>${avecClasse(p)}</span></span></td>${p.etapes.filter((e) => etape(e.id)).map((e) => `<td>${cellule(e)}</td>`).join("")}<td>${pluriel(p.score, "point")}</td></tr>`).join("") || `<tr><td colspan="${etapes.length + 2}">Aucun élève pour l’instant.</td></tr>`}</tbody></table></div>
 ${refus.length ? `<h2>Réponses refusées, à discuter</h2><div class="tableau"><table><thead><tr><th>Élèves</th><th>Étape</th><th>Réponse</th><th>Commentaire reçu</th></tr></thead><tbody>${refus
   .map((r) => `<tr><td>${r.n}</td><td>${esc(etape(r.id).titre)}</td><td>${reponse(r.id, r.texte)}</td><td>${math(r.message)}</td></tr>`)
   .join("")}</tbody></table></div>` : ""}`;
  brancherOnglets(dashboard);
  $("#projeter").onclick = () => {
    projete = true;
    dashboard();
    $("#suivi-classe").focus({ preventScroll: true });
    scrollTo(0, 0);
  };
  if ($("#manage")) $("#manage").onclick = () => command(async () => apply(await call({ ...auth, action })));
}

$("#home").onclick = () =>
  command(async () => {
    if ((await flush()) !== false) home();
  });
$("#personal").onclick = () =>
  command(async () => {
    const zone = $("#secret");
    if (!zone.hidden) return void (zone.hidden = true);
    if ((await flush()) === false) return;
    const { secret } = await call({ ...auth, action: auth.teacher ? "teacherCode" : "playerCode" });
    $("output").textContent = secret;
    zone.hidden = false;
  });
home();
// Lien « Mes parties » du catalogue. Sans partie mémorisée, la reprise par code s’ouvre.
if (location.hash === "#parties") {
  if (!$("#parties")) $("#reprendre").open = true;
  ($("#parties") ?? $("#reprendre")).scrollIntoView();
}
