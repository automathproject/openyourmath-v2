import { b, submit } from "../kit/components/controls.js";
import { esc } from "../kit/forms.js";
import { title } from "../story.js";
import { places, loadPlace } from "../game/places.js";
import * as audio from "../ambience.js";
export function examLink(data, i, exam) {
  if (!exam) return "";
  const n = exam.history.length;
  return `<div class="exam-link"><div class="row"><strong class="gold">Examen de grade</strong><b>${exam.points} / ${exam.total * data.examPointsPerQuestion} pts</b></div>
 ${exam.next ? "<p>La colonelle vous attend dans son bureau. Une seule tentative par question, " + data.examPointsPerQuestion + " points par bonne réponse.</p>" : ""}
 <div class="actions compact">${exam.next ? b("exam:" + i, n ? "Reprendre · " + n + " / " + exam.total : "Passer l’examen", "GraduationCap", "primary") : ""}
 ${n ? b("review:" + i, "Relire les réponses · " + n + "/" + exam.total, "BookOpen") : ""}
 ${!exam.next && n < exam.total ? "<small>Examen fermé</small>" : ""}</div></div>`;
}
function examFeedback(item) {
  return `<div class="exam-feedback"><strong class="${item.delta ? "gold" : "bad"}">${item.delta ? "Bonne réponse · +" + item.delta + " pts" : "Réponse incorrecte · 0 pt"}</strong>
 ${item.delta ? "" : "<p>Réponse choisie · " + esc(item.selected) + "</p>"}
 <p><b>Réponse attendue</b> · ${esc(item.correct)}</p><p>${esc(item.explanation)}</p></div>`;
}
export function examHistory(data, exam) {
  if (!exam?.history.length) return "";
  return (
    `<h3>Examen de grade · ${exam.points} / ${exam.total * data.examPointsPerQuestion} pts</h3>` +
    exam.history
      .map(
        (item, k) =>
          `<details class="exam-review"><summary>${k + 1}. ${esc(item.question)} <b class="${item.delta ? "gold" : "bad"}"> · ${item.delta} pts</b></summary>${examFeedback(item)}</details>`,
      )
      .join("")
  );
}
export function examView({ dialog, show, scenes, getData, effectsEnabled }) {
  const $ = (selector) => dialog.querySelector(selector);
  async function openExam(i) {
    const data = getData();
    if (!data.cases[i - 1]?.exam?.next) return;
    show(
      "Examen de grade · Dossier 0" + i,
      `<div class="exam-layout"><aside>
 <div class="vista exam-office" style="--still:url(${places[0].still})" aria-hidden="true"></div>
 <div class="exam-caption"><div class="kicker">Bureau de la colonelle</div><p id="reaction"></p><strong id="exam-score"></strong></div>
 </aside><section id="exam-body" tabindex="-1"></section></div>`,
      true,
    );
    dialog.dataset.exam = i;
    dialog.classList.add("exam");
    fillExam(i);
    const host = $(".exam-office");
    await scenes.open(
      host,
      () =>
        loadPlace(places[0], { done: data.me.done, portrait: true }, audio.cue),
      () => host.replaceChildren(),
    );
  }
  function fillExam(i, feedback = false) {
    const data = getData();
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
      points +
      " / " +
      total * data.examPointsPerQuestion +
      " pts · " +
      data.me.grade;
    const progress = `<div class="row"><div class="kicker">Question ${step} / ${total}</div><b>${data.me.score} pts au total</b></div>
 <div class="exam-progress" aria-hidden="true">${Array.from({ length: total }, (_, j) => '<i class="' + (j < n ? (history[j].delta ? "right" : "wrong") : j === step - 1 ? "active" : "") + '"></i>').join("")}</div>`;
    if (feedback) {
      body.innerHTML =
        progress +
        `<h3>${esc(last.question)}</h3>${examFeedback(last)}
  <div class="actions compact">${next ? b("nextQuestion:" + i, "Question suivante", "ChevronRight", "primary") : b("review:" + i, "Bilan de l’examen", "BookOpen", "primary")}${b("dismiss", "Retour au dossier")}</div>`;
      if (last.delta) $(".exam-office").dispatchEvent(new Event("nod"));
      if (effectsEnabled()) audio.cue(last.delta ? "stamp" : "mark");
    } else {
      body.innerHTML =
        progress +
        `<form data-form="exam" data-case="${i}" data-id="${esc(next.id)}">
  <fieldset><legend>${esc(next.question)}</legend>
  ${next.options.map((option, j) => `<label class="exam-option"><input name="choice" type="radio" value="${j}" required><b>${"ABCD"[j]}</b><span>${esc(option)}</span></label>`).join("")}</fieldset>
  ${submit("Valider ma réponse")}<small>Une seule tentative · ${data.examPointsPerQuestion} pts</small></form>`;
    }
    dialog.querySelector(".error").textContent = "";
    body.focus({ preventScroll: true });
    dialog.scrollTop = 0;
  }
  function reviewExam(i) {
    const data = getData();
    const exam = data.cases[i - 1].exam;
    show(
      "Bilan · " + title[i],
      examHistory(data, exam) +
        `<div class="actions compact">${exam.next ? b("exam:" + i, "Reprendre l’examen", "GraduationCap", "primary") : nextCase(data, i)}${b("dismiss", "Fermer")}</div>`,
      true,
    );
  }
  return { openExam, fillExam, reviewExam };
}
export function nextCase(data, i) {
  const next = data.route[data.route.indexOf(i) + 1];
  return next && data.open.includes(next)
    ? b("hub", "Rejoindre la mission suivante", "House", "primary")
    : b("hub", "Retour à la base", "House", "primary");
}
