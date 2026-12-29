import { call } from "./kit/access.js";
import { esc } from "./kit/forms.js";
import { math } from "./kit/math.js";
import { brancherCalcul, calculer, clavierCalcul } from "./kit/calcul.js";
import { library } from "./kit/platform/library.js";
import { syncProgress } from "./kit/platform/progress.js";
import { liveSession } from "./kit/controllers/live.js";
import { carnet } from "./carnet.js";
import { afficherNuits, volet as voletNuits } from "./nuits.js";
import { animer, oublier, parler, reprendre } from "./portrait.js";
import { ACCUEIL } from "./parole.js";
import * as son from "./son.js";
import { afficherRadio, boutonRadio } from "./radio.js";
import { lois, terrain } from "./terrain.js";
import { afficherMesures } from "./mesures.js";
import { bilans, essai, figures, lectures } from "./courbe.js";
import { carte, nuit } from "./route.js";
import { ecranEnseignant } from "./classe.js";
import { challenges, linked, unlink } from "./kit/platform/challenge.js";
import { MISSIONS, MOTS } from "./defi.js";
import { creerCourse } from "./course.js";
import { composer } from "./composer.js";
import { camion, grade, indicatif, tete, valide } from "./personnage.js";
import { vue3d } from "./vue3d.js";
import { essais } from "./essais.js";
import { ecran } from "./ecran.js";

const $ = (s) => document.querySelector(s);
const book = library("oym.proba.");
// dossier : identifiant de la mission affichée, rien dans la salle de veille.
let auth, data, sync, cache, dossier;
let nuitVue = false;
const notify = (text) => ($("#notice").textContent = text);
const flush = () => sync?.flush();
const live = liveSession({
  state: () => ({ auth, data }),
  call,
  apply: rafraichir,
  flush,
  disconnect: accueil,
  toast: notify,
  error: notify,
});
// L’étape à jouer : celle de la mission, puis son désaccord.
const enCours = (m) => m.courante ?? m.bilan?.desaccord?.courante;
const commande = (fn) =>
  live.run(async () => {
    notify("");
    await fn();
  });

const enseignant = ecranEnseignant({
  data: () => data,
  auth: () => auth,
  commande,
  call,
  envoyer: async (q) => apply(await call({ ...auth, ...q })),
});

// Le défi à durée limitée : son bouton vit dans le pied de page, toujours visible.
const defi = challenges({
  call,
  state: () => ({ auth, data }),
  contents: MISSIONS,
  words: MOTS,
  format: math,
  known: (code) => book.list().find((a) => a.code === code),
  enter: (q, temporaire) => {
    if (!temporaire && q.token) book.adopt(q.token);
    return entree(q, !temporaire);
  },
  send: (q) => live.attempt(async () => rafraichir(await call({ ...auth, ...q }))),
});
$("footer").prepend(defi.bar);
const organise = () => data?.challenge?.me.spectator;
// Les autres joueurs du défi, en camions : dans la salle de veille ou au-dessus du classement.
const course = creerCourse();
const enJeu = () => data.missions.filter((m) => !m.hors);
// Le personnage du joueur, sans effet sur la partie. L’appareil se souvient du dernier
// choix et le propose à la partie suivante.
const PERSONNAGE = "oym.proba.personnage";
const composerPersonnage = composer({
  boite: $("#composer"),
  async garder(code) {
    const vue = await call({ ...auth, action: "avatar", avatar: code });
    localStorage.setItem(PERSONNAGE, code);
    data = vue;
    sync.update(vue);
    salle(true);
    $("#reperes [data-perso]").focus({ preventScroll: true });
  },
});
document.addEventListener("click", (ev) => {
  if (ev.target.closest?.("[data-perso]") && data?.me) composerPersonnage(data.me.avatar, data.solo ? "" : data.me.name);
});
async function retrouver(vue) {
  const garde = localStorage.getItem(PERSONNAGE);
  if (!vue.token || vue.teacher || vue.challenge?.me.spectator || vue.status === "closed" || !valide(garde) || garde === vue.me.avatar) return vue;
  // Une apparence : la partie s’ouvre même si cet envoi échoue.
  return { ...(await call({ code: vue.code, token: vue.token, action: "avatar", avatar: garde }).catch(() => vue)), token: vue.token };
}
const fiche = ({ avatar, name }) => `<div class="fiche-perso"><p><b>${data.solo ? `${grade(avatar).nom} ${indicatif(avatar).nom}` : `${grade(avatar).abrege} ${esc(name)}`}</b><small>${data.solo ? "" : `${indicatif(avatar).nom}, `}${indicatif(avatar).metier}</small></p>${camion(avatar)}<button type="button" data-perso>Changer</button></div>`;

