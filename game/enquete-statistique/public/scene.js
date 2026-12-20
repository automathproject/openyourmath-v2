import { render3d } from "./engine/rendering/renderer3d.js";
import { primitives } from "./engine/graphics/primitives.js";
import { props } from "./game/objects/props.js";
import { characters } from "./game/objects/characters.js";
import { lighting } from "./game/scenes/environment.js";

/** @param {import("./engine/contracts.js").Scene} definition */
export function mount(host, definition, view, sound, interactions) {
  const pose = view.portrait ? definition.portraitCamera : definition.camera;
  return render3d(host, pose, build, interactions);

  function build(context) {
    const shapes = primitives(context);
    const graphics = { ...shapes, ...props(shapes) };
    const { person, nod } = characters(graphics, view, context.reduce);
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
