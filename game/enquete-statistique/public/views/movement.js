export const pad = `<div class="pad">${[
        ["left", "↶", "Tourner à gauche"],
        ["up", "↑", "Avancer"],
        ["right", "↷", "Tourner à droite"],
        ["q", "←", "Pas à gauche"],
        ["down", "↓", "Reculer"],
        ["d", "→", "Pas à droite"],
      ]
        .map(
          ([key, label, name]) =>
            `<button data-key="${key}" aria-label="${name}">${label}</button>`,
        )
        .join("")}</div>`;

// Commandes communes à la cour et aux lieux d’enquête.
export function movement(root, host, p, dialog, signal, {
  enabled = () => true, interact, onStop = () => {}, onTurn = () => {}, onPress = () => {}
}) {
  // Une touche relâchée avant la prochaine image compte pour une image :
  // un appui bref fait un petit pas au lieu de rester sans effet.
  const held = new Set(), unseen = new Set(), pending = new Set();
  let drag, moved = false;
  const on = (el, event, fn) => el.addEventListener(event, fn, {signal});
  function press(key) {
    pending.delete(key);
    if (!held.has(key)) unseen.add(key);
    held.add(key);
    onPress();
  }
  function clear() {
    held.clear();
    unseen.clear();
    pending.clear();
    drag = null;
    onTurn();
  }
  on(window, "blur", clear);
  on(document, "visibilitychange", clear);
  host.addEventListener("click", e => {
    if (moved && e.detail && e.target.tagName === "CANVAS") e.stopPropagation();
  }, {capture:true, signal});
    const keys = {
      z: "up",
      w: "up",
      s: "down",
      a: "q",
      q: "q",
      d: "d",
      arrowup: "up",
      arrowdown: "down",
      arrowleft: "left",
      arrowright: "right",
    };
    on(window, "keydown", (e) => {
      if (
        dialog.open ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.target.matches("input,textarea,select,[contenteditable]") || !enabled()
      )
        return;
      const key = e.key.toLowerCase();
      if (key === "e" && !e.repeat) return interact();
      if (enabled() && keys[key]) {
        e.preventDefault();
        press(keys[key]);
      }
    });
    function release(key) {
      if (!held.has(key)) return;
      if (unseen.has(key)) return pending.add(key);
      held.delete(key);
      if (key === "up") onStop();
    }
    function seen(key) {
      if (!unseen.delete(key) || !pending.has(key)) return;
      // Relâcher après l'image en cours, qui lit la touche plusieurs fois.
      queueMicrotask(() => {
        if (!pending.delete(key)) return;
        held.delete(key);
        if (key === "up") onStop();
      });
    }
    on(window, "keyup", (e) => release(keys[e.key.toLowerCase()]));
    for (const button of root.querySelectorAll("[data-key]")) {
      on(button, "pointerdown", (e) => {
        button.setPointerCapture(e.pointerId);
        press(button.dataset.key);
      });
      for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
        on(button, event, () => release(button.dataset.key));
    }
    on(host, "pointerdown", (e) => {
      if (!enabled() || e.target.closest("button")) return;
      moved = false;
      e.target.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
    });
    on(host, "pointermove", (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      if (!moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 4) return;
      moved = true;
      onTurn();
      p.yaw += (e.clientX - drag.x) * 0.006;
      p.pitch = Math.max(
        -0.65,
        Math.min(0.65, p.pitch - (e.clientY - drag.y) * 0.005),
      );
      drag.x = e.clientX;
      drag.y = e.clientY;
    });
    on(host, "lostpointercapture", () => (drag = null));

  return {
    clear,
    key(name) {
      seen(name);
      return Number(held.has(name));
    },
  };
}
