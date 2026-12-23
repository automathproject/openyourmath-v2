// Les onze lieux de mission, posés au bord de la route. Leurs mouvements suivent
// les lois du jeu : barrière libre quatre fois sur dix, balises exponentielles,
// direction du faisceau uniforme. Ils illustrent l’énoncé et ne donnent aucune réponse.
import * as T from "../kit/three.module.min.js";
import { CLASSES, classes, segment } from "../essais.js";

// Échelles au sol, partagées avec la lecture des gestes : 1 km de route, 1 km de zone.
export const KM_ROUTE = 1.7, KM_ZONE = 1.9, CENTRE = 0.7;

const acier = 0x6b7a88, sombre = 0x24303f, bois = 0x7a5636, toile = 0x53664a, clair = 0xe9e2cc, rouge = 0xe0573f;
const or = 0xffca61, bleu = 0x6fb7ff, vert = 0x7fd6a4;
const expo = (m) => -m * Math.log(1 - Math.random());

export function reperes(g, reduce) {
  const { geo, mesh, box, cyl, glow, clock } = g;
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
  const trepied = (p, x, z, h) => {
    for (const a of [0, 2.1, 4.2]) {
      const pied = cyl(x + 0.24 * Math.cos(a), h / 2, z + 0.24 * Math.sin(a), 0.035, 0.035, h * 1.05, acier, p, 6);
      pied.rotation.set(-0.42 * Math.sin(a) / h, 0, 0.42 * Math.cos(a) / h);
    }
  };
  const caisse = (p, x, y, z, c = bois, a = 0, s = 0.62) => {
    const b = g.group(x, y + s / 2, z, p);
    b.rotation.y = a;
    box(0, 0, 0, s, s, s, c, b);
    box(0, 0, 0, s * 1.03, s * 0.14, s * 1.03, sombre, b);
    return b;
  };
  const tente = (p, x, z, l, c = toile) => {
    const t = mesh(geo(T.CylinderGeometry, 0.01, l * 0.62, l * 0.62, 4), c, x, l * 0.31, z, p);
    t.rotation.y = Math.PI / 4;
    t.scale.x = 1.35;
    return t;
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
  // Étiquette posée sur le sol, face à la caméra ; h : hauteur des lettres.
  const plaque = (p, texte, x, z, l = 0.5, h = 0.36) => {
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
      for (const [x, m, c, h] of [[-0.9, 2, or, 2.2], [0.9, 3, bleu, 1.8]]) {
        box(x, 0.12, 0, 0.7, 0.24, 0.7, sombre, p);
        cyl(x, h / 2, 0, 0.05, 0.09, h, acier, p, 6);
        const l = lampe(p, x, h + 0.1, 0, c, 0.2);
        const halo = mesh(geo(T.SphereGeometry, 0.5, 12, 8), glow(c, 0.25), x, h + 0.1, 0, p);
        let eclat = -9;
        rythme(() => expo(m), (t) => (eclat = t));
        clock.push((t) => {
          const f = reduce ? 0.6 : Math.max(0, 1 - (t - eclat) / 0.8);
          l.scale.setScalar(0.7 + 0.5 * f);
          halo.scale.setScalar(0.01 + 1.5 * f);
        });
      }
    },
    // 2. La barrière, levée quatre fois sur dix.
    (p) => {
      box(-1.2, 0.55, -0.1, 0.9, 1.1, 0.9, 0x8a8f86, p);
      box(-1.2, 1.17, -0.1, 1.15, 0.12, 1.15, sombre, p);
      box(-1.2, 0.72, 0.36, 0.45, 0.35, 0.04, glow(0xffda87), p);
      box(-0.45, 0.45, 0.9, 0.22, 0.9, 0.22, sombre, p);
      // Le bras coupe la route, qui passe devant le poste.
      const socle = g.group(-0.45, 0.82, 0.9, p);
      socle.rotation.y = -Math.PI / 2;
      const bras = g.group(0, 0, 0, socle);
      for (let j = 0; j < 5; j++) box(0.2 + j * 0.38, 0, 0, 0.38, 0.11, 0.11, j % 2 ? clair : rouge, bras);
      let but = 0, libre = true;
      rythme(() => 3.5, () => libre && (but = Math.random() < 0.4 ? 1.25 : 0));
      clock.push(() => (bras.rotation.z += (but - bras.rotation.z) * (reduce ? 1 : 0.12)));
      // Feu du poste : rouge barrière baissée, vert barrière levée.
      const feux = [rouge, vert].map((c) => lampe(p, -0.45, 1.12, 0.9, c, 0.17));
      clock.push(() => feux.forEach((f, k) => (f.visible = (but > 0) === (k === 1))));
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
        essayer(e) {
          libre = !e;
          const v = e?.attendu ? e.valeurs.slice(0, -1) : (e?.valeurs ?? []);
          h.groupe.visible = v.length > 0;
          if (!e) return;
          const { c, dela } = classes(v.filter((t) => t > 0), pas, n);
          h.poser([v.filter((t) => t === 0).length, ...c, dela]);
        },
      };
    },
    // 3. L’émetteur et son faisceau, dans une direction uniforme.
    (p) => {
      cyl(0, 0.7, 0, 0.3, 0.55, 1.4, sombre, p, 8);
      const tete = g.group(0, 1.55, 0, p);
      box(0, 0, 0, 0.5, 0.36, 0.5, acier, tete);
      const rayon = mesh(geo(T.CylinderGeometry, 0.16, 0.03, 5, 8), glow(or, 0.4), 0, 0, 2.5, tete);
      rayon.rotation.x = Math.PI / 2;
      lampe(tete, 0, 0, 0.27, or, 0.13);
      let libre = true;
      rythme(() => 0.9, () => libre && (tete.rotation.y = reduce ? 0.8 : Math.random() * 1.5));
      tete.rotation.order = "YXZ";
      tete.rotation.x = 0.18;
      // Sur place : le rayon touche la route au vrai point d’impact.
      const { pas, n } = CLASSES.faisceau, y = 1.55, d = KM_ROUTE;
      const vrai = mesh(geo(T.CylinderGeometry, 0.05, 0.05, 1, 8), glow(or, 0.75), 0, 0, 0, p);
      const point = lampe(p, 0, 0.12, d, or, 0.17);
      const h = colonnes(p, Array.from({ length: n }, (_, k) => (k + 0.5) * pas * d), -1.5, pas * d - 0.12, () => bleu);
      plaque(h.groupe, "O", 0, d + 0.75, 0.45);
      for (let k = 1; k <= 4; k++) for (const z of [d + 0.75, -1.05]) plaque(h.groupe, k + " km", k * d, z, 0.75);
      vrai.visible = point.visible = false;
      return {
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
      const demi = g.group(0, 0, 0, p), carre = g.group(0, 0, 0, p), engin = g.group(0, 0, 0, p);
      zone(demi, bord, bleu, 0.28);
      for (const [x, z] of bord.filter((_, k) => k % 4 === 0)) cyl(x, 0.22, z, 0.03, 0.03, 0.44, clair, demi, 5);
      const k = KM_ZONE, o = CENTRE;
      zone(carre, [[-k, o - k], [k, o - k], [k, o + k], [-k, o + k]], bleu, 0.28).position.y = 0.1;
      for (const [x, z] of [[-k, o - k], [k, o - k], [k, o + k], [-k, o + k]]) cyl(x, 0.22, z, 0.03, 0.03, 0.44, clair, carre, 5);
      carre.visible = false;
      const mur = mesh(geo(T.BoxGeometry, 1, 1, 0.09), glow(or, 0.8), 0, 0, 0, p);
      mur.visible = false;
      let ou = "demi";
      tirs(p, 26, () => {
        if (ou === "carre") return [k * (2 * Math.random() - 1), o + k * (2 * Math.random() - 1)];
        const r = 1.85 * Math.sqrt(Math.random()), a = Math.PI * (1 + Math.random()); return [r * Math.cos(a), o + r * Math.sin(a)];
      }, bleu);
      box(0.5, 0.28, -0.3, 0.9, 0.3, 0.5, 0x8a4a3c, engin);
      box(0.4, 0.52, -0.3, 0.45, 0.24, 0.44, sombre, engin);
      return {
        essayer(e) {
          const zone = e?.zone ?? "demi";
          demi.visible = zone === "demi";
          carre.visible = zone === "carre";
          engin.visible = !e;
          mur.visible = !!e;
          if (zone !== ou) {
            ou = zone;
            p.userData.retirer();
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
      tente(p, -1.1, -0.1, 1.7);
      cyl(0.8, 0.9, 0, 0.06, 0.09, 1.8, acier, p, 6);
      const cadran = g.group(0.8, 2.05, 0.05, p);
      cyl(0, 0, 0, 0.56, 0.56, 0.14, clair, cadran, 24).rotation.x = Math.PI / 2;
      for (const [l, v] of [[0.44, 1], [0.3, 1 / 12]]) {
        const a = g.group(0, 0, 0.1, cadran);
        box(0, l / 2, 0, 0.06, l, 0.03, sombre, a);
        clock.push((t) => (a.rotation.z = -t * v * 0.6));
      }
      caisse(p, 1.6, 0, 0.3, bois, 0.4, 0.5);
    },
    // 6. Le simulateur : un histogramme qui se remplit.
    (p) => {
      box(0, 0.28, -0.1, 2.9, 0.2, 1.1, sombre, p);
      for (const x of [-1, 1]) cyl(x, 0.2, 0.4, 0.2, 0.2, 0.16, 0x11161d, p, 12).rotation.x = Math.PI / 2;
      box(0, 1.25, -0.3, 2.7, 1.7, 0.1, 0x0d1b2e, p);
      const n = 8, compte = Array(n).fill(0);
      const barres = compte.map((_, k) => mesh(geo(T.BoxGeometry, 0.24, 1, 0.05), glow(bleu), -1.05 + k * 0.3, 0.5, -0.2, p));
      const dessiner = () => barres.forEach((b, k) => {
        const h = 0.03 + 1.4 * compte[k] / Math.max(12, ...compte);
        b.scale.y = h;
        b.position.y = 0.5 + h / 2;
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
      for (const z of [-0.62, 0.62]) {
        box(0, 0.75, 1.7 + z, 3.4, 0.09, 0.09, clair, p);
        for (let x = -1.6; x <= 1.7; x += 0.8) box(x, 0.55, 1.7 + z, 0.08, 0.5, 0.08, clair, p);
      }
      box(0, 0.24, 1.7, 3.2, 0.16, 1.3, 0x6d6457, p);
      for (const x of [-1.3, 1.3]) box(x, 0.02, 1.7, 0.3, 0.5, 1.3, 0x565047, p);
    },
    // 8. Le capteur : son aiguille saute au lieu de se stabiliser.
    (p) => {
      box(0, 0.7, 0, 1.3, 1.4, 0.7, 0x3b4d5e, p);
      const cadran = cyl(0, 0.85, 0.38, 0.5, 0.5, 0.06, clair, p, 24);
      cadran.rotation.x = Math.PI / 2;
      const a = g.group(0, 0.7, 0.44, p);
      box(0, 0.2, 0, 0.05, 0.42, 0.03, rouge, a);
      let but = 0;
      rythme(() => 0.7, () => (but = 1.2 - 2.4 * Math.atan(Math.tan((Math.PI / 2) * Math.random()) / 3) / (Math.PI / 2)));
      clock.push(() => (a.rotation.z += (but - a.rotation.z) * 0.25));
      cyl(0.4, 1.9, 0, 0.03, 0.04, 1, acier, p, 6);
      const l = lampe(p, 0.4, 2.45, 0, rouge, 0.13);
      clock.push((t) => (l.visible = reduce || t % 1.6 < 1));
    },
    // 9. Le télémètre de remplacement, qui mesure une cible.
    (p) => {
      trepied(p, -1, 0.1, 1.2);
      box(-1, 1.36, 0.1, 0.62, 0.34, 0.4, 0x3d5a45, p);
      lampe(p, -0.66, 1.36, 0.1, vert, 0.08);
      box(1.3, 0.8, 0.1, 0.08, 1.6, 0.9, clair, p);
      const r = mesh(geo(T.BoxGeometry, 1.9, 0.03, 0.03), glow(vert, 0.75), 0.3, 1.36, 0.1, p);
      rythme(() => 0.5, () => (r.position.y = 1.36 + (reduce ? 0 : 0.12 * (Math.random() + Math.random() - 1))));
    },
    // 10. Les caisses, dont quelques-unes abîmées.
    (p) => {
      for (const [x, y, z, c, a] of [[-0.9, 0, 0, bois, 0.1], [-0.2, 0, 0.1, bois, -0.1], [0.55, 0, 0, 0x6a3a2c, 0.2], [-0.55, 0.62, 0, bois, 0.3], [0.2, 0.62, 0.05, bois, 0], [-0.2, 1.24, 0, 0x8a6a45, 0.5]]) caisse(p, x, y, z, c, a);
      caisse(p, 1.45, 0.05, 0.4, 0x6a3a2c, 0.7).rotation.z = 0.35;
    },
    // 11. La zone en croissant, estimée par des tirages dans son cadre.
    (p) => {
      const dehors = arc(26, -1.25, 1.25, 1.35, -0.5, 0), dedans = arc(20, 0.95, -0.95, 1.45, -1.15, 0);
      const contour = [...dehors, ...dedans];
      zone(p, contour, rouge, 0.55);
      for (const [x, z] of [[-1.7, -1.5], [1.7, -1.5], [1.7, 1.5], [-1.7, 1.5]]) {
        cyl(x, 0.35, z, 0.04, 0.04, 0.7, clair, p, 5);
        box(x + 0.14, 0.6, z, 0.28, 0.18, 0.02, rouge, p);
      }
      tirs(p, 40, () => [3.4 * Math.random() - 1.7, 3 * Math.random() - 1.5], or);
    },
  ];
}
