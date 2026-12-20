import { b } from "../components/controls.js";
import { esc } from "../forms.js";
import { status } from "../views/format.js";

export function rankingTable(data, columns, admin = false) {
  const header = columns
    .map(([label]) => "<th>" + esc(label) + "</th>")
    .join("");
  const rows = data.board
    .map((p, j) => {
      const cells = columns
        .map(([, value]) => "<td>" + esc(value(p)) + "</td>")
        .join("");
      const controls = admin
        ? "<td>" + b("manage:" + esc(p.id), "Détails", "Eye", "small") + "</td>"
        : "";
      return `<tr><td class="gold">${j + 1}</td>${cells}${controls}</tr>`;
    })
    .join("");
  return `<div class="scroll"><table><thead><tr><th>Rang</th>${header}${admin ? "<th>Suivi</th>" : ""}</tr></thead><tbody>${rows}</tbody></table>${!rows ? "<p>En attente des premiers joueurs.</p>" : ""}</div>`;
}

export function participantActions() {
  return (
    '<div class="actions compact">' +
    b("score", "Corriger le score", "PencilLine") +
    b("rename", "Renommer", "UserRound") +
    b("resetPlayer", "Renouveler le code élève", "LockKeyhole") +
    b("remove", "Exclure", "LogOut") +
    "</div>"
  );
}

export function dashboard(data, { board, controls = "", afterClose = "" }) {
  const closed = data.status === "closed",
    waiting = data.status === "waiting";
  return `<div class="wrap"><div class="row identity teacher-identity"><div><div class="kicker">Code de séance · ${status(data)}</div><div class="big">${esc(data.code)} ${b("code", "", "Copy", "plain", 'aria-label="Copier le code"')}</div></div>
 <div class="actions compact">${b("teacherAccess", "Accès enseignant", "LockKeyhole")}${b("quitTeacher", "Déconnecter ce poste", "LogOut", "plain")}${waiting ? b("rules", "Barème", "Settings2") + b("start", "Démarrer la séance", "Play", "primary") : closed ? afterClose : b("close", "Clore la séance", "LockKeyhole")}</div></div>
 ${controls}
 <div class="row"><h2 id="count">Élèves · ${data.board.length}</h2><div class="actions compact">${b("ranking", "Projeter le classement", "Monitor")}${b("export", "Exporter en CSV", "Download")}${b("log", "Journal", "ClipboardList")}</div></div>
 <div class="panel" id="board">${board}</div>${closed ? "<p>Résultats accessibles en lecture seule pendant 30 jours.</p>" : ""}</div>`;
}
