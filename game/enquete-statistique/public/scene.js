import { render3d } from "./kit/engine/rendering/renderer3d.js";
import { primitives } from "./kit/engine/graphics/primitives.js";
import { props } from "./game/objects/props.js";
import { characters } from "./game/objects/characters.js";
import { lighting } from "./game/scenes/environment.js";

/** @param {import("./kit/engine/contracts.js").Scene} definition */
export function mount(host, definition, view, sound, interactions) {
  const pose = view.camera ?? (view.portrait ? definition.portraitCamera : definition.camera);
  // Lieu d'un dossier dans la base : le monde construit lui-même sa lumière.
  if (definition.world)
    return render3d(host, pose, (context) => definition.build(context, view, sound), interactions);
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
