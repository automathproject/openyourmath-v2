// Le défi, joué avec un petit jeu de test : deux étapes par élément.
import test from "node:test";
import assert from "node:assert/strict";
import { createGame, executeSession, must } from "../engine/index.js";
import { openStore } from "../engine/server.js";
import { linkName } from "../engine/platform/challenge.js";
import { answerRows, resultRows } from "../public/platform/report.js";

const steps = ["a1", "a2", "b1", "b2"];
const open = (s) => steps.filter((i) => s.challenge?.content.includes(i[0]));
const summary = (_, p) => ({
  id: p.id, name: p.name, done: p.ok.length, errors: p.errors, time: 0,
  score: 10 * p.ok.length + (p.adjustments ?? []).reduce((n, a) => n + a.delta, 0),
});
const scenario = {
  format: { gameId: "essai", schemaVersion: 1, scenarioVersion: 1 },
  soloName: "Solo",
  setup() {},
  initialize: (_, p) => Object.assign(p, { ok: [], errors: 0, helped: [] }),
  points: (s, p) => summary(s, p).score,
  complete: () => false,
  act(s, p, q) {
    must(q.action === "answer" && open(s).includes(q.i) && !p.ok.includes(q.i));
    ((p.said ??= {})[q.i] ??= []).push(!!q.right);
    if (q.right) p.ok.push(q.i);
    else p.errors++;
  },
  view: (s, who) => ({ code: s.code, solo: s.solo, status: s.status, teacher: who === s, board: s.players.map((p) => summary(s, p)), helped: who.helped }),
  challenge: {
    contents: [{ id: "a", title: "Partie A" }, { id: "b", title: "Partie B" }],
    reactions: { signal: "Message A", salut: "Message B" },
    summary,
    total: (s) => open(s).length,
    finished: (_, p) => ["a", "b"].filter((c) => p.ok.includes(c + 1) && p.ok.includes(c + 2)),
    givable: (_, p) => p.ok,
    receivable: (s, p) => open(s).filter((i) => !p.ok.includes(i) && !p.helped.includes(i)).map((i) => ({ i, label: "Étape " + i })),
    receive: (_, p, i) => p.helped.push(i),
    report: (s) => open(s).map((id) => ({
      id, group: "Partie " + id[0], title: "Étape " + id,
      answer(p) {
        const said = p.said?.[id];
        return said && {
          mark: !said.at(-1) ? (said.length < 2 ? "pending" : "missed") : said.length === 1 ? "first" : "later",
          tries: said.map((ok) => ({ text: ok ? "0,5" : "-1", ok })), solution: "0,5",
        };
      },
    })),
  },
};
const play = createGame(scenario);
const base = { action: "createChallenge", title: "Finale", minutes: 30, content: ["a", "b"], name: "Zoé" };

// Une partie en mémoire, à l’heure voulue.
function table(q = {}, t = 1e12) {
  const made = play(undefined, { ...base, ...q }, t);
  const game = {
    state: made.state, first: made.response, now: t,
    do(token, action, more) {
      const copy = structuredClone(game.state);
      const r = play(copy, { action, token, ...more }, game.now);
      if (r.write) game.state = r.state;
      return r.response;
    },
    join: (name, team) => game.do(undefined, "join", { name, team }).token,
    id: (name) => game.state.players.find((p) => p.name === name).id,
  };
  return game;
}

