// Compte les parties récemment actives, en lecture seule et sans afficher de nom ni de code.
// Se lance dans le conteneur en service, par l’entrée standard (voir docs/livraison.md) :
//   ssh oym-vps 'docker exec -i convoi-probabilites-jeu-1 node -' < deploy/activite.cjs
// Sortie : 0 si aucune partie n’a bougé depuis 30 minutes, 1 sinon.
const { DatabaseSync } = require("node:sqlite");

const MINUTES = 30;
const db = new DatabaseSync(process.env.PROBA_DB || "/data/sessions.sqlite", {
  readOnly: true,
});
const since = Date.now() - MINUTES * 60_000;
let last = 0;
const active = { classes: 0, solos: 0, joueurs: 0 };
let open = 0;
for (const { state } of db.prepare("SELECT state FROM sessions").all()) {
  const session = JSON.parse(state);
  if (!session.solo && session.status !== "closed") open++;
  const seen = (session.players || []).map((p) => p.seen || 0);
  last = Math.max(last, ...seen);
  const recent = seen.filter((time) => time > since).length;
  if (!recent) continue;
  active[session.solo ? "solos" : "classes"]++;
  active.joueurs += recent;
}
db.close();

console.log(
  `Depuis ${MINUTES} min : ${active.classes} classe(s) et ${active.solos} solo(s) actifs, ${active.joueurs} joueur(s).`,
);
console.log(`Classes non clôturées : ${open}.`);
console.log(
  `Dernière activité : ${last ? new Date(last).toLocaleString("fr-FR", { timeZone: "Europe/Paris" }) : "aucune"}.`,
);
process.exitCode = active.joueurs ? 1 : 0;
