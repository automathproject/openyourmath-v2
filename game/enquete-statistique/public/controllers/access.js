import { b, submit } from "../kit/components/controls.js";
import { esc } from "../kit/forms.js";
const $ = (s) => document.querySelector(s);
export function accessController({
  contest,
  games,
  shared,
  setShared,
  show,
  confirmAction,
  enter,
  dialog,
  offline,
  render,
}) {
  const {
    credentials,
    local: { read },
  } = games;
  let loginChoices = [];
  function login(teacher, code = "") {
    loginChoices = shared()
      ? []
      : credentials().filter((a) => a.teacher === teacher);
    const saved = loginChoices.length
      ? '<h3>Sur ce navigateur</h3><div class="actions compact">' +
        loginChoices
          .map((a, index) =>
            b(
              "resume:" + index,
              esc(a.code + (teacher ? "" : " · " + a.name)),
              "RotateCcw",
            ),
          )
          .join("") +
        "</div><hr>"
      : "";
    const codeField =
      '<label>Code de séance<input name="code" maxlength="6" minlength="6" required style="text-transform:uppercase" autocapitalize="characters" placeholder="6 caractères" spellcheck="false"></label>';
    if (!teacher)
      return show(
        "Rejoindre une séance",
        saved +
          `<form data-form="join"><label>Code de la séance ou nom du lien<input name="code" maxlength="32" minlength="4" required autocapitalize="characters" autocomplete="off" spellcheck="false" value="${esc(code)}"></label><label>Nom ou pseudonyme<input name="name" maxlength="32" required placeholder="Votre nom"></label><label class="check"><input type="checkbox" name="shared" ${$("#shared")?.checked ? "checked" : ""}>Ordinateur partagé · ne pas mémoriser</label>${submit("Rejoindre", "Users")}</form>`,
      );
    show(
      "Espace enseignant",
      saved +
        `
 <p>Partagez le code avec votre classe et ouvrez les dossiers à votre rythme. Chaque élève mène sa propre enquête.</p>
 ${b("create", "Créer une séance", "Plus", "primary")}
 <hr>
 <h3>Reprendre avec mes codes</h3>
 <p>Sur le premier poste, ouvrez « Accès enseignant » dans le tableau de bord pour obtenir le code confidentiel.</p>
 <form data-form="resumeTeacher" autocomplete="off">
 ${codeField}
 <label>Code confidentiel enseignant<input name="secret" type="password" maxlength="32" minlength="12" placeholder="12 caractères, avec ou sans tirets" required autocomplete="off" spellcheck="false" autocapitalize="characters"></label>
 <label class="check"><input type="checkbox" name="remember">Mémoriser l’accès sur ce poste personnel</label>
 ${submit("Reprendre la séance", "LockKeyhole")}
 </form>`,
    );
  }

  async function action(a, i) {
    if (a === "teacher" || a === "join") return login(a === "teacher", typeof i === "string" ? i : "");
    if (a === "resume") {
      const key = loginChoices[i];
      try {
        return await enter({
          code: key.code,
          token: key.token,
          action: "state",
        });
      } catch (e) {
        if (/expiré|introuvable/.test(e.message)) {
          games.remove(key);
          login(key.teacher);
        }
        throw e;
      }
    }
    if (a === "resumeSolo") {
      const key = read("solo");
      return enter({ code: key.code, token: key.token, action: "state" }).catch(
        (e) => {
          if (/expiré|introuvable/.test(e.message)) {
            games.remove(key);
            render();
          }
          throw e;
        },
      );
    }
    if (a === "solo" || a === "create")
      return enter({ action: a }, null, shared());
    if (a === "newSolo")
      return confirmAction(
        "Nouvelle enquête",
        offline
          ? "Remplacer votre partie de démonstration ?"
          : "Commencer avec un nouveau tirage ? Votre partie actuelle restera dans « Mes parties ».",
        "solo",
      );
  }
  async function form(a, v, f) {
    if (a === "resumePlayer") {
      try {
        return await enter({ action: a, secret: v.secret }, null, !v.remember);
      } finally {
        f.elements.secret.value = "";
      }
    }
    if (a === "resumeTeacher") {
      const input = f.elements.secret;
      try {
        return await enter(
          {
            action: "resumeTeacher",
            code: v.code.trim().toUpperCase(),
            secret: v.secret,
          },
          null,
          !v.remember,
        );
      } finally {
        input.value = "";
        if (dialog.open && input.isConnected) input.focus();
      }
    }
    if (a === "join") {
      const sharedDevice = !!v.shared;
      setShared(sharedDevice);
      const code = v.code.trim().toUpperCase(),
        name = v.name.trim();
      if (await contest.invite(code, name)) return dialog.close();
      const token = !sharedDevice
        ? credentials().find(
            (x) =>
              x.code === code && x.name?.toLowerCase() === name.toLowerCase(),
          )?.token
        : undefined;
      return enter({ action: "join", code, name, token }, null, sharedDevice);
    }
  }
  return {
    action,
    form,
    reset() {
      loginChoices = [];
    },
  };
}
