import { must } from "./sessions.js";

// Les clés historiques sont numériques. Les nouveaux jeux peuvent aussi
// utiliser des noms stables, distincts des propriétés héritées des objets.
function checkId(id) {
  must(
    (Number.isSafeInteger(id) && id >= 0) ||
      (typeof id === "string" &&
        /^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(id) &&
        !(id in Object.prototype)),
    "Identifiant d’étape invalide.",
  );
}

// Les découvertes se cumulent. Deux appareils peuvent explorer en parallèle.
export function collect(player, place, ids) {
  checkId(place);
  must(
    Array.isArray(ids) &&
      ids.length <= 64 &&
      ids.every((id) => typeof id === "string" && /^[\w-]{1,48}$/.test(id)),
  );
  const progress = (player.progress ??= {});
  const notes = (progress.clues ??= {});
  const merged = [...new Set([...(notes[place] || []), ...ids])];
  must(merged.length <= 64);
  notes[place] = merged;
  return { ids: merged };
}

// Un brouillon tardif ne peut écraser un changement de données ou de poste.
export function setDraft(player, i, values) {
  checkId(i);
  const progress = (player.progress ??= {});
  const drafts = (progress.drafts ??= {});
  const version = (drafts[i]?.version ?? 0) + 1;
  return (drafts[i] = { version, values });
}

export function saveDraft(player, i, { version, values }, fields) {
  checkId(i);
  must(values && typeof values === "object" && !Array.isArray(values));
  const entries = Object.entries(values);
  must(
    entries.every(
      ([key, v]) =>
        fields.includes(key) && typeof v === "string" && v.length <= 128,
    ),
    "Champ de brouillon invalide.",
  );
  const current = player.progress?.drafts?.[i];
  if (version !== (current?.version ?? 0)) return { conflict: true, current };
  return setDraft(player, i, values);
}
