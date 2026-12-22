import { call } from "./kit/access.js";
import { esc } from "./kit/forms.js";
import { math } from "./kit/math.js";
import { brancherCalcul, calculer, clavierCalcul } from "./kit/calcul.js";
import { library } from "./kit/platform/library.js";
import { syncProgress } from "./kit/platform/progress.js";
import { liveSession } from "./kit/controllers/live.js";
import { bilans, figures } from "./courbe.js";

const $ = (s) => document.querySelector(s);
const book = library("oym.proba.");
// dossier : identifiant de la mission affichée, rien dans la salle de veille.
let auth, data, sync, cache, dossier;
const notify = (text) => ($("#notice").textContent = text);
const flush = () => sync?.flush();
const live = liveSession({
  state: () => ({ auth, data }),
  call,
  apply,
  flush,
  disconnect: accueil,
  toast: notify,
  error: notify,
});
const commande = (fn) =>
  live.run(async () => {
    notify("");
    await fn();
  });

function accueil() {
  if (auth?.temporary) book.remove(auth);
  auth = data = sync = cache = dossier = undefined;
  $("footer").hidden = $("#secret").hidden = true;
  $("#secret output").textContent = "";
  const parties = book.list();
  $("#game").innerHTML = `<section class="carte">
<h1>Le convoi part cette nuit</h1>
<p>Vous êtes officier de quart en salle de veille. Chaque dossier demande une décision. Prévoyez de quoi écrire. Les réponses numériques acceptent un calcul, comme 3×(2+5).</p>
<p><button type="button" class="primary" id="solo">Prendre le quart</button></p>
<label class="check"><input id="remember" type="checkbox"> Mémoriser ma partie sur cet appareil personnel</label></section>
${parties.length ? `<section class="carte"><h2>Mes parties</h2><ul class="parties">${parties.map((a, k) => `<li><button type="button" data-ouvrir="${k}">Reprendre · ${a.done} étapes sur ${a.total} · ${pts(a.score)} points</button><button type="button" class="plain" data-oublier="${k}">Oublier</button></li>`).join("")}</ul></section>` : ""}
<details class="carte"><summary>Reprendre avec un code</summary><form id="reprise"><label>Code personnel<input name="secret" autocomplete="off" required></label><button>Reprendre</button></form></details>`;
  $("#solo").onclick = () => entrer({ action: "solo" });
  $("#reprise").onsubmit = (e) => {
    e.preventDefault();
    entrer({ action: "resumePlayer", secret: e.target.elements.secret.value });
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

function entrer(q) {
  commande(async () => {
    const vue = await call(q);
    auth = {
      code: vue.code,
      token: vue.token ?? q.token,
      temporary: !q.token && !$("#remember").checked,
    };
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
          editable: !!v.missions?.some((m) => m.courante?.id === id),
          complete: !!v.missions?.some((m) => m.finies.some((e) => e.id === id)),
        })),
    });
    $("footer").hidden = false;
    apply(vue);
  });
}

function apply(vue) {
  const avant = data;
  data = vue;
  if (avant) sync.update(vue);
  book.remember(auth, vue);
  if (!avant || !dossier) return salle();
  const m = mission();
  afficher(m);
  // Le regard et le lecteur d’écran vont à ce qui vient de changer.
  viser(m.courante?.retour ? "#retour" : m.bilan ? "#bilan" : "#etape h2");
}
function viser(selecteur) {
  const cible = $(selecteur);
  cible.tabIndex = -1;
  cible.focus({ preventScroll: true });
  cible.closest("section").scrollIntoView({ block: "start" });
}
const mission = () => data.missions.find((m) => m.id === dossier);
const progression = (m) =>
  `<ol class="etapes" aria-label="${m.finies.length} étapes terminées sur ${m.total}">${Array.from({ length: m.total }, (_, k) => `<li class="${m.finies[k] ? (m.finies[k].points > 0 ? "ok" : "ko") : k === m.finies.length ? "ici" : ""}"></li>`).join("")}</ol>`;

// La salle de veille : un dossier par mission, dans l’ordre voulu par le joueur.
function salle() {
  dossier = undefined;
  const { missions, me, maximum } = data;
  const pieces = missions.filter((m) => m.bilan);
  $("#game").innerHTML = `<section class="carte"><div class="ligne"><h1 id="salle">Salle de veille</h1><p class="score"><b>${pts(me.score)}</b> / ${maximum} points</p></div>
${dire({ qui: "La colonelle", texte: "Vous n’aurez jamais la vérité, seulement des mesures. Dites-moi ce que vous supposez en les utilisant." })}</section>
${missions.map((m) => `<section class="carte"><div class="ligne"><p class="kicker">Mission ${m.numero}</p><p class="score"><b>${pts(m.score)}</b> / ${m.maximum}</p></div>
<h2>${esc(m.titre)}</h2><p>${math(m.resume)}</p>${progression(m)}
<p class="action"><button type="button" class="${m.bilan ? "" : "primary"}" data-mission="${m.id}">${m.bilan ? "Relire le dossier" : m.finies.length || m.courante.essai > 1 ? "Continuer le dossier" : "Ouvrir le dossier"}<span class="lecteur"> ${esc(m.titre)}</span></button></p></section>`).join("")}
${pieces.length ? `<section class="carte"><h2>Carnet</h2><ul>${pieces.map((m) => `<li>${math(m.bilan.piece)}</li>`).join("")}</ul></section>` : ""}`;
  for (const el of document.querySelectorAll("[data-mission]"))
    el.onclick = () => {
      dossier = el.dataset.mission;
      afficher(mission());
      scrollTo(0, 0);
      $("#titre").focus({ preventScroll: true });
    };
  scrollTo(0, 0);
}

