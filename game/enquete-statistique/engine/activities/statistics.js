import { pick, random } from "../../../commun/engine/random.js";

export const percent = (alpha) => String(alpha * 100).replace(".", ",") + " %";
// Le tirage du seuil ne consomme aucun nombre du flux des observations.
export function statisticalDraw(params, draw) {
  return ({ seed, alpha }) => {
    const { alphas } = params;
    alpha ??= pick(random(seed + "/seuil"), alphas);
    return { ...draw(random(seed), alpha), alpha };
  };
}

export function statisticalSheet(params, { degrees = true } = {}) {
  return {
    threshold: percent(params.alpha),
    discussion:
      "Que permet d’affirmer la p-valeur ? Que changerait un autre effectif ?",
    methodPrompt: "Quel test statistique utiliseriez-vous ?",
    // Le format des p-valeurs est indiqué dans le champ (« Entre 0 et 1 »),
    // pour que la fiche tienne sur un écran (décision D18).
    guidance: "",
    precision: degrees
      ? " Indiquez les degrés de liberté en nombres entiers."
      : "",
  };
}
