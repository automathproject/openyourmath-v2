import { render2d } from "../kit/engine/rendering/renderer2d.js";
import { places, loadPlace } from "../game/places.js";
import { notebook } from "../kit/components/notebook.js";
import { inspection } from "../kit/engine/interactions/inspection.js";
import { createSceneManager } from "../kit/engine/scenes/manager.js";
import { hintFor, clueText, holders } from "../clues.js";
import * as audio from "../ambience.js";
import icons from "../kit/icons.js";
import { b } from "../kit/components/controls.js";
import { dialogue } from "../kit/components/dialogues.js";
import { esc } from "../kit/forms.js";
import { screenButton } from "../kit/components/immersive.js";
import { hold, cover } from "./transition.js";

// Le décor est le lieu principal de l’enquête. Il s’affiche dans la page du
// dossier (lieu du dossier et bureau de la colonelle) et dans la base (bureau),
// sans fenêtre séparée. Il survit aux rendus de la page tant que le lieu et le
// mode ne changent pas. Les relevés détenus par un témoin ou un objet
// s’ajoutent aux documents du dossier ; les pistes restent facultatives.
export function exploration({ root, show, getData, token, read, save, refresh, briefcase }) {
  const scenes = createSceneManager(() => true);
  const chosen = new Map();
  let flat = !window.WebGL2RenderingContext,
    hubPlace = "patrol",
    stage = null,
    kept = null,
    // Panneau latéral ouvert (carnet ou porte-documents, décision D19), et
    // relevé tout juste remis.
    panel = null,
    pulse = false;
  const prompt =
    "Interrogez les personnages et examinez les objets en cliquant dessus.";
  const bookFor = (p) =>
    notebook(token() + ".clues." + p, places[p].entries, {
      read,
      save: (key, ids) => save(key, ids, p),
    });
  const placeOf = (owner) => chosen.get(owner) ?? owner;
  const record = (p) => (p ? getData().cases[p - 1] : null);
  const viewOf = (p) => places[p].view?.(getData(), record(p)) ?? {};
  // La clé change avec le lieu, le mode ou ce que le décor montre (mesures
  // achetées, verdicts rendus) : le décor est alors remonté.
  function keyOf(owner) {
    const p = placeOf(owner);
    let hash = 0;
    for (const ch of JSON.stringify(viewOf(p)))
      hash = (hash * 31 + ch.charCodeAt(0)) | 0;
    return [owner, p, flat ? "2d" : "3d", (hash >>> 0).toString(36)].join(":");
  }

  // Relevés ouverts : un ensemble d’index de tableaux de la fiche, par dossier.
  const docsKey = (i) => "enquete.v1.docs." + token() + "." + i;
  function openedTables(i) {
    try {
      return JSON.parse(sessionStorage.getItem(docsKey(i)) || "[]");
    } catch {
      return [];
    }
  }
  function openTables(i, tables) {
    const found = openedTables(i);
    const fresh = tables.filter((j) => !found.includes(j));
    if (fresh.length)
      sessionStorage.setItem(docsKey(i), JSON.stringify([...found, ...fresh]));
    return fresh.length > 0;
  }
  function documents(i) {
    const data = getData(),
      c = data.cases[i - 1],
      all = c.sheet.tables.map((_, j) => j);
    if (c.result || data.status === "closed") return all;
    return all.filter((j) => openedTables(i).includes(j));
  }
  function showAll(i) {
    openTables(
      i,
      getData().cases[i - 1].sheet.tables.map((_, j) => j),
    );
  }

  // Un seul bouton de son : ambiance, voix et effets (ui.js).
  const audioButton = () =>
    b(
      "audio",
      '<span class="label">' + (audio.enabled() ? "Couper le son" : "Activer le son") + "</span>",
      audio.enabled() ? "Volume2" : "VolumeX",
      "small sound",
      'aria-pressed="' + audio.enabled() + '"',
    );
  function line(p, id) {
    const clue = places[p].entries[id];
    const r = record(p);
    return dialogue(
      clue,
      clueText(clue, r),
      clue.topic && r ? hintFor(clue, r) : "",
    );
  }
  // Pastilles « nouveau » : indices et relevés déjà vus dans le carnet ou le
  // porte-documents, gardés pour l’onglet du navigateur.
  // Clés rangées avec le cache du joueur : effacées avec lui en quittant.
  const seenKey = (kind, n) => "enquete.v1." + token() + ".seen." + kind + "." + n;
  function seen(kind, n) {
    try {
      return JSON.parse(sessionStorage.getItem(seenKey(kind, n)) || "[]");
    } catch {
      return [];
    }
  }
  function see(kind, n, ids) {
    const old = seen(kind, n);
    if (ids.every((id) => old.includes(id))) return;
    sessionStorage.setItem(seenKey(kind, n), JSON.stringify([...new Set([...old, ...ids])]));
  }
  // Un carnet par dossier : son lieu puis le bureau de la colonelle. Dans la
  // base, le bureau puis les lieux des dossiers où un indice a été relevé.
  // Les clés enregistrées restent celles de chaque lieu.
  const notePlaces = (owner) =>
    owner
      ? [owner, 0]
      : [0, 1, 2, 3].filter((p) => p === 0 || bookFor(p).ids().length);
  const unseenNotes = (owner) =>
    notePlaces(owner).reduce(
      (n, p) => n + bookFor(p).ids().filter((id) => !seen("clues", p).includes(id)).length,
      0,
    );
  const unseenDocs = (owner) =>
    owner && !getData().cases[owner - 1]?.result
      ? documents(owner).filter((j) => !seen("docs", owner).includes(j)).length
      : 0;
  function notesView(owner) {
    const places_ = notePlaces(owner);
    const html = places_
      .map((p) => {
        const book = bookFor(p),
          old = seen("clues", p),
          ids = book.ids().slice().reverse();
        return (
          '<section class="notes-place" data-place="' + p + '"><h3>' + esc(places[p].title) +
          ' <small>' + book.progress() + "</small></h3>" +
          (ids.length
            ? ids
                .map((id) => {
                  const fresh = !old.includes(id);
                  return '<div class="entry' + (fresh ? " new" : "") + '">' +
                    (fresh ? '<span class="new-tag">Nouveau</span>' : "") + line(p, id) + "</div>";
                })
                .join("")
            : '<p class="empty">Aucun indice pour le moment. Interrogez les témoins et examinez les objets.</p>') +
          "</section>"
        );
      })
      .join("");
    for (const p of places_) see("clues", p, bookFor(p).ids());
    return html;
  }
  function docsView(owner) {
    if (owner) {
      const shown = documents(owner);
      see("docs", owner, shown);
      return briefcase(owner, shown);
    }
    const data = getData();
    const html = [1, 2, 3]
      .filter((i) => data.cases[i - 1] && documents(i).length)
      .map((i) => briefcase(i, documents(i), true))
      .join("");
    return html || '<p class="empty">Aucun relevé pour le moment. Les témoins et les objets des dossiers vous les remettront.</p>';
  }
  // Barre d’outils de l’enquête (décision D19) : la même sur la patrouille, le
  // terrain et la fiche. En plein écran, une copie apparaît dans la scène.
  function toolButtons(owner, extra = "") {
    const tool = (kind, act, label, icon, key) =>
      `<button type="button" class="small tool" data-tool="${kind}" data-owner="${owner}" data-act="${act}:${owner}" aria-expanded="false" aria-controls="side-panel" aria-keyshortcuts="${key}" title="${label} (${key})">${icons[icon]}<span class="label">${label}</span><kbd>${key}</kbd><b class="badge" hidden></b></button>`;
    return (
      '<div class="game-tools actions compact' + extra + '" role="toolbar" aria-label="Outils de l’enquête">' +
      tool("notes", "notes", "Carnet", "BookOpen", "C") +
      tool("docs", "briefcase", "Porte-documents", "Briefcase", "P") +
      "</div>"
    );
  }
  function tools() {
    for (const button of root.querySelectorAll("[data-tool]")) {
      const kind = button.dataset.tool,
        owner = Number(button.dataset.owner);
      const on = panel?.kind === kind && panel.owner === owner;
      button.setAttribute("aria-expanded", String(on));
      button.classList.toggle("on", on);
      const n = kind === "notes" ? unseenNotes(owner) : unseenDocs(owner);
      const badge = button.querySelector(".badge");
      badge.hidden = !n;
      badge.textContent = n ? String(n) : "";
      button.title = button.title.replace(/ · \d+ nouveaux?$/, "") + (n ? " · " + n + (n > 1 ? " nouveaux" : " nouveau") : "");
      if (kind === "docs" && pulse) {
        button.classList.remove("pulse");
        void button.offsetWidth;
        button.classList.add("pulse");
      }
    }
    pulse = false;
  }
  // Panneau latéral : à gauche de la zone de jeu, il laisse voir la fiche ou
  // le décor. Il se ferme en changeant d’écran, avec Fermer ou avec Échap.
  let panelHtml = "";
  function panels() {
    const el = root.querySelector(".side-panel");
    if (panel && (!el || Number(el.dataset.owner) !== panel.owner)) panel = null;
    if (el) {
      el.hidden = !panel;
      if (panel) {
        const html =
          '<header><div><div class="kicker">' + (panel.owner ? "Dossier 0" + panel.owner : "Base 07") +
          '</div><h2 tabindex="-1">' + (panel.kind === "notes" ? "Carnet d’enquête" : "Porte-documents") + "</h2></div>" +
          b("closePanel", "Fermer", "X", "small", 'title="Fermer (Échap)"') +
          '</header><div class="panel-body">' +
          (panel.kind === "notes" ? notesView(panel.owner) : docsView(panel.owner)) +
          "</div>";
        // Ne remplacer le contenu que s’il change, pour garder le défilement.
        if (html !== panelHtml || !el.firstChild) el.innerHTML = panelHtml = html;
      } else panelHtml = "";
    }
    tools();
  }
  function toggle(kind, owner, force) {
    const open = force ?? !(panel?.kind === kind && panel.owner === owner);
    const before = panel;
    panel = open ? { kind, owner } : null;
    panels();
    if (panel) root.querySelector(".side-panel h2")?.focus({ preventScroll: true });
    else if (before)
      [...root.querySelectorAll('[data-tool="' + before.kind + '"]')]
        .find((el) => el.offsetParent)
        ?.focus({ preventScroll: true });
  }

  // Onglets du lieu dans un dossier : son décor et le bureau de la colonelle.
  // Dans la base, le bureau est un bâtiment de la cour, le P.C., où l'on entre
  // à pied : on en ressort par « Retour à la cour ». Avant le départ d'une
  // séance, sans patrouille, un bouton y mène directement.
  function tabs(owner) {
    if (!owner)
      return (
        '<div class="actions compact places" aria-label="Lieux">' +
        (hubPlace === "office"
          ? b("patrol", "Retour à la cour", "Crosshair", "small")
          : b("place:0", places[0].title, "House", "small")) +
        "</div>"
      );
    const tab = (act, label, icon, on) =>
      b(act, '<span class="label">' + esc(label) + "</span>", icon, "small" + (on ? " on" : ""), 'aria-pressed="' + on + '" title="' + esc(label) + '"');
    const current = placeOf(owner);
    return (
      '<div class="actions compact places" aria-label="Lieux">' +
      tab("place:" + owner, places[owner].title, "Eye", current === owner) +
      tab("place:0", places[0].title, "House", current === 0) +
      "</div>"
    );
  }
  // Le décor est l’écran de jeu : lieux en haut à gauche, plein écran, 2D/3D
  // et son en haut à droite, bandeau de dialogue et accès à la base en bas.
  // Le carnet, le porte-documents et la fiche sont dans la barre de l’écran ;
  // en plein écran, une copie apparaît dans la scène. Sur un écran étroit, le
  // bandeau et les outils repassent sous le décor (game.css).
  function stageView(owner) {
    const p = placeOf(owner);
    const mode = flat
      ? b("world:" + p, "3D", "Eye", "small", 'aria-label="Explorer en 3D" title="Explorer en 3D"')
      : b("flat:" + p, "2D", "ListChecks", "small", 'aria-label="Explorer en 2D" title="Explorer en 2D"');
    return `<section class="stage" data-stage="${keyOf(owner)}" aria-label="${esc(places[p].title)}">
    <div class="scene">
    <div class="vista" style="--still:url(${places[p].still})"><span>Chargement du décor…</span></div>
    ${tabs(owner)}
    <div class="hud">${toolButtons(owner, " only-immersive")}${screenButton()}</div>
    <div class="scene-foot">
    <div class="discovery" role="status"><div class="kicker"><span class="status">Recherche d’indices · ${esc(places[p].title)}</span> · <span data-count="${p}">${bookFor(p).progress()}</span></div><div class="witness">${prompt}</div><button type="button" class="hush" data-act="hush" aria-label="Fermer la réplique" title="Fermer (Échap)" hidden>${icons.X}</button></div>
    ${owner ? `<div class="foot-actions">${b("hub", "Base", "House", "small")}${b("verdict:" + owner, "Fiche de verdict", "Gavel", "small only-immersive")}</div>` : ""}
    </div>
    <div class="hud-tools"><span class="mode">${mode}</span><span class="audio">${audioButton()}</span></div>
    </div>
  </section>`;
  }
  function hubView(waiting, patrolHtml) {
    return hubPlace === "office" ? stageView(0) : waiting ? tabs(0) : patrolHtml;
  }

  // Avant le rendu : garder le décor actif pour le replacer s’il n’a pas changé.
  function keep(main) {
    kept = stage && main.contains(stage.element) ? stage : null;
  }
  // Après le rendu : replacer le décor gardé ou monter le nouveau.
  function mount(main) {
    const section = main.querySelector(".stage");
    if (!section) return close();
    const owner = Number(section.dataset.stage.split(":")[0]);
    if (kept && kept.key === section.dataset.stage && kept.ready) {
      section.replaceWith(kept.element);
      // Les onglets suivent l’état courant (par exemple après un verdict).
      stage = kept;
      kept = null;
      return;
    }
    kept = null;
    open(section, owner);
  }
  // Échap ferme d’abord le panneau latéral, puis la réplique affichée, avant
  // de quitter le plein écran (immersive.js écoute ensuite).
  document.addEventListener(
    "keydown",
    (e) => {
      if (e.key !== "Escape" || document.querySelector("dialog[open]")) return;
      if (panel) {
        toggle(panel.kind, panel.owner, false);
        e.stopImmediatePropagation();
      } else if (stage?.talking?.()) {
        stage.hush();
        e.stopImmediatePropagation();
      }
    },
    { capture: true },
  );
  // Le son n'est pas coupé en quittant le décor : ui.js règle l'ambiance du
  // lieu suivant. Seule la voix du témoin s'interrompt.
  function close() {
    kept = null;
    stage = null;
    if (scenes.close()) audio.speak();
  }
  // Garde l'image du décor affiché pour le fondu vers l'écran suivant. from :
  // lieu quitté, pour le glissement de caméra au retour dans la base (0 si
  // c'était le bureau).
  function depart(from = null) {
    hold(root.querySelector(".stage .vista"), from);
  }
  // Remplace le décor courant (changement de lieu ou de mode) sans rendre la page.
  function replace(owner) {
    const section = root.querySelector(".stage");
    if (!section) return;
    depart();
    const fresh = document.createElement("div");
    fresh.innerHTML = stageView(owner);
    const next = fresh.firstElementChild;
    section.replaceWith(next);
    open(next, owner);
    tools();
  }
  function open(section, owner) {
    const p = placeOf(owner);
    const $ = (s) => section.querySelector(s);
    const host = $(".vista");
    // L'image de la scène quittée s'efface sur ce décor (transition.js).
    cover(host, flat);
    const band = $(".discovery"),
      status = $(".discovery .kicker .status"),
      message = $(".witness"),
      closer = $(".hush");
    const idle = "Recherche d’indices · " + places[p].title;
    // Bandeau de dialogue : ouvert sur une réplique ou une découverte, replié
    // sur la consigne sinon.
    function talk(on) {
      band.classList.toggle("talking", on);
      closer.hidden = !on;
    }
    const current = {
      key: section.dataset.stage,
      element: section,
      ready: false,
      sound: places[p].sound,
      talking: () => band.classList.contains("talking"),
      hush() {
        talk(false);
        status.textContent = idle;
        message.textContent = flat
          ? "Choisissez une personne à interroger ou un objet à examiner."
          : prompt;
        audio.speak();
      },
    };
    stage = current;
    const book = bookFor(p);
    const { describe, inspect } = inspection(
      places[p].entries,
      book,
      (id, clue, { fresh, complete }) => {
        if (fresh) {
          for (const count of root.querySelectorAll('[data-count="' + p + '"]'))
            count.textContent = book.progress();
          audio.cue("mark");
          // Carnet ouvert : il s’enrichit ; sinon sa pastille compte la nouveauté.
          panels();
        }
        status.textContent = !fresh
          ? "Déjà dans le carnet"
          : complete
            ? "Dernier indice · Lieu exploré"
            : "Indice ajouté au carnet";
        message.innerHTML = line(p, id);
        talk(true);
        const held = owner && p === owner ? holders[p][id] : null;
        if (held) {
          const added = openTables(owner, held.tables);
          message.insertAdjacentHTML(
            "beforeend",
            `<p class="handover">${icons.Briefcase}<span>${esc(held.label)} · ${added ? "rangé dans le porte-documents" : "déjà dans le porte-documents"}</span>${b("showDocs", "Consulter · P", "", "small")}</p>`,
          );
          if (added) {
            pulse = true;
            refresh();
          }
        }
        audio.speak(clue.person ? p + "/" + id : null, places[p].sound);
      },
      () => {
        talk(false);
        status.textContent = "Rien à signaler ici";
        message.textContent = prompt;
        audio.speak();
      },
    );
    function showFlat(fallback = false) {
      render2d(
        host,
        places[p].entries,
        { describe, inspect },
        (clue) => icons[clue.person ? "UserRound" : "Eye"],
      );
      current.ready = true;
      talk(false);
      message.textContent =
        (fallback ? "3D indisponible. " : "") +
        "Choisissez une personne à interroger ou un objet à examiner.";
      if (fallback) $(".mode").innerHTML = "";
    }
    if (flat) {
      scenes.close();
      return showFlat();
    }
    const view = viewOf(p);
    scenes.open(
      host,
      async () => {
        const mountScene = await loadPlace(places[p], view, audio.cue, {
          describe,
          inspect,
        });
        return (el) => {
          current.ready = true;
          return mountScene(el);
        };
      },
      () => showFlat(true),
    );
  }

  // Actions du décor. Retourne true si l’action a été traitée.
  function act(a, i, owner) {
    if (a === "notes") return toggle("notes", i), true;
    if (a === "briefcase") return toggle("docs", i), true;
    if (a === "showDocs") return toggle("docs", owner, true), true;
    if (a === "closePanel") return panel && toggle(panel.kind, panel.owner, false), true;
    if (a === "hush") return stage?.hush?.(), true;
    if (a === "place" || a === "world" || a === "flat") {
      if (a !== "place") flat = a === "flat";
      if (owner === 0 && i === 0 && hubPlace !== "office") {
        hubPlace = "office";
        refresh();
        return true;
      }
      chosen.set(owner, i);
      replace(owner);
      return true;
    }
    if (a === "patrol") {
      depart(0);
      hubPlace = "patrol";
      refresh();
      return true;
    }
    // « Tout ouvrir sans explorer » : dans la fiche, les relevés s’ajoutent à
    // la colonne du porte-documents ; en plein écran et après le verdict, ils
    // s’ouvrent dans le panneau.
    if (a === "docs" || a === "caseAll") {
      showAll(i);
      if (a === "caseAll" || document.body.classList.contains("immersive") || getData().cases[i - 1]?.result)
        panel = { kind: "docs", owner: i };
      refresh();
      if (!panel) root.querySelector("#documents")?.scrollIntoView({ block: "start" });
      return true;
    }
    return false;
  }
  // Fiche affichée : les relevés de la colonne de gauche sont vus.
  function seeDocs(i) {
    if (i) see("docs", i, documents(i));
    tools();
  }
  function reset() {
    panel = null;
    chosen.clear();
    hubPlace = "patrol";
    close();
  }
  return {
    stageView,
    hubView,
    documents,
    toolButtons,
    panels,
    seeDocs,
    depart,
    leaving: (owner) => depart(placeOf(owner) === owner ? owner : 0),
    panelOpen: () => panel,
    keep,
    mount,
    close,
    act,
    reset,
    audioButton,
    sound: () => stage?.sound,
  };
}
