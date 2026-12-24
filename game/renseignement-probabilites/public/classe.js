// L’écran enseignant : ouvrir les missions, suivre les élèves, repérer les erreurs.
import { esc } from "./kit/forms.js";
import { math } from "./kit/math.js";
import { date } from "./kit/format.js";
import { modal } from "./kit/components/modal.js";
import { exportSession, sessionRows } from "./kit/platform/export.js";

const $ = (s) => document.querySelector(s);
const pts = (n) => String(n).replace("-", "−");
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? "s" : ""}`;
const duree = (s) => (s === undefined ? "" : s < 60 ? "moins d’une minute" : `${Math.round(s / 60)} min`);
const adresse = () => location.origin + location.pathname;
const marques = { 1: ["juste au premier essai", "v1", "✓"], 2: ["juste au second essai", "v2", "✓"], 0: ["manquée", "v0", "✗"], "~": ["un essai manqué", "vc", "…"], ".": ["pas de réponse", "", "·"] };

export function ecranEnseignant({ data, auth, commande, envoyer, call }) {
  const boite = $("#boite");
  const show = modal(boite, { beforeShow() {}, onClose: () => boite.replaceChildren() });
  boite.addEventListener("click", (e) => {
    if (e.target.closest("[data-act=dismiss]")) boite.close();
  });
  // Une commande lancée depuis la boîte : l’erreur s’y affiche, sinon elle se ferme.
  const depuisBoite = (fn) => async (ev) => {
    ev?.preventDefault();
    const bouton = ev?.submitter ?? ev?.currentTarget;
    if (bouton) bouton.disabled = true;
    try {
      await fn(ev);
    } catch (e) {
      const place = boite.querySelector(".error");
      if (place) place.textContent = e.message;
    } finally {
      if (bouton) bouton.disabled = false;
    }
  };
  const agir = (q) => depuisBoite(async () => {
    await envoyer(q);
    boite.close();
  });
  function confirmer(titre, texte, bouton, q) {
    show(titre, `<p>${esc(texte)}</p><p class="boutons"><button type="button" class="primary" id="oui">${esc(bouton)}</button><button type="button" data-act="dismiss">Annuler</button></p>`);
    boite.querySelector("#oui").onclick = agir(q);
  }

  async function projeter() {
    const { code } = data();
    show("Rejoindre la séance", `<div class="projection"><p>Ouvrez <b>${esc(location.host + location.pathname)}</b><br>puis entrez le code</p><p class="code">${esc(code)}</p><canvas></canvas></div>`, true);
    const { default: qr } = await import("./kit/platform/qrcode.min.js");
    const toile = boite.querySelector("canvas");
    if (toile) await qr.toCanvas(toile, adresse() + "#rejoindre=" + code, { width: 260 });
  }
  function codeEnseignant() {
    show("Code enseignant", `<p>Avec le code de séance ${esc(data().code)}, il ouvre cet écran sur un autre poste. Ne le projetez pas.</p><p class="code petit"><output></output></p><p class="boutons"><button type="button" id="afficher" class="primary">Afficher le code</button><button type="button" id="renouveler">Renouveler</button></p><p class="conseil">Renouveler annule l’ancien code et déconnecte les autres postes enseignants.</p>`);
    const lire = async () => {
      const { secret } = await call({ ...auth(), action: "teacherCode" });
      const sortie = boite.querySelector("output");
      if (sortie) sortie.textContent = secret;
    };
    boite.querySelector("#afficher").onclick = depuisBoite(lire);
    boite.querySelector("#renouveler").onclick = depuisBoite(async () => {
      await call({ ...auth(), action: "renewTeacherCode" });
      await lire();
    });
  }
  function reponses(m) {
    const total = m.questions.map((q, k) => {
      const n = q.premier + q.second + q.manquee;
      const part = (x) => (n ? Math.round((100 * x) / n) : 0);
      return `<li><b>${k + 1}. ${math(q.question)}</b>${n || q.enCours ? `<span class="repartition" aria-hidden="true"><i class="v1" style="flex:${q.premier}"></i><i class="v2" style="flex:${q.second}"></i><i class="v0" style="flex:${q.manquee}"></i></span>
<span class="conseil">${n ? (q.place ? `${part(q.premier)} % à une bonne place` : q.pari ? `${part(q.premier)} % ont gagné leur pari` : `${part(q.premier)} % au premier essai, ${part(q.second)} % au second, ${part(q.manquee)} % manquée`) + ` · ${pluriel(n, "réponse")}` : "Aucune réponse définitive"}${q.enCours ? ` · ${q.enCours} en cours` : ""}${q.temps === undefined ? "" : ` · temps médian : ${duree(q.temps)}`}</span>` : `<span class="conseil">Pas encore de réponse</span>`}${q.pistes ? `<span class="conseil">Appels radio : ${pluriel(q.pistes, "élève")} pour la piste${q.methodes ? `, ${q.methodes} pour la méthode` : ""}</span>` : ""}
${q.erreurs.length ? `<div>${q.place ? "Places trop risquées ou trop lointaines" : q.pari ? "Paris perdus" : "Erreurs les plus fréquentes"}<ul>${q.erreurs.map((e) => `<li>${math(e.texte)} <span class="conseil">(${e.n} fois)</span></li>`).join("")}</ul></div>` : ""}<details><summary>${q.pari ? "Choix garanti" : "Réponse attendue"}</summary><p>${math(q.solution)}</p></details></li>`;
    }).join("");
    show(`Mission ${m.numero} · ${esc(m.titre)}`, `<p class="conseil">Cette page montre des réponses d’élèves, sans nom. Les solutions restent repliées.</p><ol class="questions">${total}</ol>`, true);
  }
  function eleve(p) {
    const { missions, status } = data();
    const jouees = missions.filter((m) => p.suivi[m.id]);
    show(esc(p.name), `<p>${pts(p.score)} points · ${pluriel(p.errors, "erreur")}</p>
