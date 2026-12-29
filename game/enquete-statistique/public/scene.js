import { render3d } from "./kit/engine/rendering/renderer3d.js";
import { primitives } from "./kit/engine/graphics/primitives.js";
import { props } from "./game/objects/props.js";
import { surfaces } from "./game/objects/surfaces.js";
import { characters } from "./game/objects/characters.js";
import { covered, lighting, lighten } from "./game/scenes/environment.js";

/** @param {import("./kit/engine/contracts.js").Scene} definition */
export function mount(host, definition, view, sound, interactions) {
  const pose = {
    ...(view.camera ?? (view.portrait ? definition.portraitCamera : definition.camera)),
    covered,
  };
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
    const { paint } = surfaces(context.assets);
    // Primitives liées à un groupe : la scène, ou une pièce à fusionner à part.
    const within = (parent) => {
      const shapes = primitives({ ...context, scene: parent, material: (color) => paint(color, "grain") });
      return { ...shapes, ...props(shapes) };
    };
    const graphics = { ...within(context.scene), paint, within };
    const characterSet = characters(
      { ...graphics, assets: context.assets },
      view,
      context.reduce,
    );
    const { person, nod } = characterSet;
    gesture = characterSet.gesture;
    const shadows = lighting(graphics, context);
    definition.build(
      { ...graphics, person, assets: context.assets },
      view,
      sound,
    );
    shadows();
    lighten(context, 75);
    if (view.portrait) {
      host.addEventListener("nod", nod);
      return () => host.removeEventListener("nod", nod);
    }
  }
}
