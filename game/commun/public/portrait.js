// Des personnages qui parlent : leur portrait dessiné s’anime pendant que leurs mots s’éclairent.
// La bouche suit les lettres du texte. Le texte entier est lisible dès le début : on
// n’attend jamais la fin de l’animation pour lire. Chaque réplique n’est dite qu’une fois ;
// toucher le portrait la rejoue. Avec les animations réduites, le portrait reste immobile.
// Le jeu donne son équipe à personnages() ; charger aussi kit/portrait.css.
import { esc } from "./forms.js";
import { math } from "./math.js";
import { FORMES, partition, REGARDS } from "./parole.js";

const COTE = 460,
  BOUCHE = [146, 212, 172, 116],
  YEUX = [148, 114, 168, 66];

const feuilles = {};
const charger = (nom) =>
  (feuilles[nom] ??= new Promise((bon, mauvais) => {
    const i = new Image();
    i.onload = () => bon(i);
    i.onerror = mauvais;
    i.src = new URL(`./portraits/${nom}.webp`, import.meta.url);
  }));

// Composé en taille réelle, puis réduit d’un coup : le trait reste doux et sans raccord.
let atelier;
function dessiner(toile, image, pose) {
  if (!toile) return;
  atelier ??= Object.assign(document.createElement("canvas"), { width: COTE, height: COTE });
  composer(atelier, image, pose);
  const c = toile.getContext("2d");
  c.imageSmoothingQuality = "high";
  c.drawImage(atelier, 0, 0, toile.width, toile.height);
}
function composer(toile, image, { bouche = 0, regard = 0, baisse = 0 } = {}) {
  const c = toile.getContext("2d"),
    COU = 297,
    BAS = 345;
  c.drawImage(image, 0, 0, COTE, COTE, 0, 0, COTE, COTE);
  // La tête descend un peu ; le cou se tasse et les épaules ne bougent pas.
  if (baisse) {
    c.drawImage(image, 0, 0, COTE, COU, 0, baisse, COTE, COU);
    c.drawImage(image, 0, COU, COTE, BAS - COU, 0, COU + baisse, COTE, BAS - COU - baisse);
  }
  const [x, y, l, h] = YEUX,
    [a, b, m, n] = BOUCHE;
  if (regard) c.drawImage(image, regard * l, COTE + n, l, h, x, y + baisse, l, h);
  if (!bouche) return;
  // Le bas de la pièce dépasse sur le cou : il se tasse comme lui.
  const haut = COU - b;
  c.drawImage(image, bouche * m, COTE, m, haut, a, b + baisse, m, haut);
  c.drawImage(image, bouche * m, COTE + haut, m, n - haut, a, COU + baisse, m, (n - haut) * (1 - baisse / (BAS - COU)));
}

// Un mot, ou une formule entière, devient un morceau qui s’éclaire d’un coup.
function morceaux(paroles) {
  const liste = [];
  const lire = (noeud) => {
    for (const n of [...noeud.childNodes]) {
      if (n.nodeType === 3) {
        const suite = n.data
          .split(/([ \n]+)/)
          .filter(Boolean)
          .map((x) => {
            if (/^[ \n]+$/.test(x)) return document.createTextNode(x);
            const s = document.createElement("span");
            s.className = "mot";
            s.textContent = x;
            liste.push({ el: s, texte: x });
            return s;
          });
        n.replaceWith(...suite);
      } else if (n.classList?.contains("katex")) {
        n.classList.add("mot");
        // Une formule se dit à peu près aussi longtemps que ses signes.
        liste.push({ el: n, texte: (n.querySelector(".katex-html")?.textContent ?? "").replace(/[.,;:!?…]/g, "").slice(0, 14) || "a" });
      } else lire(n);
    }
  };
  lire(paroles);
  return liste;
}