${jouees.length ? `<ul class="detail">${jouees.map((m) => {
      const s = p.suivi[m.id];
      return `<li><b>${m.numero}. ${esc(m.titre)}</b> <span class="conseil">${pts(s.points)} / ${m.maximum} points${s.temps === undefined ? "" : ` · ${duree(s.temps)}`}${s.bonus ? ` · bonus de rapidité + ${s.bonus}` : ""}${s.appels ? ` · ${pluriel(s.appels, "appel")} radio` : ""}</span><span class="marques">${[...s.codes, ...(s.debat ?? "")].map((c, k) => `<i class="${marques[c][1]}" role="img" aria-label="${k < s.codes.length ? "Étape " + (k + 1) : "Désaccord"} : ${marques[c][0]}" title="${k < s.codes.length ? "Étape " + (k + 1) : "Désaccord"} : ${marques[c][0]}">${marques[c][2]}</i>`).join("")}</span></li>`;
    }).join("")}</ul><p class="conseil"><i class="v1">✓</i> premier essai · <i class="v2">✓</i> second essai · <i class="v0">✗</i> manquée · … un essai manqué. La dernière case est le désaccord, s’il y en a un.</p>` : "<p>Pas encore de réponse.</p>"}
${status === "closed" ? "" : `<h3>Accès et score</h3><p class="boutons"><button type="button" id="acces">Nouveau code de reprise</button><button type="button" id="exclure">Exclure de la séance</button></p><p class="code petit"><output></output></p>
<form id="renommer"><label>Pseudonyme<input name="name" maxlength="32" value="${esc(p.name)}" required></label><button>Renommer</button></form>
<form id="corriger"><label>Score corrigé<input name="score" type="number" min="0" max="99999" step="1" value="${Math.max(0, p.score)}" required></label><label>Raison<input name="note" maxlength="200" required></label><button>Corriger</button></form>`}`);
    if (status === "closed") return;
    const q = { ...auth(), id: p.id };
    boite.querySelector("#acces").onclick = depuisBoite(async () => {
      const { secret } = await call({ ...q, action: "resetPlayerCode" });
      const sortie = boite.querySelector("output");
      if (sortie) sortie.textContent = secret;
    });
    boite.querySelector("#exclure").onclick = () =>
      confirmer("Exclure " + esc(p.name), "Sa partie et ses réponses seront supprimées. Cette action est définitive.", "Exclure", { action: "remove", id: p.id });
    boite.querySelector("#renommer").onsubmit = (ev) =>
      agir({ action: "rename", id: p.id, name: ev.target.elements.name.value })(ev);
    boite.querySelector("#corriger").onsubmit = (ev) =>
      agir({ action: "score", id: p.id, score: Number(ev.target.elements.score.value), note: ev.target.elements.note.value })(ev);
  }
  function journal() {
    const { log } = data();
    show("Journal de la séance", log.length ? `<div class="defile"><table><thead><tr><th>Date</th><th>Pour</th><th>Action</th><th>Avant</th><th>Après</th><th>Raison</th></tr></thead><tbody>${log.toReversed().map((e) => `<tr><td>${date(e.at)}</td><td>${esc(e.name)}</td><td>${esc(e.what)}</td><td>${esc(pts(e.before))}</td><td>${esc(pts(e.after))}</td><td>${esc(e.note)}</td></tr>`).join("")}</tbody></table></div>` : "<p>Aucune intervention.</p>", true);
  }
  function exporter() {
    const v = data();
    exportSession(v, sessionRows({ ...v, timing: "none" }, v.missions.flatMap((m) => [
      [`Mission ${m.numero} · points`, (p) => p.suivi[m.id]?.points ?? ""],
      [`Mission ${m.numero} · étapes`, (p) => p.suivi[m.id] ? `${[...p.suivi[m.id].codes].filter((c) => /\d/.test(c)).length} sur ${p.suivi[m.id].codes.length}` : ""],
      [`Mission ${m.numero} · minutes`, (p) => p.suivi[m.id]?.temps === undefined ? "" : Math.round(p.suivi[m.id].temps / 6) / 10],
      [`Mission ${m.numero} · appels radio`, (p) => p.suivi[m.id] ? (p.suivi[m.id].appels ?? 0) : ""],
    ]).concat([["Bonus de rapidité · points", (p) => Object.values(p.suivi).reduce((n, s) => n + (s.bonus ?? 0), 0)], ["Désaccords · points", (p) => Object.values(p.suivi).reduce((n, s) => n + (s.debatPoints ?? 0), 0)]])));
  }

  // Une case par mission : avancement tant qu’elle est en cours, points ensuite.
  function cellule(p, m) {
    const s = p.suivi[m.id];
    if (!s) return `<td class="vide">·</td>`;
    const faites = [...s.codes].filter((c) => /\d/.test(c)).length;
    if (faites < s.codes.length) return `<td class="vc">${faites}/${s.codes.length}</td>`;
    const part = s.points / m.maximum;
    return `<td class="${part >= 0.75 ? "v1" : part >= 0.5 ? "v2" : "v0"}">${pts(s.points)}</td>`;
  }
  return function afficher() {
    const v = data();
    const clos = v.status === "closed";
    const n = v.players.length;
    const actif = document.activeElement?.id;
    const defile = $("#eleves .defile")?.scrollLeft ?? 0;
    $("#game").innerHTML = `<section class="carte"><div class="tete"><div><p class="kicker">Séance ${clos ? "close" : "ouverte"} · code des élèves</p><p class="code" id="classe" tabindex="-1">${esc(v.code)}</p></div>
