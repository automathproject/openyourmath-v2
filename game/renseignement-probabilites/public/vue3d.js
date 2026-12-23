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

export function vue3d({ hote, ouvrir, echec, essais, nuitee }) {
  const gestionnaire = createSceneManager(() => !hote.hidden);
  let pilote, missions, lieu, monte = false, visible = true, finale = false, ouverture = true, reaction, nuits;
  // Au bilan, la réaction du lieu prend la place de l’essai libre.
  const libre = () => (reaction ? undefined : essais.etat());
  function reagir(rejouer) {
    if (!pilote?.placer) return;
    const k = reaction && missions.findIndex((m) => m.id === reaction.id);
    // Lu par les tests : la mission dont le lieu réagit.
    if (reaction && lieu === k) hote.dataset.reaction = reaction.id;
    else delete hote.dataset.reaction;
    pilote.reagir(reaction && lieu === k ? { k, bilan: reaction.bilan } : undefined, rejouer);
    pilote.essayer(libre());
  }
  const vierge = () => missions.every((m) => !m.bilan && !m.finies.length);
  const libelle = (m) => `${m.numero}. ${m.titre}${m.bilan ? " · terminée" : m.ferme ? " · pas encore ouverte" : ""}`;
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
  const viser = () => pilote.viser(lieu, lieu === undefined && finale && !nuits && missions.every((m) => m.bilan));
  function actualiser() {
    if (!pilote?.placer) return;
    const premiere = missions.findIndex((m) => !m.bilan);
    const conseil = missions.find((m) => !m.bilan && !m.ferme);
    pilote.placer(
      missions.map((m) => m.bilan ? "n" + m.bilan.niveau : m === conseil ? "ici" : m.ferme ? "fermee" : "ouverte"),
      premiere < 0 ? missions.length : premiere,
    );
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
      hote.classList.toggle("actif", !!essais.etat());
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
            nuitee(e) {
              hote.dataset.nuits = e.fini ? "fin" : "en cours";
              nuitee(e);
            },
            depart: (oui) => (oui ? (hote.dataset.depart = "oui") : delete hote.dataset.depart),
          };
          const fermer = render3d(h, cadre, (c) => vallee({ ...c, sources }, cadre, pilote, h.clientWidth < 600), {
            describe: (id) => (id === "m" + (lieu + 1) && (reaction ? "Rejouer" : essais.geste())) || libelle(parId(id)),
            project: (camera) => {
              pilote.camera = camera;
              if (visible && !hote.dataset.leger) veiller();
            },
            inspect: (id) => {
              if (hote.dataset.depart) return void pilote.passer();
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
    nouvelle() {
      ouverture = true;
    },
    // Le départ ou l’arrivée, rejoués depuis n’importe quelle page de la salle.
    revoir() {
      if (lieu === undefined && !missions[0].bilan) return void pilote?.partir?.();
      finale = true;
      if (lieu === undefined && missions.every((m) => m.bilan)) pilote?.viser?.(undefined, true, true);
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
    essayer: () => pilote?.essayer?.(libre()),
    fermer() {
      hote.hidden = true;
      if (!monte) return;
      monte = false;
      nuits = undefined;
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
