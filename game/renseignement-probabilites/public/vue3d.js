// La vue 3D de la salle de veille. Three.js n’est chargé qu’à la première
// ouverture. Sans WebGL, ou si le chargement échoue, le jeu continue en 2D.
import { createSceneManager } from "./kit/engine/scenes/manager.js";

export function vue3d({ hote, ouvrir, echec, essais }) {
  const gestionnaire = createSceneManager(() => !hote.hidden);
  let pilote, missions, lieu, monte = false, visible = true;
  const libelle = (m) => `${m.numero}. ${m.titre}${m.bilan ? " · terminée" : m.ferme ? " · pas encore ouverte" : ""}`;
  const parId = (id) => missions.find((m) => "m" + m.numero === id);
  function actualiser() {
    if (!pilote?.placer) return;
    const premiere = missions.findIndex((m) => !m.bilan);
    const conseil = missions.find((m) => !m.bilan && !m.ferme);
    pilote.placer(
      missions.map((m) => m.bilan ? "n" + m.bilan.niveau : m === conseil ? "ici" : m.ferme ? "fermee" : "ouverte"),
      premiere < 0 ? missions.length : premiere,
    );
    pilote.viser(lieu);
    pilote.essayer(essais.etat());
  }
  // Glisser sur le sol oriente l’émetteur ou déplace la coupe. Les curseurs du panneau
  // font la même chose au clavier.
  function glisser(ev) {
    if (ev.type === "pointerdown") {
      if (ev.target.tagName !== "CANVAS") return;
      ev.target.setPointerCapture(ev.pointerId);
    } else if (!ev.buttons) return;
    const e = essais.etat(), p = e && pilote?.camera && pilote.pointer(ev, hote.getBoundingClientRect(), pilote.camera);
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
        const [{ render3d }, { pose, vallee }] = await Promise.all([
          import("./kit/engine/rendering/renderer3d.js"),
          import("./scene/vallee.js"),
          document.fonts?.load("700 60px Barlow"),
        ]);
        return (h) => {
          const cadre = pose();
          pilote = { passe: () => essais.passe() };
          const fermer = render3d(h, cadre, (c) => vallee(c, cadre, pilote, h.clientWidth < 600), {
            describe: (id) => (id === "m" + (lieu + 1) && essais.geste()) || libelle(parId(id)),
            project: (camera) => (pilote.camera = camera),
            inspect: (id) => {
              if (lieu !== undefined) return void (id === "m" + (lieu + 1) && essais.lancer());
              const m = id && parId(id);
              if (m && (!m.ferme || m.situation)) ouvrir(m.id);
            },
          });
          actualiser();
          hote.dataset.pret = "oui";
          return fermer;
        };
      }, (e) => {
        this.fermer();
        echec(e);
      });
    },
    prete: () => !!pilote?.placer,
    essayer: () => pilote?.essayer?.(essais.etat()),
    fermer() {
      hote.hidden = true;
      if (!monte) return;
      monte = false;
      pilote = undefined;
      delete hote.dataset.pret;
      gestionnaire.close();
    },
  };
}
