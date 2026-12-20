// Distribution des voix Piper (https://github.com/OHF-Voice/piper1-gpl),
// une par personnage : le sergent garde la même voix dans les trois lieux.
// model : voix de rhasspy/piper-voices ; speaker : locuteur d'une voix à
// plusieurs locuteurs ; length : lenteur relative (1 = débit du modèle).
// Les locuteurs MLS ont été présélectionnés par leur hauteur moyenne (voix
// graves vers 100 à 140 Hz, aiguës vers 170 à 250 Hz) et un débit moyen.
// fr_FR-gilles-low est écartée : il lui manque le phonème des voyelles
// nasales. Licences des voix : voir public/voices/CREDITS.md.
const siwis = { model: "fr_FR-siwis-medium" };
const upmc = (speaker) => ({ model: "fr_FR-upmc-medium", speaker });
const mls = (speaker) => ({ model: "fr_FR-mls-medium", speaker });

// Pour chaque personnage, la voix retenue en premier, puis les autres
// candidates proposées à l'écoute (--audition).
export const candidates = {
  colonel: [{ ...siwis, length: 1.05 }, upmc("jessica"), mls("1649")],
  sergeant: [upmc("pierre"), mls("7377"), mls("3190")],
  corporal: [mls("12512"), mls("9121"), mls("3344")],
  radio: [mls("2284"), mls("6856"), mls("66")],
  analyst: [upmc("jessica"), mls("3060"), mls("12501")],
};
export const cast = Object.fromEntries(
  Object.entries(candidates).map(([who, [voice]]) => [who, voice]),
);
