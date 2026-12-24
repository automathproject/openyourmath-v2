// Les personnages et les camions des joueurs, dessinés par script. Un calque par élément,
// tous au cadrage 460 × 460 des portraits du jeu : chaque choix se combine avec les autres.
const ENCRE = "#1d1815";
const TEINTS = {
  pale: { nom: "Très clair", peau: "#f4d0b4", ombre: "#dcab8b", creux: "#bf8a6c", lueur: "#fce3cf", levre: "#c47a70" },
  clair: { nom: "Clair", peau: "#e9b48c", ombre: "#cf9068", creux: "#b57650", lueur: "#f6cba6", levre: "#b8705f" },
  dore: { nom: "Doré", peau: "#dba56f", ombre: "#bd8450", creux: "#9d683b", lueur: "#ecc08d", levre: "#ab6552" },
  mat: { nom: "Mat", peau: "#c98f62", ombre: "#aa7048", creux: "#8d5836", lueur: "#dcaa7e", levre: "#a05c4a" },
  fonce: { nom: "Foncé", peau: "#8a5a3c", ombre: "#6c4229", creux: "#54301d", lueur: "#a47350", levre: "#7a4238" },
  ebene: { nom: "Très foncé", peau: "#63402c", ombre: "#4a2d1d", creux: "#372013", lueur: "#80573e", levre: "#6a3a34" },
};
// Chaque iris a un bord sombre et un éclat clair sous la pupille, pour rester lisible sur tous les teints.
const YEUX = {
  noir: { nom: "Brun foncé", base: "#3d2617", lueur: "#6b4629" },
  marron: { nom: "Marron", base: "#74492a", lueur: "#a87345" },
  noisette: { nom: "Noisette", base: "#8c6c2e", lueur: "#b9a04f" },
  vert: { nom: "Vert", base: "#4c8058", lueur: "#8dbb84" },
  bleu: { nom: "Bleu", base: "#3f7fae", lueur: "#8cc3e4" },
  gris: { nom: "Gris", base: "#74838e", lueur: "#b4c0c8" },
};
const COULEURS = {
  noir: { nom: "Noir", base: "#25232a", ombre: "#111014", lueur: "#555563", sourcil: "#17151a" },
  brun: { nom: "Brun", base: "#3f2a1d", ombre: "#23160e", lueur: "#75523a", sourcil: "#23160e" },
  chatain: { nom: "Châtain", base: "#7a5133", ombre: "#4f321d", lueur: "#ab7a50", sourcil: "#4a2f1c" },
  blond: { nom: "Blond", base: "#cda35a", ombre: "#97713a", lueur: "#ecd08f", sourcil: "#86622f" },
  roux: { nom: "Roux", base: "#ae4f22", ombre: "#772f12", lueur: "#dc8043", sourcil: "#743011" },
  gris: { nom: "Gris", base: "#a3a5aa", ombre: "#6f7279", lueur: "#d6d8db", sourcil: "#5f6167" },
};
let CHEVEUX = COULEURS.brun;
// Galons relevés sur les planches de l’armée de terre, arme à boutons dorés. Du bras vers le col.
const OR = "#f0b73c", LAINE = "#c0322d", ARGENT = "#eceae4";
const barres = (n) => Array.from({ length: n }, (_, k) => barre(10.5 * k - 14, OR)).join("");
const GRADES = {
  soldat: { nom: "Soldat", abrege: "SDT", galon: () => "" },
  premiere: { nom: "Première classe", abrege: "1CL", galon: () => chevrons([LAINE]) },
  caporal: { nom: "Caporal", abrege: "CPL", galon: () => chevrons([LAINE, LAINE]) },
  caporalchef: { nom: "Caporal-chef", abrege: "CCH", galon: () => chevrons([LAINE, LAINE, OR]) },
  sergent: { nom: "Sergent", abrege: "SGT", galon: () => chevrons([OR, OR]) },
  sergentchef: { nom: "Sergent-chef", abrege: "SCH", galon: () => chevrons([OR, OR, OR]) },
  adjudant: { nom: "Adjudant", abrege: "ADJ", galon: () => barre(-14, ARGENT, LAINE) },
  adjudantchef: { nom: "Adjudant-chef", abrege: "ADC", galon: () => barre(-14, OR, LAINE) },
  major: { nom: "Major", abrege: "MAJ", galon: () => barre(-14, OR, LAINE) + barre(-3.5, OR) },
  aspirant: { nom: "Aspirant", abrege: "ASP", galon: () => barre(-14, OR) + ["-8", "5"].map((y) => `<rect x="-18.5" y="${y}" width="9" height="3" fill="${ENCRE}"/>`).join("") },
  souslieutenant: { nom: "Sous-lieutenant", abrege: "SLT", galon: () => barres(1) },
  lieutenant: { nom: "Lieutenant", abrege: "LTN", galon: () => barres(2) },
  capitaine: { nom: "Capitaine", abrege: "CNE", galon: () => barres(3) },
  commandant: { nom: "Commandant", abrege: "CDT", galon: () => barres(4) },
};
const COIFFURES = { nu: "Crâne nu", ras: "Ras", degrade: "Dégradé", raie: "Raie de côté", boucles: "Bouclés", afro: "Afro court", courte: "Coupe courte", bas: "Chignon bas", chignon: "Chignon haut" };

