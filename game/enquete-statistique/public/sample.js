import { fr, val } from "./kit/forms.js";

export function sample(c, data, button) {
  // Paramètres publics du dossier, fournis par le serveur (engine/activities/batch.js).
  const { power: powers, sizes, defective, sigma } = c.params,
    n = c.values.length,
    power = powers[n],
    { cost, truth, fine2 } = data.rules;
  const canBuy =
    n < sizes.max &&
    !c.result &&
    !c.retry &&
    data.remaining >= cost &&
    data.status === "live";
  return `<aside class="sample"><div class="row"><strong>${n} mesures sur ${sizes.max}</strong><span>Réserve · ${data.remaining} pts</span></div><div class="meter"><div style="width:${power}%"></div></div>
  <b>Puissance estimée à ${power} %</b> au seuil de ${c.sheet.threshold}, pour des lots simulés de moyenne ${defective} cm, avec une dispersion supposée de ${fr(sigma)} cm pour l’étalonnage. La dispersion de votre lot reste inconnue : estimez-la sur vos mesures.
  ${
    c.result
      ? ""
      : `<p>La réserve restante s’ajoute à votre score. Une décision conforme à la qualité réelle du lot rapporte ${truth} pts. Une erreur coûte ${fine2} pts.</p>
  ${
    canBuy
      ? `<p>À ${n + sizes.step} mesures, la puissance passe à ${powers[n + sizes.step]} %. Sur votre série, la p-valeur peut aussi bien monter que baisser.</p>
  ${button("buy", sizes.step + " mesures de plus · −" + cost + " pts", "Plus")}`
      : ""
  }`
  }
  </aside>`;
}
export function compareSteps(c) {
  if (!c.steps || c.steps.length < 2) return "";
  const { power: powers, defective, sigma } = c.params;
  const rise = c.steps.findIndex(
    (step, j) => j > 0 && step.p > c.steps[j - 1].p,
  );
  const example =
    rise > 0
      ? `Entre ${c.steps[rise - 1].n} et ${c.steps[rise].n} mesures, votre p-valeur a augmenté. Cela peut arriver même quand la puissance augmente.`
      : "Sur cette série, la p-valeur n’a pas augmenté. Une autre série aurait pu donner une hausse.";
  return `<h3>Évolution de votre échantillon</h3><div class="scroll"><table><thead><tr><th>Mesures</th><th>Puissance¹</th><th>p-valeur</th><th>Test à ${c.sheet.threshold}</th></tr></thead><tbody>${c.steps.map(({ n, p, decision }) => `<tr><td>${n}</td><td>${powers[n]} %</td><td>${val(p)}</td><td>${c.sheet.options.final[decision]}</td></tr>`).join("")}</tbody></table></div>
  <small>¹ Puissance estimée au seuil de ${c.sheet.threshold} pour des lots simulés de moyenne ${defective} cm, avec une dispersion supposée de ${fr(sigma)} cm pour l’étalonnage.</small>
  <p>${example} La puissance estime la fréquence de détection d’un dépassement réel pour des lots de moyenne ${defective} cm. La p-valeur dépend des mesures observées. Seule la dernière ligne compte pour votre test.</p>`;
}
