// La vue 3D de la salle de veille. Three.js n’est chargé qu’à la première
// ouverture. Sans WebGL, ou si le chargement échoue, le jeu continue en 2D.
import { createSceneManager } from "./kit/engine/scenes/manager.js";

// Un appareil trop lent passe en mode allégé, gardé jusqu’à la fermeture de l’onglet.
const LEGER = "oym.proba.leger";
const memoire = {
  lire: () => { try { return sessionStorage.getItem(LEGER) === "oui"; } catch { return false; } },
  noter: () => { try { sessionStorage.setItem(LEGER, "oui"); } catch { /* stockage refusé */ } },
};
// Images espacées de plus de 65 ms (40 visés) : la scène est peut-être trop lourde, ou
// l’onglet ralenti par le navigateur. Le temps de dessin, mesuré alors, tranche.
export function surveiller(mesurer, alleger, horloge = () => performance.now()) {
  let avant, ecarts = [], essais = 0, fini = false;
  return () => {
    if (fini) return;
    const t = horloge(), d = t - avant;
    avant = t;
    if (!(d < 600)) return void (ecarts = []);
    if (ecarts.push(d) < 25) return;
    const median = ecarts.sort((a, b) => a - b)[12];
    ecarts = [];
    if (median <= 65) return;
    const lent = mesurer() > 32;
    avant = undefined;
    fini = lent || ++essais === 4;
    if (lent) alleger();
  };
}

