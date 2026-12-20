import { places } from "../game/places.js";
import { b, submit } from "../components/controls.js";
import { title, mission, cluesToFind } from "../story.js";
import { esc, val, fieldsMarkup, tablesMarkup } from "../forms.js";
import { sample, compareSteps } from "../sample.js";
import { choice, label } from "./format.js";
import { examLink, nextCase } from "./exams.js";
import icons from "../icons.js";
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
function mystery(data, i, method, sheet) {
  return `<form data-form="method">
 <div class="kicker">${icons.LockKeyhole} Énigme · Dossier 0${i}</div>
 <h2>Quelle méthode choisir ?</h2>
 <p>« Observez les données et la question posée. ${esc(sheet.methodPrompt)} »</p>
 ${method.hint ? `<p class="method-hint" role="status"><b>Indice de la colonelle</b><br>${esc(method.hint)}</p>` : ""}
 <label>Nom du test<input required maxlength="120" type="text" name="method" autocomplete="off" placeholder="Votre proposition" aria-describedby="method-help"></label>
 <p id="method-help">Indiquez seulement le nom et le type du test. Vous pouvez réessayer sans perdre de points.${method.revealable ? "" : " Après trois essais, vous pourrez demander la réponse à la colonelle (−" + data.rules.reveal + " pts au verdict)."}</p>
 <div class="actions compact">${submit("Vérifier la méthode")}${b("lex", "Lexique", "BookOpen", "plain")}${method.revealable ? b("reveal", "Demander la réponse · −" + data.rules.reveal + " pts", "Eye", "plain") : ""}</div></form>`;
}
function verdict(data, i, c) {
  if (c.method && !c.method.solved) return mystery(data, i, c.method, c.sheet);
  const guidance = esc(c.sheet.guidance);
  return `<form data-form="verdict">${c.method?.revealed ? '<div class="kicker method-ok">' + icons.Eye + " Méthode révélée · " + esc(c.method.name) + " (−" + data.rules.reveal + " pts)</div>" : c.method?.solved ? '<div class="kicker method-ok">' + icons.CircleCheck + " Méthode identifiée</div>" : ""}<h2>Fiche de verdict</h2>${c.retry && !c.retry.failed.length ? '<p class="notice">Vos calculs sont corrects. Confirmez sans pénalité. Vos décisions sont figées.</p>' : c.retry ? '<p class="notice">Reprise unique (−' + data.rules.retry + " points). Vérifiez ces calculs : " + c.retry.failed.map((k) => label(c, k)).join(", ") + ". Vos décisions sont figées.</p>" : "<p>" + guidance + "</p>"}
 ${fieldsMarkup(c.sheet)}
 <p>Votre décision sera définitive.${c.retry ? "" : " Une seule reprise des calculs est possible (−" + data.rules.retry + " pts)."}</p>${submit(c.retry ? "Valider la reprise" : "Rendre mon verdict", "ShieldCheck")}</form>`;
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
    .join(
      "",
    )}</tbody></table></div>${sol.truth != null ? "<p>Moyenne réelle du lot : " + sol.truth + " cm.</p>" : ""}`;
}
function correction(data, i, c) {
  const r = c.result;
  return `<div class="stamp">Verdict enregistré</div><div class="row"><h2>Rapport de la colonelle</h2><strong class="gold">${r.delta > 0 ? "+" : ""}${r.delta} pts</strong></div><h3>${r.correct && !r.failed.length && r.bonus ? "« Bon travail, officier. »" : "« Reprenez le dossier. »"}</h3>${c.method?.name ? "<strong>Méthode · " + esc(c.method.name) + "</strong>" : ""}<p>${esc(c.explanation)}</p>${examLink(data, i, c.exam)}${compareSteps(c)}${answers(c)}
 ${Object.entries(r.breakdown)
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
   .join("")}<hr>
 ${c.exam?.next ? b("exam:" + i, "Examen de grade", "GraduationCap", "primary") : nextCase(data, i)}`;
}
export function dossierView(
  data,
  i,
  { hub, identity, visitView, soundButton },
) {
  const c = data.cases[i - 1];
  if (!c || (!data.open.includes(i) && !c.result && data.status !== "closed"))
    return hub();
  return `<div class="wrap">${identity()}<div class="briefing" style="--art:url(${places[i].still})"><div class="kicker">Dossier 0${i} · Mission de la colonelle</div><h1>${title[i]}</h1><p>« ${esc(mission(i, c))} »</p><div class="actions compact scene-actions">${visitView(i)}${b("world:0", "Bureau en 3D", "House", "small")}${soundButton()}</div></div>
 <div class="work"><section class="panel"><h2>Données de l’enquête</h2><p>${esc(c.sheet.instruction)}${esc(cluesToFind[i])}</p>
 <p>Ne faites aucun arrondi dans les calculs intermédiaires. Donnez les résultats finaux à <strong>3 décimales</strong>.${esc(c.sheet.precision)}</p>
 ${c.params.sizes ? sample(c, data, b) : ""}
 ${tableMarkup(c)}
 ${c.values ? '<label class="check"><input id="comma" type="checkbox" checked>Copier avec une virgule décimale</label>' : ""}</section>
 <section class="panel">${c.result ? correction(data, i, c) : data.status === "closed" ? "<h2>Séance terminée</h2><p>Vous n’avez pas rendu de verdict.</p>" : verdict(data, i, c)}</section></div></div>`;
}