test("L’organisateur lance le défi, le temps écoulé le clôt à l’heure prévue", () => {
  const g = table(), zoe = g.first.token, lou = g.join("Lou");
  assert.throws(() => g.do(lou, "answer", { i: "a1", right: true }), /pas commencé/);
  assert.throws(() => g.do(lou, "launch"), /organisateur/);
  assert.equal(g.do(zoe, "state").challenge.remaining, null);
  const start = (g.now += 60000);
  assert.equal(g.do(zoe, "launch").challenge.remaining, 30 * 60000);
  g.now += 60000;
  assert.equal(g.do(lou, "answer", { i: "a1", right: true }).challenge.board[0].name, "Lou");
  g.do(zoe, "extend", { minutes: 5 });
  const end = start + 35 * 60000;
  g.now = end - 1;
  g.do(lou, "answer", { i: "a2", right: true });
  g.now = end;
  assert.throws(() => g.do(lou, "answer", { i: "b1", right: true }), /terminé/);
  g.now = end + 500000;
  const view = g.do(lou, "state");
  assert.equal(view.status, "closed");
  assert.equal(view.challenge.remaining, 0);
  assert.equal(view.challenge.board[0].score, 20);
  assert.equal(g.state.closed, end);
  assert.throws(() => g.join("Tard"), /terminée/);
});

test("Classement : tous visibles, ex æquo au même rang, organisateur absent s’il ne joue pas", () => {
  const g = table({ plays: false }), zoe = g.first.token;
  assert.throws(() => g.do(zoe, "launch"), /au moins un joueur/);
  const [a, b, c] = ["Ana", "Ben", "Cam"].map((n) => g.join(n));
  g.do(zoe, "launch");
  assert.throws(() => g.do(zoe, "answer", { i: "a1", right: true }), /sans y jouer/);
  g.do(a, "answer", { i: "a1", right: true });
  g.do(b, "answer", { i: "a1", right: true });
  g.do(c, "answer", { i: "a1", right: false });
  const v = g.do(c, "state");
  assert.deepEqual(v.challenge.board.map((p) => [p.rank, p.name, p.score]), [[1, "Ana", 10], [1, "Ben", 10], [3, "Cam", 0]]);
  assert(!v.board.some((p) => p.name === "Zoé"));
  // Aucun jeton, aucune clé de reprise ne sort avec le classement.
  const out = JSON.stringify(v);
  for (const p of g.state.players) assert(!out.includes(p.token));
});

test("Équipes : répartition équilibrée, moyenne par joueur, choix figé au départ", () => {
  const g = table({ teams: 2, team: "Alpha" }), zoe = g.first.token;
  const ana = g.join("Ana"), ben = g.join("Ben", "Alpha");
  assert.equal(g.do(ana, "state").challenge.me.team, "Bravo");
  assert.throws(() => g.join("Cam", "Zoulou"), /inconnue/);
  g.do(ben, "team", { team: "Bravo" });
  g.do(ben, "team", { team: "Alpha" });
  g.do(zoe, "launch");
  assert.throws(() => g.do(ben, "team", { team: "Bravo" }), /fixées/);
  g.do(ana, "answer", { i: "a1", right: true });
  g.do(ben, "answer", { i: "a1", right: true });
  assert.deepEqual(g.do(ana, "state").challenge.teams, [
    { rank: 1, name: "Bravo", players: 1, score: 10 },
    { rank: 2, name: "Alpha", players: 2, score: 5 },
  ]);
});

test("Réactions prédéfinies et fil d’activité", () => {
  const g = table(), zoe = g.first.token, lou = g.join("Lou");
  g.do(zoe, "launch");
  assert.throws(() => g.do(lou, "react", { key: "insulte" }), /inconnue/);
  assert.throws(() => g.do(lou, "react", { key: "toString" }), /inconnue/);
  g.do(lou, "react", { key: "signal", to: g.id("Zoé") });
  assert.throws(() => g.do(lou, "react", { key: "salut" }), /trois secondes/);
  g.now += 3000;
  g.do(lou, "react", { key: "salut" });
  g.do(lou, "answer", { i: "a1", right: true });
  g.do(lou, "answer", { i: "a2", right: true });
  const { feed } = g.do(zoe, "state").challenge;
  assert.deepEqual(feed.map((e) => e.type), ["done", "react", "react", "start", "join"]);
  assert.equal(feed[0].text, "Partie A");
  assert.deepEqual([feed[2].who, feed[2].to, feed[2].forMe, feed[2].text], ["Lou", "Zoé", true, "Message A"]);
  g.do(zoe, "exclude", { id: g.id("Lou") });
  assert.deepEqual(g.do(zoe, "state").challenge.feed.map((e) => e.type), ["start"]);
  assert.throws(() => g.do(lou, "state"), /Accès expiré/);
});

