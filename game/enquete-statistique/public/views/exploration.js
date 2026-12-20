import { render2d } from "../engine/rendering/renderer2d.js";
import { places, loadPlace } from "../game/places.js";
import { notebook } from "../components/notebook.js";
import { inspection } from "../engine/interactions/inspection.js";
import { createSceneManager } from "../engine/scenes/manager.js";
import { hintFor, clueText, holders } from "../clues.js";
import * as audio from "../ambience.js";
import icons from "../icons.js";
import { b } from "../components/controls.js";
import { dialogue } from "../components/dialogues.js";
import { esc } from "../forms.js";
import { screenButton } from "../components/immersive.js";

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
    // Dossier dont le porte-documents est ouvert, et relevé tout juste remis.
    caseOwner = null,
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

  const notebookButton = (p) =>
    b(
      "notes:" + p,
      'Carnet <span data-count="' + p + '">' + bookFor(p).progress() + "</span>",
      "BookOpen",
      "small",
    );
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
  function notes(p) {
    const ids = bookFor(p).ids();
    show(
      "Carnet · " + places[p].title,
      '<div class="kicker">Indices relevés · ' +
        bookFor(p).progress() +
        "</div>" +
        (ids.length
          ? ids
              .map((id) => '<div class="entry">' + line(p, id) + "</div>")
              .join("")
          : "<p>Aucun indice pour le moment. Explorez les lieux pour interroger les témoins et examiner les objets.</p>") +
        '<div class="actions compact">' +
        b("dismiss", "Retour au décor", "Eye", "primary") +
        "</div>",
      true,
    );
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
  // Le décor est l’écran de jeu : lieux en haut à gauche, porte-documents et
  // plein écran en haut à droite, outils (carnet, 2D/3D, son) dessous, bandeau
  // de dialogue et accès à la base et à la fiche de verdict en bas. Sur un
  // écran étroit, le bandeau et les outils repassent sous le décor (game.css).
  function stageView(owner) {
    const p = placeOf(owner);
    const holder = owner ? holders[owner] : {};
    const mode = flat
      ? b("world:" + p, "3D", "Eye", "small", 'aria-label="Explorer en 3D" title="Explorer en 3D"')
      : b("flat:" + p, "2D", "ListChecks", "small", 'aria-label="Explorer en 2D" title="Explorer en 2D"');
    return `<section class="stage" data-stage="${keyOf(owner)}" aria-label="${esc(places[p].title)}">
    <div class="scene">
    <div class="vista" style="--still:url(${places[p].still})"><span>Chargement du décor…</span></div>
    ${tabs(owner)}
    <div class="hud">${owner ? `<button type="button" class="case-button" data-act="briefcase:${owner}" aria-expanded="false">${icons.Briefcase}<span>Porte-documents</span><b data-docs></b></button>` : ""}${screenButton()}</div>
    ${owner ? '<aside class="briefcase" aria-label="Porte-documents" hidden></aside>' : ""}
    <div class="scene-foot">
    <div class="discovery" role="status"><div class="kicker">Recherche d’indices · ${esc(places[p].title)}</div><div class="witness">${prompt}</div><button type="button" class="hush" data-act="hush" aria-label="Fermer la réplique" title="Fermer (Échap)" hidden>${icons.X}</button></div>
    ${owner ? `<div class="foot-actions">${b("hub", "Base", "House", "small")}${b("verdict:" + owner, "Fiche de verdict", "Gavel", "small")}</div>` : ""}
    </div>
    <div class="hud-tools">${notebookButton(p)}<span class="mode">${mode}</span><span class="audio">${audioButton()}</span></div>
    </div>
    ${owner && Object.keys(holder).length ? `<div class="actions compact stage-actions">${b("docs:" + owner, "Tous les documents", "FolderOpen", "small")}</div>` : ""}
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
      return fill();
    }
    kept = null;
    open(section, owner);
  }
  // Porte-documents : compteur, état du bouton et feuilles, à jour après
  // chaque rendu de la page (relevé remis, mesures achetées, verdict).
  let papers = "";
  function fill() {
    const section = stage?.element;
    const panel = section?.querySelector(".briefcase");
    if (!panel) return;
    const owner = Number(section.dataset.stage.split(":")[0]);
    const button = section.querySelector(".case-button");
    const shown = documents(owner);
    button.querySelector("[data-docs]").textContent =
      shown.length + "/" + getData().cases[owner - 1].sheet.tables.length;
    const on = caseOwner === owner;
    button.setAttribute("aria-expanded", String(on));
    button.classList.toggle("on", on);
    if (pulse) {
      pulse = false;
      button.classList.remove("pulse");
      void button.offsetWidth;
      button.classList.add("pulse");
    }
    panel.hidden = !on;
    if (!on) return;
    // Ne remplacer les feuilles que si elles changent, pour garder le défilement.
    const html =
      '<header><div><div class="kicker">Dossier 0' + owner + "</div><h2 tabindex=\"-1\">Porte-documents</h2></div>" +
      b("briefcase:" + owner, "Fermer", "X", "small") +
      "</header>" +
      briefcase(owner, shown);
    if (html !== papers || !panel.firstChild) panel.innerHTML = papers = html;
  }
  // Échap ferme d’abord la réplique affichée, puis le porte-documents, avant
  // de quitter le plein écran (immersive.js écoute ensuite).
  document.addEventListener(
    "keydown",
    (e) => {
      if (e.key !== "Escape" || document.querySelector("dialog[open]")) return;
      if (caseOwner === null && stage?.talking?.()) {
        stage.hush();
        e.stopImmediatePropagation();
      }
    },
    { capture: true },
  );
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || caseOwner === null || document.querySelector("dialog[open]")) return;
    caseOwner = null;
    fill();
  });
  // Le son n'est pas coupé en quittant le décor : ui.js règle l'ambiance du
  // lieu suivant. Seule la voix du témoin s'interrompt.
  function close() {
    kept = null;
    stage = null;
    if (scenes.close()) audio.speak();
  }
  // Remplace le décor courant (changement de lieu ou de mode) sans rendre la page.
  function replace(owner) {
    const section = root.querySelector(".stage");
    if (!section) return;
    const fresh = document.createElement("div");
    fresh.innerHTML = stageView(owner);
    const next = fresh.firstElementChild;
    section.replaceWith(next);
    open(next, owner);
  }
  function open(section, owner) {
    const p = placeOf(owner);
    const $ = (s) => section.querySelector(s);
    const host = $(".vista"),
      band = $(".discovery"),
      status = $(".discovery .kicker"),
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
    if (caseOwner !== owner) caseOwner = null;
    papers = "";
    fill();
    const book = bookFor(p);
    const { describe, inspect } = inspection(
      places[p].entries,
      book,
      (id, clue, { fresh, complete }) => {
        if (fresh) {
          for (const count of root.querySelectorAll('[data-count="' + p + '"]'))
            count.textContent = book.progress();
          audio.cue("mark");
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
            `<p class="handover">${icons.Briefcase}<span>${esc(held.label)} · ${added ? "rangé dans le porte-documents" : "déjà dans le porte-documents"}</span>${b("showDocs", "Consulter", "", "small")}</p>`,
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
    if (a === "notes") return notes(i), true;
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
      hubPlace = "patrol";
      refresh();
      return true;
    }
    if (a === "docs") {
      showAll(i);
      // En plein écran, et après le verdict (le rapport occupe l’onglet
      // Analyse), les documents s’ouvrent dans le porte-documents.
      if (document.body.classList.contains("immersive") || getData().cases[i - 1]?.result)
        caseOwner = i;
      refresh();
      if (caseOwner !== i)
        root.querySelector("#documents")?.scrollIntoView({ block: "start" });
      return true;
    }
    if (a === "showDocs" || a === "briefcase") {
      const target = a === "briefcase" ? i : owner;
      caseOwner = a === "briefcase" && caseOwner === target ? null : target;
      fill();
      if (caseOwner !== null)
        stage?.element.querySelector(".briefcase h2")?.focus?.();
      return true;
    }
    if (a === "caseAll") {
      showAll(i);
      caseOwner = i;
      refresh();
      return true;
    }
    return false;
  }
  function reset() {
    caseOwner = null;
    chosen.clear();
    hubPlace = "patrol";
    close();
  }
  return {
    stageView,
    hubView,
    documents,
    keep,
    mount,
    close,
    act,
    reset,
    audioButton,
    sound: () => stage?.sound,
  };
}
