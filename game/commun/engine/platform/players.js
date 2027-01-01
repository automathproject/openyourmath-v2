import { must } from "./sessions.js";
const rand = () => crypto.randomUUID();
const norm = (s) => s.normalize("NFC").trim().toLowerCase();
export const unique = (s, name, omit) =>
  typeof name === "string" &&
  name.trim().length > 0 &&
  name.length <= 32 &&
  !/[\x00-\x1f]/.test(name) &&
  !s.players.some((p) => p !== omit && norm(p.name) === norm(name));

export function findPlayer(session, token) {
  if (typeof token !== "string" || !token) return;
  return session.players.find(
    (p) => p.token === token || p.devices?.includes(token),
  );
}

export function addPlayer(s, name, now, initialize) {
  must(unique(s, name), "Nom invalide ou déjà utilisé.");
  const player = {
    name: name.trim(),
    id: rand(),
    token: rand(),
    seen: now,
    started: s.status === "live" ? now : null,
  };
  initialize(s, player);
  s.players.push(player);
  return player;
}

// Facultative. « 1 a » rejoint « 1A » si un autre joueur l’a déjà écrit ainsi.
const memeClasse = (a, b) => norm(a).replace(/\s/g, "") === norm(b).replace(/\s/g, "");
export function setClass(s, player, text) {
  must(
    typeof text === "string" && text.length <= 24 && !/[\x00-\x1f]/.test(text),
    "Classe invalide.",
  );
  const classe = text.normalize("NFC").trim().replace(/\s+/g, " ");
  if (!classe) return void delete player.classe;
  const autre = s.players.find(
    (p) => p !== player && p.classe && memeClasse(p.classe, classe),
  );
  player.classe = autre?.classe ?? classe;
}

export function join(s, { name, token }, now, initialize) {
  must(!s.solo && s.status !== "closed", "Cette partie est terminée.");
  must(typeof name === "string", "Nom requis.");
  const player = s.players.find((p) => norm(p.name) === norm(name));
  if (!player) return addPlayer(s, name, now, initialize);
  must(
    findPlayer(s, token) === player,
    // Dans un défi, personne ne peut redonner un code perdu.
    s.challenge
      ? "Ce pseudonyme est déjà utilisé. Si c’est le vôtre, reprenez votre partie avec votre code de reprise. Sinon, choisissez-en un autre."
      : "Ce pseudonyme est déjà utilisé. Utilisez votre code de reprise ou demandez-en un à votre enseignant.",
  );
  player.seen = now;
  return player;
}
