// « Essayer sur place » : trois expériences libres, au barrage, au faisceau et à la
// cible. Elles n’utilisent que les données de l’énoncé, ne rapportent aucun point et ne
// passent pas par le serveur. Un résumé chiffré n’apparaît qu’une fois la question
// correspondante traitée. Le même état alimente la vallée en 3D et le dessin en 2D.
import { esc, fr as nombre } from "./kit/forms.js";

const fr = (x, n) => nombre(x, n).replace("-", "−");

const MAX = 2000;
const expo = (m, alea) => -m * Math.log(1 - alea());
const somme = (l) => l.reduce((s, x) => s + x, 0);
const quantile = (l, p) => [...l].sort((a, b) => a - b)[Math.ceil(p * l.length) - 1];
const pluriel = (n, un, des) => `${n} ${n > 1 ? des : un}`;

// Effectifs par classe ; ce qui dépasse la dernière classe est compté à part.
export function classes(valeurs, pas, n) {
  const c = Array(n).fill(0);
  let dela = 0;
  for (const x of valeurs) x < pas * n ? c[Math.floor(x / pas)]++ : dela++;
  return { c, dela };
}
export const CLASSES = { barrage: { pas: 5, n: 10 }, faisceau: { pas: 0.5, n: 8 } };

const compter = (noms, n) => noms.map((nom, k) => [nom, [1, 20, 200][k]]).map(([nom, k]) => ({ nom, faire: (e, alea) => n(e, k, alea) }));
const recommencer = { nom: "Recommencer", faire: (e) => { e.valeurs = []; e.lot = 0; e.serie++; } };
const ajouter = (tirer) => (e, k, alea) => {
  k = Math.min(k, MAX - e.valeurs.length);
  for (let i = 0; i < k; i++) e.valeurs.push(tirer(alea));
  e.dernier = k === 1;
  e.lot = k; // convois du dernier envoi
  e.serie++;
};

