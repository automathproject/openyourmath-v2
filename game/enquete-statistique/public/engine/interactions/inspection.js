// Les deux rendus ne manipulent que des identifiants et des libellés.
export function inspection(entries, book, onInspect, onMiss) {
  const seen = new Set(book.ids());
  function describe(id) {
    return (seen.has(id) ? "✓ " : "") + entries[id].name;
  }
  function inspect(id) {
    if (!Object.hasOwn(entries, id)) return onMiss();
    const fresh = book.discover(id);
    seen.add(id);
    onInspect(id, entries[id], {
      fresh,
      complete: book.ids().length === book.total,
    });
  }
  return { describe, inspect };
}
