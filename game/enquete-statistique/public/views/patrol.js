import { movement, pad } from "./movement.js";
import { posts, byNumber, walk, approach, accessible, start, guide, itinerary, height } from "../game/patrol.js";
import { shot, walkFov } from "../game/layout.js";
import { hold, origin, cover, glide } from "./transition.js";
import { createSceneManager } from "../kit/engine/scenes/manager.js";
import { screenButton } from "../kit/components/immersive.js";
import icons from "../kit/icons.js";

// La patrouille est l'écran de jeu : objectif en haut à gauche, menu des
// lieux, son, 2D/3D et plein écran en haut à droite, état et invite
// d'interaction en bas. sound est le bouton de son commun (ui.js).
export function patrolView(data, sound = "") {
  return `<section class="patrol" aria-label="Patrouille dans la base">
    <div class="field" tabindex="0" aria-label="Déplacement à la première personne">
      <div class="terrain">Chargement de la base…</div>
      <div class="objective"><strong></strong><em class="name"></em><span></span></div>
      <div class="reticle" aria-hidden="true"></div>
      <div class="hud">
        <details class="places-menu"><summary>${icons.Crosshair}<span>Lieux</span></summary>
          <div class="directions" role="group" aria-label="Lieux de la base">${byNumber.map(({ id, name }) => `<button data-post="${id}" ${accessible(data, id) ? "" : "disabled"}><b>0${id}</b><span>${name}</span><em>${data.cases[id - 1]?.result ? "✓" : accessible(data, id) ? "" : "Fermé"}</em></button>`).join("")}</div>
        </details>
        <span class="audio">${sound}</span>
        <button type="button" class="switchView small" aria-label="Explorer en 2D" title="Explorer en 2D">2D</button>
        ${screenButton()}
      </div>
      ${pad}
      <p class="status" role="status"></p>
      <small class="keys">ZQSD ou flèches pour marcher et tourner · Glisser pour regarder · E pour interagir</small>
      <button class="primary collect" hidden><kbd aria-hidden="true">E</kbd><span class="label"><span class="act"></span><span class="item"></span></span></button>
    </div>
  </section>`;
}
export function patrol() {
  let p = start(),
    target,
    flat = false;
  const scene = createSceneManager(() => true);
  let stop = () => {},
    depart = async () => {};
  function close() {
    scene.close();
    stop();
    stop = () => {};
    depart = async () => {};
    p.shot = null;
  }
  // Plan des yeux du joueur, regard porté à la même distance que celui d'un
  // cadrage, pour que le glissement de l'un à l'autre reste régulier.
  function eyes(like) {
    const reach = Math.hypot(...like.lookAt.map((v, i) => v - like.position[i]));
    const position = [p.x, height(p), p.z];
    const dir = [Math.sin(p.yaw), Math.tan(p.pitch), -Math.cos(p.yaw)];
    const n = Math.hypot(...dir);
    return { position, lookAt: position.map((v, i) => v + (dir[i] * reach) / n), hfov: walkFov };
  }
  // Entrer dans un lieu (numéro du poste, 0 pour le P.C.) : la caméra glisse
  // des yeux du joueur au cadrage du lieu, ou s'avance vers la porte du P.C.
  // L'image finale est gardée pour le fondu vers l'écran du lieu.
  const leave = (id) => depart(id);
  // L'entrée n'a pas eu lieu (dossier fermé) : rendre la main au joueur.
  function settle() {
    p.shot = null;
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
      status = find(".status"),
      toggle = find(".switchView"),
      menu = find(".places-menu"),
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
      enabled: () => !flat && !p.shot,
      interact: () => { if (!action.hidden) action.click(); },
      onTurn: () => { destination = null; },
      onPress: () => {
        // L'aide clavier s'efface après les premiers pas.
        field.classList.add("moved");
        if (!revealed) { revealed = true; reveal(); }
      },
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
      // Pendant un glissement de caméra, ni invite ni message.
      action.hidden = !allowed || !!p.shot;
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
        allowed || p.shot
          ? ""
          : near
            ? data.solo
              ? "Terminez le dossier précédent."
              : data.challenge
                ? "Dossier absent du défi, ou départ pas encore donné."
                : "Dossier fermé par l’enseignant."
            : flat
              ? "Choisissez un lieu à rejoindre."
              : destination
                ? "En route. Tournez ou reculez pour reprendre la main."
                : "",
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
      if (dialog.open || document.hidden || p.shot) {
        clear();
        if (p.shot) update();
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
      text(toggle, flat ? "3D" : "2D");
      toggle.setAttribute("aria-label", flat ? "Explorer en 3D" : "Explorer en 2D");
      toggle.title = toggle.getAttribute("aria-label");
      // En 2D, choisir un lieu est l'interaction principale : la liste reste ouverte.
      menu.open = flat;
      // Retour d'un lieu : l'image du lieu quitté s'efface sur la base, et la
      // caméra glisse de son cadrage aux yeux du joueur.
      const back = origin();
      cover(host, flat);
      if (flat) {
        host.replaceChildren();
        host.style.backgroundImage = "url(base.webp)";
      } else {
        host.style.backgroundImage = "";
        if (back && !still) {
          const from = shot(back);
          p.shot = from;
          (function wait() {
            if (!host.isConnected || !p.shot) return;
            if (!host.dataset.triangles) return requestAnimationFrame(wait);
            glide(from, eyes(from), 900, (pose) => {
              if (p.shot) p.shot = pose;
            }).then(() => {
              p.shot = null;
              update();
            });
          })();
        }
        scene.open(
          host,
          async () => {
            const { mountBase } = await import("../game/scenes/base.js");
            return (el) =>
              mountBase(el, p, tick, () => (near && open(near) ? near.id : null), {
                sergeant: first.id || 1,
              });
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
          menu.open = false;
          field.focus({ preventScroll: true });
          reveal();
        }
        update();
      });
    }
    // Le menu des lieux se referme d'un geste dans la scène ou avec Échap.
    on(host, "pointerdown", () => {
      if (!flat) menu.open = false;
    });
    on(menu, "keydown", (e) => {
      if (e.key !== "Escape" || !menu.open || flat) return;
      menu.open = false;
      menu.querySelector("summary").focus();
      e.stopPropagation();
    });
    on(toggle, "click", () => {
      flat = !flat;
      show();
    });
    depart = async (id) => {
      if (flat || !host.capture) return;
      const post = posts.find((s) => s.id === id);
      if (post && !still && Math.hypot(p.x - post.x, p.z - post.z) < 14) {
        destination = null;
        clear();
        const to = id
          ? shot(id)
          : { position: [0, height(post), post.z - 0.4], lookAt: [0, height(post), post.z + 3], hfov: walkFov };
        p.shot = eyes(to);
        await glide(p.shot, to, id ? 1100 : 600, (pose) => (p.shot = pose));
      }
      hold(host);
    };
    if (!window.WebGL2RenderingContext) flat = true;
    show();
  }
  return { mount, close, reset, leave, settle, isFlat: () => flat };
}