test("Les messages viennent du jeu ; sans eux, le défi se joue sans réactions", () => {
  const { reactions, ...rest } = scenario.challenge;
  const silent = createGame({ ...scenario, challenge: rest });
  const { state, response } = silent(undefined, base, 1);
  assert.deepEqual(response.challenge.reactions, {});
  assert.throws(() => silent(state, { action: "react", key: "signal", token: response.token }, 1), /inconnue/);
  // Un message retiré entre deux versions ne laisse pas de ligne vide.
  const before = play(undefined, base, 1), { token } = before.response;
  const sent = play(before.state, { action: "react", key: "signal", token }, 1);
  assert.equal(sent.response.challenge.feed.length, 1);
  assert.deepEqual(silent(sent.state, { action: "state", token }, 2).response.challenge.feed, []);
});

test("Un défi accepte 200 joueurs, puis refuse les suivants sans bloquer les inscrits", () => {
  const g = table({ plays: false });
  const first = g.join("J1");
  for (let k = 2; k <= 200; k++) g.join("J" + k);
  assert.equal(g.do(first, "state").challenge.board.length, 200);
  assert.throws(() => g.join("J201"), /complet/);
  assert.equal(g.do(first, "join", { name: "J1" }).challenge.board.length, 200);
  g.do(g.first.token, "exclude", { id: g.id("J7") });
  assert.ok(g.join("J201"));
});

test("Chacun à son heure : ouvert dès la création, même sans joueur, prolongé par journée", () => {
  assert.throws(() => table({ open: "oui" }), /Déroulement/);
  const g = table({ open: true, plays: false, minutes: 3 * 1440 }), host = g.first.token;
  assert.equal(g.first.status, "live");
  const { open, endsAt } = g.first.challenge;
  assert.deepEqual([open, endsAt], [true, g.now + 3 * 86400000]);
  assert.throws(() => g.do(host, "launch"), /déjà commencé/);
  g.now += 86400000;
  const lou = g.join("Lou");
  g.do(lou, "answer", { i: "a1", right: true });
  assert.equal(g.do(host, "extend", { minutes: 1440 }).challenge.endsAt, endsAt + 86400000);
  g.now = endsAt + 86400000;
  assert.equal(g.do(lou, "state").status, "closed");
});

test("Un joueur absent retrouve les derniers messages qui lui sont adressés", () => {
  const g = table({ open: true, minutes: 1440 }), zoe = g.first.token, lou = g.join("Lou"), sam = g.join("Sam");
  for (let k = 0; k < 7; k++) {
    g.now += 4000;
    g.do(zoe, "react", { key: "signal", to: g.id("Lou") });
  }
  for (let k = 0; k < 80; k++) {
    g.now += 4000;
    g.do(zoe, "react", { key: "salut" });
  }
  const feed = (t) => g.do(t, "state").challenge.feed;
  assert.equal(feed(lou).filter((e) => e.forMe).length, 5);
  assert.equal(feed(lou).length, 65);
  // Les messages anciens ne partent que vers leur destinataire.
  assert.equal(feed(sam).length, 60);
});

