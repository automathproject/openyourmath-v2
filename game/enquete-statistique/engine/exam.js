import bank from "./qcm.json" with { type: "json" };

// Une variante par groupe. Le tirage est figé dans la séance, même si la
// banque change entre deux déploiements.
const keys = ["A", "B", "C", "D"];
export function pools(questions) {
  const groups = Array.from({ length: 15 }, () => []);
  const ids = new Set();
  const text = (s) => typeof s === "string" && s.trim().length;
  for (const q of questions) {
    if (
      !text(q.id) ||
      ids.has(q.id) ||
      ![1, 2, 3].includes(q.dossier) ||
      ![1, 2, 3, 4, 5].includes(q.groupe) ||
      !text(q.question) ||
      !text(q.explication) ||
      !keys.includes(q.reponse) ||
      !keys.every((k) => text(q.choix?.[k])) ||
      new Set(keys.map((k) => q.choix[k].trim())).size !== 4
    )
      throw Error("QCM invalide ou dupliqué · " + q.id);
    ids.add(q.id);
    groups[(q.dossier - 1) * 5 + q.groupe - 1].push(q);
  }
  if (groups.some((g) => !g.length))
    throw Error("Chaque dossier doit avoir cinq groupes de QCM.");
  return groups;
}
const groups = pools(bank);
const index = (n) =>
  Math.floor((crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32) * n);
export function drawExam() {
  return groups.map((g) => g[index(g.length)]);
}
function shuffle() {
  const order = [...keys];
  for (let j = order.length - 1; j > 0; j--) {
    const k = index(j + 1);
    [order[j], order[k]] = [order[k], order[j]];
  }
  return order;
}
export function makeExam(questions, i) {
  return questions.slice((i - 1) * 5, i * 5).map((q) => {
    const order = shuffle();
    // Les textes sont déjà figés dans la séance. Seul l’ordre est individuel.
    return { id: q.id, order, correct: order.indexOf(q.reponse) };
  });
}
export function submitExam(c, q, at) {
  const item = c.exam?.find((x) => !x.result);
  if (!c.result || !item || item.id !== q.id)
    throw Error("Question déjà traitée ou indisponible.");
  if (!Number.isInteger(q.choice) || q.choice < 0 || q.choice >= keys.length)
    throw Error("Sélectionnez une réponse.");
  item.result = {
    choice: q.choice,
    at,
    delta: q.choice === item.correct ? 5 : 0,
  };
}
// Les séances antérieures contiennent encore les textes dans chaque copie.
function questionFor(item, questions) {
  if (item.options) return item;
  const q = questions.find((question) => question.id === item.id);
  return {
    ...item,
    question: q.question,
    options: item.order.map((key) => q.choix[key]),
    explanation: q.explication,
  };
}
export function examView(items, active, questions) {
  const history = items
    .filter((x) => x.result)
    .map((item) => questionFor(item, questions))
    .map((x) => ({
      id: x.id,
      question: x.question,
      selected: x.options[x.result.choice],
      correct: x.options[x.correct],
      explanation: x.explanation,
      delta: x.result.delta,
    }));
  const pending = active && items[history.length];
  const next = pending && questionFor(pending, questions);
  return {
    history,
    total: items.length,
    points: history.reduce((s, x) => s + x.delta, 0),
    next: next
      ? { id: next.id, question: next.question, options: next.options }
      : null,
  };
}
