import icons from "../icons.js";

// Mode immersif : la scène (patrouille ou décor du dossier) occupe l’écran.
// Sur ordinateur, c’est la page entière qui passe en plein écran, et non le
// décor : les rendus de la page déplacent le décor, ce qui ferait sortir du
// plein écran. La classe posée sur <body> survit à ces rendus, et les fenêtres
// (carnet, confirmations) comme les messages restent au-dessus de la scène.
export function immersive() {
  const body = document.body;
  const active = () => body.classList.contains("immersive");
  function sync() {
    const on = active();
    for (const button of document.querySelectorAll('[data-act="immersive"]')) {
      const label = on ? "Quitter le plein écran" : "Plein écran";
      button.setAttribute("aria-pressed", String(on));
      button.setAttribute("aria-label", label);
      button.title = label + (on ? " (Échap)" : "");
    }
  }
  function enter() {
    body.classList.add("immersive");
    sync();
    if (document.fullscreenEnabled && !document.fullscreenElement)
      document.documentElement
        .requestFullscreen({ navigationUI: "hide" })
        .catch(() => {});
  }
  function exit() {
    body.classList.remove("immersive");
    sync();
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }
  // Échap ou la touche du navigateur quittent le plein écran : quitter aussi la scène.
  document.addEventListener("fullscreenchange", () => {
    if (!document.fullscreenElement && active()) exit();
  });
  // Sans plein écran (refusé ou indisponible), Échap quitte le mode immersif
  // si aucune fenêtre ni le panneau latéral n’est ouvert.
  document.addEventListener("keydown", (e) => {
    if (
      e.key === "Escape" &&
      active() &&
      !document.fullscreenElement &&
      !document.querySelector("dialog[open], .side-panel:not([hidden])")
    )
      exit();
  });
  return {
    active,
    enter,
    exit,
    sync,
    toggle: () => (active() ? exit() : enter()),
  };
}

export const screenButton = () =>
  `<button type="button" class="screen" data-act="immersive" aria-pressed="false" aria-label="Plein écran" title="Plein écran">${icons.Maximize}${icons.Minimize}</button>`;
