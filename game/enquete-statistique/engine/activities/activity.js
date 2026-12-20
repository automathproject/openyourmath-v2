// Définition privée. Seule la fiche produite par describe est publique.
// Les critères restent indépendants des points et du nombre de tentatives.
/**
 * @template T
 * @param {T & {id:string, generate:(params:any)=>object, [key:string]:any}} spec
 * @returns {T & import("./contracts.js").Activity & {choices:Record<string,string[]>}}
 */
export function activity(spec) {
  const { fields, options = {}, solve, layout, assess } = spec;
  const choices = Object.fromEntries(
    Object.entries(options).map(([key, list]) => [key, Object.keys(list)]),
  );
  function describe(data, observation) {
    const visible = spec.visible(data, observation);
    const params = spec.publicParams?.(data) ?? {};
    const sheet = layout({ ...visible, params });
    sheet.types = Object.fromEntries(
      Object.entries(fields).map(([key, value]) => [key, value.kind]),
    );
    sheet.options = options;
    return { ...visible, params, sheet };
  }
  function evaluate(data, observation, input) {
    const solution = solve(data, observation);
    /** @type {Record<string,number>} */
    const numbers = {};
    /** @type {Record<string,string>} */
    const selected = {};
    const failed = [];
    for (const [key, expected] of Object.entries(solution.numbers)) {
      const value = input?.[key];
      if (!fields[key].valid(value))
        throw Error("Valeur numérique incorrecte.");
      numbers[key] = value;
      if (!fields[key].correct(expected, value)) failed.push(key);
    }
    for (const key of Object.keys(solution.choices)) {
      const value = input?.[key];
      if (!choices[key].includes(value))
        throw Error("Complétez tous les choix de la fiche.");
      selected[key] = value;
    }
    return {
      numbers,
      choices: selected,
      failed,
      criteria: assess(selected, solution),
    };
  }
  return { ...spec, choices, describe, evaluate };
}
