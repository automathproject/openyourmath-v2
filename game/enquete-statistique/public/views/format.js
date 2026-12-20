// Seuil de risque du dossier, tiré pour chaque élève et fourni par le serveur.
export const threshold = (c) => c.sheet.threshold;

export const fmtTime = (t) =>
  Math.floor(t / 60000) +
  " min " +
  String(Math.floor(t / 1000) % 60).padStart(2, "0") +
  " s";
export const date = (t) => new Date(t).toLocaleString("fr-FR");
export const choice = (c, k, v) => c.sheet.options[k]?.[v] ?? v;
export const label = (c, k) =>
  c.sheet.labels[k] ?? c.sheet.legacyLabels?.[k] ?? k;
export const status = (data) =>
  ({ waiting: "En attente", live: "En cours", closed: "Terminée" })[
    data.status
  ];
