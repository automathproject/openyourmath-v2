import icons from "../icons.js";
export const b = (act, label, icon = "", cls = "", attrs = "") =>
  `<button type="button" class="${cls}" data-act="${act}" ${attrs}>${icons[icon] || ""}${label}</button>`;
export const submit = (label, icon = "Check") =>
  `<button class="primary" type="submit">${icons[icon]}${label}</button>`;