const muet = { actif: () => false, taire() {} };
// equipe : { "Nom affiché": { feuille, rythme } }. feuille : un fichier de kit/portraits, sans
// extension ; absente, le personnage n’a pas de visage. rythme : au-dessus de 1, il parle plus vite.
// son, facultatif : { actif(), taire(), dire(qui, texte, bloc) }, dire rend la durée en secondes.
export function personnages(equipe, { son = muet, rendre = math } = {}) {
  const parler = ({ qui, texte }) =>
    `<blockquote class="parle${equipe[qui].feuille ? "" : " sans-visage"}" tabindex="-1" data-qui="${esc(qui)}" data-texte="${esc(texte)}">${equipe[qui].feuille ? `<canvas class="portrait" width="240" height="240" aria-hidden="true"></canvas>` : ""}<div><b>${esc(qui)}</b> <span class="paroles">${rendre(`« ${texte} »`)}</span></div></blockquote>`;
  const dites = new Set(),
    attente = [];
  let enCours;
  const calme = () => matchMedia("(prefers-reduced-motion:reduce)").matches;
  const visible = (el) => el.isConnected && el.checkVisibility();
  function suivante() {
    while (!enCours && attente.length) {
      const r = attente.shift();
      if (visible(r.bloc)) dire(r);
    }
  }
  async function dire(r) {
    const { bloc, toile, image, liste } = r;
    const mots = liste.map((m) => m.texte);
    let { suite, duree } = partition(mots, r.rythme);
    enCours = r;
    dites.add(r.cle);
    // Avec le son, la bouche et les mots prennent la durée de l’enregistrement.
    const secondes = son.actif() ? await son.dire(bloc.dataset.qui, bloc.dataset.texte, bloc) : undefined;
    if (secondes) ({ suite, duree } = partition(mots, (r.rythme * (duree - 150)) / Math.max(300, secondes * 1000 - 150)));
    // Sans animation, seule la voix se fait entendre.
    if (calme()) {
      const fin = performance.now() + (secondes ?? 0) * 1000;
      const veille = setInterval(() => {
        if (performance.now() < fin && visible(bloc)) return;
        clearInterval(veille);
        if (!visible(bloc)) son.taire();
        enCours = undefined;
        suivante();
      }, 100);
      return;
    }
    for (const m of liste) m.el.classList.remove("dit");
    bloc.classList.add("en-cours");
    const debut = performance.now();
    let k = 0,
      bouche = 0,
      regard = 0,
      cligne = 900 + 1500 * Math.random(),
      baisse = 0;
    const pas = (maintenant) => {
      const t = maintenant - debut,
        fini = t >= duree || !visible(bloc);
      for (; k < suite.length && suite[k].t <= t; k++) {
        const e = suite[k];
        if (e.mot !== undefined) liste[e.mot].el.classList.add("dit");
        bouche = e.forme ?? bouche;
        regard = e.regard ?? regard;
      }
      if (fini) {
        if (secondes && t < duree) son.taire();
        bloc.classList.remove("en-cours");
        dessiner(toile, image);
        enCours = undefined;
        return suivante();
      }
      // Un clignement : mi-clos, clos, mi-clos.
      const c = t - cligne;
      if (c > 190) cligne = t + 1800 + 2600 * Math.random();
      const oeil = c < 0 || c > 190 ? regard : c > 60 && c < 130 ? REGARDS.clos : REGARDS.mi;
      const but = 1.6 + 1.6 * Math.sin(t / 430) + (bouche === FORMES.ouverte ? 1.4 : 0);
      baisse += (but - baisse) * 0.18;
      dessiner(toile, image, { bouche, regard: oeil, baisse });
      requestAnimationFrame(pas);
    };
    requestAnimationFrame(pas);
  }

  // Prépare les répliques d’un écran qui vient d’être affiché.
  function animer(racine) {
    for (const bloc of racine.querySelectorAll(".parle:not([data-pret])")) {
      bloc.dataset.pret = "oui";
      const toile = bloc.querySelector("canvas"),
        paroles = bloc.querySelector(".paroles");
      const cle = paroles.textContent;
      const { feuille, rythme } = equipe[bloc.dataset.qui];
      Promise.resolve(feuille && charger(feuille)).then(
        (image) => {
          dessiner(toile, image);
          if (calme() && !son.actif())
            return void (bloc.rejouer = () => dire({ bloc, toile, image, cle, rythme, liste: morceaux(paroles) }));
          const r = { bloc, toile, image, cle, rythme, liste: morceaux(paroles) };
          const demander = () => {
            if (enCours === r || attente.includes(r)) return;
            attente.push(r);
            suivante();
          };
          if (toile) toile.onclick = demander;
          bloc.rejouer = demander;
          if (dites.has(cle)) return;
          // Sur téléphone, le volet peut être caché : elle attend d’être vue pour parler.
          const guet = new IntersectionObserver(
            (vues) => {
              if (!vues.at(-1).isIntersecting) return;
              guet.disconnect();
              if (!dites.has(cle)) demander();
            },
            { threshold: 0.5 },
          );
          guet.observe(bloc);
        },
        () => toile?.remove(),
      );
    }
  }
  // Le son vient d’être activé : on entend d’abord la réplique que l’on a sous les yeux.
  function reprendre() {
    if (enCours) return;
    [...document.querySelectorAll(".parle")].find((b) => b.rejouer && visible(b))?.rejouer();
  }
  // Une nouvelle partie réentend tout.
  const oublier = () => dites.clear();
  return { parler, animer, reprendre, oublier };
}
