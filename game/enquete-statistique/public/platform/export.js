import { fr } from "../forms.js";
import { date, status, fmtTime } from "../views/format.js";
export function csv(rows, name) {
  const quote = (x) => {
    let s = fr(x, 10);
    if (typeof x === "string" && /^\s*[=+@-]/.test(s)) s = "'" + s;
    return '"' + s.replaceAll('"', '""') + '"';
  };
  const url = URL.createObjectURL(
    new Blob(
      ["\ufeff" + rows.map((row) => row.map(quote).join(";")).join("\r\n")],
      { type: "text/csv;charset=utf-8" },
    ),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function sessionRows(data, columns = []) {
  const graded = data.board.some((p) => p.grade !== undefined);
  const timed = data.timing !== "none";
  return [
    ["Séance", data.code, status(data)],
    [
      "Rang",
      "Nom",
      ...(graded ? ["Grade"] : []),
      "Points",
      "Erreurs",
      ...(timed ? ["Durée"] : []),
      ...columns.map(([label]) => label),
    ],
    ...data.board.map((p, i) => [
      i + 1,
      p.name,
      ...(graded ? [p.grade] : []),
      p.score,
      p.errors,
      ...(timed ? [fmtTime(p.time)] : []),
      ...columns.map(([, value]) => value(p)),
    ]),
  ];
}
export function exportSession(data, rows) {
  rows.push(
    [],
    ["Date", "Élève", "Intervention", "Avant", "Après", "Justification"],
  );
  for (const e of data.log)
    rows.push([date(e.at), e.name, e.what, e.before, e.after, e.note]);
  csv(rows, "seance-" + data.code);
}
