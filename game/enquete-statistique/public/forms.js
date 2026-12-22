export const esc = (v) =>
  String(v ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export const fr = (x, n = 4) =>
  typeof x === "number"
    ? x.toLocaleString("fr-FR", {
        maximumFractionDigits: n,
        useGrouping: false,
      })
    : String(x);
export const val = (x) =>
  x > 0 && x < 0.0001 ? x.toExponential(3).replace(".", ",") : fr(x);

// Une même fiche pour la prévisualisation, l'élève et les corrections.
export function fieldsMarkup({ groups, labels, types, options }) {
  return groups
    .map(({ title, fields, key, prompt, captions = {} }) => {
      const heading = title ? "<h3>" + esc(title) + "</h3>" : "";
      if (fields) {
        const inputs = fields
          .map(
            (k) =>
              "<label>" +
              esc(captions[k] ?? labels[k]) +
              '<input required name="' +
              esc(k) +
              '" placeholder="' +
              (types[k] === "probability" ? "Entre 0 et 1" : "Votre valeur") +
              '" inputmode="' +
              (types[k] === "integer" ? "numeric" : "decimal") +
              '" autocomplete="off"></label>',
          )
          .join("");
        return (
          heading +
          '<div class="fields' +
          (fields.length === 2 ? " two" : "") +
          '">' +
          inputs +
          "</div>"
        );
      }
      const items = Object.entries(options[key])
        .map(
          ([value, text]) =>
            '<option value="' + esc(value) + '">' + esc(text) + "</option>",
        )
        .join("");
      return (
        heading +
        "<label>" +
        esc(prompt ?? labels[key]) +
        '<select required name="' +
        esc(key) +
        '"><option value="">Choisir…</option>' +
        items +
        "</select></label>"
      );
    })
    .join("");
}

export function readFields(form) {
  const values = {};
  for (const el of form.elements) {
    if (!el.name) continue;
    if (el.type === "checkbox") {
      if (el.name.startsWith("cond_")) {
        values.conditions ??= [];
        if (el.checked) values.conditions.push(el.name.slice(5));
      }
      continue;
    }
    const value =
      el.tagName === "SELECT"
        ? el.value
        : Number(el.value.trim().replace(",", "."));
    if (
      !el.value.trim() ||
      (typeof value === "number" && !Number.isFinite(value))
    ) {
      el.focus();
      throw Error("Saisissez un nombre valide.");
    }
    values[el.name] = value;
  }
  return values;
}

// Question subsidiaire de la fiche : une case par condition proposée.
// Repliée au pied de la fiche, elle s’ouvre par-dessus sans l’allonger.
export function conditionsMarkup(sheet, points) {
  const list = sheet.conditions?.options;
  if (!list) return "";
  return (
    '<details class="conditions"><summary>Question subsidiaire · +' +
    esc(points) +
    ' pts</summary><div class="conditions-box"><p>Quelles conditions votre test suppose-t-il ? Cochez toutes celles qui s’appliquent. Points si la sélection est exacte, sans pénalité sinon.</p>' +
    Object.entries(list)
      .map(
        ([k, text]) =>
          '<label class="check"><input type="checkbox" name="cond_' +
          esc(k) +
          '">' +
          esc(text) +
          "</label>",
      )
      .join("") +
    "</div></details>"
  );
}

export function tablesMarkup(tables = [], buttons = () => "") {
  return tables
    .map(
      ([name, headers, ...rows], j) =>
        // Une longue liste de valeurs (N°, valeur) se range en colonnes sur
        // l’écran d’analyse, pour tenir sans défilement (décision D18).
        '<div class="tablebox' +
        (headers.length === 2 && rows.length > 10 ? " long" : "") +
        '"><h3>' +
        esc(name) +
        '</h3><div class="scroll"><table><thead><tr>' +
        headers.map((x) => "<th>" + esc(x) + "</th>").join("") +
        "</tr></thead><tbody>" +
        rows
          .map(
            (row) =>
              "<tr>" +
              row.map((x) => "<td>" + esc(fr(x)) + "</td>").join("") +
              "</tr>",
          )
          .join("") +
        "</tbody></table></div>" +
        buttons(j) +
        "</div>",
    )
    .join("");
}
