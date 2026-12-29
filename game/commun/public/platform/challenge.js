// L’interface des défis à durée limitée, la même pour tous les jeux. Le jeu place
// le bouton `bar` dans son en-tête, appelle `update` à chaque nouvelle vue et fournit
// de quoi entrer dans une partie. Tout le reste se passe dans une fenêtre à part.
import { esc } from "../forms.js";
import { reportView, followView, download } from "./report.js";

const durations = [
  [15, "15 minutes"], [30, "30 minutes"], [45, "45 minutes"], [60, "1 heure"],
  [90, "1 heure 30"], [120, "2 heures"], [1440, "1 jour"], [4320, "3 jours"], [10080, "7 jours"],
  [20160, "14 jours"], [43200, "30 jours"], [86400, "60 jours"], [129600, "90 jours"], [259200, "180 jours"],
];
const plural = (n, word) => `${n} ${word}${n > 1 ? "s" : ""}`;
const points = (n) => n.toLocaleString("fr-FR").replace("-", "−");
const ordinal = (n) => n + (n === 1 ? "er" : "e");
const length = (minutes) => {
  const d = Math.floor(minutes / 1440), h = Math.floor((minutes % 1440) / 60), m = minutes % 60;
  return [d && plural(d, "jour"), h && plural(h, "heure"), m && plural(m, "minute")].filter(Boolean).join(" ");
};
export function clock(ms) {
  const s = Math.ceil(Math.max(0, ms) / 1000), two = (n) => String(n).padStart(2, "0");
  if (s >= 86400) return `${Math.floor(s / 86400)} j ${Math.floor((s % 86400) / 3600)} h`;
  if (s >= 3600) return `${Math.floor(s / 3600)} h ${two(Math.floor((s % 3600) / 60))}`;
  return `${Math.floor(s / 60)}:${two(s % 60)}`;
}
const until = (at) => new Date(at).toLocaleString("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
const day = 1440;
const ago = (ms) => {
  const m = Math.floor(ms / 60000);
  return m < 1 ? "à l’instant" : m < 60 ? `il y a ${m} min` : m < 1440 ? `il y a ${Math.floor(m / 60)} h` : `il y a ${Math.floor(m / 1440)} j`;
};
const button = (act, label, cls = "", attrs = "") =>
  `<button type="button" class="${cls}" data-defi="${esc(act)}" ${attrs}>${label}</button>`;

/**
 * @param {object} o
 * @param {(q:object)=>Promise<any>} o.call
 * @param {()=>{auth?:any,data?:any}} o.state
 * @param {(q:object,temporary:boolean)=>Promise<void>} o.enter Entre dans une partie ; lève une erreur en cas d’échec.
 * @param {(q:object)=>Promise<void>} o.send Envoie une action et applique la vue reçue.
 * @param {{id:string|number,title:string}[]} o.contents
 * @param {(code:string)=>{code:string,token:string}|undefined} o.known Accès déjà mémorisé sur cet appareil.
 * @param {{contents:string,progress:string,tie:string,gift:string,open?:{tie?:string,note?:string}}} o.words
 *   `open` : départage et conseil propres aux défis joués chacun à son heure.
 * @param {(text:string)=>string} [o.format] Met en forme les textes du bilan, par exemple leurs formules.
 */
export function challenges({ call, state, enter: join, send, known, contents, words, format = esc }) {
  // Recharger la page par erreur ne doit pas coûter le défi : l’accès reste dans
  // cet onglet, et disparaît avec lui.
  const place = "oym.defi" + location.pathname;
  async function enter(q, temporary) {
    await join(q, temporary);
    const { code, token } = state().auth;
    // Qui reprend avec son code l’a déjà noté : inutile de le lui redonner.
    const noted = q.action === "resumePlayer" || (kept()?.code === code && kept().noted);
    if (current()) sessionStorage.setItem(place, JSON.stringify({ code, token, temporary, noted }));
  }
  // Le dernier message vu, pour signaler au retour ceux reçus entre-temps.
  const seenAt = "oym.defi.lu" + location.pathname;
  function lastSeen(code, id) {
    const all = JSON.parse(localStorage.getItem(seenAt) ?? "{}");
    if (id !== undefined && all[code] !== id)
      // Seuls les derniers défis suivis sur cet appareil sont retenus.
      localStorage.setItem(seenAt, JSON.stringify(Object.fromEntries([...Object.entries(all).filter(([c]) => c !== code), [code, id]].slice(-10))));
    return all[code];
  }
  const kept = () => JSON.parse(sessionStorage.getItem(place) ?? "null");
  async function resume(code) {
    const mine = kept();
    const saved = mine && (!code || mine.code === code) ? mine : code && known(code);
    if (!saved) return false;
    try {
      await enter({ action: "state", code: saved.code, token: saved.token }, !!saved.temporary);
      if (saved.temporary && !saved.noted && current()) await keep(() => dialog.close()).catch(() => {});
      return true;
    } catch (e) {
      if (!/expiré|introuvable/i.test(e.message)) throw e;
      if (saved === mine) sessionStorage.removeItem(place);
      return false;
    }
  }
  const dialog = document.createElement("dialog");
  dialog.className = "defi";
  dialog.setAttribute("aria-labelledby", "defi-titre");
  const notice = document.createElement("p");
  notice.className = "defi-avis";
  notice.setAttribute("role", "status");
  notice.hidden = true;
  document.body.append(notice);
  const bar = document.createElement("button");
  bar.type = "button";
  bar.className = "defi-barre";
  bar.hidden = true;
  bar.dataset.defi = "main";
  // L’organisateur a en plus un bouton nommé : le temps restant ne dit pas qu’il s’ouvre.
  const tools = document.createElement("span"), follow = document.createElement("button");
  tools.className = "defi-outils";
  follow.type = "button";
  follow.className = "defi-suivre";
  follow.dataset.defi = "follow";
  follow.textContent = "Suivre les joueurs";
  follow.hidden = true;
  tools.append(bar, follow);

  let view = "", page, deadline, before, busy = false, noticeTimer, secret, asked, after, whole = false, summary, tracked;
  const current = () => state().data?.challenge;
  const status = () => state().data?.status;
  const address = (c) => location.origin + location.pathname + "#rejoindre=" + (c.link ?? state().data.code);

  function say(text) {
    notice.hidden = false;
    notice.textContent = text;
    // Une fenêtre modale recouvre la page : l’avis s’affiche alors dedans.
    (dialog.open ? dialog : document.body).append(notice);
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => (notice.hidden = true), 5000);
  }
  function tick() {
    if (deadline === undefined) return;
    const text = clock(deadline - Date.now());
    for (const el of document.querySelectorAll("[data-defi-temps]"))
      if (el.textContent !== text) el.textContent = text;
  }
  setInterval(tick, 500);

  // Ne redessine que si le contenu change, sans perdre le focus ni le défilement.
  const drawn = new WeakMap();
  function draw(root, html) {
    if (drawn.get(root) === html) return;
    drawn.set(root, html);
    const active = root.contains(document.activeElement) && document.activeElement.dataset.defi;
    const top = root.scrollTop;
    const kept = notice.parentElement === root;
    root.innerHTML = html;
    if (kept) root.append(notice);
    root.scrollTop = top;
    if (active) root.querySelector(`[data-defi="${CSS.escape(active)}"]`)?.focus({ preventScroll: true });
    tick();
  }
  const heading = (title, back = "") =>
    `<div class="defi-tete"><h2 id="defi-titre" tabindex="-1">${esc(title)}</h2>${back}${button("close", "Fermer", "plain")}</div>`;
  const failure = '<p class="defi-erreur" role="alert"></p>';

  function show(next, html) {
    view = next;
    secret = undefined;
    drawn.delete(dialog);
    draw(dialog, html);
    // La fenêtre ne reste dans la page que le temps de servir.
    if (!dialog.isConnected) document.body.append(dialog);
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    tick();
  }
  const fail = (e) => {
    const error = dialog.open && dialog.querySelector(".defi-erreur");
    if (error) error.textContent = e.message;
    else say(e.message);
    // Un pseudonyme pris est souvent le sien : proposer la reprise.
    if (error && /déjà utilisé/.test(e.message)) dialog.querySelector(".defi-retour")?.setAttribute("open", "");
    if (error) error.scrollIntoView({ block: "nearest" });
  };

  // --- Écrans
  const remember = '<label class="check"><input type="checkbox" name="remember"><span>Mémoriser ma partie sur cet appareil personnel</span></label>';
  const select = (name, label, options, chosen) =>
    `<label>${label}<select name="${name}">${options.map(([v, t]) => `<option value="${esc(v)}" ${v === chosen ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></label>`;
  function create() {
    show("create", `${heading("Créer un défi")}
<p>Tout le monde joue sur la même période, avec un classement en direct.</p>
<form data-defi-form="create"><label>Titre<input name="title" maxlength="60" required value="Défi"></label>
${select("open", "Déroulement", [["", "Tous ensemble : je donne le départ"], ["1", "Chacun à son heure : le défi s’ouvre tout de suite"]], "")}
<div class="defi-paire">${select("minutes", "Durée", durations, 30)}
${select("teams", "Équipes", [[0, "Chacun pour soi"], ...[2, 3, 4, 5, 6].map((n) => [n, n + " équipes"])], 0)}</div>
<fieldset><legend>${esc(words.contents)}</legend><p class="defi-choix">${button("all", "Tout cocher", "plain")}${button("none", "Tout décocher", "plain")}</p>
<div class="defi-liste">${contents.map((c) => `<label class="check"><input type="checkbox" name="content" value="${esc(c.id)}" checked><span>${esc(c.title)}</span></label>`).join("")}</div></fieldset>
<label>Nom du lien, facultatif<input name="link" maxlength="32" autocomplete="off" placeholder="promo-alpha"><small>Un code est créé dans tous les cas. Un nom facile à deviner laisse entrer n’importe qui.</small></label>
<label>Votre pseudonyme<input name="name" maxlength="32" autocomplete="off" required></label>
<label class="check"><input type="checkbox" name="plays" checked><span>Je joue aussi. Sinon, j’organise et je projette le classement.</span></label>${remember}
${failure}<p class="defi-actions"><button type="submit" class="primary">Créer le défi</button></p></form>`);
  }
  // Retourne false si le code désigne une séance ordinaire : le jeu s’en occupe.
  async function invite(code, name = "") {
    const { challenge: c, ...session } = await call({ action: "invitation", code });
    if (!c) return false;
    if (await resume(session.code)) return true;
    if (session.status === "closed") throw Error("Ce défi est terminé. Si vous y avez joué, retrouvez votre partie avec votre code de reprise.");
    asked = session.code;
    const wait = session.status === "waiting";
    show("invite", `${heading(c.title)}
<p class="defi-resume">${wait ? `Durée : ${length(c.minutes)}. Le départ n’est pas encore donné.` : c.open ? `Ouvert jusqu’au ${until(c.endsAt)}. Jouez quand vous voulez, en une ou plusieurs fois.` : `Le défi est commencé. Il reste ${clock(c.remaining)}.`} ${c.players ? plural(c.players, "joueur") + " déjà là." : ""}</p>
<details class="defi-retour"><summary>J’ai déjà une partie</summary><form data-defi-form="resume"><label>Votre code de reprise<input name="secret" maxlength="36" placeholder="XXXXXX-XXXX-XXXX-XXXX" autocomplete="off" autocapitalize="characters" spellcheck="false" required></label>${remember}<p class="defi-actions"><button type="submit" class="primary">Reprendre ma partie</button></p></form></details>
<details><summary>${esc(words.contents)} : ${c.content.length}</summary><ul>${c.content.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></details>
<form data-defi-form="join"><label>Votre pseudonyme<input name="name" maxlength="32" autocomplete="off" required value="${esc(name)}"></label>
${c.teams.length ? select("team", "Équipe", [["", "Au choix du jeu, pour équilibrer"], ...c.teams.map((t) => [t.name, `${t.name} · ${plural(t.players, "joueur")}`])], "") : ""}${remember}
<p class="defi-note">Vos réponses sont enregistrées au fur et à mesure. Pour les retrouver plus tard, cochez cette case sur votre appareil. Sinon, le jeu vous donnera un code de reprise à noter.</p>
<p class="defi-note">Votre pseudonyme, votre score et votre avancement seront visibles de tous les participants. L’organisateur pourra lire vos réponses. Évitez votre nom complet.</p>
${failure}<p class="defi-actions"><button type="submit" class="primary">Rejoindre le défi</button></p></form>`);
    dialog.querySelector("[name=name]").focus();
    return true;
  }

  // Sans mémorisation, seul le code de reprise rouvre la partie une fois l’onglet
  // fermé : le donner à l’entrée, et le rappeler avant de quitter.
  async function keep(then, leaving = false) {
    const { secret: code } = await call({ ...key(), action: "playerCode" });
    const c = current(), host = c?.me.host;
    show(leaving ? "leave" : "keep", `${heading(leaving ? "Quitter la partie" : "Gardez votre accès")}
<p>Vos réponses sont enregistrées, mais cet appareil ne mémorise pas votre partie. Pour la retrouver, il vous faudra ce code de reprise :</p>
<div class="defi-invite"><p>${host ? button("showSecret", "Afficher mon code") : ""}<output class="defi-secret" ${host ? "hidden" : ""}>${esc(code)}</output></p><p class="defi-actions">${button("copySecret", "Copier le code")}</p></div>
<p class="defi-note">${c ? "Pour revenir, rouvrez le lien du défi, puis « J’ai déjà une partie »." : "Pour revenir, ouvrez le jeu, puis « Reprendre avec un code »."} Ce code est confidentiel : il ouvre votre partie${host ? " et vos droits d’organisateur. Ne l’affichez pas pendant une projection" : ""}.${c ? " Personne ne pourra vous le redonner." : ""}</p>
${failure}<p class="defi-actions">${leaving
      ? button("stay", "Rester", "primary") + button("quit", "Quitter") + button("remember", "Mémoriser ici et quitter")
      : button("noted", "J’ai noté mon code", "primary") + button("remember", "Mémoriser sur cet appareil")}</p>
<p class="defi-note">Ne mémorisez que sur un appareil personnel.</p>`);
    after = then;
    secret = code;
  }
  // Retourne false si le jeu peut quitter tout de suite, sans rien faire perdre.
  async function leave(quit) {
    const { auth } = state();
    if (!auth?.temporary || auth.teacher) return false;
    try {
      await keep(quit, true);
      return true;
    } catch (e) {
      if (!/expiré|introuvable/i.test(e.message)) throw e;
      return false;
    }
  }

  const sentence = (e) => {
    const who = `<b>${esc(e.who)}</b>`, to = e.to && `<b>${e.forMe ? "vous" : esc(e.to)}</b>`;
    if (e.type === "start") return "Le défi commence.";
    if (e.type === "extend") return `Le défi est prolongé de ${length(e.minutes)}.`;
    if (e.type === "join") return `${who} rejoint le défi.`;
    if (e.type === "done") return `${who} a terminé « ${esc(e.text)} ».`;
    if (e.type === "gift") return `${who} ${e.forMe ? `<b>vous</b> offre` : "offre"} une indication${e.forMe ? "" : ` à ${to}`}.`;
    return `${who}${to ? ` à ${to}` : ""} : ${esc(e.text)}`;
  };
  function invitation(c) {
    return `<div class="defi-invite"><p>Code <b class="defi-code">${esc(state().data.code)}</b></p><p class="defi-lien">${esc(address(c))}</p><p class="defi-actions">${button("copy", "Copier le lien")}${button("qr", "QR code")}</p><canvas hidden></canvas></div>`;
  }
  // Les messages viennent du jeu, avec la vue. Un jeu peut n’en proposer aucun.
  const reactions = (c, label, to = "") => {
    const list = Object.entries(c.reactions).map(([k, t]) => button(`react:${k}${to}`, esc(t)));
    return list.length ? `<p class="defi-reactions" role="group" aria-label="${label}">${list.join("")}</p>` : "";
  };
  function details(p) {
    const list = [p.team && `Équipe ${esc(p.team)}`, p.offered && `${plural(p.offered, "indication")} offerte${p.offered > 1 ? "s" : ""}`].filter(Boolean);
    return list.length ? `<small>${list.join(" · ")}</small>` : "";
  }
  // L’essentiel du mode d’emploi (docs/defis.md), selon le rôle de chacun.
  function help(c, inPage) {
    const { me } = c, reacts = Object.keys(c.reactions).length > 0;
    const lines = [
      c.open && `Jouez quand vous voulez jusqu’à la fin du défi, en une ou plusieurs fois. ${esc(words.open?.note ?? "")}`,
      me.host && !c.open && "Donnez le départ quand les joueurs sont là. Les retardataires peuvent encore entrer, sans temps supplémentaire.",
      !inPage && "Pendant le jeu, le bouton qui montre le temps restant ouvre cette fenêtre.",
      me.host && "« Suivre les joueurs » montre l’avancée de chacun, partie par partie.",
      reacts && "Touchez un nom dans le classement pour envoyer un message prédéfini à ce joueur.",
      !me.spectator && `${c.open ? "Touchez" : "Après le départ, touchez"} un nom pour offrir une indication. ${esc(words.gift)} Vous pouvez encore en offrir ${me.left}.`,
      me.host && "Touchez un nom pour exclure un joueur. Il peut revenir avec le lien, à partir de zéro.",
      `Vos réponses sont enregistrées au fur et à mesure. Avant de fermer l’onglet, notez votre code de reprise, sauf si votre partie est mémorisée sur cet appareil. Pour revenir, rouvrez le lien du défi, puis « J’ai déjà une partie ».${me.host ? " Ce code rend aussi vos droits d’organisateur : ne l’affichez pas pendant une projection." : ""}`,
      me.host && (me.spectator
        ? "Le bilan provisoire montre les réussites par question. Les solutions, les réponses des joueurs et l’export CSV s’ouvrent à la fin."
        : "À la fin, vous aurez le bilan des réponses de tous les joueurs et son export CSV."),
      !me.host && "À la fin, l’organisateur pourra lire les réponses de chaque joueur.",
      "Le défi s’arrête seul à l’heure prévue. Vous pourrez le relire pendant 30 jours.",
    ];
    return `<details class="defi-aide"><summary>Comment ça marche ?</summary><ul>${lines.filter(Boolean).map((t) => `<li>${t}</li>`).join("")}</ul></details>`;
  }
  // Un long classement repousserait le reste de l’écran : on montre les premiers,
  // puis le joueur et ses voisins. La liste complète reste à un bouton.
  function shown(c) {
    if (whole || c.board.length <= 30) return c.board;
    const mine = c.board.findIndex((p) => p.id === c.me.id);
    return c.board.filter((_, k) => k < 15 || (mine >= 0 && Math.abs(k - mine) <= 2));
  }
  function main(inPage = false) {
    const c = current(), { me } = c, now = status();
    const waiting = now === "waiting", closed = now === "closed";
    const winners = closed && c.board.filter((p) => p.rank === 1);
    const title = inPage ? `<div class="defi-tete"><h1 id="defi-page" tabindex="-1">${esc(c.title)}</h1></div>` : heading(c.title);
    const ranking = c.board.length
      ? `<div class="defi-defile" tabindex="0" role="region" aria-label="Classement"><table><thead><tr><th>Rang</th><th>Joueur</th><th>Points</th><th>${esc(words.progress)}</th></tr></thead><tbody>${shown(c).map((p, k, list) => `${k && c.board[c.board.indexOf(p) - 1] !== list[k - 1] ? '<tr class="defi-saut"><td colspan="4">…</td></tr>' : ""}<tr class="${p.id === me.id ? "moi" : ""}"><td>${p.rank}</td><th scope="row">${p.id === me.id || closed ? `${esc(p.name)}${p.id === me.id ? " (vous)" : ""}` : button("person:" + p.id, esc(p.name), "plain")}${details(p)}</th><td>${points(p.score)}</td><td>${p.done} / ${c.total}</td></tr>`).join("")}</tbody></table></div>${c.board.length > 30 ? `<p class="defi-actions">${button("whole", whole ? "Réduire le classement" : `Voir les ${c.board.length} joueurs`)}</p>` : ""}`
      : "<p>Aucun joueur pour l’instant.</p>";
    return `${title}
<p class="defi-etat">${waiting ? `En attente du départ. Durée prévue : <b>${length(c.minutes)}</b>.` : closed ? "Le défi est terminé." : `Temps restant <b class="defi-temps" data-defi-temps></b>${c.minutes >= day || c.open ? `<small>Fin le ${until(c.endsAt)}</small>` : ""}`}</p>
${closed && winners.length && winners[0].score > 0 ? `<p class="defi-gagnant">${winners.length > 1 ? "Premiers ex æquo" : "Premier"} : <b>${winners.map((p) => esc(p.name)).join(", ")}</b>, ${points(winners[0].score)} points${c.teams[0]?.players ? `. Équipe en tête : <b>${c.teams.filter((t) => t.rank === 1 && t.players).map((t) => esc(t.name)).join(", ")}</b>` : ""}.</p>` : ""}
${closed ? "" : me.inbox.map((g) => `<div class="defi-cadeau"><p><b>${esc(g.from)}</b> vous offre une indication.<br>${esc(g.label)}</p><p class="defi-actions">${button("openGift:" + g.id, "Ouvrir", "primary")}${button("declineGift:" + g.id, "Décliner")}</p></div>`).join("")}
${waiting && me.team ? `<label>Votre équipe<select data-defi="team">${c.teams.map((t) => t.name).sort().map((t) => `<option ${t === me.team ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></label>` : ""}
${me.host && !closed ? `<div class="defi-actions">${waiting ? button("launch", "Donner le départ", "primary", c.board.length ? "" : "disabled") : asked === "finish" ? `<span>Arrêter tout de suite, pour tout le monde ?</span>${button("finish", "Arrêter le défi", "primary")}${button("keep", "Continuer")}` : extensions(c).map((m) => button("extend:" + m, "Ajouter " + length(m))).join("") + button("askFinish", "Arrêter maintenant")}</div>` : waiting ? "<p>L’organisateur donnera le départ.</p>" : ""}
${c.follow || c.report ? `<p class="defi-actions">${c.follow ? button("follow", "Suivre les joueurs", closed ? "" : "primary") : ""}${c.report ? button("report", c.report === "full" ? "Bilan des réponses" : "Bilan provisoire", closed ? "primary" : "") : ""}</p>` : ""}
${waiting || (c.open && me.host && !closed) ? invitation(c) : ""}${waiting ? help(c, inPage) : ""}
${c.teams.length ? `<h3>Équipes</h3><ol class="defi-equipes">${c.teams.map((t) => `<li class="${t.name === me.team ? "moi" : ""}"><span>${t.players ? t.rank + ". " : ""}<b>${esc(t.name)}</b> · ${plural(t.players, "joueur")}</span><b>${t.players ? points(t.score) + " pts" : "–"}</b></li>`).join("")}</ol><p class="defi-note">Score d’équipe : moyenne des points de ses joueurs.</p>` : ""}
<h3>Classement</h3>${ranking}<p class="defi-note">${esc((c.open && words.open?.tie) || words.tie)}${closed || c.board.length < 2 ? "" : ` Touchez un nom pour ${[Object.keys(c.reactions).length && "réagir", me.spectator ? "exclure un joueur" : "offrir une indication"].filter(Boolean).join(" ou ")}.`}</p>
${closed ? "" : `<h3>Activité</h3>${reactions(c, "Réagir pour tous")}`}
${c.feed.length ? `<ul class="defi-fil">${c.feed.filter((e, k) => k < 20 || e.forMe).map((e) => `<li class="${e.forMe ? "moi" : ""}"><span>${sentence(e)}</span> <small>${ago(c.now - e.at)}</small></li>`).join("")}</ul>` : ""}
${waiting || closed ? "" : `${help(c, inPage)}${c.open && me.host ? "" : `<details class="defi-inviter"><summary>Inviter d’autres joueurs</summary>${invitation(c)}</details>`}`}
<details class="defi-reprise"><summary>Mon code de reprise</summary><p>Il sert à revenir plus tard ou sur un autre appareil. Il est confidentiel : il ouvre votre partie${me.host ? " et vos droits d’organisateur" : ""}.</p><p class="defi-actions">${button("secret", "Afficher mon code")}<output></output></p></details>${failure}`;
  }
  async function person(id) {
    const c = current(), p = c.board.find((x) => x.id === id);
    if (!p) return open();
    const can = !c.me.spectator && status() === "live";
    const { options, left } = can ? await call({ ...key(), action: "helpable", to: id }) : { options: [], left: 0 };
    show("person:" + id, `${heading(p.name, button("main", "Classement", "plain"))}
<p class="defi-resume">${ordinal(p.rank)} · ${points(p.score)} points${p.team ? ` · équipe ${esc(p.team)}` : ""}</p>
${Object.keys(c.reactions).length ? "<h3>Réagir</h3>" : ""}${reactions(c, "Réagir pour ce joueur", ":" + id)}
${can ? `<h3>Offrir une indication</h3><p class="defi-note">${esc(words.gift)} Il vous en reste <b>${left}</b> à offrir.</p>${options.length ? (left ? `<ul class="defi-aides">${options.map((o, k) => `<li><span>${esc(o.label)}</span>${button("offer:" + k, "Offrir")}</li>`).join("")}</ul>` : "") : "<p>Rien à lui offrir pour l’instant : il faut avoir réussi une étape sur laquelle ce joueur se trouve encore.</p>"}` : ""}
${c.me.host ? `<h3>Organisation</h3><p class="defi-actions">${button("askExclude", "Exclure du défi")}</p>` : ""}${failure}`);
    dialog.offers = options;
  }

  // Un défi de plusieurs jours se prolonge par jour, par semaine ou par mois.
  const extensions = (c) => (c.minutes >= day ? [day, 7 * day, 30 * day] : [5]).filter((m) => c.minutes + m <= c.longest);
  const key = () => {
    const { code, token } = state().auth;
    return { code, token };
  };
  function following() {
    const c = current(), closed = status() === "closed";
    return `${heading("Suivi des joueurs", button("main", "Classement", "plain"))}
<p class="defi-etat">${closed ? "Le défi est terminé." : 'Temps restant <b class="defi-temps" data-defi-temps></b>'}</p>
${followView(tracked, c.board, !closed)}
<h3>Bilan et export CSV</h3>${c.report ? `<p class="defi-actions">${button("report", c.report === "full" ? "Ouvrir le bilan et l’export CSV" : "Bilan provisoire", c.report === "full" ? "primary" : "")}</p>` : ""}${c.report === "full" ? "" : "<p>Les réponses de chaque joueur, les solutions et l’export CSV s’ouvrent ici à la fin du défi.</p>"}${failure}`;
  }
  async function openFollow() {
    tracked = await call({ ...key(), action: "progress" });
    show("follow", following());
  }
  // Suit la partie tant que la fenêtre est ouverte ; un échec réseau garde le dernier état.
  let reading = false;
  async function track() {
    if (reading || !dialog.open || view !== "follow") return;
    reading = true;
    try {
      const next = await call({ ...key(), action: "progress" });
      if (!dialog.open || view !== "follow" || !current()) return;
      tracked = next;
      const left = dialog.querySelector(".defi-defile")?.scrollLeft;
      draw(dialog, following());
      if (left) dialog.querySelector(".defi-defile").scrollLeft = left;
    } catch {
    } finally {
      reading = false;
    }
  }
  async function openReport() {
    summary = await call({ ...key(), action: "report" });
    showReport("");
  }
  function showReport(selected) {
    const c = current(), unfolded = view === "report" ? [...dialog.querySelectorAll("details[open][class]")].map((d) => d.className) : [];
    const top = view === "report" ? dialog.scrollTop : 0;
    show("report", `${heading("Bilan des réponses", button("main", "Classement", "plain"))}${reportView(summary, c.board, selected, format)}${failure}`);
    for (const name of unfolded) dialog.querySelector("details." + name)?.setAttribute("open", "");
    dialog.scrollTop = top;
  }
  const open = () => {
    asked = undefined;
    show("main", main());
  };

  // --- Actions
  async function act(name) {
    const [a, k, to] = name.split(":");
    if (a === "main") return open();
    if (a === "close") return dialog.close();
    if (a === "all" || a === "none") {
      for (const box of dialog.querySelectorAll("[name=content]")) box.checked = a === "all";
      return;
    }
    if (a === "person") return person(k);
    if (a === "follow") return openFollow();
    if (a === "report") return openReport();
    if (a === "csvAnswers" || a === "csvResults") return download(summary, current().board, state().data.code, a);
    if (a === "whole") {
      whole = !whole;
      return refresh();
    }
    if (a === "askFinish" || a === "keep") {
      asked = a === "keep" ? undefined : "finish";
      return refresh();
    }
    if (a === "askExclude") {
      const el = dialog.querySelector('[data-defi="askExclude"]').parentElement;
      el.innerHTML = `<span>Sa partie sera supprimée du défi.</span>${button("exclude", "Exclure", "primary")}${button("main", "Annuler")}`;
      return el.querySelector("button").focus();
    }
    if (a === "exclude") {
      await send({ action: "exclude", id: view.slice(7) });
      return open();
    }
    if (a === "react") {
      await send({ action: "react", key: k, ...(to && { to }) });
      return say("Réaction envoyée.");
    }
    if (a === "offer") {
      const id = view.slice(7);
      await send({ action: "offer", to: id, i: dialog.offers[k].i });
      say("Indication offerte.");
      return person(id);
    }
    if (a === "extend") return send({ action: "extend", minutes: Number(k) });
    if (a === "openGift") {
      await send({ action: a, gift: k });
      return say("Indication ajoutée à votre partie.");
    }
    if (a === "declineGift") return send({ action: a, gift: k });
    if (a === "launch" || a === "finish") {
      asked = undefined;
      return send({ action: a });
    }
    if (a === "stay") return dialog.close();
    if (a === "quit") {
      dialog.close();
      return after();
    }
    if (a === "noted") {
      sessionStorage.setItem(place, JSON.stringify({ ...kept(), noted: true }));
      return after();
    }
    if (a === "remember") {
      const next = after;
      await enter({ action: "state", ...key() }, false);
      if (view === "leave") dialog.close();
      next();
      return say("Partie mémorisée sur cet appareil.");
    }
    const root = page?.isConnected && !dialog.open ? page : dialog;
    if (a === "showSecret" || a === "copySecret") {
      const el = root.querySelector(".defi-secret");
      if (a === "copySecret")
        try {
          await navigator.clipboard.writeText(secret);
          return say("Code copié. Collez-le dans vos notes.");
        } catch {}
      el.hidden = false;
      root.querySelector('[data-defi="showSecret"]')?.remove();
      if (a === "showSecret") return;
      getSelection().selectAllChildren(el);
      throw Error("Copie refusée par le navigateur. Le code est sélectionné : utilisez Ctrl+C ou ⌘C.");
    }
    if (a === "secret") {
      ({ secret } = await call({ ...key(), action: "playerCode" }));
      root.querySelector(".defi-reprise output").textContent = secret;
      return;
    }
    const url = address(current());
    if (a === "copy")
      try {
        await navigator.clipboard.writeText(url);
        return say("Lien copié.");
      } catch {
        getSelection().selectAllChildren(root.querySelector(".defi-lien"));
        throw Error("Copie refusée par le navigateur. Le lien est sélectionné : utilisez Ctrl+C ou ⌘C.");
      }
    if (a === "qr") {
      const { default: qr } = await import("./qrcode.min.js");
      const canvas = root.querySelector(".defi-invite canvas");
      await qr.toCanvas(canvas, url, { width: 240 });
      canvas.hidden = false;
    }
  }
  async function submit(form) {
    const f = new FormData(form), temporary = !f.get("remember");
    if (form.dataset.defiForm === "create") {
      const picked = f.getAll("content");
      await enter({
        action: "createChallenge",
        title: f.get("title"),
        minutes: Number(f.get("minutes")),
        open: !!f.get("open"),
        teams: Number(f.get("teams")),
        // Un formulaire ne rend que du texte : retrouver l’identifiant d’origine.
        content: contents.filter((c) => picked.includes(String(c.id))).map((c) => c.id),
        link: f.get("link"),
        name: f.get("name"),
        plays: !!f.get("plays"),
      }, temporary);
    } else if (form.dataset.defiForm === "resume")
      await enter({ action: "resumePlayer", secret: f.get("secret") }, temporary);
    else
      await enter({ action: "join", code: asked, name: f.get("name"), team: f.get("team") ?? undefined }, temporary);
    asked = undefined;
    if (temporary && current() && form.dataset.defiForm !== "resume")
      return keep(begin).catch(begin);
    begin();
  }
  function begin() {
    // La salle d’attente s’ouvre avec la vue reçue ; un défi en cours se joue tout de suite.
    // Qui ouvre un défi libre y trouve d’abord le lien à envoyer.
    if (current() && !current().me.spectator && (status() === "waiting" || (current().open && current().me.host))) open();
    else dialog.close();
  }
  async function guarded(fn) {
    if (busy) return;
    busy = true;
    try {
      const error = dialog.querySelector(".defi-erreur");
      if (error) error.textContent = "";
      await fn();
    } catch (e) {
      fail(e);
    } finally {
      busy = false;
    }
  }
  document.addEventListener("click", (e) => {
    const el = e.target.closest("[data-defi]");
    if (el && el.tagName === "BUTTON") void guarded(() => act(el.dataset.defi));
    else if (e.target === dialog) {
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
    }
  });
  document.addEventListener("change", (e) => {
    if (e.target.dataset?.defi === "reportPlayer") {
      showReport(e.target.value);
      dialog.querySelector("[data-defi=reportPlayer]").focus({ preventScroll: true });
    }
    // Jouer chacun à son heure demande du temps : proposer la semaine.
    if (e.target.name === "open" && dialog.contains(e.target))
      dialog.querySelector("[name=minutes]").value = e.target.value ? 7 * day : 30;
    if (e.target.dataset?.defi === "team")
      void guarded(() => send({ action: "team", team: e.target.value }));
  });
  dialog.addEventListener("submit", (e) => {
    e.preventDefault();
    void guarded(() => submit(e.target));
  });
  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    document.body.append(notice);
    dialog.replaceChildren();
    dialog.remove();
    drawn.delete(dialog);
    view = "";
  });

  // Une invitation dépliée ou un code affiché ne se referme pas au sondage suivant.
  function refresh() {
    for (const [root, html] of [
      [page?.isConnected && page, () => main(true)],
      [dialog.open && view === "main" && dialog, () => main()],
    ]) {
      if (!root) continue;
      const unfolded = [...root.querySelectorAll("details[open]")].map((d) => d.className);
      const code = root.querySelector(".defi-invite canvas:not([hidden])");
      const next = html();
      if (drawn.get(root) === next) continue;
      draw(root, next);
      for (const name of unfolded) root.querySelector("details." + name)?.setAttribute("open", "");
      if (code) root.querySelector(".defi-invite canvas")?.replaceWith(code);
      if (secret && root.querySelector(".defi-reprise output")) root.querySelector(".defi-reprise output").textContent = secret;
    }
  }
  function update() {
    const c = current();
    if (!c) {
      bar.hidden = follow.hidden = true;
      if (before) sessionStorage.removeItem(place);
      page?.classList.remove("defi", "defi-page");
      before = deadline = page = undefined;
      if (dialog.open && !["create", "invite", "leave"].includes(view)) dialog.close();
      return;
    }
    const now = status(), { me } = c;
    deadline = now === "live" ? Date.now() + c.remaining : undefined;
    const rank = c.board.find((p) => p.id === me.id)?.rank;
    bar.hidden = me.spectator;
    follow.hidden = me.spectator || !c.follow;
    const html = `${now === "live" ? "<b data-defi-temps></b>" : `<b>${now === "waiting" ? "Défi en attente" : "Défi terminé"}</b>`}${rank && now !== "waiting" ? `<span>${ordinal(rank)} sur ${c.board.length}</span>` : ""}${me.inbox.length && now !== "closed" ? `<i>${plural(me.inbox.length, "indication")}</i>` : ""}`;
    if (drawn.get(bar) !== html) {
      drawn.set(bar, html);
      bar.innerHTML = html;
      bar.title = "Classement et activité du défi";
    }
    tick();
    const last = before;
    const { code } = state().data, same = last?.code === code;
    // Un message arrivé onglet masqué reste à signaler au retour du joueur.
    const seen = same ? last.feed : lastSeen(code) ?? c.feed[0]?.id ?? 0;
    before = { code, status: now, feed: document.hidden ? seen : c.feed[0]?.id ?? 0 };
    lastSeen(code, before.feed);
    const news = document.hidden || now === "closed" ? [] : c.feed.filter((e) => e.id > seen && e.forMe);
    if (same && last.status === "waiting" && now === "live") {
      if (!me.spectator && view === "main") dialog.close();
      say("C’est parti !");
    } else if (same && last.status === "live" && now === "closed") {
      // Qui suit les joueurs garde son écran : le bilan vient de s’y ouvrir.
      if (!me.spectator && !(dialog.open && ["follow", "keep", "leave"].includes(view))) open();
      say("Le défi est terminé. Voici le classement final.");
    } else if (news.length > 1) say(`Vous avez ${news.length} nouveaux messages. Ouvrez le défi pour les lire.`);
    else if (news.length) {
      const [e] = news;
      say(`${e.who} ${e.type === "gift" ? "vous offre une indication. Ouvrez le défi pour la lire." : `vous dit : ${e.text}`}`);
    }
    refresh();
    void track();
  }
  // L’organisateur qui ne joue pas voit le classement à la place du jeu.
  function mount(host) {
    if (page !== host) {
      page = host;
      host.classList.add("defi", "defi-page");
    }
    drawn.delete(host);
    refresh();
  }
  return { bar: tools, create, invite, resume, update, mount, leave, close: () => dialog.close() };
}
// Le nom ou le code reçu dans l’adresse. Il y reste jusqu’à l’entrée dans la partie :
// recharger la page redonne l’invitation.
export function linked() {
  if (!location.hash.startsWith("#rejoindre=")) return;
  try {
    return decodeURIComponent(location.hash.slice(11)).slice(0, 64) || undefined;
  } catch {}
}
export function unlink() {
  if (location.hash.startsWith("#rejoindre="))
    history.replaceState(null, "", location.pathname);
}
