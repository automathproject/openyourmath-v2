import { isTeacher } from "./teacher.js";
import { identify, methodView } from "./method.js";
import { drawExam, makeExam, submitExam, examView } from "./exam.js";
import { generate, solve } from "./statistics.js";
export const grades = [
  "Sous-lieutenant",
  "Lieutenant",
  "Capitaine",
  "Commandant",
  "Lieutenant-colonel",
  "Colonel",
];
const defaults = {
  base1: 40,
  base2: 40,
  base3: 40,
  bonus1: 40,
  bonus2: 20,
  bonus3: 40,
  fine1: 30,
  fine2: 30,
  fine3: 30,
  truth: 30,
  budget: 8,
  cost: 4,
  retry: 5,
  g1: 55,
  g2: 110,
  g3: 165,
  g4: 220,
  g5: 275,
};
const must = (b, msg = "Action non autorisée.") => {
  if (!b) throw Error(msg);
};
const rand = () => crypto.randomUUID();
const norm = (s) => s.normalize("NFC").trim().toLowerCase();
const unique = (s, name, omit) =>
  typeof name === "string" &&
  name.trim().length > 0 &&
  name.length <= 32 &&
  !/[\x00-\x1f]/.test(name) &&
  !s.players.some((p) => p !== omit && norm(p.name) === norm(name));
const ids = [1, 2, 3];
export const newCode = () =>
  Array.from(
    crypto.getRandomValues(new Uint8Array(6)),
    (n) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[n % 32],
  ).join("");
function player(s, name, now) {
  must(s.players.length < 8, "Cette séance compte déjà huit élèves.");
  must(unique(s, name), "Nom invalide ou déjà utilisé.");
  const p = {
    name: name.trim(),
    id: rand(),
    token: rand(),
    seen: now,
    started: s.status === "live" ? now : null,
    current: s.current,
    adjust: 0,
    bought: 0,
    spent: 0,
    cases: {},
  };
  for (const i of ids) {
    let seed, data;
    do {
      seed = [s.code, p.id, rand(), i].join("/");
      data = generate(seed);
    } while (
      s.players.some(
        (q) => JSON.stringify(q.cases[i].data) === JSON.stringify(data),
      )
    );
    p.cases[i] = { seed, data };
    if (s.questions) {
      p.cases[i].exam = makeExam(s.questions, i);
      p.cases[i].method = { solved: false, attempts: 0 };
    }
  }
  s.players.push(p);
  return p;
}
const solution = (i, c, p) => solve(i, c.data, 20 + p.bought * 10);
const examResults = (p) =>
  ids.flatMap(
    (i) => p.cases[i].exam?.map((x) => x.result).filter(Boolean) || [],
  );
