import { b } from "./controls.js";
export function modal(dialog, { beforeShow, onClose }) {
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) {
      const rect = dialog.getBoundingClientRect();
      if (
        e.clientX < rect.left ||
        e.clientX > rect.right ||
        e.clientY < rect.top ||
        e.clientY > rect.bottom
      )
        dialog.close();
    }
  });
  dialog.addEventListener("close", () => {
    // Un événement de fermeture peut arriver après une réouverture immédiate.
    if (!dialog.open) onClose();
  });
  return function show(heading, html, wide = false) {
    beforeShow();
    dialog.className = wide ? "wide" : "";
    dialog.innerHTML = `<div class="row heading"><h2 id="modal-title">${heading}</h2>${b("dismiss", "", "X", "plain", 'aria-label="Fermer"')}</div>${html}<p class="error" role="alert"></p>`;
    if (!dialog.open) dialog.showModal();
    else dialog.querySelector("button")?.focus({ preventScroll: true });
    dialog.scrollTop = 0;
  };
}
