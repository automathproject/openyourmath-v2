// Les boutons natifs gèrent le clic, le toucher, Entrée et Espace.
export function render2d(
  host,
  entries,
  { describe, inspect },
  iconFor = (_entry) => "",
) {
  host.classList.add("flat");
  host.replaceChildren();
  for (const [id, entry] of Object.entries(entries)) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.innerHTML = iconFor(entry) + "<span></span>";
    const label = btn.querySelector("span");
    label.textContent = describe(id);
    btn.onclick = () => {
      inspect(id);
      label.textContent = describe(id);
    };
    host.append(btn);
  }
  host.querySelector("button")?.focus({ preventScroll: true });
}
