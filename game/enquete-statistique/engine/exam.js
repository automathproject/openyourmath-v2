import { pick, shuffled } from "../../commun/engine/random.js";

// Une variante par groupe. Le tirage est figé dans la séance, même si la
// banque change entre deux déploiements.
const keys = ["A", "B", "C", "D"];
export function pools(questions, plan) {
  const groups = new Map();
  for (const [dossier, numbers] of plan)
    for (const n of numbers) groups.set(dossier + "/" + n, []);
  const ids = new Set();
  const text = (s) => typeof s === "string" && s.trim().length;
  for (const q of questions) {
    const group = groups.get(q.dossier + "/" + q.groupe);
    if (
      !text(q.id) ||
      ids.has(q.id) ||
      !Number.isInteger(q.dossier) ||
      !Number.isInteger(q.groupe) ||
      !group ||
      !text(q.question) ||
      !text(q.explication) ||
      !keys.includes(q.reponse) ||
      !keys.every((k) => text(q.choix?.[k])) ||
      new Set(keys.map((k) => q.choix[k].trim())).size !== 4
    )
      throw Error("QCM invalide ou dupliqué · " + q.id);
    ids.add(q.id);
    group.push(q);
  }
  const result = [...groups.values()];
  if (result.some((g) => !g.length)) throw Error("Groupe de QCM manquant.");
  return result;
}
// Les variantes et l’ordre des choix restent indépendants des graines des exercices.
const examRandom = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
export function drawExam(groups) {
  return groups.map((group) => pick(examRandom, group));
}
export function makeExam(questions, i) {
  return questions
    .filter((q) => q.dossier === i)
    .map((q) => {
      const order = shuffled(examRandom, keys);
      // Les textes sont déjà figés dans la séance. Seul l’ordre est individuel.
      return { id: q.id, order, correct: order.indexOf(q.reponse) };
    });
}
export function submitExam(c, q, at, points) {
  const item = c.exam?.find((x) => !x.result);
  if (!c.result || !item || item.id !== q.id)
    throw Error("Question déjà traitée ou indisponible.");
  if (!Number.isInteger(q.choice) || q.choice < 0 || q.choice >= keys.length)
    throw Error("Sélectionnez une réponse.");
  item.result = {
    choice: q.choice,
    at,
    delta: q.choice === item.correct ? points : 0,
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
