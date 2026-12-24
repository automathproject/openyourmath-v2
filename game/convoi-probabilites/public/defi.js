// Ce que l’interface des défis affiche pour ce jeu. Un test compare ces titres à ceux du moteur.
export const MISSIONS = [
  ["balises", "Les balises"],
  ["barrage", "Le barrage"],
  ["faisceau", "Le faisceau"],
  ["cible", "La cible"],
  ["depart", "L’heure de départ"],
  ["simulateur", "Le simulateur"],
  ["pont", "Le pont"],
  ["menteur", "Le capteur menteur"],
  ["appareil", "L’appareil de remplacement"],
  ["materiel", "L’état du matériel"],
  ["croissant", "Le croissant"],
].map(([id, titre], k) => ({ id, title: `${k + 1}. ${titre}` }));
export const MOTS = {
  contents: "Missions à jouer",
  progress: "Étapes",
  tie: "À égalité de points, le moins d’erreurs l’emporte.",
  gift: "L’indication est la méthode de l’adjudante, jamais la réponse. Elle ne coûte pas le bonus de rapidité à ce joueur.",
  open: { note: "Le bonus de rapidité compte les pauses : finissez en une fois une mission commencée." },
};
