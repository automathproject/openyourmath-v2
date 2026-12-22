// Un carnet par joueur et par lieu. Les identifiants survivent aux changements
// de décor et les entrées supprimées du jeu disparaissent à la lecture.
export function notebook(key, entries, { read, save }) {
  const ids = () =>
    (read(key) || []).filter((id) => Object.hasOwn(entries, id));
  const total = Object.keys(entries).length;
  function discover(id) {
    const found = ids();
    if (!Object.hasOwn(entries, id) || found.includes(id)) return false;
    save(key, [...found, id]);
    return true;
  }
  return { ids, discover, total, progress: () => ids().length + "/" + total };
}