// Un pari perdu donne un score négatif : signe moins, pas trait d’union.
const pts = (n) => String(n).replace("-", "−");
const dire = ({ qui, texte }) =>
  `<blockquote><b>${esc(qui)}</b> ${math(`« ${texte} »`)}</blockquote>`;

function finie(e, k, ouverte) {
  const reussie = e.points > 0;
  return `<details class="carte finie" ${ouverte ? "open" : ""}><summary><span>${k + 1}. ${math(e.question)}</span><b class="${reussie ? "gold" : "bad"}">${pts(e.points)} / ${e.maximum}</b></summary>
${e.contexte ? `<p>${math(e.contexte)}</p>` : ""}<p>${e.reponses.map((r) => `<span class="reponse ${r.juste ? "juste" : "fausse"}">${e.pari ? "Votre choix" : r.juste ? "Juste" : "À revoir"} · ${math(r.texte)}</span>`).join("")}</p>
${reussie || e.pari ? "" : `<p><b>Réponse attendue</b> · ${math(e.solution)}</p>`}<p>${math(e.explication)}</p>
${figures[e.id]?.() ?? ""}</details>`;
}

function saisie(e) {
  if (e.type === "choix")
    return `<fieldset><legend class="lecteur">Propositions</legend>${e.options.map((o, k) => {
      const essayee = e.retour?.x === k;
      return `<label class="option ${essayee ? "essayee" : ""}"><input type="radio" name="x" value="${k}" required ${essayee ? "disabled" : ""}><span>${math(o)}</span></label>`;
    }).join("")}</fieldset>`;
  return `<div class="nombre"><label for="valeur">Votre réponse, un nombre ou un calcul</label><span><input id="valeur" name="x" inputmode="decimal" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="60" required> ${esc(e.unite ?? "")}</span>${clavierCalcul()}</div>`;
}

function afficher(m) {
  const { finies, courante: e, bilan, score, maximum, total } = m;
  const derniere = finies.at(-1);
  $("#game").innerHTML = `<p><button type="button" class="plain retour-salle" data-salle>← Salle de veille</button></p><section class="carte ordre">
<div class="ligne"><p class="kicker">Mission ${m.numero}</p><p class="score"><b>${pts(score)}</b> / ${maximum} points</p></div>
<h1 id="titre" tabindex="-1">${esc(m.titre)}</h1><p>${math(m.situation)}</p><ul>${m.modele.map((x) => `<li>${math(x)}</li>`).join("")}</ul>${dire(m.ouverture)}
${progression(m)}</section>
${finies.map((x, k) => finie(x, k, x === derniere)).join("")}
${e ? `<section class="carte" id="etape"><p class="kicker">Étape ${e.rang} sur ${total}</p>${e.replique ? dire(e.replique) : ""}
${e.contexte ? `<p>${math(e.contexte)}</p>` : ""}<h2>${math(e.question)}</h2>
${e.retour ? `<p id="retour" class="retour"><b>Pas encore.</b> ${math(e.retour.texte)}</p>` : ""}
<form id="reponse">${saisie(e)}<button class="primary">Valider ma réponse</button>
<small>${e.essais === 1 ? "Un seul essai, choix définitif" : `${e.essai === 1 ? "Deux essais" : "Dernier essai"} · ${e.enJeu} points en jeu`}</small></form></section>` : ""}
${bilan ? `<section class="carte" id="etape"><h2 id="bilan">Mission accomplie · ${pts(score)} / ${maximum} points</h2>
${dire({ qui: "La colonelle", texte: bilan.texte })}
${bilans[m.id](bilan)}
<p class="piece"><b>Pièce ajoutée au carnet</b> ${math(bilan.piece)}</p>
<p><button type="button" class="primary" data-salle>Retour à la salle de veille</button></p></section>` : ""}`;
  for (const el of document.querySelectorAll("[data-salle]"))
    el.onclick = () =>
      commande(async () => {
        if ((await flush()) !== false) salle();
      });
  if (!e) return;
  const form = $("#reponse");
  const brouillon = cache.read(auth.token + "." + e.id)?.x ?? "";
  if (e.type !== "choix") form.elements.x.value = brouillon;
  else if (brouillon !== "") {
    const radio = form.querySelector(`[value="${CSS.escape(brouillon)}"]:not(:disabled)`);
    if (radio) radio.checked = true;
  }
  if (e.type !== "choix") brancherCalcul(form.elements.x, form);
  const valeur = () => new FormData(form).get("x") ?? "";
  form.oninput = () => sync.draft(e.id, { x: valeur() });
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
    if ((await flush()) !== false) accueil();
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
