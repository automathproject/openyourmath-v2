// Le défi : une séance à durée limitée, ouverte par n’importe quel joueur, avec
// un classement visible de tous. Son créateur gère la partie (départ, durée,
// exclusion) mais reste un participant : il ne reçoit jamais la vue enseignant,
// qui contient les solutions.
import { must, start, close } from "./sessions.js";
import { rank } from "./scores.js";
import { reportAccess } from "./report.js";

export const limits = {
  // Six mois au plus : un défi peut couvrir un semestre.
  minutes: [5, 180 * 24 * 60],
  // Chaque joueur reçoit tout le classement à chaque sondage : le débit croît
  // avec le carré de leur nombre. À 300, le serveur commence à ralentir.
  players: 200,
  teams: 6,
  gifts: 3,
  feed: 60,
  // Messages adressés à un joueur, gardés même s’il s’absente longtemps.
  kept: 5,
};
const teamNames = ["Alpha", "Bravo", "Charlie", "Delta", "Écho", "Foxtrot"];
// Aucun texte libre entre joueurs : il n’y a rien à modérer, et aucune réponse
// ne peut circuler par ce canal. Chaque jeu fournit ses messages ; sans eux, le
// défi se joue sans réactions.
const messages = (scenario) => scenario.challenge.reactions ?? {};
const reactionDelay = 3000;

const text = (value, max) =>
  typeof value === "string" &&
  value.trim().length > 0 &&
  value.trim().length <= max &&
  !/[\x00-\x1f]/.test(value);

// « Promo Alpha » et « promo-alpha » désignent le même lien.
export const linkName = (value) =>
  value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
function checkLink(value) {
  if (value === undefined || value === "") return;
  must(typeof value === "string" && value.length <= 64, "Nom de lien invalide.");
  const link = linkName(value);
  must(
    link.length >= 4 && link.length <= 32,
    "Le nom du lien doit compter entre 4 et 32 lettres ou chiffres.",
  );
  must(
    !/^[a-z2-9]{6}$/.test(link),
    "Un nom de six caractères peut être confondu avec un code. Allongez-le.",
  );
  return link;
}

// Appelé avant scenario.setup, qui peut lire s.challenge.content.
export function openChallenge(s, q, scenario) {
  const { contents } = scenario.challenge ?? {};
  must(contents, "Ce jeu ne propose pas de défi.");
  const [least, most] = limits.minutes;
  must(text(q.title, 60), "Donnez un titre au défi, de 60 caractères au plus.");
  must(
    Number.isInteger(q.minutes) && q.minutes >= least && q.minutes <= most,
    `La durée doit être comprise entre 5 minutes et ${most / 1440} jours.`,
  );
  const teams = q.teams ?? 0;
  must(
    teams === 0 || (Number.isInteger(teams) && teams >= 2 && teams <= limits.teams),
    "Choisissez entre 2 et 6 équipes.",
  );
  must(Array.isArray(q.content), "Choisissez au moins un élément à jouer.");
  const content = contents.map((c) => c.id).filter((id) => q.content.includes(id));
  must(
    content.length > 0 && content.length === q.content.length,
    "Choisissez au moins un élément à jouer.",
  );
  must(q.open === undefined || typeof q.open === "boolean", "Déroulement invalide.");
  const link = checkLink(q.link);
  // Personne ne tient le rôle d’enseignant dans un défi.
  s.teachers = [];
  delete s.accessKey;
  s.challenge = {
    title: q.title.trim(),
    minutes: q.minutes,
    content,
    teams: teamNames.slice(0, teams),
    ...(link && { link }),
    // Chacun joue à son heure : pas de signal de départ, le défi s’ouvre dès sa création.
    ...(q.open && { open: true }),
    feed: [],
    gifts: [],
  };
}
export function appoint(player, plays) {
  player.host = true;
  if (plays === false) player.spectator = true;
}

const playing = (s) => s.players.filter((p) => !p.spectator);
const size = (s, team) => playing(s).filter((p) => p.team === team).length;
export function enroll(s, player, team) {
  const { teams } = s.challenge;
  if (player.spectator || !teams.length) return;
  if (team !== undefined && team !== "") {
    must(teams.includes(team), "Équipe inconnue.");
    player.team = team;
  } else
    player.team ??= teams.reduce((a, b) => (size(s, b) < size(s, a) ? b : a));
}
export const hasRoom = (s) => playing(s).length < limits.players;

export function tell(s, now, type, details) {
  const { feed } = s.challenge;
  feed.push({ id: (feed.at(-1)?.id ?? 0) + 1, at: now, type, ...details });
  if (feed.length <= limits.feed) return;
  const received = new Map();
  s.challenge.feed = feed.toReversed().filter((e, k) => {
    const n = received.get(e.to) ?? 0;
    if (e.to) received.set(e.to, n + 1);
    return k < limits.feed || (e.to && n < limits.kept);
  }).reverse();
}
export function launch(s, now, scenario) {
  start(s, now);
  s.challenge.endsAt = now + s.challenge.minutes * 60000;
  scenario.onStart?.(s);
  tell(s, now, "start");
}

