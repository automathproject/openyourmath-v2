// Définition privée. Seule la fiche produite par describe est publique.
// Les critères restent indépendants des points et du nombre de tentatives.
/**
 * @template T
 * @param {T & {id:string, generate:(params:any)=>object, [key:string]:any}} spec
 * @returns {T & import("./contracts.js").Activity & {choices:Record<string,string[]>}}
 */
export function activity(spec) {
  const { fields, options = {}, layout, assess, conditions } = spec;
  // Question subsidiaire facultative : les conditions du test. Les
  // propositions sont publiques, les bonnes réponses restent dans la solution.
  const solve = (data, observation) => ({
    ...spec.solve(data, observation),
    ...(conditions && { conditions: conditions.correct }),
  });
  function pickConditions(raw = []) {
    const keys = Object.keys(conditions.options);
    if (!Array.isArray(raw) || !raw.every((k) => keys.includes(k)))
      throw Error("Condition inconnue.");
    const picked = keys.filter((k) => raw.includes(k));
    const exact =
      picked.length === conditions.correct.length &&
      conditions.correct.every((k) => picked.includes(k));
    return { picked, exact };
  }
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
    if (conditions) sheet.conditions = { options: conditions.options };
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
    // Laissée vide, la question subsidiaire n’est pas comptée.
    const answered = conditions && pickConditions(input?.conditions);
    const picked = answered?.picked.length ? answered : null;
    return {
      numbers,
      choices: selected,
      failed,
      ...(picked && { conditions: picked.picked }),
      criteria: {
        ...assess(selected, solution),
        ...(picked && { conditions: picked.exact }),
      },
    };
  }
  return { ...spec, solve, choices, describe, evaluate };
}
