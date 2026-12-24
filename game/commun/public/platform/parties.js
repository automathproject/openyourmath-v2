import { b, submit } from "../components/controls.js";
import { esc } from "../forms.js";
import { date } from "../format.js";

export function parties({
  title,
  library,
  show,
  call,
  dialog,
  confirmAction,
  enter,
  home,
  getAuth,
  syncSaved,
  shared,
  toast,
}) {
  let items = [],
    timer;
  function hide() {
    clearTimeout(timer);
    const box = dialog.querySelector("#personal");
    if (box) box.replaceChildren();
  }
  function open(secret = "") {
    items = shared() ? [] : library.list();
    show(
      "Mes parties",
      `
      <form data-form="resumePlayer" autocomplete="off">
        <label>Code personnel de reprise<input name="secret" type="password" maxlength="36" placeholder="XXXXXX-XXXX-XXXX-XXXX" autocomplete="off" spellcheck="false" required></label>
        ${shared() ? "" : '<label class="check"><input name="remember" type="checkbox">Mémoriser sur cet appareil personnel</label>'}
        ${submit("Reprendre avec mon code", "LockKeyhole")}
      </form>
      <h3>${shared() ? "Poste partagé" : "Sur cet appareil"}</h3>
      ${
        items
          .map(
            (a, i) => `<section class="access-box saved-game">
        <b>${a.solo ? "Solo" : esc(a.title ? "Défi " + a.title : "Classe") + " · " + esc(a.name)} · ${esc(a.code)}</b>
        ${a.updated ? `<p>${a.status === "closed" ? "Clôturée · " : ""}Progression ${a.done} / ${a.total} · ${a.score} pts<br>Dernière visite le ${date(a.updated)}</p>` : ""}
        <div class="actions compact">${b("loadGame:" + i, "Reprendre", "Play", "primary")}${b("savedCode:" + i, "Code de reprise", "LockKeyhole")}${b("forgetGame:" + i, "Oublier", "LogOut", "plain")}</div>
      </section>`,
          )
          .join("") ||
        (shared()
          ? "<p>Les accès ne seront pas mémorisés.</p>"
          : "<p>Aucune partie mémorisée.</p>")
      }
      <p>Les parties solo expirent après 30 jours sans sauvegarde. Une séance clôturée reste consultable 30 jours.</p>`,
    );
    dialog.querySelector("[name=secret]").value = secret;
  }
  function panel(key = getAuth()) {
    items = [key];
    show(
      "Ma partie",
      `<p>Votre progression est enregistrée sur le serveur. Conservez votre code pour jouer sur un autre appareil. Toute personne qui le possède peut reprendre votre partie.</p>
    ${key.temporary ? "<p class='gold'>Poste partagé. Notez votre code avant de quitter cet onglet.</p>" : ""}
    <div class="actions compact">${b("savedCode:0", "Afficher mon code", "LockKeyhole", "primary")}${b("rotatePlayer", "Renouveler", "RotateCcw")}${b("forgetGame:0", "Déconnecter ce poste", "LogOut")}</div>`,
    );
  }
  // Quitter la partie pour le catalogue. La progression est déjà sur le
  // serveur ; le joueur doit surtout savoir comment revenir, et, sur un poste
  // partagé où rien n'est mémorisé, noter son code avant de partir.
  function leave(key = getAuth()) {
    items = [key];
    const code = b("savedCode:0", "Afficher mon code", "LockKeyhole", key.temporary ? "primary" : "");
    const go = b("leaveNow", key.temporary ? "Quitter quand même" : "Quitter vers le catalogue", "LogOut", key.temporary ? "" : "primary");
    show(
      key.teacher ? "Quitter la séance" : "Quitter la partie",
      key.teacher
        ? `<p>La séance continue sans vous : les élèves peuvent toujours jouer. Pour retrouver le tableau de bord, rouvrez le jeu sur cet appareil${key.temporary ? "" : ", où la séance est mémorisée,"} ou utilisez le code confidentiel de séance.</p>
    ${key.temporary ? "<p class='gold'>Poste partagé. Notez le code confidentiel de séance avant de quitter : rien n’est mémorisé sur cet ordinateur.</p>" : ""}
    <div class="actions compact">${b("dismiss", "Rester")}${b("leaveNow", "Quitter vers le catalogue", "LogOut", "primary")}</div>`
        : `<p>Votre progression est enregistrée sur le serveur.</p>
    ${
      key.temporary
        ? "<p class='gold'>Poste partagé : cette partie n’est pas mémorisée sur cet ordinateur. Notez votre code personnel de reprise avant de quitter, sinon vous ne pourrez plus la reprendre une fois l’onglet fermé.</p>"
        : "<p>Pour la reprendre, rouvrez ${esc(title)} depuis le catalogue : elle est mémorisée sur cet appareil. Sur un autre appareil, il vous faudra votre code personnel de reprise.</p>"
    }
    <div class="actions compact">${b("dismiss", "Rester")}${key.temporary ? code + go : go + code}</div>`,
    );
  }
  function reveal(secret) {
    show(
      "Code personnel de reprise",
      `<p>Sur l’autre appareil, ouvrez ce jeu puis « Mes parties ». Gardez ce code confidentiel. Il sera masqué après une minute.</p>
    <div id="personal" class="access-box"><output>${esc(secret)}</output>
    <div class="actions compact">${b("copyPlayer", "Copier", "Copy")}${b("downloadPlayer", "Télécharger", "Download")}${b("qrPlayer", "QR code", "Eye")}</div></div>
    ${b("dismiss", "Masquer et fermer", "LockKeyhole")}`,
    );
    timer = setTimeout(() => {
      hide();
      dialog.close();
    }, 60000);
  }
  async function act(a, i) {
    if (a === "parties") return open();
    if (a === "playerAccess") return panel();
    if (a === "leave") return leave();
    if (a === "leaveNow") return location.assign("/");
    const key = items[i];
    if (a === "loadGame")
      return enter({ action: "state", code: key.code, token: key.token });
    if (a === "savedCode") {
      if (!getAuth()) await syncSaved(key);
      const { secret } = await call({
        action: "playerCode",
        code: key.code,
        token: key.token,
      });
      if (dialog.open && !document.hidden) reveal(secret);
      return;
    }
    if (a === "rotatePlayer")
      return confirmAction(
        "Renouveler mon code",
        "L’ancien code et les accès des autres appareils seront désactivés. Votre progression sera conservée.",
        "rotateNow",
      );
    if (a === "rotateNow") {
      const { secret } = await call({
        ...getAuth(),
        action: "renewPlayerCode",
      });
      if (dialog.open && !document.hidden) reveal(secret);
      return;
    }
    if (a === "forgetGame")
      return confirmAction(
        "Oublier cette partie sur cet appareil",
        "Conservez votre code personnel avant de continuer. Sans ce code ou un autre poste connecté, vous ne pourrez plus retrouver une partie solo.",
        "forgetNow:" + i,
      );
    if (a === "forgetNow") {
      try {
        await call({
          action: "logoutPlayer",
          code: key.code,
          token: key.token,
        });
      } catch (e) {
        if (!/expiré|introuvable/.test(e.message)) throw e;
      }
      library.remove(key);
      dialog.close();
      await home();
      toast("Accès retiré de cet appareil. La partie reste sur le serveur.");
      return;
    }
    const box = dialog.querySelector("#personal");
    const secret = box?.querySelector("output")?.textContent;
    if (!secret) return;
    if (a === "copyPlayer") {
      try {
        await navigator.clipboard.writeText(secret);
        box.querySelector('[data-act="copyPlayer"]').textContent = "Copié";
      } catch {
        getSelection().selectAllChildren(box.querySelector("output"));
        throw Error("Utilisez Ctrl+C ou ⌘C pour copier.");
      }
    }
    if (a === "downloadPlayer") {
      const link = document.createElement("a");
      link.href = URL.createObjectURL(
        new Blob(
          [
            location.origin +
              location.pathname +
              "\nMes parties · Code confidentiel\n" +
              secret +
              "\n",
          ],
          { type: "text/plain" },
        ),
      );
      link.download = "reprise-openyourmath.txt";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    }
    if (a === "qrPlayer" && !box.querySelector("canvas")) {
      const { default: qr } = await import("./qrcode.min.js");
      const canvas = document.createElement("canvas");
      await qr.toCanvas(
        canvas,
        location.origin + location.pathname + "#reprendre=" + secret,
        { width: 224 },
      );
      box.append(canvas);
    }
  }
  return { act, open, hide, reveal, panel };
}
