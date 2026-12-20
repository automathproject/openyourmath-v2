// Un chargement tardif ne doit jamais remplacer une scène plus récente.
export function createSceneManager(isOpen) {
  let generation = 0;
  let release;
  function close() {
    generation++;
    const previous = release;
    release = undefined;
    previous?.();
    return !!previous;
  }
  async function open(host, load, fallback) {
    close();
    const id = generation;
    const active = () => generation === id && isOpen() && host.isConnected;
    try {
      const mount = await load();
      if (active()) release = mount(host);
    } catch (error) {
      if (active()) fallback(error);
    }
  }
  return { open, close };
}
