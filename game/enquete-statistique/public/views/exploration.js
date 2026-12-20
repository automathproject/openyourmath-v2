import { render2d } from "../engine/rendering/renderer2d.js";
import { places, loadPlace } from "../game/places.js";
import { notebook } from "../components/notebook.js";
import { inspection } from "../engine/interactions/inspection.js";
import { hintFor, clueText } from "../clues.js";
import * as audio from "../ambience.js";
import icons from "../icons.js";
import { b } from "../components/controls.js";
import { dialogue } from "../components/dialogues.js";

export function exploration({
  root,
  dialog,
  scenes,
  show,
  getData,
  token,
  read,
  save,
}) {
  const $ = (selector) => dialog.querySelector(selector);
  const bookFor = (i) =>
    notebook(token() + ".clues." + i, places[i].entries, {
      read,
      save: (key, ids) => save(key, ids, i),
    });
  const notebookButton = (i) =>
    b(
      "notes:" + i,
      'Carnet <span data-count="' +
        i +
        '">' +
        bookFor(i).progress() +
        "</span>",
      "BookOpen",
      "small",
    );
  const visitView = (i) =>
    b("world:" + i, "Explorer en 3D", "Eye", "small") + notebookButton(i);
  function line(i, id) {
    const clue = places[i].entries[id];
    const record = getData().cases[i - 1];
    return dialogue(
      clue,
      clueText(clue, record),
      clue.topic && record ? hintFor(clue, record) : "",
    );
  }
  function notes(i) {
    const ids = bookFor(i).ids();
    show(
      "Carnet · " + places[i].title,
      '<div class="kicker">Indices relevés · ' +
        bookFor(i).progress() +
        "</div>" +
        (ids.length
          ? ids
              .map((id) => '<div class="entry">' + line(i, id) + "</div>")
              .join("")
          : "<p>Aucun indice pour le moment. Explorez les lieux pour interroger les témoins et examiner les objets.</p>") +
        '<div class="actions compact">' +
        b("world:" + i, "Explorer en 3D", "Eye", "primary") +
        b("flat:" + i, "Explorer en 2D", "ListChecks") +
        b("dismiss", "Retour", "FolderOpen") +
        "</div>",
      true,
    );
  }
  const audioButton = () =>
    b(
      "audio",
      audio.enabled() ? "Couper le son" : "Activer le son",
      audio.enabled() ? "Volume2" : "VolumeX",
      "small",
    );
  async function world(i, flat = false) {
    const data = getData();
    const c = i ? data.cases[i - 1] : null;
    const prompt =
      "Interrogez les personnages et examinez les objets en cliquant dessus.";
    show(
      places[i].title,
      `<div class="vista" style="--still:url(${places[i].still})"><span>Chargement du décor…</span></div>
    <div class="discovery" role="status"><div class="kicker">Recherche d’indices</div><div class="witness">${prompt}</div></div>
    <div class="actions compact">${notebookButton(i)}<span id="mode">${b("flat:" + i, "Explorer en 2D", "ListChecks")}</span><span id="audio">${audioButton()}</span>${b("dismiss", "Retour", "FolderOpen", "primary")}</div>`,
      true,
    );
    dialog.classList.add("theater");
    dialog.dataset.ambience = places[i].sound;
    const host = $(".vista");
    const book = bookFor(i);
    const status = $(".discovery .kicker");
    const message = $(".witness");
    const { describe, inspect } = inspection(
      places[i].entries,
      book,
      (id, clue, { fresh, complete }) => {
        if (fresh) {
          for (const count of root.querySelectorAll('[data-count="' + i + '"]'))
            count.textContent = book.progress();
          audio.cue("mark");
        }
        status.textContent = !fresh
          ? "Déjà dans le carnet"
          : complete
            ? "Dernier indice · Lieu exploré"
            : "Indice ajouté au carnet";
        message.innerHTML = line(i, id);
        audio.speak(
          clue.person ? clueText(clue, getData().cases[i - 1]) : null,
        );
      },
      () => {
        status.textContent = "Rien à signaler ici";
        message.textContent = prompt;
        audio.speak();
      },
    );
    function showFlat(fallback = false) {
      render2d(
        host,
        places[i].entries,
        { describe, inspect },
        (clue) => icons[clue.person ? "UserRound" : "Eye"],
      );
      $(".witness").textContent =
        (fallback ? "3D indisponible. " : "") +
        "Choisissez une personne à interroger ou un objet à examiner.";
      $("#mode").innerHTML = fallback
        ? ""
        : b("world:" + i, "Explorer en 3D", "Eye");
    }
    if (flat) return showFlat();
    const view = places[i].view?.(data, c) ?? {};
    await scenes.open(
      host,
      () => loadPlace(places[i], view, audio.cue, { describe, inspect }),
      () => showFlat(true),
    );
  }
  return { visitView, notes, world, audioButton };
}