function points(s, p) {
  const events = ids
    .map((i) => p.cases[i].result)
    .filter(Boolean)
    .concat(examResults(p), p.adjustments || [])
    .sort((a, b) => a.at - b.at);
  return events.reduce((a, e) => Math.max(0, a + e.delta), p.adjust || 0);
}
function summary(s, p, now) {
  const score = points(s, p),
    results = ids.map((i) => p.cases[i].result).filter(Boolean);
  const attempts = examResults(p);
  const time =
    (results.length === 3 && attempts.length === (s.questions?.length || 0)
      ? Math.max(...results.concat(attempts).map((r) => r.at))
      : s.closed || now) - (p.started || now);
  return {
    id: p.id,
    name: p.name,
    score,
    grade:
      grades[
        ids.concat([4, 5]).filter((i) => score >= s.rules["g" + i]).length
      ],
    errors: results.filter((e) => !e.correct).length,
    done: results.length,
    examDone: attempts.length,
    examPoints: attempts.reduce((sum, r) => sum + r.delta, 0),
    current: p.current,
    time: Math.max(0, time),
  };
}
export function rank(players) {
  return players.sort(
    (a, b) => b.score - a.score || a.errors - b.errors || a.time - b.time,
  );
}
// Retirer les anciennes p-valeurs des tentatives encore en cours, sans
// débloquer les décisions ni modifier les verdicts déjà enregistrés.
function activeRetry(c, i) {
  if (!c.retry || i !== 1) return c.retry;
  const { p, p2, ...numbers } = c.retry.numbers;
  const failed = c.retry.failed.filter((k) => Object.hasOwn(numbers, k));
  return { ...c.retry, numbers, failed };
}
function visible(s, p, i, teacher) {
  const c = p.cases[i],
    d = c.data;
  const info =
    i === 1
      ? { company: d.company, time: d.time }
      : i === 2
        ? { values: d.values.slice(0, 20 + p.bought * 10) }
        : { counts: d.counts };
  if (c.result || teacher)
    Object.assign(info, { answer: solution(i, c, p), result: c.result });
  // Le débriefing ne montre que les tailles réellement acquises, après validation.
  if (i === 2 && c.result) {
    info.steps = [20, 30, 40]
      .filter((n) => n <= info.values.length)
      .map((n) => {
        const { numbers, choices } = solve(2, d, n);
        return { n, p: numbers.p, decision: choices.final };
      });
  }
  if (c.exam && (c.result || teacher || c.exam.some((x) => x.result)))
    info.exam = examView(
      c.exam,
      !teacher && !!c.result && s.status === "live" && s.open.includes(i),
    );
  if (c.method) info.method = methodView(c, i, teacher);
  if (teacher) info.seed = c.seed;
  return { ...info, retry: activeRetry(c, i) };
}
function view(s, who, now) {
  const teacher = who === s,
    board = rank(s.players.map((p) => summary(s, p, now)));
  const out = {
    code: s.code,
    status: s.status,
    open: s.open,
    current: s.current,
    solo: s.solo,
    rules: s.rules,
    examTotal: s.questions?.length || 0,
    board,
    teacher,
  };
  if (teacher) {
    out.players = s.players.map((p) => ({
      ...summary(s, p, now),
      cases: ids.map((i) => visible(s, p, i, true)),
    }));
    out.log = s.log;
  } else {
    out.me = summary(s, who, now);
    out.remaining = s.rules.budget - who.spent;
    out.cases = ids.map((i) =>
      s.open.includes(i) || who.cases[i].result || s.status === "closed"
        ? visible(s, who, i, false)
        : null,
    );
  }
  return out;
}
function grade(s, p, i, a, now) {
  const c = p.cases[i],
    sol = solution(i, c, p),
    r = s.rules;
  must(!c.result, "Ce verdict est définitif.");
  must(
    !p.last || now - p.last >= 3000,
    "Attendez trois secondes avant un nouvel envoi.",
  );
  const numbers = {},
    choices = {};
  for (const [k, v] of Object.entries(sol.numbers)) {
    const x = a[k];
    must(
      typeof x === "number" &&
        Number.isFinite(x) &&
        (!k.startsWith("p") || (x >= 0 && x <= 1)),
      "Valeur numérique incorrecte.",
    );
    numbers[k] = x;
  }
  const options = {
    test: ["depend", "keep"],
    test2: ["depend", "keep"],
    cause: ["time", "random", "company"],
    why: ["power", "alpha", "truth"],
    peak: ["none", "0", "1", "2", "3", "4", "5"],
    final: [[], ["clear", "accuse"], ["reject", "accept"], ["keep", "reject"]][
      i
    ],
  };
  for (const k in sol.choices) {
    const value = c.retry ? c.retry.choices[k] : a[k];
    must(options[k].includes(value), "Complétez la fiche de verdict.");
    choices[k] = value;
  }
  const failed = Object.keys(numbers).filter(
    (k) =>
      Math.abs(sol.numbers[k] - numbers[k]) >
      (k.startsWith("df") ? 0 : (k.startsWith("p") ? 0.01 : 0.05) + 1e-12),
  );
  p.last = now;
  if (failed.length && !c.retry) {
    c.retry = { failed, numbers, choices };
    return;
  }
  const correct =
    choices.final === sol.choices.final &&
    (i !== 1 || (choices.test === "depend" && choices.test2 === "depend"));
  const goodTest =
    i === 1 ? choices.test === "depend" && choices.test2 === "depend" : correct;
  const bonus =
    i === 1
      ? choices.cause === "time"
      : i === 2
        ? choices.why === "power"
        : correct && choices.peak === sol.choices.peak;
  const truth =
    i === 2 ? (choices.final === "reject") === (sol.truth === 13) : null;
  const breakdown = {
    "Calculs et tests": !failed.length && goodTest ? r["base" + i] : 0,
    [i === 2 ? "Taille de l’échantillon" : "Enquête"]: bonus
      ? r["bonus" + i]
      : 0,
  };
  if (i === 2) {
    breakdown["Qualité réelle du lot"] = truth ? r.truth : -r.fine2;
    breakdown["Réserve restante"] = r.budget - p.spent;
  } else if (
    (i === 1 && choices.final === "accuse") ||
    (i === 3 && choices.final === "reject" && sol.choices.final === "keep")
  )
    breakdown["Fausse accusation"] = -r["fine" + i];
  if (activeRetry(c, i)?.failed.length) breakdown["Reprise"] = -r.retry;
  const delta = Object.values(breakdown).reduce((a, b) => a + b, 0);
  c.result = {
    at: now,
    delta,
    breakdown,
    correct,
    truth,
    failed,
    numbers,
    choices,
    bonus,
  };
  delete c.retry;
}
export function play(s, q, now = Date.now()) {
  const { action, token, i } = q;
  let who,
    issue = false,
    write = true;
  if (!s) {
    must(["create", "solo"].includes(action), "Séance introuvable ou expirée.");
    const solo = action === "solo";
    s = {
      code: newCode(),
      ...(!solo ? { teachers: [rand()], accessKey: rand() } : {}),
      solo,
      status: solo ? "live" : "waiting",
      rules: { ...defaults },
      questions: drawExam(),
      players: [],
      open: solo ? [1] : [],
      current: 1,
      log: [],
    };
    who = solo ? player(s, "Enquêteur", now) : s;
    issue = true;
  } else if (action === "join") {
    must(!s.solo && s.status !== "closed", "Séance inaccessible.");
    must(typeof q.name === "string", "Nom requis.");
    who = s.players.find((p) => norm(p.name) === norm(q.name));
    if (who) {
      must(
        who.token === token || now - who.seen > 45000,
        "Ce nom est connecté. Réessayez après 45 s d’absence.",
      );
      who.seen = now;
      if (who.token !== token) who.token = rand();
    } else who = player(s, q.name, now);
    issue = true;
  } else {
    who = isTeacher(s, token) ? s : s.players.find((p) => p.token === token);
    must(who, "Accès expiré. Rejoignez à nouveau la séance.");
    const teacher = who === s;
    if (action === "state") {
      write = !teacher && s.status !== "closed" && now - who.seen > 12000;
      if (write) who.seen = now;
    } else {
      must(s.status !== "closed", "La séance est terminée.");
      if (teacher) {
        const p = s.players.find((p) => p.id === q.id);
        const audit = (what, before, after, note = "") =>
          s.log.push({
            at: now,
            name: p?.name || "Séance",
            what,
            before,
            after,
            note,
          });
        if (action === "start") {
          must(s.status === "waiting");
          s.status = "live";
          s.open = [1];
          s.players.forEach((p) => (p.started = now));
          audit("Début", "En attente", "En cours");
        } else if (action === "close") {
          must(s.status === "live");
          s.closed = now;
          s.status = "closed";
          audit("Clôture", "En cours", "Terminée");
        } else if (action === "toggle") {
          must(ids.includes(i) && s.status === "live");
          const was = s.open.includes(i);
          s.open = was ? s.open.filter((k) => k !== i) : [...s.open, i];
          s.current = s.open.at(-1) || 1;
          audit(
            "Dossier " + i,
            was ? "Ouvert" : "Fermé",
            was ? "Fermé" : "Ouvert",
          );
        } else if (action === "rules") {
          must(s.status === "waiting", "Le barème est figé au démarrage.");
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
        } else {
          must(p);
          if (action === "remove") {
            audit("Exclusion", p.name, "—");
            s.players = s.players.filter((u) => u !== p);
          } else if (action === "rename") {
            must(unique(s, q.name, p), "Nom non disponible.");
            audit("Nom", p.name, q.name);
            p.name = q.name.trim();
          } else if (action === "score") {
            must(
              Number.isInteger(q.score) &&
                q.score >= 0 &&
                q.score <= 99999 &&
                typeof q.note === "string" &&
                q.note.trim() &&
                q.note.length <= 200,
              "Score ou justification invalide.",
            );
            const old = points(s, p);
            audit("Score", old, q.score, q.note);
            (p.adjustments ??= []).push({ at: now, delta: q.score - old });
          } else if (action === "undo") {
            must(ids.includes(i) && p.cases[i].result);
            const before = points(s, p);
            delete p.cases[i].result;
            audit("Verdict annulé · dossier " + i, before, points(s, p));
          } else must(false);
        }
      } else {
        must(
          s.status === "live" && ids.includes(i) && s.open.includes(i),
          "Ce dossier est fermé.",
        );
        const c = who.cases[i];
        who.seen = now;
        who.current = i;
        if (action === "method") {
          identify(c, i, q.method);
        } else if (action === "exam") {
          submitExam(c, q, now);
        } else if (action === "buy") {
          must(
            i === 2 &&
              !c.result &&
              !c.retry &&
              who.bought < 2 &&
              s.rules.budget - who.spent >= s.rules.cost &&
              q.n === 20 + 10 * who.bought,
            "Achat impossible.",
          );
          who.bought++;
          who.spent += s.rules.cost;
        } else if (action === "verdict") {
          must(!c.method || c.method.solved, "Identifiez d’abord la méthode.");
          grade(s, who, i, q.answers, now);
          if (s.solo && c.result && i < 3 && !s.open.includes(i + 1)) {
            s.open.push(i + 1);
            s.current = i + 1;
          }
        } else must(action === "visit");
      }
    }
  }
  const response = view(s, who, now);
  if (issue) response.token = who === s ? s.teachers[0] : who.token;
  return { state: s, response, write };
}
