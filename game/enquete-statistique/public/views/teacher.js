import {
  dashboard,
  rankingTable,
  participantActions,
} from "../kit/platform/dashboard.js";
import { b, submit } from "../kit/components/controls.js";
import { title, ids } from "../story.js";
import { esc, val } from "../kit/forms.js";
import { fmtTime, status, threshold, choice, label } from "./format.js";
import { answers, tableMarkup } from "./worksheet.js";
import { examHistory } from "./exams.js";

export function teacherViews({ getData, selectedPlayer, show, toast }) {
  function board(admin = false) {
    const data = getData();
    const columns = [
      ["Enquêteur", (p) => p.name],
      ["Grade", (p) => p.grade],
      ["Points", (p) => p.score],
      [
        "Dossiers",
        (p) =>
          p.done +
          " / " +
          data.route.length +
          (admin && p.done < data.route.length ? " · N° " + p.current : ""),
      ],
    ];
    if (data.examTotal)
      columns.push([
        "QCM",
        (p) =>
          p.examDone + "/" + data.examTotal + " · " + p.examPoints + " pts",
      ]);
    columns.push(["Erreurs", (p) => p.errors]);
    if (data.timing !== "none") columns.push(["Temps", (p) => fmtTime(p.time)]);
    return rankingTable(data, columns, admin);
  }
  function ranking() {
    const data = getData();
    return `<div class="wrap projection"><div class="row brief"><div><div class="kicker">${data.solo ? "Partie solo" : "Séance " + data.code + " · " + status(data)}</div><h1>Classement</h1></div>${b("hub", "Retour", "House")}</div><div id="board">${board()}</div><p>À égalité de points, le moins d’erreurs de décision l’emporte${data.timing === "none" ? "." : ", puis le temps le plus court."}</p></div>`;
  }
  function teacher() {
    const data = getData();
    const closed = data.status === "closed",
      waiting = data.status === "waiting";
    return dashboard(data, {
      board: board(true),
      afterClose: b("court", "Ouvrir le tribunal", "Gavel", "primary"),
      controls: ` <section class="panel"><h2>Dossiers</h2>${waiting ? "<p>Le premier dossier s’ouvrira au démarrage. Vous pourrez ensuite ouvrir ou refermer chaque dossier.</p>" : ""}<div class="actions toggle compact">${ids.map((i) => b("toggle:" + i, i + " · " + title[i], data.open.includes(i) ? "FolderOpen" : "LockKeyhole", data.open.includes(i) ? "on" : "", closed || waiting ? "disabled" : "")).join("")}</div>
 ${!closed && !waiting ? "<small>Cliquez sur un dossier pour modifier son accès. Les verdicts rendus restent consultables.</small>" : ""}</section>
`,
    });
  }
  const ruleNames = {
    base1: "Tests du dossier 1",
    base2: "Test du dossier 2",
    base3: "Test du dossier 3",
    bonus1: "Cause identifiée",
    bonus2: "Explication de la puissance",
    bonus3: "Signalement juste",
    fine1: "Accusation à tort",
    fine2: "Erreur sur le lot",
    fine3: "Fausse alerte",
    truth: "Qualité du lot identifiée",
    cond1: "Conditions du test · dossier 1",
    cond2: "Conditions du test · dossier 2",
    cond3: "Conditions du test · dossier 3",
    budget: "Réserve initiale",
    cost: "Coût de 10 mesures",
    retry: "Coût de la reprise",
    reveal: "Méthode révélée",
    g1: "Lieutenant",
    g2: "Capitaine",
    g3: "Commandant",
    g4: "Lieutenant-colonel",
    g5: "Colonel",
  };
  function rules() {
    const data = getData();
    show(
      "Barème et grades",
      `<form data-form="rules"><label>Chronomètre<select name="timing"><option value="session">Temps de séance</option><option value="none" ${data.timing === "none" ? "selected" : ""}>Sans chronomètre</option></select></label><p>Valeurs en points. Entrez les pénalités en valeur positive. Deux achats au maximum. Le barème sera figé au démarrage.</p>${data.examTotal ? "<p>Les trois examens ajoutent jusqu’à 75 points. Chacune des 15 questions rapporte 5 points.</p>" : ""}${[
        [
          "Tests et bonus",
          ["base1", "base2", "base3", "bonus1", "bonus2", "bonus3", "truth", "cond1", "cond2", "cond3"],
        ],
        [
          "Pénalités et réserve",
          ["fine1", "fine2", "fine3", "retry", "reveal", "budget", "cost"],
        ],
        ["Seuils de grade", ["g1", "g2", "g3", "g4", "g5"]],
      ]
        .map(
          ([label, keys]) =>
            "<h3>" +
            label +
            '</h3><div class="fields">' +
            keys
              .map(
                (k) =>
                  "<label>" +
                  ruleNames[k] +
                  '<input type="number" min="0" max="9999" required name="' +
                  k +
                  '" value="' +
                  data.rules[k] +
                  '"></label>',
              )
              .join("") +
            "</div>",
        )
        .join("")}${submit("Enregistrer")}</form>`,
      true,
    );
  }
  function manage() {
    const data = getData();
    const p = selectedPlayer(),
      edit = data.status !== "closed";
    if (!p) return;
    show(
      esc(p.name) + " · " + p.score + " pts",
      `<p>${p.grade} · ${p.errors} erreur(s) de décision${data.examTotal ? ` · QCM ${p.examDone}/${data.examTotal} · ${p.examPoints} pts` : ""}</p>
 ${edit ? participantActions() : ""}
 <h3>Solutions personnalisées</h3>${ids.map((i) => `<hr><div class="row"><strong>${i} · ${title[i]}</strong>${b("solution:" + i, p.cases[i - 1].result ? "Voir le verdict" : "Voir la solution", "Eye", "small")}</div>`).join("")}`,
      true,
    );
  }
  function solution(i) {
    const data = getData();
    const p = selectedPlayer(),
      c = p.cases[i - 1];
    show(
      esc(p.name) + " · Dossier " + i,
      `<p class="break smallprint">Graine · ${esc(c.seed)} · Seuil · ${threshold(c)}</p>${c.method ? `<p>Méthode · ${esc(c.method.name)} · ${c.method.revealed ? "révélée" : c.method.solved ? "validée" : "à trouver"} · ${c.method.attempts} essai(s)</p>` : ""}${examHistory(data, c.exam)}${answers(c)}${tableMarkup(c, false)}
 <div class="actions">${b("manage:" + p.id, "Retour", "UserRound")}${c.result && data.status !== "closed" ? b("undo:" + i, "Annuler le verdict", "RotateCcw") : ""}</div>`,
      true,
    );
  }
  function court() {
    const data = getData();
    const players = data.board
      .map((x) => data.players.find((p) => p.id === x.id))
      .filter((p) => p.done);
    if (!players.length) return toast("Aucun verdict à défendre.");
    show(
      "Tribunal · Défense du verdict",
      `<p>Le premier du classement ayant rendu un verdict ouvre la défense. Pour le duel, le second élève défend la thèse opposée sur les mêmes données.</p><form data-form="court"><label>Verdict à défendre<select name="case">${players
        .map((p) =>
          ids
            .filter((i) => p.cases[i - 1].result)
            .map(
              (i) =>
                '<option value="' +
                p.id +
                ":" +
                i +
                '">' +
                esc(p.name) +
                " · " +
                title[i] +
                "</option>",
            )
            .join(""),
        )
        .join(
          "",
        )}</select></label><label>Contradicteur<select name="other"><option value="">Sans duel</option>${data.board.map((p) => '<option value="' + p.id + '">' + esc(p.name) + "</option>").join("")}</select></label>${submit("Ouvrir les débats", "Gavel")}</form>`,
      true,
    );
  }
  function hearing(v) {
    const data = getData();
    const [id, n] = v.case.split(":"),
      i = +n;
    if (id === v.other) throw Error("Choisissez deux élèves différents.");
    const p = data.players.find((x) => x.id === id),
      c = p.cases[i - 1],
      r = c.result,
      other = data.players.find((x) => x.id === v.other);
    show(
      "Tribunal · " + title[i],
      `<h3>${esc(p.name)} · ${choice(c, "final", r.choices.final)}</h3>${other ? "<p>" + esc(other.name) + " défend le verdict contraire.</p>" : ""}<p>${Object.entries(
        r.numbers,
      )
        .map(([k, x]) => label(c, k) + " = " + val(x))
        .join(" · ")}</p>
 ${tableMarkup(c, false)}<details><summary>Confronter les décisions au seuil de ${threshold(c)}</summary>${answers(c)}<p>${esc(c.sheet.discussion)}</p></details><hr>${b("court", "Autre débat", "Gavel")}`,
      true,
    );
  }
  return { board, ranking, teacher, rules, manage, solution, court, hearing };
}
