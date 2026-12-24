// La halte du convoi, mission 3 : un camion à placer sur la vraie route, de 0 à 8 km de O,
// et la bande où un éclair le révèle. À la correction, 200 éclairs simulés tombent.
import * as T from "../kit/three.module.min.js";
import { plaques } from "./reperes.js";

const OR = 0xffca61, BLEU = 0x6fb7ff;
const MAX = 8, N = 200, DUREE = 4, BORDS = 9;

// ou(k) : point de la route à k km de O ; garer(k) : y met le camion.
export function creerHalte(g, { ou, garer, camion, reduce }) {
  const groupe = g.group(0, 0, 0), plaque = plaques(g);
  groupe.visible = false;
  for (let k = 0; k <= MAX; k++) {
    const p = ou(k);
    plaque(groupe, k ? k + " km" : "O", p.x, p.z + 1.4, k ? 1 : 0.5, 0.46);
  }
  // La bande suit la route : deux bords, déplacés avec le camion.
  const forme = new T.BufferGeometry(), bords = new Float32Array(6 * BORDS), faces = [];
  for (let k = 1; k < BORDS; k++) faces.push(2 * k - 2, 2 * k, 2 * k - 1, 2 * k - 1, 2 * k, 2 * k + 1);
  forme.setAttribute("position", new T.BufferAttribute(bords, 3));
  forme.setIndex(faces);
  const teinte = new T.MeshBasicMaterial({ color: OR, transparent: true, opacity: 0.4, side: T.DoubleSide, depthWrite: false });
  const bande = new T.Mesh(forme, teinte);
  bande.frustumCulled = false;
  bande.renderOrder = 1;
  groupe.add(bande);
  const trait = new T.BoxGeometry(0.055, 0.6, 0.055), blanc = new T.MeshBasicMaterial();
  const eclairs = new T.InstancedMesh(trait, blanc, N), m = new T.Matrix4(), couleur = new T.Color();
  eclairs.frustumCulled = false;
  groupe.add(eclairs);
  for (const x of [forme, teinte, trait, blanc, eclairs]) g.liberer(x);

  let etat, place, depart;
  function installer(k) {
    place = k;
    garer(k);
    for (let i = 0; i < BORDS; i++) {
      const p = ou(k - 0.5 + i / (BORDS - 1));
      bords.set([p.x, p.y + 0.05, p.z - 0.75, p.x, p.y + 0.05, p.z + 0.75], 6 * i);
    }
    forme.attributes.position.needsUpdate = true;
  }
  // Les n premiers éclairs ; ceux de la bande sont jaunes.
  function tomber(n) {
    eclairs.count = n;
    if (!n) return;
    etat.impacts.slice(0, n).forEach((x, i) => {
      const p = ou(Math.min(x, MAX + 1)), oui = Math.abs(x - etat.x) <= etat.portee;
      // Un peu de largeur : deux éclairs voisins restent distincts.
      m.makeTranslation(p.x, x > MAX + 0.4 ? -5 : 0.36, p.z + 0.5 * Math.sin(i * 2.4));
      eclairs.setMatrixAt(i, m);
      eclairs.setColorAt(i, couleur.set(oui ? OR : BLEU));
    });
    eclairs.instanceMatrix.needsUpdate = true;
    eclairs.instanceColor.needsUpdate = true;
  }
  return {
    // e : { x } pendant le choix, { x, portee, impacts } à la correction, rien ailleurs.
    montrer(e, t) {
      const neuve = e?.impacts && e.impacts !== etat?.impacts;
      etat = e;
      groupe.visible = camion.visible = !!e;
      if (!e) return void (place = undefined);
      if (place === undefined || reduce || e.impacts) installer(e.x);
      if (!e.impacts) tomber(0);
      else if (neuve) {
        depart = t;
        tomber(reduce ? N : 0);
      }
    },
    avancer(t) {
      if (!etat || reduce) return;
      if (place !== etat.x) {
        const d = etat.x - place;
        installer(Math.abs(d) < 0.01 ? etat.x : place + 0.2 * d);
      }
      // La caméra finit d’arriver avant les premiers éclairs.
      if (etat.impacts && eclairs.count < N) {
        const n = Math.round(N * Math.min(1, Math.max(0, (t - depart - 1.2) / DUREE)));
        if (n !== eclairs.count) tomber(n);
      }
    },
  };
}
