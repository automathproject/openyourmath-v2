// L’écran du bilan d’un défi et ses exports. Les droits se jouent sur le serveur :
// ce module affiche ce qu’il reçoit.
import { esc } from "../forms.js";
import { csv } from "./export.js";

export const marks = {
  first: ["Juste du premier coup", "✓"],
  later: ["Juste ensuite", "✓"],
  missed: ["Manquée", "✗"],
  pending: ["En cours", "…"],
  given: ["Méthode reçue", "→"],
};
const kinds = ["first", "later", "missed"];
const total = (q) => kinds.reduce((n, k) => n + q[k], 0);
const part = (q, k) => Math.round((100 * q[k]) / total(q));
const count = (n, word) => `${n} ${word}${n > 1 ? "s" : ""}`;
const mark = (m, label) =>
  `<i class="defi-marque ${m}" role="img" aria-label="${esc(label)}" title="${esc(label)}">${marks[m][1]}</i>`;

function groups(questions) {
  const all = new Map();
  for (const q of questions) all.set(q.group, [...(all.get(q.group) ?? []), q]);
  return [...all];
}
function question(q, k, format, full) {
  const n = total(q);
  const rest = [q.pending && `${q.pending} en cours`, q.given && `${q.given} avec la méthode reçue`].filter(Boolean).join(" · ");
  return `<li><p><b>${k + 1}. ${format(q.title)}</b></p>${q.note ? `<small>${esc(q.note)}</small>` : ""}
${n ? `<span class="defi-part" aria-hidden="true">${kinds.map((x) => `<i class="${x}" style="flex:${q[x]}"></i>`).join("")}</span>` : ""}
<small>${n ? `${part(q, "first")} % du premier coup${q.later ? `, ${part(q, "later")} % ensuite` : ""}, ${part(q, "missed")} % manquée · ${count(n, "réponse")}` : full ? "Aucune réponse définitive" : "Pas encore de réponse définitive"}${rest ? " · " + rest : ""}</small>
${q.errors?.length ? `<p>Erreurs les plus fréquentes</p><ul>${q.errors.map((e) => `<li>${format(e.text)} <small>(${count(e.n, "joueur")})</small></li>`).join("")}</ul>` : ""}
${q.solution ? `<details><summary>Réponse attendue</summary><p>${format(q.solution)}</p></details>` : q.varies ? "<small>Les données changent d’un joueur à l’autre : voir les réponses par joueur.</small>" : ""}</li>`;
}
function player(report, p, format) {
  const answers = report.answers[p.id] ?? {};
  const done = groups(report.questions).map(([group, list]) => [group, list.filter((q) => answers[q.id])]).filter(([, list]) => list.length);
  if (!done.length) return "<p>Ce joueur n’a donné aucune réponse.</p>";
  return done.map(([group, list]) => `<h4>${esc(group)}</h4><ul class="defi-reponses">${list.map((q) => {
    const a = answers[q.id];
    return `<li>${mark(a.mark, marks[a.mark][0])}<div><p>${format(q.title)}</p>${a.tries.map((t) => `<p class="${t.ok ? "ok" : "ko"}">${t.ok ? "✓" : "✗"} ${format(t.text)}</p>`).join("")}${a.solution && a.mark === "missed" ? `<small>Attendu : ${format(a.solution)}</small>` : ""}</div></li>`;
  }).join("")}</ul>`).join("");
}

// Où en est chaque joueur : une colonne par partie. Un titre numéroté garde son numéro.
export function followView(progress, board, live) {
  const heads = progress.groups.map(({ title }, k) => title.match(/^(\d+)\./)?.[1] ?? k + 1);
  const cell = (x, k) => {
    const { title, total } = progress.groups[k], full = x.done >= total;
    const label = !x.started ? "pas commencé" : full ? "terminé" : `${x.done} sur ${total}`;
    return `<td class="${full ? "fini" : x.started ? "encours" : ""}" title="${esc(`${title} : ${label}`)}">${!x.started ? "·" : full ? "✓" : `${x.done}/${total}`}</td>`;
  };
  // Un joueur arrivé depuis la dernière lecture n’a pas encore sa ligne.
  const rows = board.filter((p) => progress.players[p.id]);
  return `${rows.length ? `<div class="defi-defile" tabindex="0" role="region" aria-label="Avancée par joueur"><table class="defi-suivi"><thead><tr><th>Joueur</th><th>Points</th>${heads.map((h, k) => `<th title="${esc(progress.groups[k].title)}">${h}</th>`).join("")}</tr></thead><tbody>${rows.map((p) => `<tr><th scope="row">${live ? `<button type="button" class="plain" data-defi="person:${esc(p.id)}">${esc(p.name)}</button>` : esc(p.name)}</th><td>${p.score.toLocaleString("fr-FR").replace("-", "−")}</td>${progress.players[p.id].map(cell).join("")}</tr>`).join("")}</tbody></table></div>
<p class="defi-note">3/8 : questions terminées, justes ou non. ✓ : partie terminée. · : pas commencée.</p>
<p class="defi-note">${progress.groups.map(({ title }, k) => (/^\d+\./.test(title) ? esc(title) : `${heads[k]}. ${esc(title)}`)).join(" · ")}</p>` : "<p>Aucun joueur pour l’instant.</p>"}`;
}

