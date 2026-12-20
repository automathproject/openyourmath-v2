import { esc } from "../forms.js";

export function dialogue({ name, person, topic }, text, hint) {
  return (
    '<b class="gold">' +
    esc(name) +
    "</b> · " +
    (person ? "« " + esc(text) + " »" : esc(text)) +
    (hint
      ? '<details class="lead"><summary>Piste · ' +
        esc(topic) +
        "</summary><p>" +
        esc(hint) +
        "</p></details>"
      : "")
  );
}