export function vue3d({ hote, ouvrir, echec, essais, nuitee, detail, math, bruit = (_) => {}, essayer = (_) => {}, garer = (_) => {} }) {
  const gestionnaire = createSceneManager(() => !hote.hidden);
  let pilote, missions, lieu, monte = false, visible = true, finale = false, ouverture = true, reaction, nuits, loi, bandeau;
  // Au bilan, la réaction du lieu prend la place de l’essai libre.
  const libre = () => (reaction ? undefined : essais.etat());
  // Une ligne lisible posée sur la scène : ce que montre le mur jaune, ou une densité.
  function annoncer(texte, cote = "") {
    if (!texte) return void bandeau?.remove();
    bandeau ??= document.createElement("p");
    bandeau.className = "bandeau " + cote;
    if (bandeau.dataset.texte !== texte) bandeau.innerHTML = math((bandeau.dataset.texte = texte));
    if (bandeau.parentNode !== hote) hote.append(bandeau);
  }
  const lois = () => (reaction && pilote?.placer ? detail.lois(reaction.id) : undefined);
  function legender() {
    // Hors des lieux à manipuler, la scène n’attend un clic que si elle a un histogramme.
    hote.classList.toggle("lisible", !!lois());
    if (loi === undefined) annoncer(libre()?.titre);
    else annoncer(lois()[loi].formule, "droite");
  }
  // i : histogramme à voir de face, rien pour revenir à l’ensemble.
  function detailler(i) {
    if (!lois()) i = undefined;
    loi = i;
    pilote?.detailler?.(i);
    hote.querySelector(".inspect-tip")?.setAttribute("hidden", "");
    if (i === undefined) delete hote.dataset.loi;
    else hote.dataset.loi = i;
    legender();
    detail.change(i);
  }
  // Un clic sur un histogramme le montre de face ; un clic ailleurs, ou Échap, en revient.
  function choisir(ev) {
    if (!lois() || ev.target.tagName !== "CANVAS") return;
    ev.stopPropagation();
    const i = pilote.camera && pilote.viseLoi(ev, hote.getBoundingClientRect(), pilote.camera);
    if (ev.type === "click") return void ((i !== undefined || loi !== undefined) && detailler(i));
    const bulle = hote.querySelector(".inspect-tip"), mot = loi !== undefined ? "Revenir à l’ensemble" : i !== undefined && "Voir de face";
    ev.target.style.cursor = mot ? "pointer" : "";
    bulle.hidden = !mot || ev.pointerType === "touch";
    if (bulle.hidden) return;
    bulle.textContent = mot;
    bulle.style.left = Math.max(6, Math.min(ev.offsetX + 14, hote.clientWidth - bulle.offsetWidth - 6)) + "px";
    bulle.style.top = Math.max(6, ev.offsetY - bulle.offsetHeight - 8) + "px";
  }
  hote.addEventListener("click", choisir, true);
  hote.addEventListener("pointermove", choisir, true);
  document.addEventListener("keydown", (ev) => ev.key === "Escape" && loi !== undefined && detailler());
  // La vue de face remplit la scène : elle est recadrée quand la scène change de forme.
  let forme, mesures, halte;
  new ResizeObserver(() => {
    const f = hote.clientWidth / hote.clientHeight;
    if (loi !== undefined && pilote?.viser && Math.abs(f / forme - 1) > 0.02) viser();
    forme = f;
  }).observe(hote);
  function reagir(rejouer) {
    if (!pilote?.placer) return;
    if (loi !== undefined && (rejouer || !reaction)) detailler();
    const k = reaction && missions.findIndex((m) => m.id === reaction.id);
    // Lu par les tests : la mission dont le lieu réagit.
    if (reaction && lieu === k) hote.dataset.reaction = reaction.id;
    else delete hote.dataset.reaction;
    pilote.reagir(reaction && lieu === k ? { k, bilan: reaction.bilan } : undefined, rejouer);
    pilote.essayer(libre());
    legender();
  }
  // Une mission hors du défi ne retient pas le convoi.
  const passee = (m) => !!m.bilan || m.hors;
  const vierge = () => missions.every((m) => !m.bilan && !m.finies.length);
  const libelle = (m) => `${m.numero}. ${m.titre}${m.bilan ? " · terminée" : m.hors ? " · hors du défi" : m.ferme ? " · pas encore ouverte" : ""}`;
  const parId = (id) => missions.find((m) => "m" + m.numero === id);
  // Lire un point de l’image oblige la carte graphique à finir son travail.
  function mesurer() {
    const durees = [0, 1, 2].map(() => {
      const t = performance.now();
      hote.capture?.()?.getContext("2d").getImageData(0, 0, 1, 1);
      return performance.now() - t;
    });
    return durees.sort((a, b) => a - b)[1];
  }
  function alleger() {
    memoire.noter();
    hote.dataset.leger = "oui";
    pilote?.alleger?.();
  }
  // Le poste se montre de près avec le récit de la nuit, une fois le convoi arrivé.
  const viser = () => pilote.viser(lieu, lieu === undefined && finale && !nuits && missions.every(passee));
  function actualiser() {
    if (!pilote?.placer) return;
    const premiere = missions.findIndex((m) => !passee(m));
    const conseil = missions.find((m) => !m.bilan && !m.ferme);
    pilote.placer(
      missions.map((m) => m.bilan ? "n" + m.bilan.niveau : m === conseil ? "ici" : m.ferme ? "fermee" : "ouverte"),
      premiere < 0 ? missions.length : premiere,
    );
    pilote.mesurer(mesures);
    pilote.halter(halte);
    viser();
    reagir();
  }
  // Glisser sur le sol oriente l’émetteur ou déplace la coupe. Les curseurs du panneau
  // font la même chose au clavier.
  function glisser(ev) {
    if (ev.type === "pointerdown") {
      if (ev.target.tagName !== "CANVAS") return;
      ev.target.setPointerCapture(ev.pointerId);
    } else if (!ev.buttons) return;
    const e = libre(), p = e && pilote?.camera && pilote.pointer(ev, hote.getBoundingClientRect(), pilote.camera);
    if (!p) return;
    // La halte à choisir passe avant l’émetteur, qui garde son curseur.
    if (halte) return void (!halte.impacts && garer(p.km));
    if (e.id === "faisceau") essais.regler("angle", (Math.atan(Math.max(0, p.km)) * 180) / Math.PI);
    if (e.id === "cible") essais.regler("coupe", e.fixe === "x" ? p.x : p.y);
  }
  hote.addEventListener("pointerdown", glisser);
  hote.addEventListener("pointermove", glisser);
  // Hors de l’écran, la scène n’est plus dessinée : la batterie dure plus longtemps.
  const veille = new IntersectionObserver((liste) => {
    visible = liste.at(-1).isIntersecting;
    pilote?.montrer?.(visible);
  });
  veille.observe(hote);
  return {
    // numero : mission affichée de près, rien pour la vue d’ensemble.
    afficher(liste, numero) {
      missions = liste;
      lieu = numero && numero - 1;
      hote.hidden = false;
      hote.classList.toggle("proche", !!numero);
      hote.classList.toggle("actif", !!mesures || !!essais.etat());
      if (monte) return actualiser();
      monte = true;
      gestionnaire.open(hote, async () => {
        const [{ render3d }, { pose, vallee }, sources] = await Promise.all([
          import("./kit/engine/rendering/renderer3d.js"),
          import("./scene/vallee.js"),
          import("./scene/modeles.js").then((m) => m.charger()),
          document.fonts?.load("700 60px Barlow"),
        ]);
        return (h) => {
          const cadre = pose(), veiller = surveiller(mesurer, alleger);
          pilote = {
            passe: () => essais.passe(),
            bruit,
            aspect: () => h.clientWidth / h.clientHeight,
            nuitee(e) {
              hote.dataset.nuits = e.fini ? "fin" : "en cours";
              nuitee(e);
            },
            depart: (oui) => (oui ? (hote.dataset.depart = "oui") : delete hote.dataset.depart),
          };
          const fermer = render3d(h, cadre, (c) => vallee({ ...c, sources }, cadre, pilote, h.clientWidth < 600), {
            describe: (id) => (id === "m" + (lieu + 1) && (mesures ? (mesures.reste ? "Mesurer" : "Plus de mesure d’essai") : reaction ? "Rejouer" : halte ? (halte.impacts ? "Le convoi à l’arrêt" : "Faire glisser le convoi") : essais.geste())) || libelle(parId(id)),
            project: (camera) => {
              pilote.camera = camera;
              if (visible && !hote.dataset.leger) veiller();
            },
            inspect: (id) => {
              if (hote.dataset.depart) return void pilote.passer();
              if (mesures) return void (id === "m" + (lieu + 1) && mesures.reste && essayer(mesures.rang));
              if (lieu !== undefined) return void (id === "m" + (lieu + 1) && (reaction ? reagir(true) : essais.lancer()));
              const m = id && parId(id);
              if (m && (!m.ferme || m.situation)) ouvrir(m.id);
            },
          });
          if (memoire.lire()) alleger();
          actualiser();
          // Une partie neuve s’ouvre sur le départ du convoi, une seule fois.
          if (ouverture && lieu === undefined && vierge()) pilote.partir();
          ouverture = false;
          hote.dataset.pret = "oui";
          return fermer;
        };
      }, (e) => {
        this.fermer();
        echec(e);
      });
    },
    // page affichée à côté de la scène.
    page(id) {
      const avant = finale;
      finale = id === "nuit" || id === "decisions";
      if (finale !== avant && pilote?.placer) viser();
    },
    // oui : la prochaine scène s’ouvrira sur le départ du convoi.
    nouvelle(oui = true) {
      ouverture = oui;
    },
    // Le départ ou l’arrivée, rejoués depuis n’importe quelle page de la salle.
    revoir() {
      if (lieu === undefined && !missions.find((m) => !m.hors).bilan) return void pilote?.partir?.();
      finale = true;
      if (lieu === undefined && missions.every(passee)) pilote?.viser?.(undefined, true, true);
    },
    // r : { id, bilan } quand le bilan est à l’écran, rien sinon.
    reagir(r) {
      reaction = r;
      reagir();
    },
    // d : les nuits à rejouer, rien pour revenir ; bout : montrer tout de suite la fin.
    nuits(d, bout) {
      const avant = nuits;
      nuits = d;
      if (!d) delete hote.dataset.nuits;
      if (!pilote?.placer || (!d && !avant)) return;
      pilote.nuits(d, bout);
      if (!bout) viser();
    },
    rejouer: () => reagir(true),
    prete: () => !!pilote?.placer,
    detailler,
    // s : les mesures d’essai de la mission 9, tant que leur volet est ouvert.
    mesurer(s) {
      if (s === mesures) return;
      mesures = s;
      hote.classList.toggle("actif", !!s || !!essais.etat());
      if (pilote?.placer) pilote.mesurer(s);
    },
    // h : la halte à choisir, mission 3, ou celle que la correction commente.
    halter(h) {
      halte = h;
      if (pilote?.placer) pilote.halter(h);
    },
    essayer() {
      pilote?.essayer?.(libre());
      if (pilote?.placer) legender();
    },
    fermer() {
      hote.hidden = true;
      if (!monte) return;
      monte = false;
      nuits = loi = undefined;
      delete hote.dataset.loi;
      annoncer();
      delete hote.dataset.nuits;
      pilote = undefined;
      delete hote.dataset.pret;
      delete hote.dataset.leger;
      delete hote.dataset.depart;
      delete hote.dataset.reaction;
      gestionnaire.close();
    },
  };
}