// board : le classement du défi, pour nommer les joueurs et garder son ordre.
export function reportView(report, board, selected, format = esc) {
  const full = report.access === "full";
  const answered = report.questions.filter(total);
  const chosen = board.find((p) => p.id === selected);
  return `<p>${count(report.players, "joueur")} · ${answered.length} question${answered.length > 1 ? "s" : ""} avec réponse, sur ${report.questions.length}. ${full ? "" : "Bilan provisoire : les solutions et les réponses s’ouvrent à la fin du défi."}</p>
<p class="defi-actions">${full ? `<button type="button" data-defi="csvAnswers">Exporter les réponses (CSV)</button><button type="button" data-defi="csvResults">Exporter les résultats (CSV)</button>` : '<button type="button" data-defi="report">Actualiser</button>'}</p>
<h3>Par question</h3>${groups(report.questions).map(([group, list], k) => {
    const all = list.reduce((sum, q) => { for (const x of kinds) sum[x] += q[x]; return sum; }, { first: 0, later: 0, missed: 0 });
    return `<details class="defi-groupe-${k}"><summary><b>${esc(group)}</b> <small>${total(all) ? `${part(all, "first")} % du premier coup, ${part(all, "missed")} % manquées` : full ? "Aucune réponse définitive" : "Pas encore de réponse"}</small></summary><ol class="defi-questions">${list.map((q, n) => question(q, n, format, full)).join("")}</ol></details>`;
  }).join("")}
${full && board.length ? `<h3>Par joueur</h3><label>Joueur<select data-defi="reportPlayer"><option value="">Choisir un joueur</option>${board.map((p) => `<option value="${esc(p.id)}" ${p.id === selected ? "selected" : ""}>${esc(`${p.rank}. ${p.name}`)}</option>`).join("")}</select></label>${chosen ? player(report, chosen, format) : ""}
<p class="defi-note">Cette partie montre les réponses avec les pseudonymes. Évitez de la projeter.</p>` : ""}`;
}

// Une réponse numérique reste un nombre dans le tableur.
const cell = (text = "") => (/^-?\d+(,\d+)?$/.test(text) ? Number(text.replace(",", ".")) : text);
const head = (p) => [p.rank, p.name, p.team ?? "", p.score];
// Une ligne par joueur et par question : de quoi filtrer ou croiser dans un tableur.
export function answerRows(report, board) {
  const most = Math.max(1, ...Object.values(report.answers).flatMap((a) => Object.values(a).map((x) => x.tries.length)));
  const tries = Array.from({ length: most }, (_, k) => k);
  return [
    ["Rang", "Joueur", "Équipe", "Points", "Partie", "N°", "Question", "Résultat", ...tries.map((k) => `Réponse ${k + 1}`), "Réponse attendue"],
    ...board.flatMap((p) => groups(report.questions).flatMap(([group, list]) => list.flatMap((q, n) => {
      const a = report.answers[p.id]?.[q.id];
      return a ? [[...head(p), group, n + 1, q.title, marks[a.mark][0], ...tries.map((k) => cell(a.tries[k]?.text)), cell(a.solution)]] : [];
    }))),
  ];
}
// Une ligne par joueur, une colonne par question : 1, 2 ou 0 pour juste du premier
// coup, juste ensuite ou manquée ; vide sans réponse définitive.
export function resultRows(report, board) {
  const value = { first: 1, later: 2, missed: 0 };
  const columns = groups(report.questions).flatMap(([group, list]) => list.map((q, n) => [q.id, `${group} · ${n + 1}`]));
  return [
    ["Rang", "Joueur", "Équipe", "Points", ...columns.map(([, label]) => label)],
    ...board.map((p) => [...head(p), ...columns.map(([id]) => value[report.answers[p.id]?.[id]?.mark] ?? "")]),
  ];
}
export const download = (report, board, code, kind) =>
  kind === "csvResults"
    ? csv(resultRows(report, board), `defi-${code}-resultats`)
    : csv(answerRows(report, board), `defi-${code}-reponses`);