// Deux présentations du même jeu : la vallée en relief ou la carte dessinée.
// Le choix est propre à l’appareil. Les questions restent identiques.
const PREFERENCE = "oym.proba.vue";
let relief = localStorage.getItem(PREFERENCE) !== "2d";
const affichage = ecran({
  reperes: $("#reperes"),
  pages: $("#game"),
  change(id) {
    scene.page(id);
    surLeTerrain(id);
    if (nuitVive && id !== "nuit" && id !== "decisions") mille();
  },
  retour: () => commande(async () => { if ((await flush()) !== false) salle(); }),
});
// Le son est coupé à chaque ouverture : en classe, il ne démarre jamais tout seul.
function boutonSon() {
  const oui = son.actif();
  $("#son").hidden = !data || data.teacher;
  $("#son").setAttribute("aria-pressed", String(oui));
  $("#son").setAttribute("aria-label", oui ? "Couper le son" : "Activer le son");
  $("#son").innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="${oui ? "M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" : "M16 9.5l5 5M21 9.5l-5 5"}"/></svg><span>${oui ? "Son activé" : "Activer le son"}</span>`;
}
$("#son").onclick = async () => {
  if (await son.basculer()) reprendre();
  boutonSon();
};
const surPlace = essais({ hote: $("#essais"), change() {
    // Un geste dans la scène ouvre le panneau qui l’explique.
    if (affichage.ou().volet !== "essais") affichage.volet("essais", affichage.ou().ouvert);
    scene.essayer();
    affichage.ajuster();
  }, scenePrete: () => scene.prete() });
const scene = vue3d({
  essais: surPlace,
  math,
  detail: { lois: (id) => lois[id], change: commenter },
  nuitee: (e) => compterNuits(e),
  bruit: son.bruit,
  essayer: (rang) => mesurer(rang),
  garer(km) {
    // Le curseur de la question borne et arrondit lui-même.
    const curseur = $(".halte [type=range]");
    if (!curseur) return;
    curseur.value = km;
    curseur.dispatchEvent(new Event("input"));
  },
  hote: $("#scene"),
  ouvrir: (id) => !dossier && ouvrirDossier(id),
  echec() {
    relief = false;
    bouton();
    notify("La vue 3D n’est pas disponible sur cet appareil. Le jeu continue en 2D.");
    if (!data || data.teacher) return;
    if (dossier) redessiner();
    else salle(true);
  },
});
function bouton() {
  $("#relief").hidden = !data || data.teacher;
  $("#relief").textContent = relief ? "2D" : "3D";
  $("#relief").setAttribute("aria-label", relief ? "Passer en 2D" : "Passer en 3D");
  $("#relief").title = relief ? "Passer en 2D" : "Passer en 3D";
}
// Les mille nuits dans la vallée : le volet de la route laisse la place à leur compte.
// geste : « voir », « encore », « bout », ou rien pour revenir au poste.
let nuitVive, etatNuits;
function mille(geste) {
  const rejouees = data.epilogue?.nuit;
  nuitVive = !!geste && !!rejouees && relief;
  if ($("#nuits")) {
    $("#nuits").hidden = !nuitVive;
    $("#route").hidden = nuitVive;
  }
  if (nuitVive && geste !== "bout") affichage.volet("infos");
  scene.nuits(nuitVive ? rejouees : undefined, geste === "bout");
  affichage.ajuster();
}
function compterNuits(e) {
  etatNuits = e;
  if (nuitVive && $("#nuits")) afficherNuits($("#nuits"), data.epilogue.nuit, e);
}
// Au bilan, le volet commente ce que montre le lieu ; l’énoncé se replie.
function surLeTerrain(page) {
  const bloc = $("#terrain"), oui = !!bloc && (page === "bilan" || page === "debat");
  if (bloc && bloc.hidden === oui) {
    bloc.hidden = !oui;
    $("#enonce").open = !oui;
    affichage.ajuster();
  }
  scene.mesurer((affichage.ou().volet === "mesures" && dossier && enCours(mission())?.mesures) || undefined);
  scene.reagir(oui && affichage.ou().volet === "infos" ? { id: dossier, bilan: mission().bilan } : undefined);
  if (oui && vuDeFace !== undefined) commenter(vuDeFace);
  halter(page);
}
// La halte de la mission 3 : la scène suit la question, puis sa correction.
function halter(page = affichage.ou().page) {
  const id = "faisceau-halte", m = dossier && data && mission();
  if (m && page === "etape" && enCours(m)?.id === id) {
    const x = Number($("#valeur")?.value.replace(",", ".") || 0);
    if (x >= 0 && x <= 8) scene.halter({ x });
  } else scene.halter(m && page === "fini-" + id ? m.finies.find((e) => e.id === id).temoin : undefined);
}
// Un histogramme vu de face a son propre commentaire.
let vuDeFace;
function commenter(i) {
  vuDeFace = i;
  const p = $("#terrain p");
  if (!p) return;
  const m = mission();
  p.innerHTML = math(i === undefined ? terrain[m.id](m.bilan) : lois[m.id][i].texte);
  for (const b of document.querySelectorAll("#terrain [data-loi]")) b.setAttribute("aria-pressed", String(+b.dataset.loi === i));
  affichage.ajuster();
}
// Passage de la 3D à la 2D, ou l’inverse, dans un dossier.
const redessiner = () => (mission().bilan ? afficher(mission(), affichage.ou()) : decor());
function decor() {
  bouton();
  boutonSon();
  surPlace.afficher(dossier && data && !data.teacher ? mission() : undefined, relief);
  // Dans la salle d’attente d’un défi, le convoi attend le signal.
  if (data?.status === "waiting" && !scene.prete()) scene.nouvelle(false);
  if (relief && data && !data.teacher) scene.afficher(data.missions, dossier && mission().numero);
  else scene.fermer();
}
$("#relief").onclick = () =>
  commande(async () => {
    if ((await flush()) === false) return;
    relief = !relief;
    localStorage.setItem(PREFERENCE, relief ? "3d" : "2d");
    if (dossier) redessiner();
    else salle(true);
  });

function accueil() {
  if (auth?.temporary) book.remove(auth);
  auth = data = sync = cache = dossier = undefined;
  nuitVue = nuitVive = false;
  course.element.remove();
  oublier();
  son.quitter();
  defi.update();
  $("footer").hidden = $("#secret").hidden = true;
  $("#secret output").textContent = "";
  document.body.classList.remove("prof");
  $("#infos").hidden = true;
  affichage.quitter();
  decor();
  scene.nouvelle();
  const parties = book.list();
  const classes = book.credentials().filter((a) => a.teacher);
  $("#game").innerHTML = `<section class="carte">
<h1>Le convoi part cette nuit</h1>
<p>Vous êtes de quart en salle de veille. Chaque dossier demande une décision. Prévoyez de quoi écrire. Les réponses numériques acceptent un calcul, comme 3×(2+5).</p>
<p><button type="button" class="primary" id="solo">Prendre le quart</button></p>
<label class="check"><input id="remember" type="checkbox"> Mémoriser ma partie sur cet appareil personnel</label></section>
<form class="carte" id="rejoindre"><h2>Rejoindre une classe ou un défi</h2><div class="champs"><label>Code ou nom du lien<input name="code" maxlength="32" autocomplete="off" autocapitalize="characters" spellcheck="false" required></label><label>Pseudonyme<input name="name" maxlength="32" autocomplete="off" required></label><button>Rejoindre</button></div><label class="check"><input id="garder-classe" type="checkbox"> Mémoriser ma partie sur cet appareil personnel</label><p class="conseil">En classe, votre enseignant voit ce pseudonyme, vos réponses et le temps passé. Les autres élèves ne les voient pas. Dans un défi, le classement est visible de tous.</p></form>
<details class="carte" id="reprendre"><summary>Reprendre avec un code</summary><form id="reprise"><label>Code de reprise<input name="secret" autocomplete="off" autocapitalize="characters" spellcheck="false" required></label><label class="check"><input id="garder-reprise" type="checkbox"> Mémoriser ma partie sur cet appareil personnel</label><button>Reprendre</button></form></details>
<section class="carte"><h2>Défi à durée limitée</h2><p>Jouez à plusieurs pendant un temps choisi, seuls ou en équipes, avec un classement en direct.</p><p><button type="button" id="creer-defi">Créer un défi</button></p></section>
${parties.length ? `<section class="carte" id="parties"><h2>Mes parties</h2><ul class="parties">${parties.map((a, k) => `<li><button type="button" data-ouvrir="${k}">${a.solo ? "Solo" : `${a.title ? `Défi ${esc(a.title)}` : `Classe ${esc(a.code)}`} · ${esc(a.name)}`} · ${a.done} étapes sur ${a.total} · ${pts(a.score)} points</button><button type="button" class="plain" data-oublier="${k}">Oublier</button></li>`).join("")}</ul></section>` : ""}
<details class="carte" id="espace"><summary>Espace enseignant</summary><p>Créez une séance pour suivre une classe au fil du cours. Vous ouvrez les missions une à une, et une séance peut durer tout le semestre.</p>
<label class="check"><input id="garder-prof" type="checkbox"> Mémoriser la séance sur ce poste, s’il n’est pas partagé</label><p class="boutons"><button type="button" id="creer">Créer une séance</button>${classes.map((a, k) => `<button type="button" data-classe="${k}">Séance ${esc(a.code)}</button>`).join("")}</p>
<h3>Reprendre une séance</h3><form id="prof" class="champs"><label>Code de séance<input name="code" maxlength="6" autocomplete="off" spellcheck="false" required></label><label>Code enseignant<input name="secret" type="password" autocomplete="off" required></label><button>Ouvrir</button></form></details>
<p class="pied-accueil"><a href="/">Catalogue des jeux</a> · <a href="https://openyourmath.org/">openyourmath.org</a> · <a href="voix/credits.txt">Crédits des voix</a> · Mis à jour le <time datetime="2026-12-29">29 décembre 2026</time></p>`;
  const code = (f) => f.elements.code.value.trim().toUpperCase();
  $("#rejoindre").onsubmit = (e) => {
    e.preventDefault();
    const q = { action: "join", code: code(e.target), name: e.target.elements.name.value };
    commande(async () => {
      if (!(await defi.invite(q.code, q.name))) await entree(q, $("#garder-classe").checked);
    });
  };
  $("#creer-defi").onclick = defi.create;
  $("#prof").onsubmit = (e) => {
    e.preventDefault();
    entrer({ action: "resumeTeacher", code: code(e.target), secret: e.target.elements.secret.value }, "#garder-prof");
  };
  $("#creer").onclick = () => entrer({ action: "create" }, "#garder-prof");
  for (const el of document.querySelectorAll("[data-classe]"))
    el.onclick = () => {
      const { code, token } = classes[el.dataset.classe];
      entrer({ action: "state", code, token });
    };
  $("#solo").onclick = () => entrer({ action: "solo" });
  $("#reprise").onsubmit = (e) => {
    e.preventDefault();
    entrer({ action: "resumePlayer", secret: e.target.elements.secret.value }, "#garder-reprise");
  };
  for (const el of document.querySelectorAll("[data-ouvrir]"))
    el.onclick = () => {
      const { code, token } = parties[el.dataset.ouvrir];
      entrer({ action: "state", code, token });
    };
  for (const el of document.querySelectorAll("[data-oublier]"))
    el.onclick = () => {
      book.remove(parties[el.dataset.oublier]);
      accueil();
    };
}

const entrer = (q, garder = "#remember") =>
  commande(() => entree(q, !!q.token || $(garder).checked));
async function entree(q, garde) {
    const vue = await retrouver(await call(q));
    unlink();
    notify("");
    auth = {
      code: vue.code,
      token: vue.token ?? q.token,
      temporary: !garde,
      ...(vue.teacher && { teacher: true }),
    };
    $("footer").hidden = false;
    $("#personal").hidden = !!vue.teacher;
    $("#home").textContent = vue.teacher ? "Quitter l’écran enseignant" : "Quitter la partie";
    if (vue.teacher) {
      affichage.quitter();
      document.body.classList.add("prof");
      apply(vue);
      decor();
      return scrollTo(0, 0);
    }
    cache = auth.temporary ? book.temporary : book.local;
    sync = syncProgress({
      auth,
      data: vue,
      ...cache,
      call,
      notify,
      steps: (v) =>
        v.route.map((id) => ({
          id,
          fields: ["x"],
          editable: !!v.missions?.some((m) => enCours(m)?.id === id),
          complete: !!v.missions?.some((m) => [...m.finies, m.bilan?.desaccord?.finie].some((e) => e?.id === id)),
        })),
    });
    apply(vue);
}
// Qui organise sans jouer voit le classement à la place du jeu.
function organiser() {
  scene.fermer();
  document.body.classList.add("prof");
  $("#infos").hidden = $("#relief").hidden = $("#son").hidden = true;
  $("#game").before(course.element);
  course.suivre(data);
  defi.mount($("#game"));
}

function apply(vue) {
  const avant = data;
  data = vue;
  if (vue.teacher) {
    book.remember(auth, vue);
    return enseignant();
  }
  if (avant) sync.update(vue);
  book.remember(auth, vue);
  defi.update();
  if (organise()) return organiser();
  if (!avant || !dossier) return salle();
  const m = mission();
  const deja = avant.missions.find((x) => x.id === dossier).bilan;
  // Étape réussie : d’abord sa correction, puis le joueur passe à la suite.
  // Une étape jugée s’entend aussi ; un pari perdu compte comme une erreur.
  const jugee = m.bilan?.desaccord?.finie ?? m.finies.at(-1);
  son.bruit(!enCours(m)?.retour && jugee.points > 0 ? "juste" : "faux");
  // Après une erreur, la piste déjà ouverte reste sous les yeux.
  const garde = enCours(m)?.retour && affichage.ou().volet === "radio";
  afficher(m, { ...(garde && { volet: "radio" }), page: deja ? "debat" : m.courante?.retour ? "etape" : "fini-" + m.finies.at(-1).id });
  viser(enCours(m)?.retour ? "#retour" : "[data-page]:not([hidden]) h2");
}
// Le sondage d’une classe, toutes les trois secondes : l’écran ne bouge que si
// ce qui est affiché a changé, et jamais pendant une saisie sans raison.
function rafraichir(vue) {
  const avant = data;
  const montre = (v) => JSON.stringify(v.teacher
    ? v
    : [v.status, dossier ? v.missions.find((m) => m.id === dossier) : [v.missions, v.me.score, v.maximum, v.epilogue]]);
  const change = montre(avant) !== montre(vue);
  if (vue.teacher) return void (change ? apply(vue) : (data = vue));
  data = vue;
  sync.update(vue);
  book.remember(auth, vue);
  defi.update();
  course.suivre(vue);
  if (!change || organise()) return;
  // Le signal de l’organisateur fait sortir les camions du dépôt.
  const signal = relief && avant.status === "waiting" && vue.status === "live";
  if (signal && !scene.prete()) scene.nouvelle();
  if (!dossier) {
    salle(true);
    if (signal) scene.revoir();
    if (vue.status === "closed") notify(vue.challenge ? "Le défi est terminé." : "La séance est terminée.");
    return;
  }
  const ouEtait = affichage.ou();
  const ferme = !avant.missions.find((m) => m.id === dossier).ferme && mission().ferme;
  afficher(mission(), ferme ? {} : ouEtait);
  if (ferme) notify(vue.status === "closed" ? (vue.challenge ? "Le défi" : "La séance") + " est terminé" + (vue.challenge ? "" : "e") + ". Votre nuit finale vous attend en salle de veille." : "Votre enseignant a fermé ce dossier. Vos réponses sont conservées.");
}
// Appel radio : le brouillon est gardé, la page ne change pas, la réponse arrive dans le volet.
let voletAvant = "infos";
const appeler = (niveau) =>
  commande(async () => {
    const { page } = affichage.ou();
    if ((await flush()) === false) return;
    const vue = await call({ ...auth, action: "appel", i: enCours(mission()).id, niveau });
    data = vue;
    sync.update(vue);
    book.remember(auth, vue);
    son.bruit("radio");
    afficher(mission(), { page, volet: "radio", ouvert: true });
    $("#radio h2").focus({ preventScroll: true });
    $("#radio").scrollTop = niveau === 2 ? $("#radio").scrollHeight : 0;
  });
// Une mesure d’essai. rang : un double clic ne compte qu’une fois.
const mesurer = (rang) =>
  commande(async () => {
    const { page, ouvert } = affichage.ou();
    if ((await flush()) === false) return;
    const vue = await call({ ...auth, action: "mesurer", i: enCours(mission()).id, rang });
    data = vue;
    sync.update(vue);
    book.remember(auth, vue);
    son.bruit("mesure");
    afficher(mission(), { page, volet: "mesures", ouvert });
    ($("[data-mesurer]:not(:disabled)") ?? $("#mesures h2")).focus({ preventScroll: true });
  });
function viser(selecteur) {
  const cible = $(selecteur);
  cible.tabIndex = -1;
  cible.focus({ preventScroll: true });
  cible.closest("[data-page]").scrollTop = 0;
}
const mission = () => data.missions.find((m) => m.id === dossier);
const progression = (m) =>
  `<span class="etapes" aria-hidden="true">${Array.from({ length: m.total }, (_, k) => {
    const e = m.finies[k];
    return `<i class="${e ? (e.points > 0 ? "ok" : "ko") : k === m.finies.length && !m.ferme ? "ici" : ""}"></i>`;
  }).join("")}</span><span class="lecteur">${m.finies.length} étapes finies sur ${m.total}</span>`;

function salle(garder = false) {
  const avant = garder && !dossier ? affichage.ou() : {};
  dossier = undefined;
  nuitVive &&= relief;
  const { me, maximum, epilogue, solo } = data;
  const missions = data.missions.filter((m) => !m.ferme || m.situation);
  // Un défi ne montre que les missions choisies par son organisateur.
  const attente = data.challenge ? [] : data.missions.filter((m) => m.ferme && !m.situation);
  const nombre = data.challenge?.content.length ?? data.missions.length;
  const finies = missions.filter((m) => m.bilan);
  const conseil = missions.find((m) => !m.bilan && !m.ferme);
  const manque = (m) => m.bilan ? [] : m.apres.filter((n) => {
    const x = data.missions.find((x) => x.numero === n);
    return !x.bilan && !(data.challenge && x.ferme);
  });
  const liste = (n) => n.length > 1 ? `les missions ${n.slice(0, -1).join(", ")} et ${n.at(-1)}` : `la mission ${n[0]}`;
  const etat = (m) => {
    const d = m.bilan?.desaccord;
    if (d) return d.finie ? `Désaccord tranché · ${d.finie.points} / 10 points` : d.courante ? "Trancher le désaccord" : "Terminée";
    if (m.bilan) return "Terminée";
    if (m.ferme) return "Fermée, à relire";
    if (m.finies.length || m.courante.essai > 1) return "Continuer le dossier";
    if (m === conseil) return "Conseillée maintenant";
    return manque(m).length ? `De préférence après ${liste(manque(m))}` : "À ouvrir";
  };
  const fini = enJeu().every((m) => m.bilan);
  const nuitee = epilogue?.nuit && nuit(epilogue.nuit);
  $("#infos").hidden = false;
  $("#infos").onclick = (ev) => {
    if (ev.target.id === "revoir") scene.revoir();
    const { nuits } = ev.target.dataset;
    if (nuits) mille(nuits === "poste" ? undefined : nuits);
  };
  $("#infos").innerHTML = `${relief && nuitee ? voletNuits(epilogue.nuit.total) : ""}<div id="route">${carte(enJeu(), relief)}${epilogue ? "" : fiche(me)}${epilogue || data.challenge ? "" : parler(ACCUEIL)}</div>`;
  if (data.challenge) {
    $("#route").append(course.element);
    course.suivre(data);
  }
  $("#game").innerHTML = `<section class="carte page" data-page="dossiers" aria-label="Dossiers">
${data.status === "closed" ? `<p>${data.challenge ? "Le défi est terminé" : "La séance est terminée"}. Vous pouvez relire vos dossiers.</p>` : data.status === "waiting" ? "<p>Le défi n’a pas commencé. Les dossiers s’ouvriront au départ.</p>" : !missions.length ? "<p>Aucun dossier n’est encore ouvert. Cette page se met à jour dès que votre enseignant en ouvre un.</p>" : ""}
<ul class="dossiers">${missions.map((m) => `<li><button type="button" class="${m === conseil ? "primary" : ""}" data-mission="${m.id}"><b class="numero n${m.bilan?.niveau ?? ""}">${m.numero}</b><span class="nom">${esc(m.titre)}</span><small>${etat(m)}</small><span class="points">${pts(m.score)} / ${m.maximum}</span>${progression(m)}</button></li>`).join("")}</ul>
${attente.length && missions.length && data.status !== "closed" ? `<p class="conseil attente">Pas encore ouverts : ${attente.map((m) => `${m.numero}. ${esc(m.titre)}`).join(" · ")}</p>` : ""}</section>
${finies.length ? `<section class="carte page" data-page="carnet"></section>` : ""}
${epilogue ? `<section class="carte page" data-page="nuit"><h2>${fini ? "Le convoi est arrivé" : "La nuit se termine"}</h2>${parler(epilogue)}${nuitee?.resultat ?? ""}${nuitee ? `<p class="commandes">${relief ? `<button type="button" class="primary" id="voir-nuits">Voir ces nuits dans la vallée</button>` : ""}<button type="button" class="${relief ? "" : "primary"}" data-aller-a="decisions">Voir vos décisions</button></p>` : ""}</section>${nuitee ? `<section class="carte page" data-page="decisions"><h2>Vos décisions</h2>${nuitee.decisions}</section>` : ""}` : ""}`;
  affichage.presenter({
    surtitre: `${solo ? "" : `${data.challenge ? "Défi" : `Classe ${esc(data.code)}`} · ${grade(me.avatar).abrege} ${esc(me.name)} · `}${finies.length} ${finies.length > 1 ? "missions finies" : "mission finie"} sur ${nombre}`,
    titre: "Salle de veille",
    avatar: `<button type="button" class="avatar" data-perso aria-label="Changer de personnage" title="Changer de personnage">${tete(me.avatar)}</button>`,
    id: "salle",
    score: `<b>${pts(me.score)}</b> / ${maximum} points`,
    nav: [
      { aller: "dossiers", nom: "Dossiers", seul: !finies.length && !epilogue },
      { volet: "infos", nom: relief ? "Vallée" : "Carte", seul: true },
      ...(finies.length ? [{ aller: "carnet", nom: "Carnet" }] : []),
      ...(epilogue ? [{ aller: "nuit", nom: "Nuit" }] : []),
      ...(nuitee ? [{ aller: "decisions", nom: "Décisions" }] : []),
    ],
  });
  for (const el of document.querySelectorAll("[data-mission]"))
    el.onclick = () => ouvrirDossier(el.dataset.mission);
  if (finies.length)
    carnet($("[data-page=carnet]"), finies, {
      revoir: ouvrirDossier,
      change() {
        affichage.ajuster();
        $("[data-fiche][aria-current]").focus({ preventScroll: true });
      },
    });
  allerA();
  if ($("#voir-nuits")) $("#voir-nuits").onclick = () => mille("voir");
  const existe = avant.page && $(`#game [data-page="${avant.page}"]`);
  // L’épilogue s’ouvre de lui-même quand il vient d’arriver.
  affichage.montrer(existe && !(epilogue && !nuitVue) ? avant.page : epilogue && !nuitVue ? "nuit" : "dossiers");
  if (epilogue) nuitVue = true;
  affichage.volet("infos", !!avant.ouvert);
  decor();
  animer(document.body);
  // La page a été redessinée pendant les nuits : leur volet reste en place.
  if (nuitVive && $("#nuits")) {
    $("#nuits").hidden = false;
    $("#route").hidden = true;
    if (etatNuits) compterNuits(etatNuits);
  }
}
const allerA = () => {
  for (const el of document.querySelectorAll("[data-aller-a]"))
    el.onclick = () => {
      affichage.montrer(el.dataset.allerA);
      if (el.dataset.allerA === "etape" && enCours(mission())?.mesures) affichage.volet("mesures", false);
      viser("[data-page]:not([hidden]) h2");
    };
};

