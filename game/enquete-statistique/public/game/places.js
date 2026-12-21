import { clues } from "../clues.js";

// Les dossiers se jouent dans la base, autour de leur détenteur (décision D20).
const inBase = (i) => () => import("./scenes/base.js").then(({ site }) => site(i));

// Les descriptions et le mode liste sont utilisables sans charger Three.js.
export const places = [
  {
    title: "Bureau de la colonelle",
    still: "base.webp",
    entries: clues[0],
    view({ me, cases }) {
      const result = cases.filter((c) => c?.result).at(-1)?.result;
      return {
        done: me.done,
        approved: result?.correct && !result.failed.length && result.bonus,
      };
    },
    sound: "office",
    load: () => import("./scenes/office.js"),
  },
  {
    title: "Cour de la base",
    still: "d1.webp",
    entries: clues[1],
    sound: "outside",
    load: inBase(1),
  },
  {
    title: "Stand de mesure",
    still: "d2.webp",
    entries: clues[2],
    view({ remaining }, { values, params }) {
      return { values, remaining, power: params.power[values.length] / 100 };
    },
    sound: "range",
    load: inBase(2),
  },
  {
    title: "Station radar",
    still: "d3.webp",
    entries: clues[3],
    sound: "outside",
    load: inBase(3),
  },
];

export async function loadPlace(place, view, sound, interactions) {
  if (!window.WebGL2RenderingContext) throw Error("WebGL 2 indisponible");
  const [{ mount }, definition] = await Promise.all([
    import("../scene.js"),
    place.load(),
  ]);
  return (host) => mount(host, definition, view, sound, interactions);
}
