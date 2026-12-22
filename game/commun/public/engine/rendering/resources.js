// Durée de vie limitée au montage d’une scène, y compris si sa construction échoue.
export function resources() {
  const geos = new Map(),
    mats = new Map(),
    textures = [];
  return {
    geos,
    mats,
    textures,
    dispose() {
      for (const resource of [...geos.values(), ...mats.values(), ...textures])
        resource.dispose();
      geos.clear();
      mats.clear();
      textures.length = 0;
    },
  };
}