function ouvrirDossier(id) {
  dossier = id;
  const m = mission();
  // Première ouverture : sur téléphone, l’énoncé passe avant la question.
  const neuf = m.courante && !m.finies.length && m.courante.essai === 1;
  afficher(m, { volet: "infos", ouvert: !!neuf });
  // Départ du chronomètre : le jeu continue même si cet envoi échoue.
  if (enCours(m) && !m.ferme) call({ ...auth, action: "chrono", i: id }).catch(() => {});
  $("#titre").focus({ preventScroll: true });
}

// Un pari perdu donne un score négatif : signe moins, pas trait d’union.
const pts = (n) => String(n).replace("-", "−");
const dire = ({ qui, texte }) =>
  `<blockquote><b>${esc(qui)}</b> ${math(`« ${texte} »`)}</blockquote>`;
// Dans un désaccord, dire() garde les trois avis sans portrait : ils restent à égalité.

// Ouvert tant qu’il y a la place : voir ajuster() dans ecran.js.
const replier = (nom, contenu, classe = "") => `<details class="repli ${classe}" open><summary>${nom}</summary>${contenu}</details>`;

function finie(e, k, m) {
  const reussie = e.points > 0;
  const suite = m.courante ? ["etape", k === m.finies.length - 1 ? "Étape suivante" : "Revenir à la question"] : ["bilan", "Voir le bilan"];
  return `<section class="carte page finie" data-page="fini-${e.id}"><div class="ligne"><p class="kicker">Correction de l’étape ${k + 1}</p><b class="${reussie ? "gold" : "bad"}">${pts(e.points)} / ${e.maximum}</b></div>
<h2>${math(e.question)}</h2><p>${e.reponses.map((r) => `<span class="reponse ${r.juste ? "juste" : "fausse"}">${e.pari ? "Votre choix" : r.juste ? "Juste" : "À revoir"} · ${math(r.texte)}</span>`).join("")}</p>
${reussie || e.pari ? "" : `<p><b>Réponse attendue</b> · ${math(e.solution)}</p>`}<p>${math(e.explication)}</p>
<div class="figures">${e.rate ? essai(e.rate) : ""}${figures[e.id]?.(e.temoin) ?? ""}</div>
${m.ferme && !m.bilan ? "" : `<p class="pied"><button type="button" class="primary" data-aller-a="${suite[0]}">${suite[1]}</button></p>`}</section>`;
}

