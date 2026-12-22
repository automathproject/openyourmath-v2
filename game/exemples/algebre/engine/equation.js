import { activity, integer } from "../../../commun/engine/index.js";

export const equation = activity({
  id: "equation-01",
  generate: ({ a, b, c }) => ({ a, b, c }),
  visible: ({ a, b, c }) => ({ a, b, c }),
  fields: {
    x: { ...integer(), valid: (n) => Number.isSafeInteger(n) && n >= 0 },
  },
  layout: ({ a, b, c }) => ({
    instruction: `${a}x + ${b} = ${c}`,
    labels: { x: "Masse d’une boîte (kg)" },
    groups: [{ fields: ["x"] }],
  }),
  solve: ({ a, b, c }) => ({ numbers: { x: (c - b) / a }, choices: {} }),
  assess: () => ({}),
});

export function feedback({ a, b, c }, x) {
  const left = a * x + b;
  if (left !== c)
    return {
      tilt: Math.sign(left - c),
      message: `Avec ${x} kg par boîte, le plateau gauche est trop ${left < c ? "léger" : "lourd"}. Retire ${b} kg des deux côtés pour trouver la masse des ${a} boîtes.`,
    };
  return {
    tilt: 0,
    message: `On retire ${b} kg de chaque côté. Les ${a} boîtes pèsent ensemble ${c - b} kg, soit ${x} kg chacune. Vérification : ${a} × ${x} + ${b} = ${c}.`,
  };
}
