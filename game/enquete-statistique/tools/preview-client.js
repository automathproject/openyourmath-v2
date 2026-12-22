import * as hints from "../public/hints.js";
import refs from "../exercices/references.json" with { type: "json" };
import batch from "../engine/activities/batch.js";
import losses from "../engine/activities/losses.js";
import radar from "../engine/activities/radar.js";
import {
  fieldsMarkup,
  tablesMarkup,
  readFields,
  esc,
  val,
} from "../../commun/public/forms.js";

const select = document.querySelector("#example");
const output = document.querySelector("output");
const form = document.querySelector("form");
const examples = [];
for (const activity of [losses, batch, radar]) {
  const ref = refs[activity.id];
  for (const seed of ref.seeds) {
    for (const n of ref.sizes ?? [undefined]) {
      select.add(
        new Option(
          [ref.uuid, seed, n && n + " mesures"].filter(Boolean).join(" · "),
        ),
      );
      examples.push({ activity, seed, alpha: ref.alpha, n });
    }
  }
}

function show() {
  const { activity, seed, alpha, n } = examples[select.selectedIndex];
  const data = activity.generate({ seed, alpha });
  const record = activity.describe(data, n);
  const { sheet } = record;
  const sol = activity.solve(data, n);
  document.querySelector("section").innerHTML =
    "<p>" +
    esc(sheet.context) +
    "</p><p>" +
    esc(sheet.instruction) +
    esc(sheet.precision) +
    "</p>" +
    tablesMarkup(sheet.tables);
  document.querySelector("#hints").innerHTML = Object.values(
    hints[activity.id] ?? {},
  )
    .map(
      (hint) =>
        "<li>" +
        esc(typeof hint === "function" ? hint(record) : hint) +
        "</li>",
    )
    .join("");
  document.querySelector("#inputs").innerHTML = fieldsMarkup(sheet);
  for (const panel of document.querySelectorAll("details")) panel.open = false;
  document.querySelector("#solution").innerHTML =
    "<p>" +
    esc(activity.method?.name) +
    "</p>" +
    Object.entries({ ...sol.numbers, ...sol.choices })
      .map(
        ([k, v]) =>
          "<p>" +
          esc(sheet.labels[k]) +
          " · " +
          esc(sheet.options[k]?.[v] ?? val(v)) +
          "</p>",
      )
      .join("");
  output.textContent = "";
  form.onsubmit = (event) => {
    event.preventDefault();
    try {
      const { failed, choices } = activity.evaluate(data, n, readFields(form));
      const errors = [
        ...failed,
        ...Object.keys(choices).filter((k) => choices[k] !== sol.choices[k]),
      ];
      output.textContent = errors.length
        ? "À revoir · " + errors.map((k) => sheet.labels[k]).join(", ")
        : "Toutes les réponses sont justes.";
    } catch (error) {
      output.textContent = error.message;
    }
  };
}
select.onchange = show;
show();