function saisie(e, texte = math) {
  if (e.type === "choix")
    return `<fieldset><legend class="lecteur">Propositions</legend>${e.options.map((o, k) => {
      const essayee = e.retour?.x === k;
      return `<label class="option ${essayee ? "essayee" : ""}"><input type="radio" name="x" value="${k}" required ${essayee ? "disabled" : ""}><span>${texte(o)}${e.notes ? `<small>${math(e.notes[k])}</small>` : ""}</span></label>`;
    }).join("")}</fieldset>`;
  const lecture = lectures[e.id];
  return `${lecture ? lecture.html() : ""}<div class="nombre"><label for="valeur">${lecture ? (lecture.nom ?? "Votre lecture, au curseur ou au clavier") : "Votre réponse, un nombre ou un calcul"}</label><span><input id="valeur" name="x" inputmode="decimal" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="60" required> ${esc(e.unite ?? "")}</span>${lecture ? "" : clavierCalcul()}</div>`;
}

const formulaire = (e, texte) => `${e.retour ? `<div class="${e.retour.apercu ? "avec-figure" : ""}"><p id="retour" class="retour"><b>Pas encore.</b> ${math(e.retour.texte)}</p>${e.retour.apercu ? `<div class="figures">${essai(e.retour.apercu)}</div>` : ""}</div>` : ""}
<form id="reponse">${saisie(e, texte)}<p class="pied"><button class="primary">Valider ma réponse</button>${boutonRadio(e.radio)}
<small>${e.essais === 1 ? "Une seule réponse, choix définitif" : `${e.essai === 1 ? "Deux essais" : "Dernier essai"} · ${e.enJeu} points en jeu`}</small></p></form>`;
// Trois avis plausibles sur une même situation : chaque avis est une proposition.
function debat({ titre, avis, courante: e, finie: f }) {
  const parole = (nom) => {
    const a = avis.find((x) => x.qui === nom);
    return a ? dire(a) : esc(nom);
  };
  return `<section class="carte page" id="debat" data-page="debat"><div class="ligne"><p class="kicker">Désaccord</p>${f ? `<p class="score"><b>${f.points}</b> / ${f.maximum} points</p>` : ""}</div><h2>${esc(titre)}</h2>
${replier("La situation", `<p>${math((e ?? f).contexte)}</p>`)}${e && !e.retour ? `<p><b>${math(e.question)}</b></p>` : ""}
${e ? formulaire(e, parole) : `<p>${f.reponses.map((r) => `<span class="reponse ${r.juste ? "juste" : "fausse"}">${r.juste ? "Juste" : "À revoir"} · ${esc(r.texte)}</span>`).join("")}</p>${f.points > 0 ? "" : `<p><b>Réponse attendue</b> · ${esc(f.solution)}</p>`}<p>${math(f.explication)}</p>
<details><summary>Relire les trois avis</summary>${avis.map(dire).join("")}</details><p class="pied"><button type="button" class="primary" data-salle>Retour à la salle de veille</button></p>`}</section>`;
}

