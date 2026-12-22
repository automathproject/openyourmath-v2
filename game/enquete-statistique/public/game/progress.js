// Les numéros et les clés locales historiques restent propres à l’enquête.
/** @type {import("../kit/engine/contracts.js").DescribeSteps} */
export function investigationSteps(view) {
  return [
    { id: 0, collect: true },
    ...view.route.map((id) => {
      const record = view.cases[id - 1];
      const open = view.open.includes(id);
      const complete = !!record?.result;
      return {
        id,
        complete,
        collect: open || complete,
        editable: open && !complete,
        fields:
          record?.sheet.groups.flatMap(
            (group) => group.fields ?? [group.key],
          ) ?? [],
      };
    }),
  ];
}