// La fin dépend de l’horloge du serveur seule. Le premier accès qui suit
// l’échéance clôt la partie, à l’heure prévue et non à celle de l’accès.
export function expire(s, now) {
  const { endsAt } = s.challenge ?? {};
  if (s.status !== "live" || !(endsAt <= now)) return false;
  close(s, endsAt);
  return true;
}

// Ce que chacun peut lire avant de rejoindre, avec le code ou le lien seulement.
export function invitation(s, now, scenario) {
  const c = s.challenge;
  return {
    code: s.code,
    status: s.status,
    ...(c && {
      challenge: {
        title: c.title,
        minutes: c.minutes,
        open: !!c.open,
        endsAt: c.endsAt,
        remaining: c.endsAt === undefined ? null : Math.max(0, c.endsAt - now),
        players: playing(s).length,
        teams: c.teams.map((name) => ({ name, players: size(s, name) })),
        content: titles(c, scenario),
      },
    }),
  };
}
const titles = (c, scenario) =>
  scenario.challenge.contents
    .filter(({ id }) => c.content.includes(id))
    .map(({ title }) => title);

// Une indication vaut tant que l’étape visée peut encore en profiter. Sinon
// elle disparaît et revient à celui qui l’a offerte.
const usable = (s, scenario, gift) => {
  const to = s.players.find((p) => p.id === gift.to);
  return (
    !!to && scenario.challenge.receivable(s, to).some((step) => step.i === gift.i)
  );
};
const left = (s, scenario, player) =>
  limits.gifts -
  s.challenge.gifts.filter(
    (g) =>
      g.from === player.id &&
      (g.status === "opened" || (g.status === "pending" && usable(s, scenario, g))),
  ).length;
function helpable(s, scenario, from, to) {
  const known = scenario.challenge.givable(s, from);
  const waiting = s.challenge.gifts.filter(
    (g) => g.to === to.id && g.status === "pending",
  );
  return scenario.challenge
    .receivable(s, to)
    .filter(
      ({ i }) => known.includes(i) && !waiting.some((gift) => gift.i === i),
    );
}

const hostActions = new Set(["launch", "finish", "extend", "exclude"]);
export const challengeActions = new Set([
  ...hostActions,
  "team",
  "react",
  "helpable",
  "offer",
  "openGift",
  "declineGift",
]);
// Retourne une réponse pour une simple lecture, rien si l’état a changé.
export function challengeAct(s, who, q, now, scenario) {
  const { action } = q;
  const c = s.challenge;
  if (hostActions.has(action)) {
    must(who.host, "Seul l’organisateur peut faire cela.");
    if (action === "launch") {
      must(s.status === "waiting", "Le défi a déjà commencé.");
      must(playing(s).length, "Attendez au moins un joueur.");
      return launch(s, now, scenario);
    }
    if (action === "exclude") {
      const player = s.players.find((p) => p.id === q.id);
      must(player && player !== who, "Joueur introuvable.");
      s.players = s.players.filter((p) => p !== player);
      const about = (x) => [x.who, x.from, x.to].includes(player.id);
      c.feed = c.feed.filter((e) => !about(e));
      c.gifts = c.gifts.filter((g) => !about(g));
      return;
    }
    must(s.status === "live", "Le défi n’a pas commencé.");
    if (action === "finish") return close(s, now);
    must(
      Number.isInteger(q.minutes) && q.minutes >= 1,
      "Durée invalide.",
    );
    const [, most] = limits.minutes;
    must(c.minutes + q.minutes <= most, `Un défi dure ${most / 1440} jours au plus.`);
    c.minutes += q.minutes;
    c.endsAt += q.minutes * 60000;
    return void tell(s, now, "extend", { minutes: q.minutes });
  }
  if (action === "team") {
    must(s.status === "waiting", "Les équipes sont fixées au départ.");
    must(typeof q.team === "string" && q.team, "Équipe inconnue.");
    return enroll(s, who, q.team);
  }
  const other = s.players.find((p) => p.id === q.to);
  if (action === "react") {
    must(Object.hasOwn(messages(scenario), q.key), "Réaction inconnue.");
    must(q.to === undefined || (other && other !== who), "Joueur introuvable.");
    must(
      !(now - who.reacted < reactionDelay),
      "Attendez trois secondes avant une nouvelle réaction.",
    );
    who.reacted = now;
    return void tell(s, now, "react", {
      who: who.id,
      key: q.key,
      ...(other && { to: other.id }),
    });
  }
  must(s.status === "live", "Le défi n’a pas commencé.");
  if (action === "helpable" || action === "offer") {
    must(!who.spectator, "Un organisateur qui ne joue pas n’offre pas d’indication.");
    must(other && other !== who && !other.spectator, "Joueur introuvable.");
    const options = helpable(s, scenario, who, other);
    if (action === "helpable") return { options, left: left(s, scenario, who) };
    must(
      options.some(({ i }) => i === q.i),
      "Cette indication n’est plus utile à ce joueur.",
    );
    must(left(s, scenario, who) > 0, "Vous avez offert toutes vos indications.");
    c.gifts.push({
      id: crypto.randomUUID(),
      from: who.id,
      to: other.id,
      i: q.i,
      at: now,
      status: "pending",
    });
    return void tell(s, now, "gift", { who: who.id, to: other.id });
  }
  const gift = c.gifts.find(
    (g) => g.id === q.gift && g.to === who.id && g.status === "pending",
  );
  must(gift && usable(s, scenario, gift), "Cette indication n’est plus disponible.");
  gift.status = action === "openGift" ? "opened" : "declined";
  if (action === "openGift") scenario.challenge.receive(s, who, gift.i);
}