export const EXPERIENCES = {
  barrage: {
    // La question posée suit l’avancée de l’essai, sans jamais donner la réponse.
    guide: ({ valeurs: v }) =>
      !v.length ? "Le convoi devra-t-il attendre au barrage ? Envoyez-en un, puis quelques autres."
      : v.length < 100 ? "Certains passent tout de suite, d’autres attendent. Est-ce rare de ne pas attendre du tout ? Envoyez 200 convois."
      : "Comparez la colonne jaune aux colonnes bleues. Une même valeur, exactement 0 minute, revient sans cesse : est-ce possible pour une loi à densité ?",
    legende: "En jaune, les convois passés sans attendre. En bleu, ceux qui ont attendu, par tranches de 5 minutes.",
    geste: "Envoyer un convoi",
    creer: () => ({ valeurs: [], serie: 0 }),
    boutons: () => [...compter(["Envoyer un convoi", "En envoyer 20", "En envoyer 200"], ajouter((alea) => (alea() < 0.4 ? 0 : expo(10, alea)))), recommencer],
    texte({ valeurs: v, dernier }, fait) {
      if (!v.length) return "Aucun convoi envoyé.";
      const x = v.at(-1);
      return [
        `${pluriel(v.length, "convoi", "convois")}, dont ${v.filter((t) => t === 0).length} sans aucune attente.`,
        dernier && (x === 0 ? "Le dernier est passé sans attendre." : `Le dernier a attendu ${fr(x, 1)} minutes.`),
        fait("moyenne") && `Attente moyenne observée : ${fr(somme(v) / v.length, 1)} minutes.`,
        fait("marge") && v.length >= 20 && `Ici, 95 % des convois ont attendu au plus ${fr(quantile(v, 0.95), 1)} minutes.`,
      ].filter(Boolean).join(" ");
    },
  },
  faisceau: {
    guide: ({ valeurs: v }) =>
      !v.length ? "Jusqu’où va l’éclair quand l’angle passe de 45° à 80°, puis à 89° ? Déplacez le curseur ou faites glisser le rayon."
      : v.length < 100 ? "Tous les angles ont la même chance. Les impacts sont-ils pour autant répartis régulièrement sur la route ? Tirez 200 éclairs."
      : "Où les éclairs sont-ils serrés, où sont-ils rares ? Regardez aussi combien tombent au-delà de 4 km.",
    legende: "Chaque colonne compte les éclairs tombés sur 500 mètres de route.",
    geste: "Faire glisser pour orienter l’émetteur",
    creer: () => ({ valeurs: [], serie: 0, angle: 30 }),
    reglages: () => [{ cle: "angle", nom: "Angle de l’émetteur", min: 0, max: 89, pas: 1, lire: (v) => v + "°" }],
    boutons: () => [
      ...compter(["Tirer un éclair", "En tirer 20", "En tirer 200"], (e, k, alea) => {
        ajouter((r) => Math.tan((Math.PI / 2) * r()))(e, k, alea);
        if (e.dernier) e.angle = Math.min(89, Math.round((Math.atan(e.valeurs.at(-1)) * 180) / Math.PI));
      }),
      recommencer,
    ],
    texte({ valeurs: v, angle }, fait) {
      const { pas, n } = CLASSES.faisceau;
      return [
        `À ${angle}°, l’éclair touche la route à ${fr(Math.tan((angle * Math.PI) / 180), 2)} km de O.`,
        v.length && `${pluriel(v.length, "éclair tiré", "éclairs tirés")}, dont ${classes(v, pas, n).dela} au-delà de ${pas * n} km.`,
        v.length && fait("faisceau-esperance") && `Distance moyenne observée : ${fr(somme(v) / v.length, 1)} km. Continuez : elle ne se stabilise pas.`,
        v.length >= 20 && fait("faisceau-longueur") && `Ici, neuf éclairs sur dix sont tombés à moins de ${fr(quantile(v, 0.9), 1)} km.`,
      ].filter(Boolean).join(" ");
    },
  },
  cible: {
    guide: ({ zone, fixe }) => {
      const a = fixe.toUpperCase(), b = fixe === "x" ? "Y" : "X";
      return `Un capteur donne ${a}. Où la cible peut-elle encore être ? Déplacez le curseur d’un bord à l’autre : ${zone === "carre" ? "la partie jaune change-t-elle de longueur ?" : `la partie jaune change-t-elle, cette fois ? Connaître ${a} renseigne-t-il sur ${b} ?`}`;
    },
    legende: "La longueur jaune montre les positions encore possibles. Plus elle est courte, plus elle est haute : la même probabilité s’y concentre.",
    geste: "Faire glisser pour déplacer la coupe",
    creer: () => ({ zone: "carre", fixe: "x", coupe: 0, serie: 0 }),
    // Le demi-disque n’arrive qu’avec le second relevé.
    zones: (fait) => (fait("carre-independance") ? ["carre", "demi"] : ["carre"]),
    reglages: (e) => {
      const [min, max] = bornes(e);
      return [{ cle: "coupe", nom: e.fixe === "x" ? "Position ouest-est, X" : "Position sud-nord, Y", min, max, pas: 0.05, lire: (v) => fr(v, 2) + " km" }];
    },
    boutons: (e, fait) => [
      { nom: e.fixe === "x" ? "Fixer plutôt Y" : "Fixer plutôt X", faire: (s) => { s.fixe = s.fixe === "x" ? "y" : "x"; s.coupe = 0; } },
      ...(EXPERIENCES.cible.zones(fait).length > 1 ? [{ nom: e.zone === "carre" ? "Passer au demi-disque" : "Revenir au carré", faire: (s) => { s.zone = s.zone === "carre" ? "demi" : "carre"; s.coupe = 0; } }] : []),
    ],
    texte(e, fait) {
      const autre = e.fixe === "x" ? "Y" : "X", [a, b] = segment(e);
      return `${e.zone === "carre" ? "Premier relevé, le carré." : "Second relevé, le demi-disque."} ${e.fixe.toUpperCase()} est fixée à ${fr(e.coupe, 2)} km. En jaune, les valeurs encore possibles de ${autre}.${fait("demi-decision") ? ` ${autre} est entre ${fr(a, 2)} et ${fr(b, 2)} km.` : ""}`;
    },
  },
};
// Coupes possibles, un peu à l’intérieur du bord pour garder un mur visible.
export const bornes = ({ zone, fixe }) => (zone === "demi" && fixe === "y" ? [0, 0.95] : [-0.95, 0.95]);
// Valeurs possibles de l’autre coordonnée quand la première est fixée.
export function segment({ zone, fixe, coupe }) {
  if (zone === "carre") return [-1, 1];
  const r = Math.sqrt(1 - coupe * coupe);
  return [fixe === "x" ? 0 : -r, r];
}