function afficher(m, { page, volet = "infos", ouvert = false } = {}) {
  const { finies, bilan, score, maximum, total } = m;
  const e = enCours(m), d = bilan?.desaccord;
  $("#infos").hidden = false;
  const lieu = relief && bilan && terrain[m.id];
  $("#infos").innerHTML = `${lieu ? `<div id="terrain" hidden><h2>Sur le terrain</h2><p>${math(lieu(bilan))}</p><div class="lois"><button type="button" id="rejouer">Rejouer</button>${(lois[m.id] ?? []).map((l, i) => `<button type="button" data-loi="${i}" aria-pressed="false">${math(l.nom)}</button>`).join("")}</div></div><details id="enonce" open><summary>Énoncé</summary>` : "<h2>Énoncé</h2>"}<p>${math(m.situation)}</p><ul>${m.modele.map((x) => `<li>${math(x)}</li>`).join("")}</ul>${parler(m.ouverture)}${m.regleBonus ? `<p class="conseil">Bonus de ${m.regleBonus.points} points si vous finissez en moins de ${m.regleBonus.minutes} minutes, avec ${m.regleBonus.justes} étapes sur ${total} justes du premier coup et sans demander de méthode par radio.</p>` : ""}
${m.courante && !finies.length ? `<p class="pied etroit"><button type="button" class="primary" data-aller-a="etape">Passer à la question</button></p>` : ""}${lieu ? "</details>" : ""}`;
  $("#infos").onclick = (ev) => {
    if (ev.target.id === "rejouer") return scene.rejouer();
    const b = ev.target.closest("[data-loi]");
    if (b) scene.detailler(b.getAttribute("aria-pressed") === "true" ? undefined : +b.dataset.loi);
  };
  $("#game").innerHTML = `${finies.map((x, k) => finie(x, k, m)).join("")}
${m.courante ? `<section class="carte page" id="etape" data-page="etape"><p class="kicker">Étape ${e.rang} sur ${total}</p>${e.replique && !e.retour ? replier(esc(e.replique.qui), parler(e.replique), "replique") : ""}
${e.contexte ? replier("Contexte", `<p>${math(e.contexte)}</p>`) : ""}<h2>${math(e.question)}</h2>${e.partage ? `<p class="conseil">${esc(e.partage)}</p>` : ""}
${e.mesures ? `<p class="etroit"><button type="button" data-essayer>Essayer l’appareil</button></p>` : ""}${formulaire(e)}</section>` : ""}
${m.ferme && !bilan ? `<section class="carte page" data-page="etape"><h2>Dossier fermé</h2><p>${data.status === "closed" ? (data.challenge ? "Le défi est terminé." : "La séance est terminée.") : "Votre enseignant peut le rouvrir."} Vos réponses sont conservées.</p></section>` : ""}
${bilan ? `<section class="carte page" id="etape" data-page="bilan"><h2 id="bilan">Mission accomplie · ${pts(score)} / ${maximum} points</h2>
${m.bonus ? `<p class="gold"><b>Bonus de rapidité : + ${m.bonus} points</b></p>` : ""}
${parler({ qui: "La colonelle", texte: bilan.texte })}
<div class="figures">${bilans[m.id](bilan)}</div>
<p class="piece"><b>Pièce ajoutée au carnet</b> ${math(bilan.piece)}</p>
${d?.courante ? "<p>Avant de partir : l’équipe n’est pas d’accord sur un point.</p>" : ""}<p class="pied">${d?.courante ? `<button type="button" class="primary" data-aller-a="debat">Trancher le désaccord</button> ` : ""}<button type="button" class="${d?.courante ? "" : "primary"}" data-salle>Retour à la salle de veille</button></p></section>` : ""}
${d ? debat(d) : ""}`;
  const experience = surPlace.connait(m);
  affichage.presenter({
    surtitre: `Mission ${m.numero}${data.challenge ? "" : ` sur ${data.missions.length}`}`,
    titre: m.titre,
    id: "titre",
    score: `<b>${pts(score)}</b> / ${maximum} points`,
    sortie: true,
    nav: [
      { volet: "infos", nom: relief && bilan ? "Terrain" : "Énoncé", seul: !experience && !e?.mesures },
      ...(experience ? [{ volet: "essais", nom: "Essayer" }] : []),
      ...(e?.mesures ? [{ volet: "mesures", nom: "Essayer" }] : []),
      ...Array.from({ length: total }, (_, k) => {
        const f = finies[k], ici = k === finies.length && m.courante;
        return { aller: f ? "fini-" + f.id : "etape", nom: String(k + 1), etat: "pas " + (f ? (f.points > 0 ? "ok" : "ko") : ici ? "ici" : ""), inactif: !f && !ici, dit: `Étape ${k + 1}, ${f ? "finie" : ici ? "en cours" : "à venir"}` };
      }),
      { aller: "bilan", nom: "Bilan", inactif: !bilan },
      ...(d ? [{ aller: "debat", nom: "Débat", dit: "Désaccord", etat: d.courante ? "ici" : "" }] : []),
    ],
  });
  const existe = page && $(`#game [data-page="${page}"]`);
  affichage.montrer(existe ? page : d?.courante ? "debat" : bilan ? "bilan" : "etape");
  afficherRadio($("#radio"), e, { appeler, fermer: () => { affichage.volet(voletAvant, false); viser(enCours(mission())?.retour ? "#retour" : "[data-page]:not([hidden]) h2"); } });
  afficherMesures($("#mesures"), e?.mesures, { mesurer, fermer: () => { affichage.volet("mesures", false); viser("[data-page]:not([hidden]) h2"); } });
  if ($("[data-essayer]")) $("[data-essayer]").onclick = () => affichage.volet("mesures");
  if (volet === "infos" && !ouvert && e?.mesures && (page ?? "etape") === "etape") volet = "mesures";
  if (volet === "mesures" && !e?.mesures) volet = "infos";
  affichage.volet((volet === "essais" && !experience) || (volet === "radio" && !e) ? "infos" : volet, ouvert);
  allerA();
  for (const el of document.querySelectorAll("[data-salle]"))
    el.onclick = () =>
      commande(async () => {
        if ((await flush()) !== false) salle();
      });
  decor();
  animer(document.body);
  if (!e) return;
  const form = $("#reponse");
  const brouillon = cache.read(auth.token + "." + e.id)?.x ?? "";
  if (e.type !== "choix") form.elements.x.value = brouillon;
  else if (brouillon !== "") {
    const radio = form.querySelector(`[value="${CSS.escape(brouillon)}"]:not(:disabled)`);
    if (radio) radio.checked = true;
  }
  if (lectures[e.id]) lectures[e.id].brancher(form.querySelector(".lecture"), form.elements.x);
  else if (e.type !== "choix") brancherCalcul(form.elements.x, form);
  form.querySelector("[data-radio]").onclick = () => {
    voletAvant = affichage.ou().volet === "radio" ? voletAvant : affichage.ou().volet;
    if (!e.radio.recus.length) return appeler(1);
    affichage.volet("radio");
    animer($("#radio"));
    $("#radio h2").focus({ preventScroll: true });
  };
  const valeur = () => new FormData(form).get("x") ?? "";
  form.oninput = () => {
    sync.draft(e.id, { x: valeur() });
    halter();
  };
  halter();
  form.onsubmit = (ev) => {
    ev.preventDefault();
    commande(async () => {
      const x = e.type === "choix" ? Number(valeur()) : calculer(valeur());
      if ((await flush()) === false) return;
      apply(await call({ ...auth, action: "answer", i: e.id, essai: e.essai, x }));
    });
  };
}

