// Ce que fait le visage pendant un texte : bouche, regard et mot en cours, datés.
// Rang des bouches et des regards sur la feuille.
export const FORMES = { fermee: 0, entrouverte: 1, ouverte: 2, ronde: 3, etiree: 4 };
export const REGARDS = { droit: 0, mi: 1, clos: 2, leve: 3 };

const LETTRE = 62, MOT = 45, VIRGULE = 230, PHRASE = 420, TENUE = 85;
const nue = (c) => c.normalize("NFD")[0].toLowerCase();
export function forme(c) {
  const l = nue(c);
  if ("mbp".includes(l)) return FORMES.fermee;
  if ("a".includes(l)) return FORMES.ouverte;
  if ("ouw".includes(l)) return FORMES.ronde;
  if ("eiy".includes(l)) return FORMES.etiree;
  return /[a-z0-9]/.test(l) ? FORMES.entrouverte : undefined;
}
// mots : textes dans l’ordre. Rend les changements de bouche, de regard et de mot, datés
// en millisecondes, puis la durée totale. rythme : au-dessus de 1, on parle plus vite.
export function partition(mots, rythme = 1) {
  const suite = [];
  let t = 150;
  mots.forEach((mot, k) => {
    // Les derniers mots d’une question se disent sourcils levés.
    const fin = mots.slice(k, k + 4).findIndex((m) => /[.!?…]/.test(m));
    suite.push({ t, mot: k, regard: fin >= 0 && mots[k + fin].includes("?") ? REGARDS.leve : REGARDS.droit });
    let avant, tenue = -TENUE;
    for (const c of mot) {
      const f = forme(c);
      if (f === undefined) continue;
      if (f !== avant && t - tenue >= TENUE) {
        suite.push({ t, forme: f });
        avant = f;
        tenue = t;
      }
      t += LETTRE / rythme;
    }
    const pause = /[.!?…]/.test(mot) ? PHRASE : /[,;:]/.test(mot) ? VIRGULE : 0;
    if (pause) suite.push({ t, forme: FORMES.fermee });
    t += (pause || MOT) / rythme;
  });
  suite.push({ t, forme: FORMES.fermee, regard: REGARDS.droit });
  return { suite, duree: t };
}
// Dite en salle de veille, tant que la nuit n’est pas jouée.
export const ACCUEIL = { qui: "La colonelle", texte: "Vous n’aurez jamais la vérité, seulement des mesures. Dites-moi ce que vous supposez en les utilisant." };
