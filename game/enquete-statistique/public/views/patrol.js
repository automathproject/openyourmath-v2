import { movement, pad } from "./movement.js";
import { posts, byNumber, walk, approach, accessible, start, guide, itinerary } from "../game/patrol.js";
import { createSceneManager } from "../engine/scenes/manager.js";
import { screenButton } from "../components/immersive.js";

export function patrolView(data) {
  return `<section class="patrol" aria-label="Patrouille dans la base">
    <div class="field" tabindex="0" aria-label="Déplacement à la première personne">
      <div class="terrain">Chargement de la base…</div>
      <div class="objective"><strong></strong><em class="name"></em><span></span></div>
      <div class="reticle" aria-hidden="true"></div>
      ${screenButton()}
      ${pad}
      <button class="primary collect" hidden><kbd aria-hidden="true">E</kbd><span class="label"><span class="act"></span><span class="item"></span></span></button>
    </div>
    <div class="patrolBar"><span role="status"></span><button class="switchView small">Mode 2D</button></div>
    <small class="keys">ZQSD ou flèches pour marcher et tourner · Glisser pour regarder · E pour interagir</small>
    <div class="directions">${byNumber.map(({ id, name }) => `<button data-post="${id}" ${accessible(data, id) ? "" : "disabled"}>0${id} · ${name} ${data.cases[id - 1]?.result ? "✓" : accessible(data, id) ? "" : "· Fermé"}</button>`).join("")}</div>
  </section>`;
}
export function patrol() {
  let p = start(),
    target,
    flat = false;
  const scene = createSceneManager(() => true);
  let stop = () => {};
  function close() {
    scene.close();
    stop();
    stop = () => {};
  }
  function reset() {
    close();
    p = start();
    target = null;
    flat = false;
  }
  function mount(root, data, dialog) {
    const find = (s) => root.querySelector(s),
      field = find(".field"),
      host = find(".terrain"),
      action = find(".collect"),
      act = find(".collect .act"),
      item = find(".collect .item"),
      status = find("[role=status]"),
      toggle = find(".switchView"),
      heading = find(".objective strong"),
      name = find(".objective .name"),
      hint = find(".objective span");
    const controller = new AbortController();
    const on = (el, event, fn) =>
      el.addEventListener(event, fn, { signal: controller.signal });
    stop = () => controller.abort();
    const open = (post) => accessible(data, post.id);
    // L'objectif par défaut est le prochain dossier ; une fois les dossiers
    // rendus, c'est le P.C., où la colonelle fait passer les examens.
    const office = posts.find((s) => s.id === 0);
    const solved = (s) => !!s.id && !!data.cases[s.id - 1].result;
    const first =
      posts.find((s) => s.id && open(s) && !solved(s)) || office;
    if (!target || target === office || !open(target) || solved(target))
      target = first;
    // De retour du P.C., le joueur sort sur le perron, dos à la porte.
    if (!flat && approach(p, office).ready) {
      p.yaw = 0;
      p.pitch = 0;
    }
    let destination, prev = performance.now(), guided = null, near, revealed = false;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Garder toute la scène à l'écran dès que le joueur s'y engage, pour que
    // l'invite d'interaction ne tombe pas sous la ligne de flottaison.
    function reveal() {
      const { top, bottom } = field.getBoundingClientRect();
      if (top >= 0 && bottom <= innerHeight) return;
      field.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
    }
    const { clear, key: k } = movement(root, host, p, dialog, controller.signal, {
      enabled: () => !flat,
      interact: () => { if (!action.hidden) action.click(); },
      onTurn: () => { destination = null; },
      onPress: () => { if (!revealed) { revealed = true; reveal(); } },
    });
    const text = (node, value) => {
      if (node.textContent !== value) node.textContent = value;
    };
    // Le cap et la distance suivent les allées. Le trajet n'est recalculé
    // qu'après un pas d'un demi-mètre ou un changement d'objectif.
    let memo = null;
    function way(post) {
      if (
        !memo ||
        memo.post !== post ||
        Math.hypot(memo.x - p.x, memo.z - p.z) > 0.5
      )
        memo = { post, x: p.x, z: p.z, ...itinerary(p, post) };
      return { distance: memo.distance, bearing: approach(p, memo.path[0]).bearing };
    }
    function update() {
      near = flat ? guided : posts.find((s) => approach(p, s).ready);
      const focus =
        near && !data.cases[near.id - 1]?.result ? near : target || near;
      const allowed = near && open(near);
      action.hidden = !allowed;
      field.classList.toggle("ready", !!allowed);
      if (allowed) {
        // Le P.C. ouvre le bureau de la colonelle, les autres postes leur dossier.
        action.dataset.act = near.id ? "case:" + near.id : "place:0";
        // L'action et l'objet remis : une ligne au bureau, deux sur mobile.
        text(act, solved(near) ? "Relire" : near.action);
        text(item, near.item);
      } else delete action.dataset.act;
      text(
        status,
        allowed
          ? ""
          : near
            ? data.solo
              ? "Terminez le dossier précédent."
              : "Dossier fermé par l’enseignant."
            : flat
              ? "Choisissez un lieu à rejoindre."
              : destination
                ? "En route. Tournez ou reculez pour reprendre la main."
                : "Approchez-vous du détenteur du dossier.",
      );
      // Un badge numéroté suffit : l'enseigne du bâtiment et les boutons de
      // lieu portent déjà le nom du poste, et le bandeau ne doit pas la masquer.
      text(heading, focus ? "0" + focus.id : "PC");
      text(name, focus ? focus.name : "Poste de commandement");
      if (!focus) {
        text(hint, "En attente d’une mission");
        return;
      }
      const { distance, bearing } = way(focus);
      const direction =
        Math.abs(bearing) < 0.25 ? "↑" : bearing > 0 ? "→" : "←";
      text(
        hint,
        focus.goal +
          (flat || near === focus
            ? ""
            : "  " + direction + " " + Math.ceil(distance) + " m"),
      );
    }
    function tick() {
      const now = performance.now(),
        dt = (now - prev) / 1000;
      prev = now;
      if (dialog.open || document.hidden) {
        clear();
        return;
      }
      // Lire chaque touche une fois par image : un appui bref compte ainsi pour un pas.
      const [up, down, left, right, q, d] = ["up", "down", "left", "right", "q", "d"].map(k);
      const step = Math.min(dt, 0.08);
      p.yaw += (right - left) * step * 1.95;
      // Un bouton de lieu oriente le joueur en douceur puis le conduit au poste.
      // Tourner, reculer, faire un pas de côté ou glisser rend la marche libre ;
      // avancer garde le cap sur le poste.
      if (left || right || q || d || down) destination = null;
      if (destination) follow(dt);
      else walk(p, up - down, d - q, dt);
      update();
    }
    function follow(dt) {
      const status = destination(p, dt, still);
      if (status !== "walking") destination = null;
    }
    function show() {
      scene.close();
      clear();
      guided = null;
      root.classList.toggle("guided", flat);
      text(toggle, flat ? "Mode 3D" : "Mode 2D");
      if (flat) {
        host.replaceChildren();
        host.style.backgroundImage = "url(base.webp)";
      } else {
        host.style.backgroundImage = "";
        scene.open(
          host,
          async () => {
            const { mountBase } = await import("../game/scenes/base.js");
            return (el) =>
              mountBase(el, p, tick, () => (near && open(near) ? near.id : null));
          },
          () => {
            flat = true;
            show();
            text(status, "3D indisponible. Choisissez un lieu en 2D.");
          },
        );
      }
      update();
    }
    for (const button of root.querySelectorAll("[data-post]")) {
      on(button, "click", () => {
        target = posts.find((s) => s.id === Number(button.dataset.post));
        if (flat) {
          guided = target;
          host.style.backgroundImage =
            "url(" + (target.id ? "d" + target.id : "base") + ".webp)";
        } else {
          destination = guide(target);
          field.focus({ preventScroll: true });
          reveal();
        }
        update();
      });
    }
    on(toggle, "click", () => {
      flat = !flat;
      show();
    });
    if (!window.WebGL2RenderingContext) flat = true;
    show();
  }
  return { mount, close, reset, isFlat: () => flat };
}
