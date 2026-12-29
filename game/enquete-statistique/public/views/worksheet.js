import { b, submit } from "../kit/components/controls.js";
import { title, mission, whereDocuments } from "../story.js";
import { esc, val, fieldsMarkup, tablesMarkup, conditionsMarkup } from "../kit/forms.js";
import { sample, compareSteps } from "../sample.js";
import { reportTabs } from "../charts.js";
import { choice, label } from "./format.js";
import { examLink, nextCase } from "./exams.js";
import icons from "../kit/icons.js";
import { holders } from "../clues.js";
export function tableMarkup(c, tools = true) {
  return tablesMarkup(c.sheet.tables, (j) =>
    tools
      ? '<div class="actions compact">' +
        b("copy:" + j, "Copier", "Copy") +
        b("csv:" + j, "Télécharger en CSV", "Download") +
        "</div>"
      : "",
  );
}
// Le seuil du dossier est donné dans la fiche, dès l’énigme de la méthode,
// et non dans le porte-documents (décision D21).
const threshold = (sheet) =>
  sheet.threshold ? `<p class="threshold">Seuil du dossier · <strong>α = ${esc(sheet.threshold)}</strong></p>` : "";
function mystery(data, i, method, sheet) {
  return `<form data-form="method">
 <div class="kicker">${icons.LockKeyhole} Énigme · Dossier 0${i}</div>
 <h2>Quelle méthode choisir ?</h2>${threshold(sheet)}
 <p>« Observez les données et la question posée. ${esc(sheet.methodPrompt)} »</p>
 ${method.hint ? `<p class="method-hint" role="status"><b>Indice de la colonelle</b><br>${esc(method.hint)}</p>` : ""}
 <label>Nom du test<input required maxlength="120" type="text" name="method" autocomplete="off" placeholder="Votre proposition" aria-describedby="method-help"></label>
 <p id="method-help">Indiquez seulement le nom et le type du test. Vous pouvez réessayer sans perdre de points.${method.revealable ? "" : " Après trois essais, vous pourrez demander la réponse à la colonelle (−" + data.rules.reveal + " pts au verdict)."}</p>
 <div class="actions compact">${submit("Vérifier la méthode")}${b("lex", "Lexique", "BookOpen", "plain")}${method.revealable ? b("reveal", "Demander la réponse · −" + data.rules.reveal + " pts", "Eye", "plain") : ""}</div></form>`;
}
// Dossier 2 : la réserve de mesures se règle avant le calcul de la p-valeur.
// Sur l’écran d’analyse, elle ouvre la fiche, à côté de la liste qu’elle
// complète (décision D18).
function verdict(data, i, c, shown = []) {
  const reserve = c.params.sizes && shown.includes(0) ? sample(c, data, b) : "";
  if (c.method && !c.method.solved) return reserve + mystery(data, i, c.method, c.sheet);
  const guidance = esc(c.sheet.guidance);
  return `${reserve}<form data-form="verdict">${c.method?.revealed ? '<div class="kicker method-ok">' + icons.Eye + " Méthode révélée · " + esc(c.method.name) + " (−" + data.rules.reveal + " pts)</div>" : c.method?.offered ? '<div class="kicker method-ok">' + icons.CircleCheck + " Méthode offerte · " + esc(c.method.name) + "</div>" : c.method?.solved ? '<div class="kicker method-ok">' + icons.CircleCheck + " Méthode identifiée</div>" : ""}<h2>Fiche de verdict</h2><div class="sheet-meta">${threshold(c.sheet)}${conditionsMarkup(c.sheet, data.rules["cond" + i] ?? 0)}</div>${c.retry && !c.retry.failed.length ? '<p class="notice">Vos calculs sont corrects. Confirmez sans pénalité. Vos décisions sont figées.</p>' : c.retry ? '<p class="notice">Reprise unique (−' + data.rules.retry + " points). Vérifiez ces calculs : " + c.retry.failed.map((k) => label(c, k)).join(", ") + ". Vos décisions sont figées.</p>" : guidance ? "<p>" + guidance + "</p>" : ""}
 ${fieldsMarkup(c.sheet)}
 <div class="verdict-foot"><p>Votre décision sera définitive.${c.retry ? "" : " Une seule reprise des calculs est possible (−" + data.rules.retry + " pts)."}</p>${submit(c.retry ? "Valider la reprise" : "Rendre mon verdict", "ShieldCheck")}</div></form>`;
}
// Ligne de la question subsidiaire dans le tableau des réponses.
function conditionsRow(c) {
  const list = c.sheet.conditions?.options,
    expected = c.answer.conditions,
    r = c.result;
  if (!list || !expected) return "";
  const text = (keys) =>
    keys?.length ? keys.map((k) => list[k]).join(" ; ") : "Aucune";
  const given = r?.conditions;
  const right =
    given &&
    given.length === expected.length &&
    expected.every((k) => given.includes(k));
  return (
    "<tr><td>Conditions du test</td>" +
    (r
      ? '<td class="' + (right ? "good" : "bad") + '">' + esc(given ? text(given) : "—") + "</td>"
      : "") +
    "<td>" +
    esc(text(expected)) +
    "</td></tr>"
  );
}
export function answers(c) {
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
            type === "numbers" ? val(y) : choice(c, k, y);
          const wrong =
            r &&
            (type === "numbers" ? r.failed.includes(k) : r.choices[k] !== v);
          return (
            "<tr><td>" +
            esc(label(c, k)) +
            "</td>" +
            (r
              ? '<td class="' +
                (wrong ? "bad" : "good") +
                '">' +
                esc(convert(r[type][k])) +
                "</td>"
              : "") +
            "<td>" +
            esc(convert(v)) +
            "</td></tr>"
          );
        })
        .join(""),
    )
    .join("")}${conditionsRow(c)}</tbody></table></div>${sol.truth != null ? "<p>Moyenne réelle du lot : " + sol.truth + " cm.</p>" : ""}`;
}
// Titre du rapport : il ne dit « Reprenez le dossier » que si le verdict est
// faux. Une décision justifiée que la qualité réelle du lot contredit est
// présentée comme le risque assumé du test (revue des textes, P5).
function verdictTitle(c) {
  const r = c.result;
  if (!r.correct) return "« Reprenez le dossier. »";
  if (r.failed.length) return "« Verdict juste. Certains calculs sont à revoir. »";
  if (r.truth === false)
    return c.answer?.truth > c.params.limit
      ? "« Décision justifiée. Le lot était pourtant non conforme : c’est le risque de seconde espèce, que des mesures supplémentaires auraient réduit. »"
      : "« Décision justifiée. Le lot était pourtant conforme : c’est le risque de première espèce, fixé par le seuil. »";
  if (!r.bonus) return "« Verdict juste. Relisez la dernière question. »";
  return "« Bon travail, officier. »";
}
// Nombre de lignes fausses dans le tableau des réponses, hors question subsidiaire.
const mistakes = ({ result: r, answer }) =>
  r.failed.length +
  Object.entries(answer.choices).filter(([k, v]) => r.choices[k] !== v).length;
// Rapport en deux blocs (décision D18) : à gauche le verdict, l’explication,
// le détail des points et l’examen ; à droite le graphique ou les réponses
// attendues (décision D27), et la suite. Sur ordinateur, chacun tient sa colonne.
function correction(data, i, c) {
  const r = c.result;
  const points = Object.entries(r.breakdown)
    .map(
      ([label, v]) =>
        '<div class="row"><span>' +
        (c.params.sizes && label === "Enquête"
          ? "Taille de l’échantillon"
          : label) +
        "</span><b>" +
        (v > 0 ? "+" : "") +
        v +
        " pts</b></div>",
    )
    .join("");
  return `<div class="report"><div class="report-text"><div class="stamp">Verdict enregistré</div><div class="row"><h2>Rapport de la colonelle</h2><strong class="gold">${r.delta > 0 ? "+" : ""}${r.delta} pts</strong></div><h3>${verdictTitle(c)}</h3>${c.method?.name ? "<strong>Méthode · " + esc(c.method.name) + "</strong>" : ""}<p>${esc(c.explanation)}</p><div class="points">${points}</div>${examLink(data, i, c.exam)}</div>
 <div class="report-data">${reportTabs(c, i, compareSteps(c) + answers(c), mistakes(c))}<hr>
 ${c.exam?.next ? b("exam:" + i, "Examen de grade", "GraduationCap", "primary") : nextCase(data, i)}</div></div>`;
}
// Les relevés s’ouvrent depuis le décor ; « Tous les documents » les ouvre d’un coup.
function documentsPanel(data, i, c, shown) {
  const tables = c.sheet.tables
    .map((table, j) =>
      shown.includes(j)
        ? tablesMarkup([table], () =>
            '<div class="actions compact">' +
            b("copy:" + j, "Copier", "Copy") +
            b("csv:" + j, "Télécharger en CSV", "Download") +
            "</div>",
          )
        : "",
    )
    .join("");
  const all = shown.length === c.sheet.tables.length;
  return `<h2>Porte-documents</h2><p>${esc(c.sheet.instruction)}</p>
 <p>Gardez toute la précision dans les calculs intermédiaires. Donnez les valeurs saisies dans la fiche à <strong>3 décimales</strong>.${esc(c.sheet.precision)}</p>
 ${all ? "" : `<div class="notice documents-hint"><p>${icons.FolderOpen} ${esc(whereDocuments[i])}</p>${b("docs:" + i, "Tout ouvrir sans explorer", "FolderOpen", "small")}</div>`}
 ${tables}
 ${c.values && shown.length ? '<label class="check"><input id="comma" type="checkbox" checked>Copier avec une virgule décimale</label>' : ""}`;
}
// Porte-documents du décor : les relevés obtenus, présentés comme des feuilles
// avec leurs boutons de copie, et les relevés encore détenus par un témoin.
// Porte-documents d’un dossier. Dans la base (readonly), les relevés obtenus
// de chaque dossier, en lecture seule, sous le titre du dossier.
export function briefcaseView(data, i, shown, readonly = false) {
  const c = data.cases[i - 1];
  if (readonly)
    return `<section class="brief-case"><h3>Dossier 0${i} · ${title[i]}</h3>${c.sheet.tables
      .map((table, j) => (shown.includes(j) ? `<article class="paper">${tablesMarkup([table], () => "")}</article>` : ""))
      .join("")}</section>`;
  const owners = {};
  for (const { tables, label, by } of Object.values(holders[i] ?? {}))
    for (const j of tables) owners[j] = { label, who: by };
  const tools = (j) => () =>
    '<div class="actions compact">' +
    b("copy:" + j, "Copier", "Copy", "small") +
    b("csv:" + j, "CSV", "Download", "small") +
    "</div>";
  const papers = c.sheet.tables
    .map((table, j) =>
      shown.includes(j)
        ? `<article class="paper">${c.params.sizes && j === 0 ? sample(c, data, b) : ""}${tablesMarkup([table], tools(j))}</article>`
        : `<article class="paper sealed">${icons.LockKeyhole}<div><h3>${esc(owners[j]?.label ?? table[0])}</h3><p>${owners[j]?.who ? "Détenu par " + esc(owners[j].who) + ". " : ""}Explorez le décor pour l’obtenir.</p></div></article>`,
    )
    .join("");
  const all = shown.length === c.sheet.tables.length;
  return `<p class="brief-note">${esc(c.sheet.instruction)} Valeurs de la fiche à 3 décimales.</p>${papers}${all ? "" : '<div class="actions compact">' + b("caseAll:" + i, "Tout ouvrir sans explorer", "FolderOpen", "small") + "</div>"}`;
}
// Le dossier tient sur un écran (décision D18) : une barre fine (dossier,
// mission sur demande, onglets, enquêteur), puis l’onglet Terrain (le décor)
// ou l’onglet Analyse (documents et fiche de verdict côte à côte). Les deux
// onglets restent dans la page : passer de l’un à l’autre garde le décor monté.
export function missionView(data, i) {
  const c = data.cases[i - 1];
  return `<div class="kicker">Dossier 0${i} · Mission de la colonelle</div><h2>${title[i]}</h2><p>« ${esc(mission(i, c))} »</p><div class="actions compact">${b("dismiss", "Retour à l’enquête", "Eye", "primary")}</div>`;
}
// Onglets de l’écran du dossier : le terrain (décor) et la fiche (porte-documents
// et fiche de verdict). F bascule de l’un à l’autre (décision D19).
export function viewTabs(view) {
  const tab = (id, label, icon) =>
    `<button type="button" role="tab" class="small${view === id ? " on" : ""}" data-act="view:${id}" aria-selected="${view === id}" aria-controls="case-${id}" id="tab-${id}" aria-keyshortcuts="F" title="${label} (F)">${icons[icon]}${label}</button>`;
  return `<div class="view-tabs actions compact" role="tablist" aria-label="Écran du dossier">${tab("terrain", "Terrain", "Eye")}${tab("analyse", "Fiche", "ClipboardList")}<kbd aria-hidden="true">F</kbd></div>`;
}
// Suivi d’objectif (décision D19) : l’étape en cours, d’après l’état connu du
// dossier. Un clic ou M ouvre la mission.
export function objective(data, i, shown) {
  const c = data.cases[i - 1];
  const total = c.sheet.tables.length;
  if (c.result) return c.exam?.next ? "Verdict rendu · examen de grade au bureau" : "Dossier clos · relisez le rapport";
  if (data.status === "closed") return "Séance terminée";
  if (shown.length < total) return "Obtenez les relevés · " + shown.length + "/" + total;
  if (c.method && !c.method.solved) return "Identifiez la méthode dans la fiche";
  if (c.retry) return "Reprise : vérifiez vos calculs";
  return "Calculez, puis rendez votre verdict";
}
export function dossierView(
  data,
  i,
  { hub, me, stageView, documents, tools, view = "terrain" },
) {
  const c = data.cases[i - 1];
  if (!c || (!data.open.includes(i) && !c.result && data.status !== "closed"))
    return hub();
  return `<div class="wrap fit-screen" data-view="${view}">
 <div class="screen-bar"><div class="screen-title"><div class="kicker">Dossier 0${i}</div><h1>${title[i]}</h1></div>${b("mission:" + i, '<span class="goal">' + esc(objective(data, i, documents(i))) + "</span><kbd>M</kbd>", "Crosshair", "small plain mission", 'aria-keyshortcuts="M" title="Mission · ' + esc(objective(data, i, documents(i))) + ' (M)"')}${viewTabs(view)}${tools(i)}${me()}</div>
 <div class="screen-body">
 <div class="pane" id="case-terrain" role="tabpanel" aria-labelledby="tab-terrain">${stageView(i)}</div>
 <div class="pane work${c.result ? " done" : ""}" id="case-analyse" role="tabpanel" aria-labelledby="tab-analyse"><section class="panel" id="documents">${documentsPanel(data, i, c, documents(i))}</section>
 <section class="panel" id="verdict">${c.result ? correction(data, i, c) : data.status === "closed" ? "<h2>Séance terminée</h2><p>Vous n’avez pas rendu de verdict.</p>" : verdict(data, i, c, documents(i))}</section></div>
 <aside class="side-panel" id="side-panel" data-owner="${i}" aria-label="Carnet et porte-documents" hidden tabindex="-1"></aside></div></div>`;
}