const p = (d, fond, trait = 0, plus = "") => `<path d="${d}" fill="${fond}"${trait ? ` stroke="${ENCRE}" stroke-width="${trait}" stroke-linejoin="round" stroke-linecap="round"` : ""} ${plus}/>`;
const t = (d, l = 2, c = ENCRE, plus = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${l}" stroke-linecap="round" stroke-linejoin="round" ${plus}/>`;
const miroir = (s) => s + `<g transform="translate(460 0) scale(-1 1)">${s}</g>`;
// Dans le repère de la patte d’épaule : x va du col vers le bras.
const barre = (x, c, filet) => `<rect x="${x - 4}" y="-14" width="8" height="28" fill="${c}" stroke="${ENCRE}" stroke-width="1"/>${filet ? `<rect x="${x - 1.2}" y="-14" width="2.4" height="28" fill="${filet}"/>` : ""}`;
const chevrons = (l) => l.map((c, k) => `<path d="M${11 * k - 18} -13l10 13l-10 13h7l10 -13l-10 -13z" fill="${c}" stroke="${ENCRE}" stroke-width="1"/>`).join("");

// Des mèches réparties entre deux courbes : points de départ, d’arrivée et de contrôle.
const meches = (n, f, l, c) => Array.from({ length: n }, (_, k) => t(f(k / (n - 1)), l * (0.7 + 0.6 * ((k * 7) % 5) / 5), c)).join("");
const mix = (a, b, u) => a + (b - a) * u;

function corps() {
  const veste = "#7d6656", vesteO = "#5f4c40", vesteL = "#94796a";
  return miroir(`${p("M-4 464V404C6 380 34 366 92 344L164 304C176 356 200 412 226 464Z", veste, 3)}
${p("M-4 464V398C22 404 36 428 40 464Z", vesteO, 0, 'opacity=".7"')}${t("M42 464C41 444 36 428 27 414", 2.2)}`)
  + p("M190 372H270L252 464H208Z", "#d9d3bf")
  + miroir(p("M172 292L158 318L206 404L231 372Z", "#d9d3bf", 2.6) + p("M172 296L168 316L212 380L231 372Z", "#bdb49c"))
  + p("M207 464L221 398H239L253 464Z", "#23242a", 2.4) + p("M213 374L230 368L247 374L250 390L240 402H220L210 390Z", "#2e3037", 2.4) + t("M226 404L220 460M236 384L240 398", 1.4, "#4c4f59")
  + miroir(`${p("M164 303C140 318 126 344 123 372L166 384L150 402L212 464H226C200 412 176 356 164 303Z", vesteL, 2.8)}${p("M166 384L150 402L212 464H222C196 440 176 412 166 384Z", veste)}${t("M123 372L166 384L150 402L212 464", 2.4)}
<g transform="translate(150 376)"><circle r="6.4" cy="5" fill="#e5a92f" stroke="${ENCRE}" stroke-width="1.4"/><path d="M-4 -1C-6 -8 -2 -9 -1 -15C2 -11 6 -8 4 -1Z" fill="#ffd261" stroke="${ENCRE}" stroke-width="1.2"/></g>`);
}
const pattes = (grade) => miroir(`<g transform="translate(74 363) rotate(-22)">${p("M-56 -15H44C54 -15 58 -6 58 0S54 15 44 15H-56Z", "#24262d", 2.6)}${t("M-52 -11H44C51 -11 54 -5 54 0", 1.2, "#4a4e59")}<circle cx="42" r="5" fill="#e5a92f" stroke="${ENCRE}" stroke-width="1.3"/><g transform="translate(-22 0)">${GRADES[grade].galon()}</g></g>`);

// Six visages. Le haut du crâne est commun, pour que toutes les coiffures aillent à tous.
// a : pommettes, b et yb : angle de la mâchoire, m et yc : menton.
const VISAGES = {
  v1: { a: 75, b: 66, yb: 244, m: 17, yc: 293, oeil: [1, 1, 0], nez: [1, 1], sourcil: "plein", bouche: "neutre", joues: 1 },
  v2: { a: 80, b: 73, yb: 240, m: 25, yc: 286, oeil: [1.04, 1.16, 1], nez: [0.95, 0.88], sourcil: "arque", bouche: "franc", jeune: 1, taches: 1 },
  v3: { a: 77, b: 72, yb: 252, m: 31, yc: 296, oeil: [0.94, 0.86, 0], nez: [1.16, 1.04], sourcil: "epais", bouche: "coin", joues: 0.6 },
  v4: { a: 72, b: 60, yb: 248, m: 15, yc: 302, oeil: [0.98, 0.94, -1], nez: [0.88, 1.16], sourcil: "fin", bouche: "sourire", joues: 1, rides: 0.5 },
  v5: { a: 77, b: 63, yb: 240, m: 11, yc: 291, oeil: [1.08, 0.84, 2], nez: [1.02, 0.92], sourcil: "droit", bouche: "sourire", jeune: 1, lisse: 1 },
  v6: { a: 76, b: 69, yb: 248, m: 24, yc: 297, oeil: [0.95, 0.88, 0], nez: [1.12, 1.1], sourcil: "plein", bouche: "pleine", joues: 0.8, rides: 1 },
};
const SOURCILS = {
  plein: "M165 145C176 129 200 126 219 139L217 144C200 137 182 138 167 147Z",
  arque: "M166 143C176 123 198 119 217 134L216 138C199 128 181 131 168 145Z",
  epais: "M163 146C172 129 200 127 220 137L219 146C200 140 182 140 166 150Z",
  fin: "M166 142C178 126 200 125 218 137L217 140C200 131 180 133 167 144Z",
  droit: "M165 141C180 131 202 130 219 137L218 142C202 138 182 138 167 145Z",
};
const BOUCHES = {
  neutre: (c) => p("M203 242C213 236 222 233 230 237C238 233 247 236 257 242C246 243 238 244 230 244S214 243 203 242Z", c.levre) + p("M206 243C216 257 244 257 254 243C246 245 238 245 230 245S214 245 206 243Z", c.levre) + t("M202 242C212 240 222 243 230 243.5C238 243 248 240 258 242", 2.4) + t("M214 259C224 263 236 263 246 259", 1.6, c.creux),
  pleine: (c) => p("M202 242C212 232 222 228 230 233C238 228 248 232 258 242C246 244 238 245 230 245S214 244 202 242Z", c.levre) + p("M205 243C214 262 246 262 255 243C246 246 238 246 230 246S214 246 205 243Z", c.levre) + p("M217 250C224 254 236 254 243 250C238 257 222 257 217 250Z", c.lueur, 0, 'opacity=".45"') + t("M200 241C212 242 222 244 230 244.5C238 244 248 242 260 241", 2.4) + t("M214 264C224 268 236 268 246 264", 1.6, c.creux),
  sourire: (c) => p("M201 240C212 237 222 234 230 238C238 234 248 237 259 240C248 246 238 248 230 248S212 246 201 240Z", c.levre) + p("M206 244C216 260 244 260 254 244C246 249 238 250 230 250S214 249 206 244Z", c.levre) + t("M197 237C200 240 212 248 230 248S260 240 263 237", 2.4) + t("M215 262C224 266 236 266 245 262", 1.6, c.creux) + miroir(t("M194 233C192 237 193 241 196 243", 1.6, c.creux)),
  coin: (c) => p("M205 243C214 239 223 237 230 240C238 236 247 237 258 239C248 244 238 245 230 245S214 245 205 243Z", c.levre) + p("M208 245C217 255 243 255 253 242C246 246 238 247 230 247S215 247 208 245Z", c.levre) + t("M202 243C212 246 222 246 232 245C244 244 254 240 261 235", 2.5) + t("M264 230C267 234 267 239 264 242M216 258C225 261 236 261 244 257", 1.6, c.creux),
  franc: (c) => p("M200 237C212 241 248 241 260 237C254 252 244 258 230 258S206 252 200 237Z", "#6b2a28", 2.2) + p("M203 239.5C215 243 245 243 257 239.5C252 249 244 252 230 252S208 249 203 239.5Z", "#f7f2ea") + p("M201 236C212 232 222 231 230 234C238 231 248 232 259 236C248 241 212 241 201 236Z", c.levre) + p("M207 252C216 268 244 268 253 252C244 259 216 259 207 252Z", c.levre) + t("M198 236C210 241 250 241 262 236", 2.3) + t("M216 268C225 271 235 271 244 268", 1.5, c.creux) + miroir(t("M194 231C191 235 192 240 195 243", 1.6, c.creux)),
};
let numero = 0;
function dessinTete(c, v, sorte) {
  const { a, b, yb, m, yc } = v, G = (x) => +(230 - x).toFixed(1), D = (x) => +(230 + x).toFixed(1), id = `visage${numero++}`;
  // Tangente commune à l’angle de la mâchoire : le contour reste lisse des pommettes au menton.
  const n = Math.hypot(a - m, yc - 206), tx = (a - m) / n, ty = (yc - 206) / n, h = yb - 206;
  const cotes = [[a + 2, 180], [a, 206], [a - 0.5, 206 + 0.4 * h], [b + 0.45 * h * tx, yb - 0.45 * h * ty], [b, yb], [b - 26 * tx, yb + 26 * ty], [m * 1.5, yc]].map(([x, y]) => [x, +y.toFixed(1)]);
  const [q0, q1, q2, q3, q4, q5, q6] = cotes, d = ([x, y]) => `${D(x)} ${y}`, g = ([x, y]) => `${G(x)} ${y}`;
  const contour = `M151 126C150 86 178 60 230 58C282 60 310 86 309 126C310 156 ${d(q0)} ${d(q1)}C${d(q2)} ${d(q3)} ${d(q4)}C${d(q5)} ${d(q6)} 230 ${yc}C${g(q6)} ${g(q5)} ${g(q4)}C${g(q3)} ${g(q2)} ${g(q1)}C${g(q0)} 150 156 151 126Z`;
  const dy = (yc - 293) * 0.55, [nl, nh] = v.nez, [poils, moustache] = barbe(sorte, dy, 150 + 67 * nh, yc);
  const cou = p("M174 240L171 314C186 348 212 368 230 376C248 368 274 348 289 314L286 240Z", c.peau, 2.8)
    + p("M175 250H285L288 300C262 330 246 334 230 334S198 330 173 304Z", c.ombre)
    + t("M206 336C214 350 222 360 229 368M254 336C248 348 240 358 234 364", 1.6, c.creux);
  const oreilles = miroir(`${p("M166 152C142 139 131 148 133 169C135 189 145 204 168 199Z", c.peau, 2.6)}${p("M158 159C144 153 139 160 141 171C143 183 148 191 160 191Z", c.ombre)}${t("M151 161C144 157 140 166 144 176M152 176C148 178 148 184 153 188", 1.5, c.creux)}`);
  const ombres = miroir(p(`M140 126H153C154 165 ${G(a - 13)} 190 ${G(a - 16)} 216C${G(b - 12)} ${yb} ${G(m + 14)} ${yc - 14} 230 ${yc - 3}V${yc + 8}H140Z`, c.ombre)
      + (v.joues ? p(`M${G(a - 7)} 206C${G(a - 18)} 214 ${G(a - 24)} 224 ${G(a - 28)} 240C${G(a - 20)} 236 ${G(a - 10)} 226 ${G(a - 7)} 206Z`, c.creux, 0, `opacity="${0.5 * v.joues}"`) : "")
      + (v.lisse ? "" : p("M176 150C186 142 206 142 216 152C214 146 206 137 194 137S178 142 176 150Z", c.ombre))
      + p("M176 190C186 184 202 188 208 198C198 206 182 204 176 190Z", c.lueur, 0, `opacity="${v.jeune ? 0.6 : 0.35}"`))
    + p(`M196 ${yc - 25}C214 ${yc - 13} 246 ${yc - 13} 264 ${yc - 25}C254 ${yc - 7} 240 ${yc - 2} 230 ${yc - 2}S206 ${yc - 7} 196 ${yc - 25}Z`, c.ombre, 0, 'opacity=".7"')
    + p("M196 84C214 78 246 78 264 84C258 104 246 112 230 112S202 104 196 84Z", c.lueur, 0, 'opacity=".6"');
  // L’âge se lit aux plis : front, coin des yeux, dessous des yeux, sillons du nez à la bouche.
  const plis = (v.rides ? `<g opacity="${v.rides}">` + t("M196 110C212 106 248 106 264 110M202 120C216 117 244 117 258 120", 1.6, c.creux) + miroir(t("M166 158L158 153M165 163L156 163M166 168L158 172M180 176C190 181 202 180 209 175M204 207C194 214 189 224 189 234", 1.6, c.creux)) + t("M226 134V143M234 134V143", 1.5, c.creux) + "</g>" : "")
    + (v.jeune ? "" : miroir(t(`M184 ${226 + dy}C188 ${232 + dy} 190 ${240 + dy} 189 ${248 + dy}`, 1.3, c.creux)))
    + (v.taches ? miroir([[178, 188], [185, 193], [192, 187], [199, 194], [188, 200], [205, 188], [196, 202]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.7" fill="${c.creux}" opacity=".6"/>`).join("")) : "");
  const nez = `<g transform="translate(230 150) scale(${nl} ${nh}) translate(-230 -150)">${p("M223 152C221 172 219 188 212 200C209 208 215 214 222 212L230 217L238 212C245 214 251 208 248 200C243 192 240 186 239 176C240 190 236 200 230 201C224 200 222 176 223 152Z", c.ombre)}${p("M226 164C226 180 225 192 223 199C227 205 234 205 237 199C235 190 234 178 234 164Z", c.lueur, 0, 'opacity=".75"')}${miroir(t("M213 200C209 207 212 214 219 211", 2) + p("M216 210C219 206 225 207 227 212C223 214 219 213 216 210Z", ENCRE))}${t("M225 214C228 217 232 217 235 214", 1.6)}</g>`;
  return `${cou}${oreilles}${p(contour, c.peau)}<clipPath id="${id}"><path d="${contour}"/></clipPath><g clip-path="url(#${id})">${ombres}${poils}</g>${t(contour, 3)}${nez}${moustache}<g transform="translate(0 ${dy.toFixed(1)})">${BOUCHES[v.bouche](c)}</g>${plis}`;
}
function regard(c, v, yeux) {
  const [ex, ey, incline] = v.oeil, place = `translate(194 160) rotate(${incline * 2}) scale(${ex} ${ey}) translate(-194 -160)`;
  const reflet = (cx) => `<circle cx="${cx}" cy="156.5" r="2.1" fill="#fff"/>`;
  return miroir(`<g transform="${place}">${p("M173 162C181 149 204 148 214 162C204 170 184 171 173 162Z", "#f4eee4")}${p("M173 162C181 150 204 149 214 162C206 157 184 156 173 162Z", "#c9bcb0")}
<circle cx="194" cy="159.5" r="8.8" fill="${yeux.base}" stroke="${ENCRE}" stroke-width="1.4"/>${t("M188.6 162.5A6.2 6.2 0 0 0 199.4 162.5", 2.6, yeux.lueur)}<circle cx="194" cy="159.5" r="3.8" fill="${ENCRE}"/>
${p("M169 163C177 148 204 144 216 162C206 153 184 152 175 160Z", ENCRE)}${t("M178 167C188 172 202 171 211 165", 1.3)}${v.lisse ? "" : t("M178 148C188 141 202 142 210 148", 1.4, c.creux)}</g>
${p(SOURCILS[v.sourcil], CHEVEUX.sourcil, 0.8)}`) + reflet(197) + reflet(269);
}

const front = "M150 146C142 92 168 44 230 42C292 44 318 92 310 146C306 128 303 112 291 99C268 82 192 82 169 99C157 112 154 128 150 146Z";
// Des mèches intermédiaires entre deux courbes de Bézier [départ, contrôle, contrôle, arrivée].
const entre = (a, b, n, l, c) => meches(n, (u) => { const q = a.map((v, i) => mix(v, b[i], u).toFixed(1)); return `M${q[0]} ${q[1]}C${q.slice(2).join(" ")}`; }, l, c);
// Une boucle : un disque et deux arcs, l’un d’ombre, l’autre de lumière.
const boucle = (x, y, r, k) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(k * 67) % 360})">${t(`M${-0.62 * r} ${0.1 * r}A${0.62 * r} ${0.62 * r} 0 1 1 ${0.3 * r} ${0.54 * r}`, 1.8, CHEVEUX.ombre)}${t(`M${-0.25 * r} ${-0.15 * r}A${0.32 * r} ${0.32 * r} 0 0 1 ${0.3 * r} ${-0.1 * r}`, 1.8, CHEVEUX.lueur)}</g>`;
// Un contour bosselé autour d’une ellipse, de l’angle a à l’angle b.
const bosses = (cx, cy, rx, ry, a, b, n) => Array.from({ length: n }, (_, k) => { const s = a + ((b - a) * (k + 1)) / n, x = cx + rx * Math.cos(s), y = cy + ry * Math.sin(s), r = (Math.abs(b - a) * (rx + ry)) / 2 / n / 1.7; return `A${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}`; }).join("");
const depart = (cx, cy, rx, ry, a) => `M${(cx + rx * Math.cos(a)).toFixed(1)} ${(cy + ry * Math.sin(a)).toFixed(1)}`;
const tires = () => p(front, CHEVEUX.base, 2.8) + miroir(meches(9, (u) => `M${mix(156, 224, u)} ${mix(118, 80, u ** 0.45)}C${mix(156, 222, u)} ${mix(90, 66, u)} ${mix(184, 226, u)} ${mix(58, 50, u)} ${mix(206, 228, u)} 45`, 1.9, CHEVEUX.ombre) + meches(4, (u) => `M${mix(170, 214, u)} ${mix(90, 78, u)}C${mix(170, 214, u)} ${mix(76, 66, u)} ${mix(188, 218, u)} 60 ${mix(208, 224, u)} 48`, 2.2, CHEVEUX.lueur));
const coiffures = {
  nu: { devant: (c) => p("M186 74C200 64 226 61 246 66C232 70 204 76 192 86C186 86 183 80 186 74Z", c.lueur, 0, 'opacity=".9"') },
  ras: { devant: () => {
    let s = p("M150 150C143 98 164 50 230 47C296 50 317 98 310 150L304 140C305 118 300 104 290 96C284 88 270 92 260 86C244 82 216 82 200 86C190 92 176 88 170 96C160 104 155 118 156 140Z", CHEVEUX.base, 2.8);
    s += miroir(p("M151 146C147 116 154 92 168 78C162 96 160 116 157 138Z", CHEVEUX.ombre, 0, 'opacity=".8"'));
    // Brins courts, serrés sur les côtés, plus longs dessus.
    for (let k = 0; k < 96; k++) {
      const u = ((k * 37) % 96) / 95, v = ((k * 61) % 97) / 96, a = Math.PI * (1.06 + 0.88 * u), r = mix(0.74, 0.97, v);
      const x = 230 + 78 * r * Math.cos(a), y = 128 + 80 * r * Math.sin(a);
      if (y > (Math.abs(x - 230) < 48 ? 74 : 86)) continue;
      const l = 4 + 3 * -Math.sin(a), d = (x - 230) / 26;
      s += t(`M${x.toFixed(1)} ${y.toFixed(1)}l${(d * 0.9).toFixed(1)} ${(-l).toFixed(1)}`, 1.5, k % 3 ? CHEVEUX.ombre : CHEVEUX.lueur);
    }
    return s;
  } },
  degrade: { devant: () => miroir(p("M151 152C146 122 148 88 172 66L190 92C172 96 160 116 157 144Z", CHEVEUX.ombre, 2.6) + t("M154 128L157 122M153 112L157 105M157 98L162 92M163 104L167 98M164 84L169 79M170 92L175 87", 1.5, CHEVEUX.lueur))
    + p("M164 92C156 76 160 60 170 52L172 40L186 42L194 28L208 34L222 22L234 31L252 24L260 36L276 36L279 50C294 58 302 76 296 92C288 88 280 92 272 86L262 92L248 85L236 91L220 84L206 91L192 86C182 92 172 90 164 92Z", CHEVEUX.base, 2.8)
    + entre([174, 86, 166, 72, 170, 58, 180, 46], [282, 84, 288, 70, 280, 56, 268, 42], 11, 1.9, CHEVEUX.ombre) + entre([188, 78, 184, 66, 190, 52, 200, 40], [264, 78, 268, 64, 262, 50, 246, 34], 5, 2.3, CHEVEUX.lueur) },
  raie: { devant: () => p("M151 150C143 108 150 68 184 48C214 28 266 30 292 56C314 78 316 114 309 150C306 132 303 118 296 106C262 108 218 100 192 72C188 92 166 102 160 120C156 130 154 140 151 150Z", CHEVEUX.base, 2.8)
    + entre([196, 70, 216, 90, 256, 100, 294, 100], [196, 50, 236, 36, 286, 48, 306, 118], 9, 1.9, CHEVEUX.ombre) + entre([204, 66, 226, 74, 262, 80, 292, 88], [206, 54, 240, 46, 272, 52, 294, 74], 3, 2.6, CHEVEUX.lueur)
    + entre([184, 74, 178, 88, 164, 98, 156, 124], [182, 56, 164, 68, 152, 92, 153, 128], 4, 1.8, CHEVEUX.ombre) + t("M192 72C188 62 187 54 188 47", 2.4) },
  boucles: { devant: () => {
    const a = Math.PI * 1.02, b = Math.PI * 1.98;
    let s = p(`${depart(230, 122, 86, 84, a)}${bosses(230, 122, 86, 84, a, b, 11)}A13 13 0 0 1 301 122A13 13 0 0 1 283 104A13 13 0 0 1 262 93A15 15 0 0 1 238 89A15 15 0 0 1 214 90A13 13 0 0 1 192 95A13 13 0 0 1 172 107A13 13 0 0 1 157 124A12 12 0 0 1 ${(230 + 86 * Math.cos(a)).toFixed(1)} ${(122 + 84 * Math.sin(a)).toFixed(1)}Z`, CHEVEUX.base, 2.8);
    for (const [q, n] of [[0.9, 11], [0.66, 7]]) for (let k = 0; k < n; k++) { const w = Math.PI * mix(q > 0.8 ? 1.05 : 1.2, q > 0.8 ? 1.95 : 1.8, k / (n - 1)); s += boucle(230 + 84 * q * Math.cos(w), 122 + 82 * q * Math.sin(w), 11.5, k * 3 + n); }
    return s;
  } },
  afro: { devant: () => {
    const a = Math.PI * 0.98, b = Math.PI * 2.02;
    let s = p(`${depart(230, 128, 94, 100, a)}${bosses(230, 128, 94, 100, a, b, 19)}L310 152A15 15 0 0 0 303 128A15 15 0 0 0 289 107A15 15 0 0 0 268 94A16 16 0 0 0 243 87A16 16 0 0 0 217 87A16 16 0 0 0 192 94A15 15 0 0 0 171 107A15 15 0 0 0 157 128A15 15 0 0 0 150 152Z`, CHEVEUX.base, 2.8);
    for (let l = 0; l < 11; l++) for (let k = 0; k < 15; k++) {
      const x = 125 + 15 * k + (l % 2 ? 7.5 : 0), y = 30 + 12.5 * l;
      if (((x - 230) / 88) ** 2 + ((y - 128) / 93) ** 2 > 1 || ((x - 230) / 87) ** 2 + ((y - 168) / 91) ** 2 < 1 || y > 138) continue;
      s += boucle(x, y, 7, k * 5 + l * 3);
    }
    return s;
  } },
  courte: { devant: () => p("M149 166C138 112 148 66 188 46C222 28 276 34 298 64C318 92 318 130 311 166C304 158 300 144 299 126C292 112 284 100 274 88C256 112 214 128 172 124C164 134 160 150 158 168C154 172 150 172 149 166Z", CHEVEUX.base, 2.8)
    + entre([266, 82, 246, 104, 212, 118, 176, 118], [262, 50, 220, 38, 172, 56, 156, 108], 8, 1.9, CHEVEUX.ombre) + entre([156, 116, 150, 130, 151, 148, 152, 164], [166, 122, 158, 134, 156, 150, 155, 166], 2, 1.7, CHEVEUX.ombre) + entre([276, 82, 292, 98, 302, 118, 306, 150], [274, 54, 296, 62, 312, 92, 311, 146], 5, 1.9, CHEVEUX.ombre)
    + entre([254, 78, 234, 96, 206, 106, 180, 108], [250, 58, 222, 54, 188, 66, 168, 98], 3, 2.6, CHEVEUX.lueur) + t("M268 86C268 72 268 62 266 52", 2.2) },
  bas: {
    // Roulé sur la nuque, il dépasse d’un côté du cou.
    derriere: () => p("M166 226C140 216 118 234 120 258C122 284 150 294 172 280L186 240Z", CHEVEUX.base, 2.8) + t("M166 236C146 230 130 242 132 258M170 250C154 244 142 252 144 266M168 274C156 280 142 278 134 270", 2.1, CHEVEUX.ombre) + t("M158 232C142 230 128 240 127 254", 2.4, CHEVEUX.lueur),
    devant: () => p("M150 170C138 104 160 48 224 42C292 40 320 92 310 170C306 150 304 132 298 118C282 106 252 92 222 66C208 92 180 104 164 118C156 132 154 152 150 170Z", CHEVEUX.base, 2.8)
      + entre([218, 66, 202, 88, 176, 98, 160, 116], [220, 46, 170, 48, 146, 92, 150, 150], 7, 1.9, CHEVEUX.ombre) + entre([228, 66, 252, 88, 282, 100, 300, 114], [228, 46, 286, 48, 316, 92, 310, 150], 8, 1.9, CHEVEUX.ombre)
      + entre([214, 60, 188, 74, 168, 90, 158, 108], [214, 54, 182, 60, 162, 82, 153, 118], 2, 2.5, CHEVEUX.lueur) + entre([236, 62, 264, 78, 290, 92, 304, 118], [240, 54, 276, 62, 300, 84, 309, 126], 3, 2.5, CHEVEUX.lueur) + t("M222 66C222 58 223 50 224 43", 2.2),
  },
  chignon: { devant: () => tires()
    + p("M190 34C186 10 206 -2 230 -2S274 10 270 34C268 50 250 56 230 56S192 50 190 34Z", CHEVEUX.base, 2.8)
    + t("M198 40C200 18 224 8 244 14M206 48C212 26 236 18 256 26M222 52C230 38 248 32 264 38", 2.2, CHEVEUX.ombre) + t("M202 28C210 12 228 6 242 8M216 40C226 28 242 24 254 28", 2, CHEVEUX.lueur) + t("M196 48C212 56 248 56 264 48", 3.4, ENCRE) },
};
const LUNETTES = {
  aucune: { nom: "Aucune" },
  rondes: { nom: "Rondes", dessin: () => monture('<circle cx="194" cy="162" r="25"', "M219 158C225 153 235 153 241 158") },
  rectangles: { nom: "Rectangulaires", dessin: () => monture('<rect x="167" y="146" width="51" height="33" rx="7"', "M218 156C225 152 235 152 242 156") },
};
const monture = (verre, pont) => miroir(`${verre} fill="#eaf4ff" fill-opacity=".16" stroke="${ENCRE}" stroke-width="5"/>${verre} fill="none" stroke="#6d5a48" stroke-width="1.6"/>${t("M168 156L152 152", 4.4)}${t("M181 152L190 147", 2, "#fff", 'opacity=".6"')}`) + t(pont, 4.4) + t(pont, 1.4, "#6d5a48");
const BARBES = { aucune: "Aucune", moustache: "Moustache", courte: "Courte" };
// Barbe et moustache suivent la mâchoire et la bouche du visage choisi ; dy décale la bouche, bas est le dessous du nez.
function barbe(sorte, dy, bas, yc) {
  if (sorte === "aucune") return ["", ""];
  const h = Math.max(bas + 3, 223 + dy), y = 239 + dy;
  const moustache = p(`M230 ${h + 2}C216 ${h - 3} 203 ${h + 5} 193 ${y + 3}C206 ${y + 1} 220 ${y + 2} 230 ${y - 1}C240 ${y + 2} 254 ${y + 1} 267 ${y + 3}C257 ${h + 5} 244 ${h - 3} 230 ${h + 2}Z`, CHEVEUX.base, 1.8)
    + miroir([204, 211, 218, 225].map((x, k) => t(`M${x} ${h + 5 - k}L${x - 5 + k} ${y - 1}`, 1.4, k % 2 ? CHEVEUX.lueur : CHEVEUX.ombre)).join(""));
  if (sorte === "moustache") return ["", moustache];
  let brins = "";
  for (let l = 0; l < 9; l++) for (let k = 0; k < 17; k++) {
    const x = 150 + 10 * k + (l % 2 ? 5 : 0), yy = 214 + dy + 9.5 * l, e = Math.abs(x - 230);
    if (yy > yc - 5 || (e < 46 && yy < 262 + dy) || yy < 296 + dy - 0.9 * e - (e > 60 ? 40 : 0)) continue;
    brins += t(`M${x} ${yy}l${((230 - x) / 30).toFixed(1)} 6`, 1.4, (k + l) % 3 ? CHEVEUX.ombre : CHEVEUX.lueur);
  }
  return [p(`M140 190H164C166 214 174 234 188 ${240 + dy}C194 ${244 + dy} 198 ${254 + dy} 206 ${260 + dy}C216 ${264 + dy} 244 ${264 + dy} 254 ${260 + dy}C262 ${254 + dy} 266 ${244 + dy} 272 ${240 + dy}C286 234 294 214 296 190H320V330H140Z`, CHEVEUX.base, 1.8) + brins, moustache];
}
const badge = (x, y) => `<circle cx="${x}" cy="${y}" r="9" fill="#e5a92f" stroke="${ENCRE}" stroke-width="1.8"/><circle cx="${x}" cy="${y}" r="4.6" fill="none" stroke="#8a5f12" stroke-width="1.6"/>`;
// Toutes les coiffes cachent le haut des cheveux : seules les mèches sous le bandeau restent visibles.
const COIFFES = {
  aucune: { nom: "Aucune" },
  beret: { nom: "Béret", dessin: () => p("M145 122C136 90 158 50 224 38C290 30 350 54 355 92C358 116 338 128 315 123C292 101 168 101 145 122Z", "#2b3a5c", 2.8) + p("M315 123C338 128 358 116 355 92C352 74 338 60 318 50C334 76 330 100 300 104Z", "#1c2742") + t("M172 72C196 52 232 44 262 46", 3, "#4a5d88") + t("M250 60C284 64 312 78 326 100", 1.8, "#1c2742") + p("M145 124C168 101 292 101 315 124L313 112C290 89 170 89 147 112Z", "#17171b", 2) + badge(184, 78) },
  calot: { nom: "Calot", dessin: () => p("M147 122C148 82 188 32 226 24C270 32 312 82 313 122C290 101 170 101 147 122Z", "#2b3a5c", 2.8) + p("M226 24C270 32 312 82 313 122C296 108 268 103 240 102C246 76 240 46 226 24Z", "#1c2742") + t("M226 24C240 46 246 76 240 102M148 108C166 80 196 62 238 58M312 108C298 84 274 66 242 58", 2.2) + t("M168 74C182 54 200 40 218 34", 2.6, "#4a5d88") + badge(186, 88) },
  casquette: { nom: "Casquette", dessin: () => p("M149 118C144 66 178 38 230 36C282 38 316 66 311 118C290 104 170 104 149 118Z", "#6f6a4c", 2.8) + p("M311 118C316 82 300 54 268 42C288 66 292 88 290 108Z", "#514d36") + t("M230 36C228 58 228 80 228 104M188 44C178 62 174 84 174 106", 1.6, "#4a4631") + t("M168 66C178 54 192 48 206 44", 2.8, "#928c69") + p("M150 114C178 97 282 97 310 114C324 124 320 136 304 137C280 124 180 124 156 137C140 136 136 124 150 114Z", "#5b573e", 2.8) + t("M156 124C184 110 276 110 304 124", 1.8, "#8a8462") + '<circle cx="230" cy="37" r="4" fill="#514d36" stroke="' + ENCRE + '" stroke-width="1.6"/>' },
  casque: { nom: "Casque", dessin: (v) => miroir(t(`M150 136C152 190 164 ${v.yb} 212 ${v.yc - 3}`, 8) + t(`M150 136C152 190 164 ${v.yb} 212 ${v.yc - 3}`, 4.4, "#6f6a4c")) + p(`M208 ${v.yc - 8}C222 ${v.yc - 3} 238 ${v.yc - 3} 252 ${v.yc - 8}L250 ${v.yc + 5}C238 ${v.yc + 9} 222 ${v.yc + 9} 210 ${v.yc + 5}Z`, "#4f4b36", 2)
    + p("M133 142C122 70 168 24 230 22C292 24 338 70 327 142C322 152 312 150 308 140C294 114 166 114 152 140C148 150 138 152 133 142Z", "#6f6a4c", 2.8) + p("M327 142C338 80 306 38 262 26C296 60 306 96 302 130L308 140C312 150 322 152 327 142Z", "#514d36") + t("M140 118C164 90 296 90 320 118", 5, "#3f3c2a") + t("M160 66C176 46 198 38 220 36", 3.4, "#928c69") + miroir('<circle cx="156" cy="116" r="3.6" fill="#928c69" stroke="' + ENCRE + '" stroke-width="1.4"/>') },
};
// Les douze indicatifs. « pose » se dessine sur la veste, « casque » sur la tête, « objet » devant tout.
const main = (x, y, r, s) => `<g transform="translate(${x} ${y}) rotate(${r})">${s}</g>`;
const rect = (x, y, l, h, r, c, e = 2.6) => `<rect x="${x}" y="${y}" width="${l}" height="${h}" rx="${r}" fill="${c}"${e ? ` stroke="${ENCRE}" stroke-width="${e}"` : ""}/>`;
const rond = (x, y, r, c, e = 2.4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"${e ? ` stroke="${ENCRE}" stroke-width="${e}"` : ""}/>`;
const INDICATIFS = {
  frequence: { nom: "Fréquence", metier: "transmissions", arceau: () => t("M138 160C126 64 178 40 230 40C282 40 334 64 322 160", 11) + t("M138 160C126 64 178 40 230 40C282 40 334 64 322 160", 6, "#4c5262"),
    objet: () => miroir(rect(121, 146, 27, 56, 12, "#2d313c") + rect(128, 153, 10, 42, 5, "#5d6579", 0)) + t("M134 200C134 236 158 262 196 262", 6) + t("M134 200C134 236 158 262 196 262", 2.6, "#5d6579") + main(200, 262, -8, rect(-9, -7, 22, 14, 7, "#2d313c")) },
  barriere: { nom: "Barrière", metier: "circulation", pose: () => miroir(p("M118 340L163 303C176 356 200 412 226 466H84C84 420 92 376 118 340Z", "#d8e23c", 2.8) + p("M86 418C130 414 170 414 204 420L214 442C170 436 126 436 84 440Z", "#e9ecef", 1.6) + p("M118 340L134 327C128 366 124 390 122 415L98 417C100 386 106 360 118 340Z", "#e9ecef", 1.6)),
    objet: () => main(378, 384, 24, '<rect x="-20" y="-88" width="40" height="112" rx="20" fill="#ff9b3d" opacity=".35"/>' + rect(-11, -78, 22, 94, 10, "#ff7a1f") + t("M-4 -66V4", 4, "#ffd0a0") + rect(-13, 14, 26, 14, 3, "#2d313c") + rect(-9, 26, 18, 62, 6, "#3b404d")) },
  phare: { nom: "Phare", metier: "observation", objet: () => miroir(t("M176 306C178 350 186 376 196 392", 5) + t("M176 306C178 350 186 376 196 392", 2, "#6b5a3c") + p("M190 384C200 378 214 380 218 388L224 436C224 450 176 450 176 436Z", "#33383f", 2.8) + rect(190, 376, 28, 14, 5, "#1f2227") + `<ellipse cx="200" cy="438" rx="24" ry="13" fill="#1f2227" stroke="${ENCRE}" stroke-width="2.4"/><ellipse cx="200" cy="438" rx="16" ry="8" fill="#5e86a8"/>` + t("M190 437C193 433 199 431 204 432", 2.4, "#cfe6f7") + t("M192 398L188 420", 2.6, "#5b626c")) + rect(218, 396, 24, 22, 5, "#33383f") + rond(230, 407, 6, "#5b626c", 1.6) },
  boussole: { nom: "Boussole", metier: "topographie", objet: () => `<g transform="translate(372 392) rotate(-58)">${p("M-86 -17H92V17H-86Z", "#e8dcb8", 2.8)}${p("M-86 5H92V17H-86Z", "#c5b384")}${t("M-60 -8C-40 -14 -30 4 -8 -4S30 -14 52 -4M-48 4C-30 -4 -10 10 14 2", 1.8, "#7c9a72")}${t("M60 -12L74 6M74 -12L60 6", 2.4, "#c0322d")}<ellipse cx="92" rx="7" ry="17" fill="#f6eed3" stroke="${ENCRE}" stroke-width="2.6"/><path d="M92 -9a4 9 0 1 0 2 14" fill="none" stroke="${ENCRE}" stroke-width="1.6"/><rect x="-14" y="-18.5" width="12" height="37" fill="#8c3b30" stroke="${ENCRE}" stroke-width="2"/></g>` },
  chrono: { nom: "Chrono", metier: "logistique", objet: () => main(376, 402, 9, rect(-42, -58, 84, 124, 6, "#8a5f3a") + rect(-35, -46, 70, 112, 2, "#f4f0e2", 1.6) + rect(-17, -66, 34, 16, 5, "#a9adb5") + t("M-26 -26H22M-26 -10H26M-26 6H14", 3, "#9aa0ab") + t("M-28 -27l3 4l6 -8M-28 -11l3 4l6 -8", 2.4, "#3f8a4d"))
      + main(338, 418, -8, rect(-5, -42, 10, 12, 2, "#a9adb5", 2) + rond(0, 0, 30, "#d9b04a", 2.8) + rond(0, 0, 23, "#fbf8ee", 1.8) + t("M0 0V-16M0 0L10 6", 3) + [0, 90, 180, 270].map((k) => `<path d="M0 -20V-16" stroke="${ENCRE}" stroke-width="2" transform="rotate(${k})"/>`).join("")) },
  pixel: { nom: "Pixel", metier: "informatique", objet: () => main(366, 398, -5, rect(-64, -54, 128, 88, 9, "#3b404d") + [[-64, -54], [50, -54], [-64, 20], [50, 20]].map(([x, y]) => rect(x, y, 14, 14, 4, "#e08a2c", 1.8)).join("") + rect(-50, -43, 100, 66, 3, "#0f2233", 1.8) + t("M-38 -28H-12M-30 -14H14M-30 0H4M-38 12H-20", 4, "#6fd08c") + t("M-4 -28H22M14 0H32", 4, "#ffca61") + p("M-70 36H70L80 62H-80Z", "#4c5262", 2.6) + t("M-58 44H58M-64 53H64", 2.6, "#2b2f3a")) },
  poutrelle: { nom: "Poutrelle", metier: "génie", objet: () => main(366, 408, 8, p("M-56 22C-58 -26 -32 -52 2 -52S60 -26 58 22Z", "#f2b52c", 2.8) + p("M58 22C60 -14 44 -40 18 -50C36 -24 38 0 36 22Z", "#c98a14") + p("M-12 -50C-6 -56 10 -56 16 -50L18 22H-14Z", "#ffd062", 2.2) + p("M-66 22C-40 12 42 12 68 22C74 34 64 40 54 38C24 30 -22 30 -52 38C-62 40 -72 34 -66 22Z", "#f2b52c", 2.8) + t("M-44 -6C-42 -22 -34 -34 -24 -40", 3.4, "#ffe6a3")) },
  sourdine: { nom: "Sourdine", metier: "renseignement", objet: () => main(374, 398, 12, rect(-40, -56, 86, 122, 7, "#f0ead8") + rect(-44, -60, 84, 122, 7, "#1d1f26") + t("M-32 -58V60", 2, "#4a4e5a") + t("M24 -60V62", 6, "#8c2f2a") + rect(-20, -34, 34, 20, 2, "#3a3e4a", 1.4)) + main(344, 420, -32, rect(-5, -52, 10, 78, 1, "#e0a53a", 2) + p("M-5 -52L0 -68L5 -52Z", "#ecd6b0", 2) + rect(-5, 24, 10, 10, 2, "#c96a62", 2)) },
  laser: { nom: "Laser", metier: "artillerie", objet: () => t("M392 372L456 314", 9, "#ff3b30", 'opacity=".25"') + t("M392 372L456 314", 3, "#ff3b30") + main(350, 410, -42, rect(-58, -32, 116, 62, 13, "#5d6a4c") + rect(-28, -40, 48, 12, 4, "#3d4632") + rond(52, -6, 17, "#2a3022") + rond(52, -6, 10, "#c23a32", 1.6) + t("M47 -11L51 -14", 2.6, "#ffd2ce") + rect(-40, -18, 52, 28, 4, "#cfe0c0", 2) + `<text x="-14" y="3" font-family="monospace" font-size="19" font-weight="700" text-anchor="middle" fill="#20301a">412</text>`) },
  cambouis: { nom: "Cambouis", metier: "mécanique", objet: () => p("M318 326C340 318 366 330 380 344C392 370 388 404 396 430C380 436 366 428 354 434C344 426 334 430 324 424C330 392 322 360 318 326Z", "#b8413a", 2.8) + t("M340 336C350 366 350 396 354 428M362 340C372 368 370 396 378 426", 2, "#7d2823") + p("M334 380C342 376 350 384 344 392C336 394 330 388 334 380ZM370 400C376 398 380 404 376 408C370 410 366 406 370 400Z", "#5c211d")
      + main(392, 398, 24, p("M-10 -44C-26 -50 -30 -74 -16 -88L-9 -68L9 -68L16 -88C30 -74 26 -50 10 -44L9 74H-9Z", "#aab0ba", 2.8) + t("M-3 -36V64", 3, "#dfe3e8") + t("M4 -36V64", 2, "#7c828d")) },
  nuage: { nom: "Nuage", metier: "météo", objet: () => main(378, 400, 10, rect(-24, -14, 48, 86, 10, "#e08a2c") + rect(-16, -4, 32, 28, 3, "#cfe0c0", 2) + `<text x="0" y="15" font-family="monospace" font-size="15" font-weight="700" text-anchor="middle" fill="#20301a">7,2</text>` + rond(-8, 42, 5, "#3b404d", 1.6) + rond(8, 42, 5, "#3b404d", 1.6) + rect(-5, -42, 10, 30, 2, "#8c929d", 2) + t("M0 -44L-44 -34M0 -44L42 -36M0 -44L6 -76", 5) + t("M0 -44L-44 -34M0 -44L42 -36M0 -44L6 -76", 2, "#aab0ba") + p("M-60 -46C-44 -54 -34 -44 -36 -26C-50 -20 -62 -28 -60 -46Z", "#3b404d", 2.4) + p("M34 -50C50 -54 60 -42 54 -26C40 -20 30 -34 34 -50Z", "#3b404d", 2.4) + p("M-8 -92C6 -98 20 -90 20 -74C8 -66 -8 -74 -8 -92Z", "#5d6579", 2.4) + rond(0, -44, 6, "#d6d8db", 2)) },
  pansement: { nom: "Pansement", metier: "santé", pose: () => t("M172 312L330 420", 15) + t("M172 312L330 420", 10.5, "#6f6a4c"), objet: () => main(368, 412, 4, p("M-34 -46C-32 -62 32 -62 34 -46", "none", 7) + rect(-58, -48, 116, 100, 12, "#7d7755") + p("M-58 -34C-58 -46 -52 -48 -46 -48H46C52 -48 58 -46 58 -34V-10C30 0 -30 0 -58 -10Z", "#8f8963", 2.6) + rect(-8, -14, 16, 18, 3, "#c9a24a", 2) + main(0, 26, -28, rect(-34, -11, 68, 22, 11, "#f0c9a0", 2.2) + rect(-12, -11, 24, 22, 0, "#fbeedd", 1.6) + [[-5, -4], [5, -4], [-5, 4], [5, 4]].map(([x, y]) => rond(x, y, 1.6, "#c08f66", 0)).join(""))) },
};

// Le treillis : même carrure que la tenue de service, col ouvert sur un maillot, grade au milieu de la poitrine.
const TACHES = [["#5a6640", "M8 14C22 2 44 6 52 18C64 16 70 30 58 38C44 44 34 34 22 38C8 40 -2 26 8 14Z"], ["#5a6640", "M78 62C92 52 116 58 122 70C126 84 108 92 96 86C84 92 68 78 78 62Z"], ["#6a4d33", "M62 4C80 -4 104 4 108 16C104 28 88 22 82 32C70 34 56 16 62 4Z"], ["#6a4d33", "M10 62C24 52 42 58 50 70C62 74 58 90 44 90C30 96 4 84 10 62Z"], ["#2f2e25", "M40 44C54 40 70 46 76 54C64 60 58 54 48 58C38 58 32 50 40 44Z"], ["#2f2e25", "M100 34C112 30 122 38 124 46C114 50 106 44 98 46Z"], ["#2f2e25", "M58 94C68 90 82 96 86 102C74 108 62 104 58 94Z"]];
const camouflage = (id) => `<pattern id="${id}" width="128" height="106" patternUnits="userSpaceOnUse" patternTransform="scale(1.05) rotate(14)"><rect width="128" height="106" fill="#a09a70"/>${[-1, 0, 1].flatMap((i) => [-1, 0, 1].map((j) => `<g transform="translate(${128 * i} ${106 * j})">${TACHES.map(([c, d]) => p(d, c)).join("")}</g>`)).join("")}</pattern>`;
const TENUES = {
  service: { nom: "Tenue de service", dos: () => corps(), grade: (g) => pattes(g), devant: () => "" },
  treillis: { nom: "Treillis",
    dos: (id) => miroir(p("M-4 464V404C6 380 34 366 92 344L164 304C176 356 200 412 231 464Z", `url(#${id})`, 3) + p("M-4 464V398C22 404 36 428 40 464Z", "#1d1c14", 0, 'opacity=".28"') + t("M42 464C41 444 36 428 27 414M92 344C104 372 110 400 108 420", 2.2)
      + p("M96 424H176V464H96Z", `url(#${id})`, 2.4) + p("M92 418H180V436L136 446L92 436Z", `url(#${id})`, 2.4) + rond(136, 436, 3, "#4a4631", 1.4)),
    grade: () => "",
    devant: (id, g, x) => p("M176 350H284L250 440H210Z", "#a5905f") + p("M170 312C186 346 212 356 230 356S274 346 290 312L304 342C284 384 252 398 230 398S176 384 156 342Z", "#b59f74", 2.4) + t("M172 328C188 356 212 366 230 366S272 356 288 328", 1.6, "#8d7a55")
      + p("M218 404H242V464H218Z", `url(#${id})`, 2.2) + t("M230 408V464", 1.8, "#26251d", 'stroke-dasharray="3 3"')
      + miroir(p("M166 300C148 312 138 328 136 346L190 398L228 424L204 376C186 354 172 328 166 300Z", `url(#${id})`, 2.8) + p("M166 300C172 328 186 354 204 376L228 424L214 414C192 384 170 350 162 304Z", "#1d1c14", 0, 'opacity=".3"'))
      + `<g transform="translate(${x} 424) rotate(-90)">${rect(-26, -18, 52, 36, 3, "#24262d", 2.4)}<g transform="translate(-1 0)">${GRADES[g].galon()}</g></g>` },
};
// Le camion de la course, tourné vers l’arrivée. La couleur va à la bâche et à la cabine.
const CAMIONS = {
  olive: { nom: "Olive", base: "#7f8c4c", ombre: "#5b6634", lueur: "#a5b36b" },
  sable: { nom: "Sable", base: "#d3b077", ombre: "#a78550", lueur: "#ecd3a4" },
  bleu: { nom: "Bleu", base: "#4b8bd1", ombre: "#2f659f", lueur: "#84b6ea" },
  rouge: { nom: "Rouge", base: "#c94a40", ombre: "#95302a", lueur: "#ea8078" },
  violet: { nom: "Violet", base: "#8a68bd", ombre: "#654690", lueur: "#b397dc" },
  turquoise: { nom: "Turquoise", base: "#35a294", ombre: "#21756a", lueur: "#73cbbf" },
};
// Huit emblèmes à l’encre, dessinés dans un carré de 40 centré sur 0.
const E = ENCRE;
const EMBLEMES = {
  de: { nom: "Dé", dessin: () => `<g transform="rotate(-12)">${rect(-13, -13, 26, 26, 5, E, 0)}${[[-6.5, -6.5], [6.5, -6.5], [0, 0], [-6.5, 6.5], [6.5, 6.5]].map(([x, y]) => rond(x, y, 2.9, "#fbf6e6", 0)).join("")}</g>` },
  cloche: { nom: "Courbe en cloche", dessin: () => p("M-17 11C-8 11 -7 -13 0 -13S8 11 17 11Z", "#d98a2b") + t("M-17 11C-8 11 -7 -13 0 -13S8 11 17 11", 3.6, E) + t("M-18 14H18", 2.6, E) },
  derive: { nom: "Marche au hasard", dessin: () => t("M-18 0H18", 2, "#b8413a", 'stroke-dasharray="4 4"') + t("M-16 0L-12 -9L-8 -3L-4 -13L1 2L5 12L9 4L14 9", 3.6, E) + rond(-16, 0, 3.4, "#d98a2b", 1.6) + rond(14, 9, 3.4, "#d98a2b", 1.6) },
  etoile: { nom: "Étoile du nord", dessin: () => p("M0 -18L4 -4L18 0L4 4L0 18L-4 4L-18 0L-4 -4Z", E) + p("M0 -18L4 -4L0 0ZM18 0L4 4L0 0ZM0 18L-4 4L0 0ZM-18 0L-4 -4L0 0Z", "#d98a2b") + t("M-10 -10L-7 -7M10 -10L7 -7M10 10L7 7M-10 10L-7 7", 2.6, E) },
  eclair: { nom: "Éclair", dessin: () => p("M4 -18L-12 3H-2L-6 18L12 -5H2Z", "#e0a53a", 2.4) },
  montagne: { nom: "Montagne", dessin: () => p("M-18 13L-5 -12L3 2L8 -5L18 13Z", E) + p("M-5 -12L-10 -2L-6 -4L-3 0L0 -3Z", "#fbf6e6") + rond(11, -11, 3.6, "#d98a2b", 0) },
  chouette: { nom: "Chouette", dessin: () => p("M-13 -15C-8 -12 8 -12 13 -15C15 -4 15 6 9 13C4 17 -4 17 -9 13C-15 6 -15 -4 -13 -15Z", E) + miroirZero(rond(-5.6, -4, 5.4, "#fbf6e6", 0) + rond(-5.2, -4, 2.4, E, 0)) + p("M-2.4 1H2.4L0 6Z", "#d98a2b") + t("M-5 10L-2.5 12L0 10L2.5 12L5 10", 1.6, "#fbf6e6") },
  infini: { nom: "Infini", dessin: () => t("M0 0C-5 -9 -16 -9 -16 0S-5 9 0 0S16 -9 16 0S5 9 0 0", 5, E) },
};
const miroirZero = (s) => s + `<g transform="scale(-1 1)">${s}</g>`;
const roue = (x) => rond(x, 96, 17, "#24262d", 0) + rond(x, 96, 17, "none", 2.6) + rond(x, 96, 8, "#a9adb5", 2) + rond(x, 96, 2.6, "#4a4e59", 0);
export function dessinCamion(couleur, embleme) {
  const c = CAMIONS[couleur];
  return `<svg class="camion" viewBox="0 0 200 116" role="img" aria-label="Camion ${c.nom.toLowerCase()}, emblème ${EMBLEMES[embleme].nom.toLowerCase()}">`
    + rect(6, 78, 186, 12, 3, "#3b404d") + p("M126 88V34C126 28 130 25 136 25H158C163 25 166 28 168 32L178 54L190 58C193 59 194 62 194 65V88Z", c.base, 2.6) + p("M126 88V70H194V88Z", c.ombre) + p("M140 33H157C160 33 161 34 162 36L170 54H140Z", "#bfe0f2", 2.2) + t("M146 49L155 37", 2.6, "#fff") + t("M134 62V86M134 62H172", 1.8) + rect(139, 64, 9, 3.5, 1.5, "#24262d", 0) + p("M184 64H193V74H184Z", "#ffe08a", 1.8) + rect(182, 80, 14, 9, 2, "#24262d", 0)
    + p("M6 80V22C6 10 14 5 26 5H102C114 5 120 10 120 22V80Z", c.base, 2.6) + p("M6 80V66H120V80Z", c.ombre) + t("M16 16C20 11 26 11 34 11H94", 3, c.lueur) + t("M34 6V22M92 6V22M34 62V79M92 62V79M8 66H118", 1.6, c.ombre) + t("M6 80V22C6 10 14 5 26 5H102C114 5 120 10 120 22V80Z", 2.6)
    + rond(63, 42, 28, "#fbf6e6", 2.6) + `<g transform="translate(63 42) scale(1.16)">${EMBLEMES[embleme].dessin()}</g>`
    + roue(34) + roue(74) + roue(164) + "</svg>";
}
function dessin({ indicatif, visage, coiffure, couleur, yeux, teint, grade, barbe: sorte, lunettes, coiffe, tenue }, cadre) {
  const c = TEINTS[teint], v = VISAGES[visage], h = coiffures[coiffure], o = INDICATIFS[indicatif], coiffeDessin = COIFFES[coiffe].dessin;
  CHEVEUX = COULEURS[couleur];
  const id = `coiffe${numero++}`, camo = `camo${numero++}`, habit = TENUES[tenue], cheveux = h.devant(c);
  const haut = coiffeDessin ? `<clipPath id="${id}"><path d="M0 118H147C170 100 290 100 313 118H460V474H0Z"/></clipPath><g clip-path="url(#${id})">${coiffure === "nu" ? "" : cheveux}</g>${coiffeDessin(v)}` : cheveux;
  return `<svg class="perso" viewBox="${cadre}" role="img" aria-label="${o.nom}, ${GRADES[grade].nom}, ${COIFFURES[coiffure].toLowerCase()}, cheveux ${COULEURS[couleur].nom.toLowerCase()}, yeux ${YEUX[yeux].nom.toLowerCase()}, teint ${c.nom.toLowerCase()}"><rect x="-10" y="-20" width="480" height="490" fill="#cdc6c2"/>${tenue === "treillis" ? camouflage(camo) : ""}${h.derriere?.() ?? ""}${habit.dos(camo)}${o.pose?.() ?? ""}${habit.grade(grade)}${dessinTete(c, v, sorte)}${habit.devant(camo, grade, indicatif === "phare" ? 136 : 230)}${regard(c, v, YEUX[yeux])}${LUNETTES[lunettes].dessin?.() ?? ""}${o.arceau?.() ?? ""}${haut}${o.objet()}</svg>`;
}
const noms = (o) => Object.entries(o).map(([cle, v]) => ({ cle, nom: v.nom ?? v, teinte: v.peau ?? v.base }));
/** Les réglages, dans l’ordre du code. Le moteur en connaît seulement le nombre de choix. */
export const CHOIX = {
  indicatif: { nom: "Indicatif", choix: noms(INDICATIFS) },
  visage: { nom: "Visage", choix: Object.keys(VISAGES).map((cle, k) => ({ cle, nom: `Visage ${k + 1}` })) },
  coiffure: { nom: "Coiffure", choix: noms(COIFFURES) },
  couleur: { nom: "Cheveux", choix: noms(COULEURS) },
  yeux: { nom: "Yeux", choix: noms(YEUX) },
  teint: { nom: "Teint", choix: noms(TEINTS) },
  barbe: { nom: "Barbe", choix: noms(BARBES) },
  lunettes: { nom: "Lunettes", choix: noms(LUNETTES) },
  coiffe: { nom: "Coiffe", choix: noms(COIFFES) },
  tenue: { nom: "Tenue", choix: noms(TENUES) },
  grade: { nom: "Grade", choix: noms(GRADES) },
  camion: { nom: "Couleur du camion", choix: noms(CAMIONS) },
  embleme: { nom: "Emblème", choix: noms(EMBLEMES) },
};
const cles = Object.keys(CHOIX);
export const lire = (code) => Object.fromEntries(cles.map((c, k) => [c, CHOIX[c].choix[parseInt(code[k], 36)].cle]));
/** Le même code avec un réglage changé : rang du choix dans sa liste. */
export const changer = (code, cle, rang) => cles.map((c, k) => (c === cle ? rang.toString(36) : code[k])).join("");
export const rang = (code, cle) => parseInt(code[cles.indexOf(cle)], 36);
export const valide = (code) => typeof code === "string" && code.length === cles.length && cles.every((c, k) => /[0-9a-z]/.test(code[k]) && parseInt(code[k], 36) < CHOIX[c].choix.length);

export const portrait = (code) => dessin(lire(code), "0 -14 460 474");
export const tete = (code) => dessin(lire(code), "72 -14 316 316");
export const camion = (code) => dessinCamion(lire(code).camion, lire(code).embleme);
export const grade = (code) => GRADES[lire(code).grade];
export const indicatif = (code) => INDICATIFS[lire(code).indicatif];
