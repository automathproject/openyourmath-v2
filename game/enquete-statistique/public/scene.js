import { render3d } from "./engine/rendering/renderer3d.js";
import { primitives } from "./engine/graphics/primitives.js";
import { props } from "./game/objects/props.js";
import { characters } from "./game/objects/characters.js";
import { lighting } from "./game/scenes/environment.js";

/** @param {import("./engine/contracts.js").Scene} definition */
export function mount(host, definition, view, sound, interactions) {
  const pose = view.camera ?? (view.portrait ? definition.portraitCamera : definition.camera);
  // Un clic sur la colonelle lui fait tendre le dossier, en plus de l'inspection habituelle.
  let gesture = () => {};
  const picking = interactions && {
    ...interactions,
    inspect(id) {
      gesture(id);
      return interactions.inspect(id);
    },
  };
  return render3d(host, pose, build, picking);

  function build(context) {
    if (view.move) context.clock.push(view.move);
    const shapes = primitives(context);
    const graphics = { ...shapes, ...props(shapes) };
    const characterSet = characters(
      { ...graphics, assets: context.assets },
      view,
      context.reduce,
    );
    const { person, nod } = characterSet;
    gesture = characterSet.gesture;
    lighting(graphics, definition.daylight);
    definition.build(
      { ...graphics, person, assets: context.assets },
      view,
      sound,
    );
    if (view.portrait) {
      host.addEventListener("nod", nod);
      return () => host.removeEventListener("nod", nod);
    }
  }
}
