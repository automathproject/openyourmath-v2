// Les mesures d’essai : avant un pari, le joueur mesure une cible dont il connaît la
// distance, autant de fois qu’il veut. Chaque mesure coûte des points. Elles sont tirées
// à l’avance sur le serveur, et ne sortent d’ici qu’une fois prises.
import { must } from "../../commun/engine/index.js";

// Le centre est la vraie distance, connue : on divise par n.
export const ecartType = (v, centre) => Math.sqrt(v.reduce((s, x) => s + (x - centre) ** 2, 0) / v.length);

// data.releve : les mesures tirées ; data.prises : combien le joueur en a pris.
export function essais({ distance, prix }) {
  const lire = (data) => data.releve?.slice(0, data.prises ?? 0) ?? [];
  return {
    distance,
    prix,
    lire,
    cout: (data) => prix * lire(data).length,
    publier(data) {
      const valeurs = lire(data);
      return {
        distance,
        prix,
        valeurs,
        ecart: valeurs.length ? ecartType(valeurs, distance) : undefined,
        reste: data.releve.length - valeurs.length,
        rang: valeurs.length + 1,
      };
    },
    // rang : un double envoi ne prend pas deux mesures.
    prendre(data, rang) {
      const { rang: attendu, reste } = this.publier(data);
      must(rang === attendu, "Cette mesure est déjà enregistrée.");
      must(reste, "Vous avez pris toutes les mesures d’essai.");
      return attendu;
    },
  };
}
