import { cases, ids } from "../cases/index.js";
import { identify, reveal } from "../method.js";
import { submitExam } from "../exam.js";
import { must } from "../../../commun/engine/platform/sessions.js";
import { setDraft } from "../../../commun/engine/platform/progress.js";
import { scoreVerdict, purchase } from "./rules.js";
import { examPoints } from "./exams.js";
import { rulesOf } from "./results.js";
import { size, activeRetry } from "./observation.js";
function grade(s, p, i, a, now) {
  const c = p.cases[i],
    dossier = cases[i],
    r = rulesOf(s);
  must(!c.result, "Ce verdict est définitif.");
  must(
    !p.last || now - p.last >= 3000,
    "Attendez trois secondes avant un nouvel envoi.",
  );
  const input = c.retry
    ? { ...a, ...c.retry.choices, conditions: c.retry.conditions }
    : a;
  const { numbers, choices, conditions, failed, criteria } = dossier.evaluate(
    c.data,
    size(i, p),
    input,
  );
  p.last = now;
  if (failed.length && !c.retry) {
    c.retry = { failed, numbers, choices, conditions };
    return;
  }
  const reward = scoreVerdict(dossier.id, criteria, {
    i,
    rules: r,
    spent: p.spent,
    failed,
    retry: !!activeRetry(c, i)?.failed.length,
    revealed: !!c.method?.revealed,
  });
  // Les valeurs d’avant la reprise restent lisibles dans le bilan d’un défi.
  const before = c.retry && { failed: c.retry.failed, numbers: c.retry.numbers };
  c.result = { at: now, ...reward, failed, numbers, choices, conditions, ...(before && { before }) };
  delete c.retry;
}

export function act(s, who, q, now) {
  const { action, i } = q;
  must(ids.includes(i) && s.open.includes(i), "Ce dossier est fermé.");
  const c = who.cases[i];

  who.current = i;
  if (action === "method") {
    identify(c, i, q.method);
  } else if (action === "reveal") {
    reveal(c);
  } else if (action === "exam") {
    submitExam(c, q, now, examPoints);
  } else if (action === "buy") {
    purchase(cases[i], c, who, rulesOf(s), q.n);
    const retained = cases[i].describe(c.data, size(i, who)).sheet.retained;
    const values = who.progress?.drafts?.[i]?.values ?? {};
    setDraft(
      who,
      i,
      Object.fromEntries(
        Object.entries(values).filter(([key]) => retained.includes(key)),
      ),
    );
  } else if (action === "verdict") {
    must(!c.method || c.method.solved, "Identifiez d’abord la méthode.");
    grade(s, who, i, q.answers, now);
    if (c.result) setDraft(who, i, {});
    const next = ids[ids.indexOf(i) + 1];
    if (s.solo && c.result && next !== undefined && !s.open.includes(next)) {
      s.open.push(next);
      s.current = next;
    }
  } else must(action === "visit");
}