// Entoure une action du jeu pour annoncer ce qui vient d’être terminé.
export function announced(s, who, now, scenario, act) {
  if (!s.challenge) return act();
  const finished = () => scenario.challenge.finished(s, who);
  const before = finished();
  act();
  for (const id of finished())
    if (!before.includes(id) && s.challenge.content.includes(id))
      tell(s, now, "done", { who: who.id, content: id });
}

const same = (a, b) =>
  a.score === b.score && a.errors === b.errors && a.time === b.time;
// À égalité complète, deux joueurs partagent le même rang.
function ranked(items, equal) {
  let place = 0;
  return items.map((item, k) => {
    if (!k || !equal(items[k - 1], item)) place = k + 1;
    return { item, rank: place };
  });
}

export function challengeView(s, who, now, scenario) {
  const c = s.challenge;
  const reactions = messages(scenario);
  const names = new Map(s.players.map((p) => [p.id, p.name]));
  const players = playing(s);
  const board = ranked(
    rank(
      players.map((p) => ({ ...scenario.challenge.summary(s, p, now), team: p.team })),
    ),
    same,
  ).map(({ item, rank }) => ({
    rank,
    id: item.id,
    name: item.name,
    team: item.team,
    // Une apparence choisie parmi celles du jeu, qui la contrôle.
    ...(item.avatar && { avatar: item.avatar }),
    score: item.score,
    done: item.done,
    offered: c.gifts.filter((g) => g.from === item.id && g.status === "opened")
      .length,
  }));
  const teams = c.teams.map((name) => {
    const members = board.filter((p) => p.team === name);
    const total = members.reduce((n, p) => n + p.score, 0);
    return {
      name,
      players: members.length,
      // Une moyenne : une équipe plus nombreuse n’est pas avantagée.
      score: members.length ? Math.round((10 * total) / members.length) / 10 : 0,
    };
  });
  const label = (id) =>
    scenario.challenge.contents.find((x) => x.id === id)?.title;
  const inbox = c.gifts
    .filter((g) => g.to === who.id && g.status === "pending")
    .flatMap((g) => {
      const step = scenario.challenge.receivable(s, who).find((x) => x.i === g.i);
      return step
        ? [{ id: g.id, from: names.get(g.from), label: step.label }]
        : [];
    });
  return {
    title: c.title,
    link: c.link,
    minutes: c.minutes,
    longest: limits.minutes[1],
    open: !!c.open,
    endsAt: c.endsAt,
    now,
    remaining: c.endsAt === undefined ? null : Math.max(0, c.endsAt - now),
    content: titles(c, scenario),
    total: scenario.challenge.total(s),
    board,
    teams: ranked(
      teams.sort((a, b) => !!b.players - !!a.players || b.score - a.score),
      (a, b) => a.score === b.score && !!a.players === !!b.players,
    ).map(({ item, rank }) => ({ rank, ...item })),
    // Un message retiré du jeu disparaît aussi des parties en cours.
    feed: c.feed.filter((e, k) =>
      (k >= c.feed.length - limits.feed || e.to === who.id) &&
      (e.type !== "react" || Object.hasOwn(reactions, e.key)),
    ).toReversed().map((e) => ({
      id: e.id,
      at: e.at,
      type: e.type,
      who: names.get(e.who),
      to: names.get(e.to),
      forMe: e.to === who.id,
      ...(e.type === "done" && { text: label(e.content) }),
      ...(e.type === "react" && { text: reactions[e.key] }),
      ...(e.type === "extend" && { minutes: e.minutes }),
    })),
    reactions,
    report: reportAccess(s, who, scenario),
    follow: !!(who.host && scenario.challenge.report && s.status !== "waiting"),
    me: {
      id: who.id,
      name: who.name,
      host: !!who.host,
      spectator: !!who.spectator,
      team: who.team,
      left: who.spectator ? 0 : left(s, scenario, who),
      inbox,
    },
  };
}
