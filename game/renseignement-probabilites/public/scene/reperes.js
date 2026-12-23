// Les onze lieux de mission, posés au bord de la route. Leurs mouvements suivent
// les lois du jeu : barrière libre quatre fois sur dix, balises exponentielles,
// direction du faisceau uniforme. Ils illustrent l’énoncé et ne donnent aucune réponse.
import * as T from "../kit/three.module.min.js";
import { CLASSES, classes, segment } from "../essais.js";

// Échelles au sol, partagées avec la lecture des gestes : 1 km de route, 1 km de zone.
export const KM_ROUTE = 1.7, KM_ZONE = 1.9, CENTRE = 0.7;

const rouge = 0xe0573f;
const or = 0xffca61, bleu = 0x6fb7ff, vert = 0x7fd6a4;
const expo = (m) => -m * Math.log(1 - Math.random());

// Étiquette posée sur le sol, face à la caméra ; h : hauteur des lettres.
export function plaques(g) {
  const { geo, mesh } = g;
  return (p, texte, x, z, l = 0.5, h = 0.36) => {
    const fond = g.canvas(Math.round((128 * l) / h), 128, (c, W, H) => {
      c.fillStyle = "#0b1a33";
      c.fillRect(0, 0, W, H);
      c.font = "700 96px Barlow, sans-serif";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillStyle = "#f7f6ef";
      c.fillText(texte, W / 2, H / 2 + 6, W - 8);
    });
    const s = mesh(geo(T.PlaneGeometry, l, h), fond, x, 0.16, z, p);
    s.rotation.x = -Math.PI / 4;
    return s;
  };
}

