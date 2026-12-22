import { b, submit } from "../kit/components/controls.js";
import { esc } from "../kit/forms.js";
const $ = (s) => document.querySelector(s);
import { teacherViews } from "../views/teacher.js";
import { date } from "../views/format.js";
import { exportAll } from "../views/export.js";
export function teacherController({
  getData,
  getAuth,
  call,
  show,
  dialog,
  toast,
  error,
  home,
  copy,
  send,
  confirmAction,
  myGames,
  games,
}) {
  let selected;
  const {
    credentials,
    local: { save },
  } = games;
  const selectedPlayer = () => getData().players.find((p) => p.id === selected);
  const { board, ranking, teacher, rules, manage, solution, court, hearing } =
    teacherViews({ getData, selectedPlayer, show, toast });
  let concealTimer;
  function concealCode() {
    clearTimeout(concealTimer);
    const field = dialog.querySelector("#private-code");
    if (!field) return;
    field.textContent = "••••-••••-••••";
    const actions = dialog.querySelector("#private-actions");
    actions.innerHTML = b("revealCode", "Afficher le code", "Eye", "small");
  }
  function teacherAccessPanel(renewed = false) {
    show(
      "Accès enseignant",
      `
 <p>Sur l’autre poste, ouvrez ce même site, puis « Espace enseignant » et « Reprendre avec mes codes ».</p>
 <div class="access-box">
 <div class="kicker">Code de séance · à partager</div><strong>${esc(getData().code)}</strong>
 <hr>
 <div class="kicker">Code confidentiel · enseignant</div>
 <p>Arrêtez la projection avant de l’afficher. Toute personne disposant des deux codes peut piloter la séance.</p>
 ${renewed ? '<p class="gold" role="status">Code renouvelé. Les autres accès enseignants ont été déconnectés.</p>' : ""}
 <output id="private-code"></output>
 <div id="private-actions" class="actions compact"></div></div>
 <div class="actions compact">${b("renewCode", "Renouveler le code", "RotateCcw")}${b("dismiss", "Retour", "FolderOpen", "primary")}</div>`,
    );
    concealCode();
  }
  async function revealCode() {
    const field = dialog.querySelector("#private-code");
    const { secret } = await call({ ...getAuth(), action: "teacherCode" });
    if (!dialog.open || !field?.isConnected || document.hidden) return;
    field.textContent = secret;
    dialog.querySelector("#private-actions").innerHTML =
      b("hideCode", "Masquer", "LockKeyhole") +
      b("copySecret", "Copier", "Copy");
    concealTimer = setTimeout(concealCode, 30000);
  }

  async function action(a, k) {
    const i = Number(k),
      data = getData(),
      auth = getAuth();
    if (a === "teacherAccess") return teacherAccessPanel();
    if (a === "revealCode") return revealCode();
    if (a === "hideCode") return concealCode();
    if (a === "copySecret") {
      const field = $("#private-code");
      try {
        await navigator.clipboard.writeText(field.textContent);
        if (field.isConnected && $('[data-act="copySecret"]'))
          $('[data-act="copySecret"]').textContent = "Copié";
      } catch {
        const range = document.createRange();
        range.selectNodeContents(field);
        const selection = getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        error("Utilisez Ctrl+C ou ⌘C pour copier le code.");
      }
      return;
    }
    if (a === "renewCode")
      return confirmAction(
        "Renouveler le code confidentiel",
        "L’ancien code ne fonctionnera plus et les autres postes enseignants seront déconnectés. Les élèves resteront connectés.",
        "renewTeacherCode",
      );
    if (a === "renewTeacherCode") {
      await call({ ...auth, action: a });
      if (dialog.open) teacherAccessPanel(true);
      return;
    }
    if (a === "quitTeacher")
      return confirmAction(
        "Déconnecter ce poste",
        "La séance continuera sur les autres postes. Vérifiez que vous avez conservé vos deux codes avant de quitter.",
        "logoutTeacher",
      );
    if (a === "logoutTeacher") {
      await call({ ...auth, action: a });
      save(
        "accounts",
        credentials().filter((a) => !a.teacher || a.code !== auth.code),
      );
      dialog.close();
      await home();
      toast("Poste déconnecté. La séance est conservée.");
      return;
    }
    if (a === "code") return copy(data.code);
    if (a === "rules") return rules();
    if (a === "start") return send(a);
    if (a === "toggle") return send(a, { i });
    if (a === "close")
      return confirmAction(
        "Clore la séance",
        "Les points seront figés et aucun autre verdict ne pourra être envoyé. Le tribunal restera accessible pendant 30 jours.",
        "finish",
      );
    if (a === "finish") return send("close");
    if (a === "manage") {
      selected = k;
      return manage();
    }
    if (a === "resetPlayer")
      return confirmAction(
        "Renouveler le code de cet élève",
        "Arrêtez la projection. Tous ses postes seront déconnectés. Transmettez-lui le nouveau code en privé.",
        "resetNow",
      );
    if (a === "resetNow") {
      const { secret } = await call({
        ...auth,
        action: "resetPlayerCode",
        id: selected,
      });
      if (dialog.open && !document.hidden) myGames.reveal(secret);
      return;
    }
    if (a === "solution") return solution(i);
    if (a === "court") return court();
    if (a === "export") return exportAll(data);
    if (a === "log")
      return show(
        "Journal des interventions",
        data.log
          .slice()
          .reverse()
          .map(
            (e) =>
              "<p><b>" +
              esc(e.what) +
              " · " +
              esc(e.name) +
              "</b><br>" +
              date(e.at) +
              " · " +
              esc(e.before) +
              " → " +
              esc(e.after) +
              " " +
              esc(e.note) +
              "</p>",
          )
          .join("") || "<p>Aucune intervention.</p>",
      );
    if (a === "remove")
      return confirmAction(
        "Exclure cet élève",
        "Sa progression sera retirée de la séance.",
        "exclude",
      );
    if (a === "exclude") return send("remove", { id: selected });
    if (a === "undo")
      return confirmAction(
        "Annuler ce verdict",
        "L’élève pourra refaire ce dossier. Les achats et les réponses aux QCM sont conservés.",
        "cancel:" + i,
      );
    if (a === "cancel") return send("undo", { id: selected, i });
    if (a === "rename" || a === "score") {
      const p = selectedPlayer();
      show(
        esc(p.name),
        `<form data-form="${a}">${a === "rename" ? '<label>Nouveau nom<input name="name" maxlength="32" required value="' + esc(p.name) + '"></label>' : '<label>Score total<input type="number" min="0" max="99999" name="score" value="' + p.score + '" required></label><label>Justification<input name="note" required maxlength="200"></label>'}${submit("Enregistrer")}</form>`,
      );
    }
  }
  function form(a, v) {
    if (a === "rules")
      return send("rules", {
        timing: v.timing,
        rules: Object.fromEntries(
          Object.entries(v)
            .filter(([k]) => k !== "timing")
            .map(([k, x]) => [k, +x]),
        ),
      });
    if (a === "rename") return send("rename", { name: v.name, id: selected });
    if (a === "score")
      return send("score", { score: +v.score, note: v.note, id: selected });
    if (a === "court") return hearing(v);
  }
  return {
    board,
    teacher,
    ranking,
    action,
    form,
    concealCode,
    stopTimer: () => clearTimeout(concealTimer),
  };
}