test("Bilan : réservé à l’organisateur, complet à la fin seulement", () => {
  const g = table(), zoe = g.first.token, lou = g.join("Lou"), sam = g.join("Sam");
  assert.throws(() => g.do(zoe, "report"), /fin du défi/);
  g.do(zoe, "launch");
  g.do(lou, "answer", { i: "a1", right: false });
  g.do(lou, "answer", { i: "a1", right: true });
  g.do(sam, "answer", { i: "a1", right: true });
  g.do(sam, "answer", { i: "a2", right: false });
  // Qui organise en jouant ne lit rien avant la fin.
  assert.equal(g.do(zoe, "state").challenge.report, undefined);
  assert.throws(() => g.do(zoe, "report"), /fin du défi/);
  g.do(zoe, "finish");
  assert.equal(g.do(zoe, "state").challenge.report, "full");
  assert.equal(g.do(lou, "state").challenge.report, undefined);
  assert.throws(() => g.do(lou, "report"), /organisateur/);
  const report = g.do(zoe, "report"), [a1, a2, b1] = report.questions;
  assert.deepEqual([a1.first, a1.later, a1.missed, a1.solution], [1, 1, 0, "0,5"]);
  assert.deepEqual(a1.errors, [{ text: "-1", n: 1 }]);
  // Une question sans réponse définitive garde sa solution secrète.
  assert.deepEqual([a2.pending, a2.solution, b1.solution], [1, undefined, undefined]);
  assert.equal(report.answers[g.id("Sam")].a2.solution, undefined);
  const { board } = g.do(zoe, "state").challenge;
  const answers = answerRows(report, board), results = resultRows(report, board);
  assert.equal(answers.length, 4);
  assert.deepEqual(answers.find((r) => r[1] === "Lou").slice(4), ["Partie a", 1, "Étape a1", "Juste ensuite", -1, 0.5, 0.5]);
  assert.deepEqual(results.find((r) => r[1] === "Lou").slice(4), [2, "", "", ""]);
  assert(new Set([...answers, ...answers].map((r) => r.length)).size === 1 && results.every((r) => r.length === 8));
});

test("Un défi dure 180 jours au plus, prolongations comprises", () => {
  assert.throws(() => table({ minutes: 180 * 1440 + 1 }), /180 jours/);
  const g = table({ open: true, minutes: 7 * 1440 }), host = g.first.token;
  const { endsAt, longest } = g.do(host, "state").challenge;
  assert.equal(longest, 180 * 1440);
  // Un défi d’une semaine se prolonge d’un mois.
  assert.equal(g.do(host, "extend", { minutes: 30 * 1440 }).challenge.endsAt, endsAt + 30 * 86400000);
  assert.throws(() => g.do(host, "extend", { minutes: 144 * 1440 }), /180 jours au plus/);
  assert.throws(() => g.do(host, "extend", { minutes: -5 }), /invalide/);
  assert.equal(g.do(host, "extend", { minutes: 143 * 1440 }).challenge.minutes, longest);
  g.now = endsAt + 173 * 86400000 - 1;
  assert.equal(g.do(host, "state").status, "live");
  g.now += 1;
  assert.equal(g.do(host, "state").status, "closed");
});

test("Suivi : l’avancée par partie, pour l’organisateur, même s’il joue, sans dire ce qui est juste", () => {
  const g = table(), zoe = g.first.token, lou = g.join("Lou");
  assert.equal(g.do(zoe, "state").challenge.follow, false);
  assert.throws(() => g.do(zoe, "progress"), /pas commencé/);
  g.do(zoe, "launch");
  g.do(lou, "answer", { i: "a1", right: false });
  assert.deepEqual(g.do(zoe, "progress").players[g.id("Lou")][0], { done: 0, started: true });
  g.do(lou, "answer", { i: "a1", right: false });
  const seen = g.do(zoe, "progress");
  assert.deepEqual(seen.groups, [{ title: "Partie a", total: 2 }, { title: "Partie b", total: 2 }]);
  assert.deepEqual(seen.players[g.id("Lou")], [{ done: 1, started: true }, { done: 0, started: false }]);
  assert.doesNotMatch(JSON.stringify(seen), /mark|missed|solution|tries|0,5/);
  assert.equal(g.do(lou, "state").challenge.follow, false);
  assert.throws(() => g.do(lou, "progress"), /organisateur/);
  g.do(zoe, "finish");
  assert.equal(g.do(zoe, "progress").groups.length, 2);
});