<p class="boutons">${clos ? "" : `<button type="button" class="primary" id="projeter">Projeter l’accès</button>`}<button type="button" id="code-prof">Code enseignant</button>${clos ? "" : `<button type="button" id="clore">Clore la séance</button>`}</p></div>
${clos ? "<p>Les élèves ne peuvent plus répondre. Les résultats restent lisibles 30 jours.</p>" : auth().temporary ? "<p class=\"retour\">Ce poste ne garde pas la séance en mémoire. Notez le code enseignant avant de quitter, sinon vous ne pourrez plus la rouvrir.</p>" : ""}</section>
<section class="carte"><div class="tete"><h2>Missions</h2>${clos ? "" : `<p class="boutons"><button type="button" id="bonus" aria-pressed="${v.bonusActif}">Bonus de rapidité : ${v.bonusActif ? "activé" : "désactivé"}</button></p>`}</div><ul class="missions">${v.missions.map((m) => `<li class="${m.ouverte ? "ouverte" : ""}"><div><b>${m.numero}. ${esc(m.titre)}</b> <span class="conseil">Après ${esc(m.cours)}${m.apres.length ? ` · de préférence après ${m.apres.length > 1 ? `les missions ${m.apres.slice(0, -1).join(", ")} et ${m.apres.at(-1)}` : `la mission ${m.apres[0]}`}` : ""}</span>${m.commencee ? `<span class="conseil">${m.finie} sur ${n} ${m.finie > 1 ? "l’ont terminée" : "l’a terminée"} · ${m.commencee - m.finie} en cours${m.temps === undefined ? "" : ` · temps médian : ${duree(m.temps)}`}</span>` : ""}</div>
<p class="boutons">${m.commencee ? `<button type="button" id="voir-${m.id}">Voir les réponses<span class="lecteur"> · ${esc(m.titre)}</span></button>` : ""}${clos ? "" : `<button type="button" id="ouvrir-${m.id}" >${m.ouverte ? "Fermer" : "Ouvrir"}<span class="lecteur"> ${esc(m.titre)}</span></button>`}</p></li>`).join("")}</ul></section>
<section class="carte" id="eleves"><div class="tete"><h2>Élèves · ${n}</h2><p class="boutons"><button type="button" id="exporter">Exporter en CSV</button><button type="button" id="journal">Journal</button></p></div>
${n ? `<div class="defile" tabindex="0" role="region" aria-label="Résultats par mission"><table><thead><tr><th>Élève</th><th>Points</th>${v.missions.map((m) => `<th title="${esc(m.titre)}">M${m.numero}</th>`).join("")}</tr></thead><tbody>${v.players.map((p, k) => `<tr><th scope="row"><button type="button" class="plain" id="eleve-${k}">${esc(p.name)}</button></th><td>${pts(p.score)}</td>${v.missions.map((m) => cellule(p, m)).join("")}</tr>`).join("")}</tbody></table></div><p class="conseil">3/5 : étapes faites. Un nombre seul : points d’une mission terminée. Touchez un nom pour le détail.</p>` : "<p>Personne n’a encore rejoint la séance. Projetez l’accès pour montrer le code.</p>"}</section>`;
    const clic = (id, fn) => $("#" + id)?.addEventListener("click", fn);
    clic("projeter", projeter);
    clic("code-prof", codeEnseignant);
    clic("bonus", () => commande(() => envoyer({ action: "bonus", actif: !v.bonusActif })));
    clic("journal", journal);
    clic("exporter", exporter);
    clic("clore", () => confirmer("Clore la séance", "Les élèves ne pourront plus répondre, et la séance ne se rouvre pas. Chacun découvrira sa nuit finale, avec les décisions qu’il a prises.", "Clore la séance", { action: "close" }));
    for (const m of v.missions) {
      clic("voir-" + m.id, () => reponses(m));
      clic("ouvrir-" + m.id, () => commande(() => envoyer({ action: "mission", i: m.id, ouvrir: !m.ouverte })));
    }
    v.players.forEach((p, k) => clic("eleve-" + k, () => eleve(p)));
    // Le suivi se rafraîchit seul : il ne doit ni voler le focus ni défiler.
    if (actif) document.getElementById(actif)?.focus({ preventScroll: true });
    const table = $("#eleves .defile");
    if (table) table.scrollLeft = defile;
  };
}