export function reperes(g, reduce) {
  const { geo, mesh, glow, clock } = g;
  const { placer, tache } = g.modeles;
  // Une action répétée à des instants tirés au sort ; rien ne bouge en mode réduit.
  const rythme = (delai, fn) => {
    let suivant = 0;
    if (reduce) return fn(0);
    clock.push((t) => {
      if (t < suivant) return;
      suivant = t + delai();
      fn(t);
    });
  };
  const lampe = (p, x, y, z, couleur, r = 0.14) => mesh(geo(T.SphereGeometry, r, 10, 8), glow(couleur), x, y, z, p);
  // Matière propre à une pièce que le jeu allume, éteint ou colore.
  const allumer = (piece, couleur) => {
    piece.material = new T.MeshBasicMaterial({ color: couleur });
    g.liberer(piece.material);
    return piece.material;
  };
  // Zone au sol : un contour de points [x, z] rempli d’une lueur.
  const zone = (p, contour, couleur, opacite) => {
    const forme = new T.Shape(contour.map(([x, z]) => new T.Vector2(x, -z)));
    const s = mesh(new T.ShapeGeometry(forme), glow(couleur, opacite), 0, 0.05, 0, p);
    s.rotation.x = -Math.PI / 2;
    g.liberer(s.geometry);
    return s;
  };
  // Colonnes d’un histogramme posé au sol, cachées tant que rien n’est essayé.
  const colonnes = (p, xs, z, l, couleur) => {
    const groupe = g.group(0, 0, 0, p);
    const barres = xs.map((x, k) => mesh(geo(T.BoxGeometry, l, 1, 0.4), glow(couleur(k), 0.92), x, 0, z, groupe));
    groupe.visible = false;
    return {
      groupe,
      poser(n) {
        const max = Math.max(8, ...n);
        barres.forEach((b, k) => {
          const h = Math.max(0.02, (2.3 * n[k]) / max);
          b.scale.y = h;
          b.position.y = 0.08 + h / 2;
        });
      },
    };
  };
  const plaque = plaques(g);
  // Des points tirés au hasard dans un cadre, un à la fois.
  const tirs = (p, n, tirer, couleur) => {
    const points = Array.from({ length: n }, () => lampe(p, 0, 0.09, 0, couleur, 0.06));
    const poser = (m) => { const [x, z] = tirer(); m.position.set(x, 0.09, z); };
    points.forEach(poser);
    let k = 0;
    p.userData.retirer = () => points.forEach(poser);
    if (!reduce) rythme(() => 0.35, () => poser(points[k++ % n]));
  };
  const arc = (n, a, b, r, cx = 0, cz = 0) =>
    Array.from({ length: n + 1 }, (_, k) => a + ((b - a) * k) / n).map((t) => [cx + r * Math.cos(t), cz + r * Math.sin(t)]);

  return [
    // 1. Deux balises, de moyennes différentes.
    (p) => {
      const eteint = new T.Color(0x2a3340);
      for (const [x, m, c, taille] of [[-0.9, 2, or, 1], [0.9, 3, bleu, 0.82]]) {
        const b = placer("balise", p, x), h = 2.3 * taille, vif = new T.Color(c);
        b.scale.setScalar(taille);
        tache(p, x, 0.02, 0, 1.9, 1.9, 0, 0.6);
        const verre = allumer(b.getObjectByName("verre"), c);
        const halo = tache(p, x, h, 0.1, 1, 1, c, 0.8);
        halo.rotation.x = 1.15;
        const sol = tache(p, x, 0.04, 0.3, 1, 1, c, 0.4);
        let eclat = -9;
        rythme(() => expo(m), (t) => (eclat = t));
        clock.push((t) => {
          const f = reduce ? 0.6 : Math.max(0, 1 - (t - eclat) / 0.8);
          verre.color.copy(eteint).lerp(vif, 0.25 + 0.75 * f);
          halo.scale.set(0.01 + 2.6 * f, 1, 0.01 + 2.6 * f);
          sol.scale.set(0.01 + 3.4 * f, 1, 0.01 + 3 * f);
        });
      }
    },
    // 2. La barrière, levée quatre fois sur dix.
    (p) => {
      const cabine = placer("guerite", p, -1.3, 0, -0.15);
      cabine.rotation.y = 0.12;
      tache(p, -1.3, 0.02, -0.1, 2.3, 2.2, 0, 0.55);
      tache(p, -1.15, 0.09, 0.95, 2.6, 1.9, 0xff9d3c, 0.5);
      const lampadaire = new T.PointLight(0xffa94d, 3.2, 4.5);
      lampadaire.position.set(-1.2, 0.95, 0.95);
      p.add(lampadaire);
      // Le bras coupe la route, qui passe devant le poste.
      const barriere = placer("barriere", p, -0.45, 0, 0.85);
      barriere.rotation.y = -Math.PI / 2;
      tache(p, -0.45, 0.02, 0.85, 0.7, 0.7, 0, 0.6);
      const bras = barriere.getObjectByName("bras");
      let but = 0, libre = true;
      rythme(() => 3.5, () => libre && (but = Math.random() < 0.4 ? 1.25 : 0));
      clock.push(() => (bras.rotation.z += (but - bras.rotation.z) * (reduce ? 1 : 0.12)));
      // Feu du poste : rouge barrière baissée, vert barrière levée.
      const verre = barriere.getObjectByName("verre"), feux = [glow(0xff4a33), glow(0x5dffa0)];
      const lueurs = [0xff3a22, 0x38ff8a].map((c) => tache(p, -0.45, 0.1, 1.15, 1.9, 1.7, c, 0.45));
      const halos = [0xff3a22, 0x38ff8a].map((c) => {
        const h = tache(p, -0.42, 0.62, 0.85, 0.75, 0.75, c, 0.7);
        h.rotation.x = 1.2;
        return h;
      });
      feux.forEach((f, k) => g.assets.mats.set("feu" + k, f));
      clock.push(() => {
        const k = but > 0 ? 1 : 0;
        verre.material = feux[k];
        for (const l of [lueurs, halos]) l.forEach((o, i) => (o.visible = i === k));
      });
      // Une colonne pour les attentes nulles, à l’écart, puis une par tranche.
      const { pas, n } = CLASSES.barrage;
      const debut = 0.85, l = 0.4;
      const xs = [0.2, ...Array.from({ length: n + 1 }, (_, k) => debut + (k + 0.5) * l)];
      const h = colonnes(p, xs, -1.2, l - 0.06, (k) => (k ? bleu : or));
      plaque(h.groupe, "nulle", 0.2, -0.75, 0.75);
      for (const v of [10, 20, 30, 40, 50]) plaque(h.groupe, v + "", debut + (v / pas) * l, -0.75, 0.46);
      plaque(h.groupe, "attente (min)", 2.9, 0.05, 1.9);
      return {
        ouvrir: (oui) => (but = oui ? 1.25 : 0),
        // Voie laissée libre pendant que le convoi traverse la vallée.
        laisser(oui) {
          libre = !oui;
          if (oui) but = 1.25;
        },
        essayer(e) {
          libre = !e;
          const v = e?.attendu ? e.valeurs.slice(0, e.valeurs.length - e.attendu) : (e?.valeurs ?? []);
          h.groupe.visible = v.length > 0;
          if (!e) return;
          const { c, dela } = classes(v.filter((t) => t > 0), pas, n);
          h.poser([v.filter((t) => t === 0).length, ...c, dela]);
        },
      };
    },
    // 3. L’émetteur et son faisceau, dans une direction uniforme.
    (p) => {
      const engin = placer("emetteur", p), fourche = engin.getObjectByName("fourche");
      tache(p, 0, 0.02, 0, 2.2, 2.2, 0, 0.65);
      // La fourche ne fait que tourner ; le canon et sa lentille s’inclinent aussi.
      const tete = g.group(0, 1.55, 0, p);
      for (const nom of ["canon", "lentille"]) {
        const o = engin.getObjectByName(nom);
        tete.add(o);
        o.position.set(0, 0, 0);
      }
      const rayon = mesh(geo(T.CylinderGeometry, 0.16, 0.03, 5, 8), glow(or, 0.4), 0, 0, 2.5, tete);
      rayon.rotation.x = Math.PI / 2;
      let libre = true;
      const repos = g.group(0, 0, 0, tete);
      repos.add(rayon);
      rythme(() => 0.9, () => libre && (tete.rotation.y = reduce ? 0.8 : Math.random() * 1.5));
      tete.rotation.order = "YXZ";
      tete.rotation.x = 0.18;
      clock.push(() => (fourche.rotation.y = tete.rotation.y));
      // Sur place : le rayon touche la route au vrai point d’impact.
      const { pas, n } = CLASSES.faisceau, y = 1.55, d = KM_ROUTE;
      const vrai = mesh(geo(T.CylinderGeometry, 0.05, 0.05, 1, 8), glow(or, 0.75), 0, 0, 0, p);
      const point = lampe(p, 0, 0.12, d, or, 0.17);
      const h = colonnes(p, Array.from({ length: n }, (_, k) => (k + 0.5) * pas * d), -1.5, pas * d - 0.12, () => bleu);
      plaque(h.groupe, "O", 0, d + 0.75, 0.45);
      for (let k = 1; k <= 4; k++) for (const z of [d + 0.75, -1.05]) plaque(h.groupe, k + " km", k * d, z, 0.75);
      vrai.visible = point.visible = false;
      return {
        repos,
        essayer(e) {
          libre = !e;
          rayon.visible = !e;
          vrai.visible = point.visible = h.groupe.visible = !!e;
          if (!e) return;
          const a = (e.angle * Math.PI) / 180;
          tete.rotation.y = a;
          const but = new T.Vector3(d * Math.tan(a), 0.12, d), origine = new T.Vector3(0, y, 0);
          point.position.copy(but);
          const v = but.clone().sub(origine), l = v.length();
          vrai.scale.y = l;
          vrai.position.copy(origine).addScaledVector(v, 0.5);
          vrai.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.divideScalar(l));
          h.poser(classes(e.valeurs, pas, n).c);
        },
      };
    },
    // 4. Le demi-disque, et un véhicule quelque part dedans.
    (p) => {
      const bord = arc(24, Math.PI, 2 * Math.PI, 1.9, 0, 0.7);
      const demi = g.group(0, 0, 0, p), carre = g.group(0, 0, 0, p), repos = g.group(0, 0, 0, p), engin = g.group(0, 0, 0, repos);
      zone(demi, bord, bleu, 0.28);
      for (const [x, z] of bord.filter((_, k) => k % 4 === 0)) placer("piquet", demi, x, 0, z);
      const k = KM_ZONE, o = CENTRE;
      zone(carre, [[-k, o - k], [k, o - k], [k, o + k], [-k, o + k]], bleu, 0.28).position.y = 0.1;
      for (const [x, z] of [[-k, o - k], [k, o - k], [k, o + k], [-k, o + k]]) placer("piquet", carre, x, 0, z);
      carre.visible = false;
      const mur = mesh(geo(T.BoxGeometry, 1, 1, 0.09), glow(or, 0.8), 0, 0, 0, p);
      mur.visible = false;
      let ou = "demi";
      tirs(repos, 26, () => {
        if (ou === "carre") return [k * (2 * Math.random() - 1), o + k * (2 * Math.random() - 1)];
        const r = 1.85 * Math.sqrt(Math.random()), a = Math.PI * (1 + Math.random()); return [r * Math.cos(a), o + r * Math.sin(a)];
      }, bleu);
      placer("vehicule", engin, 0.45, 0.06, -0.25).rotation.y = -0.95;
      tache(engin, 0.45, 0.07, -0.25, 1.7, 1.5, 0, 0.7);
      return {
        repos,
        essayer(e) {
          const zone = e?.zone ?? "demi";
          demi.visible = zone === "demi";
          carre.visible = zone === "carre";
          engin.visible = !e;
          mur.visible = !!e;
          if (zone !== ou) {
            ou = zone;
            repos.userData.retirer();
          }
          if (!e) return;
          // Mur dressé sur la coupe : sa longueur fois sa hauteur ne change pas.
          const [a, b] = segment(e), l = b - a, m = ((a + b) / 2) * k, h = 1.5 / l;
          mur.scale.set(l * k, h, 1);
          mur.rotation.y = e.fixe === "x" ? Math.PI / 2 : 0;
          if (e.fixe === "x") mur.position.set(e.coupe * k, 0.1 + h / 2, o - m);
          else mur.position.set(m, 0.1 + h / 2, o - e.coupe * k);
        },
      };
    },
    // 5. Le poste de départ et son horloge.
    (p) => {
      placer("tente", p, -1.05, 0, -0.25).rotation.y = 0.3;
      tache(p, -1.05, 0.02, -0.25, 3, 3, 0, 0.55);
      tache(p, -0.75, 0.05, 0.75, 1.7, 1.5, 0xff9d3c, 0.6);
      const horloge = placer("horloge", p, 0.95, 0, 0.1);
      tache(p, 0.95, 0.02, 0.1, 1.2, 1.2, 0, 0.6);
      for (const [nom, v] of [["minutes", 1], ["heures", 1 / 12]]) {
        const a = horloge.getObjectByName(nom);
        clock.push((t) => (a.rotation.z = (nom === "heures" ? 1 : -1) - t * v * 0.6));
      }
      placer("caisse", p, 1.7, 0, -0.45).rotation.y = 0.4;
      tache(p, 1.7, 0.02, -0.45, 1.2, 1.2, 0, 0.6);
    },
    // 6. Le simulateur : un histogramme qui se remplit.
    (p) => {
      const engin = placer("simulateur", p, 0, 0, -0.55);
      tache(p, 0, 0.02, -0.55, 4.2, 2.6, 0, 0.7);
      tache(p, 1.1, 0.05, 0.5, 1.8, 1.4, 0xffb45c, 0.45);
      tache(p, 0, 0.05, 1.1, 2.6, 1.3, bleu, 0.25);
      // L’écran penche en arrière ; les colonnes sont posées sur sa dalle.
      const ecran = g.group(0, 0.75, -0.275, engin);
      for (const nom of ["ecran", "dalle"]) {
        const o = engin.getObjectByName(nom);
        ecran.add(o);
        o.position.set(0, 0, 0);
      }
      ecran.rotation.x = -0.14;
      const n = 8, compte = Array(n).fill(0);
      const barres = compte.map((_, k) => mesh(geo(T.BoxGeometry, 0.21, 1, 0.02), glow(bleu), -0.91 + k * 0.26, 0, 0.12, ecran));
      const dessiner = () => barres.forEach((b, k) => {
        const h = 0.03 + 1.1 * compte[k] / Math.max(12, ...compte);
        b.scale.y = h;
        b.position.y = 0.2 + h / 2;
      });
      const tirer = () => {
        if (Math.max(...compte) > 60) compte.fill(0);
        compte[Math.min(n - 1, Math.floor(expo(2.4)))]++;
        dessiner();
      };
      if (reduce) for (let k = 0; k < 90; k++) tirer();
      else rythme(() => 0.12, tirer);
    },
    // 7. Le pont : la route le franchit, le télémètre le vise.
    (p) => {
      placer("pont", p, 0, 0, 1.7);
      const t = placer("telemetre", p, -2.5, 0, 0.35);
      t.getObjectByName("tete").rotation.y = t.getObjectByName("lentille").rotation.y = 1.15;
      tache(p, -2.5, 0.02, 0.35, 1.2, 1.2, 0, 0.55);
    },
    // 8. Le capteur : son aiguille saute au lieu de se stabiliser.
    (p) => {
      const coffret = placer("capteur", p);
      tache(p, 0, 0.02, 0, 2.4, 1.9, 0, 0.7);
      const a = coffret.getObjectByName("aiguille");
      let but = 0;
      rythme(() => 0.7, () => (but = 1.2 - 2.4 * Math.atan(Math.tan((Math.PI / 2) * Math.random()) / 3) / (Math.PI / 2)));
      clock.push(() => (a.rotation.z += (but - a.rotation.z) * 0.25));
      const l = allumer(coffret.getObjectByName("voyant"), rouge), vif = new T.Color(rouge), eteint = new T.Color(0x4a1a18), calme = new T.Color(vert);
      let apaise = false;
      const halo = tache(p, 0, 2.06, 0.05, 1.3, 1.3, rouge, 0.7);
      halo.rotation.x = 1.2;
      clock.push((t) => {
        const oui = reduce || t % 1.6 < 1;
        l.color.copy(apaise ? calme : oui ? vif : eteint);
        halo.visible = oui && !apaise;
      });
      return { calmer: (oui) => (apaise = oui) };
    },
    // 9. Le télémètre de remplacement, qui mesure une cible.
    (p) => {
      // L’axe de visée est en biais, pour que la croix de la mire se voie du poste.
      const axe = g.group(0, 0, -0.25, p), y = 1.41;
      axe.rotation.y = 0.62;
      const appareil = placer("telemetre", axe, -1.35);
      appareil.rotation.y = Math.PI / 2;
      placer("mire", axe, 1.35).rotation.y = -Math.PI / 2;
      for (const x of [-1.35, 1.35]) tache(axe, x, 0.02, 0, 1.3, 1.5, 0, 0.55);
      const r = mesh(geo(T.BoxGeometry, 2.2, 0.025, 0.025), glow(vert, 0.75), 0.2, y, 0, axe);
      rythme(() => 0.5, () => (r.position.y = y + (reduce ? 0 : 0.12 * (Math.random() + Math.random() - 1))));
    },
    // 10. Les caisses, dont quelques-unes abîmées.
    (p) => {
      // La pile est à l’intérieur du virage, dégagée de la chaussée.
      const c = 0.64, D = 2;
      for (const [x, k, z, a] of [[-1.05, 0, 0, 0.06], [-0.35, 0, 0.05, -0.05], [0.35, 0, 0, 0.09], [-0.7, 1, 0, 0.14], [0, 1, 0.03, -0.08], [-0.36, 2, 0, 0.3]])
        placer("caisse", p, x + D, k * c, z).rotation.y = a;
      tache(p, D - 0.35, 0.02, 0.05, 3, 1.6, 0, 0.7);
      placer("caisse-abimee", p, D + 1.2, 0.1, 0.55).rotation.set(0, -0.35, 0.22);
      tache(p, D + 1.2, 0.03, 0.55, 1.3, 1.2, 0, 0.7);
    },
    // 11. La zone en croissant, estimée par des tirages dans son cadre.
    (p) => {
      const dehors = arc(26, -1.25, 1.25, 1.35, -0.5, 0), dedans = arc(20, 0.95, -0.95, 1.45, -1.15, 0);
      const contour = [...dehors, ...dedans];
      const repos = g.group(0, 0, 0, p);
      zone(repos, contour, rouge, 0.55);
      for (const [x, z] of [[-1.7, -1.5], [1.7, -1.5], [1.7, 1.5], [-1.7, 1.5]]) {
        placer("fanion", p, x, 0, z);
      }
      tirs(repos, 40, () => [3.4 * Math.random() - 1.7, 3 * Math.random() - 1.5], or);
      return { repos };
    },
  ];
}