test("Bilan provisoire : les réussites par question, pour qui organise sans jouer", () => {
  const g = table({ plays: false }), host = g.first.token, lou = g.join("Lou");
  g.do(host, "launch");
  g.do(lou, "answer", { i: "a1", right: false });
  g.do(lou, "answer", { i: "a1", right: true });
  const report = g.do(host, "report");
  assert.deepEqual([report.access, report.players, report.answers], ["partial", 1, undefined]);
  assert.equal(report.questions[0].later, 1);
  assert.doesNotMatch(JSON.stringify(report), /solution|errors|tries|0,5/);
});

test("Un défi arrêté sans réponse ne livre aucune solution", () => {
  const g = table({ open: true, plays: false }), host = g.first.token;
  g.do(host, "finish");
  assert.doesNotMatch(JSON.stringify(g.do(host, "report")), /0,5/);
});

test("Indications : on offre ce qu’on a réussi, trois fois, et l’autre décide", () => {
  const g = table(), zoe = g.first.token, lou = g.join("Lou");
  g.do(zoe, "launch");
  const to = g.id("Lou");
  assert.deepEqual(g.do(zoe, "helpable", { to }).options, []);
  assert.throws(() => g.do(zoe, "offer", { to, i: "a1" }), /plus utile/);
  for (const i of steps) g.do(zoe, "answer", { i, right: true });
  assert.equal(g.do(zoe, "helpable", { to }).options.length, 4);
  for (const i of ["a1", "a2", "b1"]) g.do(zoe, "offer", { to, i });
  assert.throws(() => g.do(zoe, "offer", { to, i: "a1" }), /plus utile/);
  assert.throws(() => g.do(zoe, "offer", { to, i: "b2" }), /toutes vos indications/);
  let { inbox } = g.do(lou, "state").challenge.me;
  assert.deepEqual(inbox.map((x) => x.label), ["Étape a1", "Étape a2", "Étape b1"]);
  assert.throws(() => g.do(zoe, "openGift", { gift: inbox[0].id }), /plus disponible/);
  assert.deepEqual(g.do(lou, "openGift", { gift: inbox[0].id }).helped, ["a1"]);
  g.do(lou, "declineGift", { gift: inbox[1].id });
  assert.equal(g.do(zoe, "state").challenge.me.left, 1);
  // Devenue inutile, une indication revient à celui qui l’a offerte.
  g.do(lou, "answer", { i: "b1", right: true });
  assert.equal(g.do(zoe, "state").challenge.me.left, 2);
  assert.throws(() => g.do(lou, "openGift", { gift: inbox[2].id }), /plus disponible/);
  assert.equal(g.do(lou, "state").challenge.board.find((p) => p.name === "Zoé").offered, 1);
});

test("Réglages refusés", () => {
  for (const [q, why] of [
    [{ title: " " }, /titre/], [{ minutes: 4 }, /durée/], [{ minutes: 180 * 1440 + 1 }, /durée/], [{ minutes: "30" }, /durée/],
    [{ teams: 1 }, /équipes/], [{ teams: 7 }, /équipes/], [{ content: [] }, /élément/], [{ content: ["a", "z"] }, /élément/],
    [{ link: "abc" }, /entre 4 et 32/], [{ link: "cohort" }, /confondu/], [{ name: "" }, /Nom/],
  ]) assert.throws(() => table(q), why, JSON.stringify(q));
  const { challenge, ...without } = scenario;
  assert.throws(() => createGame(without)(undefined, base), /ne propose pas/);
});

