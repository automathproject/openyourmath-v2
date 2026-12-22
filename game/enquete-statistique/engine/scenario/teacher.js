import { ids } from "../cases/index.js";
import { must } from "../../../commun/engine/platform/sessions.js";
import { configureTiming } from "../../../commun/engine/platform/timing.js";
import { points } from "./results.js";
import { defaults } from "./rules.js";
export function teacherAction(s, q, p, audit) {
  const { action, i } = q;
  if (action === "toggle") {
    must(ids.includes(i) && s.status === "live");
    const was = s.open.includes(i);
    s.open = was ? s.open.filter((k) => k !== i) : [...s.open, i];
    s.current = s.open.at(-1) ?? ids[0];
    audit("Dossier " + i, was ? "Ouvert" : "Fermé", was ? "Fermé" : "Ouvert");
  } else if (action === "rules") {
    must(s.status === "waiting", "Le barème est figé au démarrage.");
    if (q.timing !== undefined) configureTiming(s, q.timing, audit);
    let threshold = 0;
    for (const k in defaults) {
      const v = q.rules[k];
      must(
        Number.isInteger(v) && v >= 0 && v <= 9999,
        "Entrez des points entiers entre 0 et 9 999.",
      );
      if (k.startsWith("g")) {
        must(v > threshold, "Les seuils doivent être croissants.");
        threshold = v;
      }
      if (s.rules[k] !== v) audit("Réglage " + k, s.rules[k], v);
      s.rules[k] = v;
    }
  } else if (action === "undo") {
    must(p && ids.includes(i) && p.cases[i].result);
    const before = points(s, p);
    delete p.cases[i].result;
    audit("Verdict annulé · dossier " + i, before, points(s, p));
  } else must(false);
}