// Dessins de la version 2D.
const svg = (l, h, nom, contenu) => `<svg viewBox="0 0 ${l} ${h}" role="img" aria-label="${esc(nom)}">${contenu}</svg>`;
function barres(colonnes, etiquettes, unite, nom) {
  const max = Math.max(8, ...colonnes.map((c) => c.n)), L = 520 / colonnes.length;
  return svg(560, 210, nom, colonnes.map((c, k) => {
    const h = (150 * c.n) / max;
    return `<rect class="${c.classe}" x="${(20 + k * L + 3).toFixed(1)}" y="${(170 - h).toFixed(1)}" width="${(L - 6).toFixed(1)}" height="${h.toFixed(1)}"/>${c.n ? `<text text-anchor="middle" x="${(20 + (k + 0.5) * L).toFixed(1)}" y="${(164 - h).toFixed(1)}">${c.n}</text>` : ""}<text text-anchor="middle" x="${(20 + (k + 0.5) * L).toFixed(1)}" y="190">${etiquettes[k]}</text>`;
  }).join("") + `<path class="grille" d="M20 170H540"/><text text-anchor="end" x="540" y="207">${unite}</text>`);
}
const DESSINS = {
  barrage({ valeurs }) {
    const { pas, n } = CLASSES.barrage, nuls = valeurs.filter((t) => t === 0).length;
    const { c, dela } = classes(valeurs.filter((t) => t > 0), pas, n);
    return barres(
      [{ n: nuls, classe: "nul" }, ...c.map((k) => ({ n: k, classe: "" })), { n: dela, classe: "" }],
      ["0", ...c.map((_, k) => (k % 2 ? "" : `${k * pas}-${(k + 1) * pas}`)), `> ${n * pas}`],
      "attente, en minutes",
      "Nombre de convois selon leur attente. Les attentes nulles ont leur propre colonne.",
    );
  },
  faisceau({ valeurs, angle }) {
    const { pas, n } = CLASSES.faisceau, { c, dela } = classes(valeurs, pas, n);
    const x = 40 + 120 * Math.tan((angle * Math.PI) / 180);
    const pente = x > 540 ? 14 + (76 * 500) / (x - 40) : 90;
    return svg(560, 104, `Émetteur orienté à ${angle} degrés, à 1 km de la route.`,
      `<path class="grille" d="M20 90H540M40 14V90"/><path class="trait-essai" d="M40 14L${Math.min(540, x).toFixed(1)} ${pente.toFixed(1)}"/><circle class="nul" cx="40" cy="14" r="7"/><text x="26" y="103">O</text>${[1, 2, 3, 4].map((k) => `<text text-anchor="middle" x="${40 + 120 * k}" y="103">${k} km</text>`).join("")}`) +
      barres([...c.map((k) => ({ n: k, classe: "" })), { n: dela, classe: "" }], [...c.map((_, k) => (k % 2 ? "" : `${fr(k * pas, 1)}-${fr((k + 1) * pas, 1)}`)), `> ${n * pas}`], "distance à O, en km", "Nombre d’éclairs selon la distance à O.");
  },
  cible(e) {
    const X = (x) => 140 + 110 * x, Y = (y) => 130 - 110 * y, [a, b] = segment(e);
    const forme = e.zone === "carre" ? `<rect class="zone" x="30" y="20" width="220" height="220"/>` : `<path class="zone" d="M30 130A110 110 0 0 1 250 130Z"/>`;
    const coupe = e.fixe === "x" ? `M${X(e.coupe)} ${Y(a)}V${Y(b)}` : `M${X(a)} ${Y(e.coupe)}H${X(b)}`;
    const h = 60 / (b - a), G = (v) => 410 + 110 * v;
    return svg(560, 260, "À gauche, la zone et la coupe. À droite, la densité de l’autre coordonnée le long de la coupe.",
      `${forme}<path class="grille" d="M20 130H260M140 10V250"/><path class="trait-essai" d="${coupe}"/>
<rect class="nul" x="${G(a)}" y="${200 - h}" width="${110 * (b - a)}" height="${h}"/><path class="grille" d="M290 200H530"/>${[-1, 0, 1].map((v) => `<text text-anchor="middle" x="${G(v)}" y="220">${v}</text>`).join("")}<text text-anchor="middle" x="410" y="245">${e.fixe === "x" ? "Y" : "X"}, en km</text>`);
  },
};

