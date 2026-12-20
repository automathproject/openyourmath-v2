// Répliques prononcées : les témoignages des personnages (person: true) de
// public/clues.js, avec les paramètres publics de chaque dossier, comme dans
// le jeu. La clé « lieu/identifiant » est celle que le décor joue.
import { clues, clueText } from "../../public/clues.js";
import * as losses from "../../engine/activities/losses.js";
import * as batch from "../../engine/activities/batch.js";
import * as radar from "../../engine/activities/radar.js";

const activities = [null, losses, batch, radar];

export function lines() {
  return clues.flatMap((entries, p) =>
    Object.entries(entries)
      .filter(([, clue]) => clue.person)
      .map(([id, clue]) => ({
        key: p + "/" + id,
        who: id,
        name: clue.name,
        text: clueText(clue, { params: activities[p]?.publicParams({}) }),
      })),
  );
}