test("Lien au nom choisi : unique, tolérant à la saisie, libéré après expiration", async () => {
  const store = openStore(":memory:");
  try {
    const run = (q) => executeSession(store, q, play);
    const made = await run({ ...base, link: "Promo Été" });
    assert.equal(linkName("Promo Été"), "promo-ete");
    assert.equal(made.challenge.link, "promo-ete");
    await assert.rejects(run({ ...base, link: "promo-ete" }), /déjà pris/);
    const seen = await run({ action: "invitation", code: " PROMO été " });
    assert.equal(seen.code, made.code);
    assert.equal(seen.challenge.title, "Finale");
    assert.doesNotMatch(JSON.stringify(seen), /Zoé|token/);
    await run({ action: "join", code: "promo-ete", name: "Lou" });
    await run({ action: "join", code: made.code.toLowerCase(), name: "Max" });
    // Personne ne peut redonner un code perdu : ne pas renvoyer vers un enseignant.
    await assert.rejects(run({ action: "join", code: "promo-ete", name: "lou" }), (e) => /déjà utilisé.*code de reprise/.test(e.message) && !/enseignant/.test(e.message));
    await assert.rejects(run({ action: "invitation", code: "inconnu-ici" }), /Aucune partie/);
    // Personne ne peut prendre la place d’un enseignant.
    await assert.rejects(run({ action: "resumeTeacher", code: made.code, secret: "A".repeat(12) }), /incorrect/);
    // La reprise par code rend ses droits à l’organisateur.
    const { secret } = await run({ action: "playerCode", code: made.code, token: made.token });
    assert.equal((await run({ action: "resumePlayer", secret })).challenge.me.host, true);
    store.clean(Date.now() + 8 * 86400000);
    await run({ ...base, link: "promo-ete" });
  } finally {
    store.close();
  }
});

test("Les séances de classe et le solo n’ont pas de défi", () => {
  const { state, response } = play(undefined, { action: "create" }, 1);
  assert.equal(response.challenge, undefined);
  assert.throws(() => play(state, { action: "react", key: "bravo", token: response.token }, 1));
  assert.equal(play(undefined, { action: "solo" }, 1).response.challenge, undefined);
  assert.deepEqual(play(state, { action: "invitation" }, 1).response, { code: state.code, status: "waiting" });
});

test("Une apparence se choisit dès l’attente, contrôlée par le jeu et vue de tous", () => {
  const jeu = createGame({
    ...scenario,
    setAvatar(_, p, q) {
      must(["rouge", "bleu"].includes(q.avatar), "Apparence inconnue.");
      p.avatar = q.avatar;
    },
    challenge: { ...scenario.challenge, summary: (s, p) => ({ ...summary(s, p), avatar: p.avatar }) },
  });
  let { state, response: zoe } = jeu(undefined, { ...base, plays: false }, 1e12);
  const faire = (token, action, plus) => {
    const r = jeu(structuredClone(state), { action, token, ...plus }, 1e12);
    if (r.write) state = r.state;
    return r.response;
  };
  const lou = faire(undefined, "join", { name: "Lou" });
  assert.equal("avatar" in faire(zoe.token, "state").challenge.board[0], false);
  faire(lou.token, "avatar", { avatar: "bleu" });
  assert.equal(state.status, "waiting");
  assert.equal(faire(zoe.token, "state").challenge.board[0].avatar, "bleu");
  assert.throws(() => faire(lou.token, "avatar", { avatar: "vert" }), /inconnue/);
  assert.throws(() => faire(zoe.token, "avatar", { avatar: "rouge" }), /sans y jouer/);
  faire(zoe.token, "launch");
  assert.equal(faire(lou.token, "avatar", { avatar: "rouge" }).challenge.board[0].avatar, "rouge");
  faire(zoe.token, "finish");
  assert.throws(() => faire(lou.token, "avatar", { avatar: "bleu" }), /terminé/);
  // Un jeu sans personnages refuse l’action.
  const g = table(), max = g.do(undefined, "join", { name: "Max" });
  assert.throws(() => g.do(max.token, "avatar", { avatar: "bleu" }), /pas de personnages/);
  assert.throws(() => g.do(max.token, "classe", { classe: "1A" }), /ne demande pas la classe/);
});