// Le panneau de commandes, placé sous la scène. L’état de chaque expérience est gardé
// tant que la page reste ouverte.
export function essais({ hote, change, scenePrete = () => false, alea = Math.random }) {
  const etats = {};
  let m, relief, signature, attendu = false;
  const reduit = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fait = (id) => m.finies.some((e) => e.id === id);
  const jeu = () => EXPERIENCES[m.id];
  const etat = () => etats[m.id];
  const $ = (s) => hote.querySelector(s);
  function rafraichir() {
    const x = jeu(), complet = etat();
    // Tant que les camions passent au barrage, le résultat n’est pas dévoilé.
    const e = attendu ? { ...complet, valeurs: complet.valeurs.slice(0, -complet.lot), dernier: false } : complet;
    // Boutons et curseurs ne sont refaits que s’ils changent : le focus est conservé.
    const boutons = x.boutons(e, fait), reglages = x.reglages?.(e) ?? [];
    const s = JSON.stringify([m.id, boutons.map((b) => b.nom), reglages]);
    if (s !== signature) {
      const rang = [...hote.querySelectorAll("button")].indexOf(document.activeElement);
      signature = s;
      $(".commandes").innerHTML = reglages.map((r) => `<label>${esc(r.nom)} <output></output><input type="range" data-cle="${r.cle}" min="${r.min}" max="${r.max}" step="${r.pas}"></label>`).join("") +
        `<div>${boutons.map((b) => `<button type="button">${esc(b.nom)}</button>`).join("")}</div>`;
      hote.querySelectorAll("button").forEach((b, k) => (b.onclick = () => agir((v) => jeu().boutons(v, fait)[k].faire(v, alea))));
      hote.querySelectorAll("input").forEach((i) => (i.oninput = () => agir((v) => (v[i.dataset.cle] = Number(i.value)))));
      if (rang >= 0) hote.querySelectorAll("button")[rang]?.focus({ preventScroll: true });
    }
    hote.querySelectorAll("input").forEach((i, k) => {
      i.value = e[i.dataset.cle];
      const lu = reglages[k].lire(e[i.dataset.cle]);
      i.setAttribute("aria-valuetext", lu);
      i.previousElementSibling.textContent = lu;
    });
    $(".guide").textContent = x.guide(e);
    $(".legende").textContent = e.valeurs && !e.valeurs.length ? "" : x.legende;
    $("[role=status]").textContent = attendu ? (complet.lot > 1 ? `Les ${complet.lot} convois passent au barrage…` : "Le convoi arrive au barrage…") : x.texte(e, fait);
    $(".dessin").innerHTML = relief || (m.id === "barrage" && !e.valeurs.length) ? "" : DESSINS[m.id](e);
  }
  function agir(fn) {
    const avant = etat().serie;
    fn(etat());
    attendu = !!relief && !reduit && m.id === "barrage" && etat().serie !== avant && etat().lot > 0 && scenePrete();
    rafraichir();
    change();
  }
  return {
    // mission affichée, ou rien ; en3d : la scène remplace le dessin.
    afficher(mission, en3d) {
      const avant = m?.id;
      if (avant !== mission?.id || !en3d) attendu = false;
      m = mission && EXPERIENCES[mission.id] && mission.situation ? mission : undefined;
      relief = en3d;
      hote.hidden = !m;
      if (!m) return;
      etats[m.id] ??= jeu().creer();
      if (avant !== m.id) {
        signature = undefined;
        hote.innerHTML = `<h2>Essayer sur place <small>sans effet sur le score</small></h2><p class="guide"></p><div class="dessin"></div><div class="commandes"></div><p role="status"></p><p class="conseil legende"></p>`;
      }
      rafraichir();
    },
    connait: (x) => !!EXPERIENCES[x.id] && !!x.situation,
    // attendu : nombre de convois tirés mais pas encore passés.
    etat: () => m && { id: m.id, attendu: attendu ? etat().lot : 0, ...etat() },
    // Les camions sont passés : le résultat s’affiche.
    passe() {
      if (!attendu) return;
      attendu = false;
      rafraichir();
      change();
    },
    geste: () => m && jeu().geste,
    // Gestes venus de la scène : un clic au barrage, un glissement ailleurs.
    lancer: () => m?.id === "barrage" && agir((e) => jeu().boutons(e, fait)[0].faire(e, alea)),
    regler(cle, v) {
      const r = jeu().reglages(etat()).find((x) => x.cle === cle);
      const arrondi = Number((Math.round(v / r.pas) * r.pas).toFixed(2));
      const borne = Math.min(r.max, Math.max(r.min, arrondi));
      if (borne !== etat()[cle]) agir((e) => (e[cle] = borne));
    },
  };
}
