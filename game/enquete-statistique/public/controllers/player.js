import { fr, readFields } from "../kit/forms.js";
import { csv } from "../views/export.js";
import * as audio from "../ambience.js";
const $ = (s) => document.querySelector(s);
export function playerController({
  state,
  setData,
  navigate,
  render,
  send,
  call,
  toast,
  copy,
  cache,
  draftKey,
  dialog,
  fillExam,
}) {
  function hydrate() {
    const { data, current } = state();
    const f = $('[data-form="verdict"]');
    if (!f) return;
    const retry = data.cases[current - 1].retry,
      draft = {
        ...retry?.numbers,
        ...cache().read(draftKey()),
        ...retry?.choices,
        ...Object.fromEntries(
          (retry?.conditions ?? []).map((k) => ["cond_" + k, "on"]),
        ),
      };
    for (const el of f.elements)
      if (el.type === "checkbox" && el.name.startsWith("cond_")) {
        if (retry) {
          el.checked = draft[el.name] === "on";
          el.disabled = true;
        } else if (draft[el.name] !== undefined) el.checked = draft[el.name] === "on";
      } else if (el.name) {
        if (draft[el.name] !== undefined)
          el.value =
            typeof draft[el.name] === "number"
              ? fr(draft[el.name], 10)
              : draft[el.name];
        if (el.tagName === "SELECT" && retry) el.disabled = true;
      }
  }

  async function action(a, i) {
    const { data, current, effects, auth } = state();
    if (a === "case") {
      if (effects) {
        await audio.unlock();
        audio.cue("ring");
      }
      if (!data.cases[i - 1])
        return toast(
          data.solo
            ? "Terminez le dossier précédent."
            : data.challenge
              ? "Ce dossier ne fait pas partie du défi, ou le départ n’est pas donné."
              : "L’enseignant doit ouvrir ce dossier.",
        );
      if (data.status === "live" && data.open.includes(i))
        setData(await call({ ...auth, action: "visit", i }));
      navigate("dossier", i);
      return;
    }
    if (a === "copy" || a === "csv") {
      const [, ...rows] = data.cases[current - 1].sheet.tables[i];
      if (a === "csv")
        return csv(rows, "dossier-" + current + "-tableau-" + (i + 1));
      return copy(
        rows
          .map((row) =>
            row
              .map((x) => ($("#comma")?.checked === false ? x : fr(x)))
              .join("\t"),
          )
          .join("\r\n"),
      );
    }
    if (a === "reveal") {
      if (
        !confirm(
          "La colonelle vous donne le nom du test. Votre verdict perdra " +
            data.rules.reveal +
            " points. Continuer ?",
        )
      )
        return;
      await send("reveal", { i: current });
      return;
    }
    if (a === "buy") {
      if (effects) await audio.unlock();
      const record = data.cases[current - 1];
      const n = record.values.length;
      const updated = await call({ ...auth, action: "buy", i: current, n });
      const draft = cache().read(draftKey()) ?? {};
      cache().save(
        draftKey(),
        Object.fromEntries(record.sheet.retained.map((k) => [k, draft[k]])),
      );
      setData(updated);
      render(false);
      if (effects) audio.cue("mark");
      toast(
        record.params.sizes.step +
          " mesures ajoutées. Le test porte désormais sur les " +
          updated.cases[current - 1].values.length +
          " mesures.",
      );
      return;
    }
  }
  async function form(a, v, f) {
    const { current, effects, auth } = state();
    if (a === "method") {
      await send("method", { i: current, method: v.method });
      const solved = state().data.cases[current - 1].method.solved;
      const panel = $(".work .panel:last-child");
      panel.scrollIntoView({ block: "start" });
      if (!solved) {
        const field = panel.querySelector("[name=method]");
        field.value = v.method;
        field.focus({ preventScroll: true });
        field.select();
      } else if (effects) audio.cue("stamp");
      return;
    }
    if (a === "exam") {
      const i = Number(f.dataset.case);
      if (v.choice === undefined) throw Error("Sélectionnez une réponse.");
      setData(
        await call({
          ...auth,
          action: "exam",
          i,
          id: f.dataset.id,
          choice: Number(v.choice),
        }),
      );
      render(false);
      if (dialog.open && f.isConnected) fillExam(i, true);
      return;
    }
    if (a === "verdict") {
      const answers = readFields(f);
      await send("verdict", { i: current, answers });
      const c = state().data.cases[current - 1];
      if (c.result && effects) {
        await audio.unlock();
        audio.cue("stamp");
      }
      if (c.result) cache().forget(draftKey());
      $(".work .panel:last-child").scrollIntoView({ block: "start" });
      toast(
        c.result ? "Verdict enregistré." : "Vérifiez les calculs indiqués.",
      );
    }
  }
  return { action, form, hydrate };
}