$("#home").onclick = () =>
  commande(async () => {
    if ((await flush()) !== false && !(await defi.leave(accueil))) accueil();
  });
$("#personal").onclick = () =>
  commande(async () => {
    const el = $("#secret");
    if (!el.hidden) return void (el.hidden = true);
    if ((await flush()) === false) return;
    const { secret } = await call({ ...auth, action: "playerCode" });
    $("#secret output").textContent = secret;
    el.hidden = false;
  });
accueil();
// Lien ou QR code projeté par l’enseignant : le code est déjà saisi.
function suivreLien(debut) {
  const code = linked();
  if (!code) return debut && defi.resume().catch((e) => notify(e.message));
  if (data) return unlink(), notify("Quittez d’abord votre partie, puis ouvrez de nouveau le lien.");
  const champs = $("#rejoindre").elements;
  champs.code.value = code;
  return defi.invite(code).then((oui) => oui || champs.name.focus(), (e) => notify(e.message));
}
addEventListener("hashchange", () => suivreLien(false));
suivreLien(true);
// Lien « Mes parties » du catalogue. Sans partie mémorisée, la reprise par code s’ouvre.
if (location.hash === "#parties") {
  if (!$("#parties")) $("#reprendre").open = true;
  ($("#parties") ?? $("#reprendre")).scrollIntoView();
}
