import { ids } from "../story.js";
import { val } from "../kit/forms.js";
import { threshold, choice, label } from "./format.js";

import { sessionRows, exportSession } from "../kit/platform/export.js";
export { csv } from "../kit/platform/export.js";
export function exportAll(data) {
  const columns = [["Dossiers traités", (p) => p.done]];
  if (data.examTotal)
    columns.push(
      ["QCM traités", (p) => p.examDone],
      ["Points QCM", (p) => p.examPoints],
    );
  const rows = sessionRows(data, columns);
  rows.push(
    [],
    [
      "Nom",
      "Dossier",
      "Graine",
      "Seuil",
      "Mesures",
      "Points",
      "Réponses",
      "Correction",
      "Détail des points",
      ...(data.examTotal ? ["Méthode validée", "Essais de méthode"] : []),
    ],
  );
  for (const p of data.players)
    for (const i of ids) {
      const c = p.cases[i - 1],
        r = c.result;
      const describe = (r) =>
        r
          ? Object.entries({ ...r.numbers, ...r.choices })
              .map(
                ([k, v]) =>
                  label(c, k) +
                  " = " +
                  (typeof v === "number" ? val(v) : choice(c, k, v)),
              )
              .join(" | ")
          : "";
      rows.push([
        p.name,
        i,
        c.seed,
        threshold(c),
        c.values?.length || "",
        r?.delta ?? "",
        describe(r),
        describe(c.answer) +
          (c.answer.truth != null
            ? " | Moyenne réelle = " + c.answer.truth
            : ""),
        r ? JSON.stringify(r.breakdown) : "",
        ...(data.examTotal
          ? [
              c.method?.revealed ? "Révélée" : c.method?.solved ? "Oui" : "Non",
              c.method?.attempts ?? 0,
            ]
          : []),
      ]);
    }
  if (data.examTotal) {
    rows.push(
      [],
      [
        "Nom",
        "Dossier",
        "QCM",
        "Question",
        "Réponse de l’élève",
        "Réponse attendue",
        "Points QCM",
      ],
    );
    for (const p of data.players)
      for (const i of ids)
        for (const item of p.cases[i - 1].exam.history)
          rows.push([
            p.name,
            i,
            item.id,
            item.question,
            item.selected,
            item.correct,
            item.delta,
          ]);
  }
  exportSession(data, rows);
}
