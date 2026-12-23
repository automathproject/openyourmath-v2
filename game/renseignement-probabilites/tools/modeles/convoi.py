# Modèles du convoi, d’après conception/references-3d/planches.
# Lancer depuis le dossier du jeu :
#   blender --background --python tools/modeles/convoi.py
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Matrix, Vector
from atelier import Piece, exporter
import lieux

VERT, VERT_CLAIR, VERT_SOMBRE = "#676a3d", "#717444", "#474b2b"
BACHE, BACHE_OMBRE, BACHE_HAUT = "#9a8060", "#5f4c39", "#aca396"
METAL, NOIR, PNEU, JANTE = "#5b5048", "#1d2024", "#33302f", "#4a4542"
BETON, BOIS, TOIT, VITRE = "#8f8a82", "#7d7550", "#66747f", "#24364f"


def camion():
    c = Piece("caisse")
    Z = 2.85  # le milieu du camion est à l’origine

    def b(x, y, z, l, h, p, col, **k):
        c.boite(x, y, z - Z, l, h, p, col, **k)

    # Châssis, ponts et réservoirs.
    for x in (-0.42, 0.42):
        b(x, 0.92, 2.7, 0.14, 0.2, 5.2, NOIR)
    for z in (1.03, 2.03, 4.83):
        b(0, 0.52, z, 1.6, 0.16, 0.18, NOIR)
        c.cylindre(0, 0.52, z - Z, 0.2, 0.3, NOIR, axe="x", n=8)
    for s in (-1, 1):
        c.cylindre(s * 0.88, 0.72, 3.3 - Z, 0.23, 0.82, VERT, axe="z", n=8, biseau=0.02, phase=0.5)
        for z in (3.1, 3.5):
            b(s * 0.88, 0.72, z, 0.5, 0.5, 0.05, VERT_SOMBRE, biseau=0)

    # Plateau : ridelles à trois planches et montants.
    b(0, 1.12, 1.7, 2.24, 0.1, 3.36, VERT_SOMBRE)
    for s in (-1, 1):
        for k in range(3):
            b(s * 1.1, 1.23 + k * 0.15, 1.7, 0.08, 0.14, 3.34, VERT, biseau=0.014)
        for z in (0.08, 0.72, 1.36, 2.0, 2.66, 3.32):
            b(s * 1.15, 1.36, z, 0.05, 0.5, 0.09, VERT_CLAIR, biseau=0.012)
        # Ailes arrière : deux pans au-dessus des roues.
        c.profil([(z - Z, y) for z, y in ((0.36, 0.72), (0.52, 1.07), (0.6, 1.07), (0.44, 0.72))], s * 0.7, s * 1.12, VERT, biseau=0.01)
        c.profil([(z - Z, y) for z, y in ((2.44, 1.07), (2.62, 0.72), (2.7, 0.72), (2.52, 1.07))], s * 0.7, s * 1.12, VERT, biseau=0.01)
    for z in (0.03, 3.37):
        for k in range(3):
            b(0, 1.23 + k * 0.15, z, 2.2, 0.14, 0.07, VERT, biseau=0.014)
    for x in (-0.75, -0.25, 0.25, 0.75):
        b(x, 1.36, -0.03, 0.08, 0.5, 0.05, VERT_CLAIR, biseau=0.012)
    b(0, 0.88, 0.08, 1.2, 0.16, 0.12, NOIR)

    # Bâche : arceaux, creux et plis en triangles.
    N = 7
    pts, faces, tons = [], [], []
    for i in range(N):
        z, haut = 3.4 * i / (N - 1), i % 2 == 1
        g = 0.02 if haut else -0.03
        q = 0.06 if 0 < i < N - 1 else 0.0
        pts += [(x, y, z - Z) for x, y in (
            (-1.14, 1.56), (-1.16 - g, 2.5 + (0.1 if haut else -0.1)), (-0.72, 2.76 + (0.08 if haut else -0.05)), (0, 2.88 + (0.09 if haut else -0.02) + q / 2),
            (0.72, 2.76 + (0.08 if haut else -0.05)), (1.16 + g, 2.5 + (0.1 if haut else -0.1)), (1.14, 1.56))]
    # Un point rentré au bas de chaque travée : il donne les grands plis en V.
    plis = []
    for i in range(N - 1):
        for s in (-1, 1):
            plis.append(len(pts))
            pts.append((s * 1.06, 1.95, 3.4 * (i + 0.5) / (N - 1) - Z))
    def face(f, ton):
        faces.append(f)
        tons.append(ton)
    for i in range(N - 1):
        a, d = 7 * i, 7 * (i + 1)
        for s, (bas, ht) in enumerate(((0, 1), (6, 5))):
            m = plis[2 * i + s]
            q = [(a + bas, a + ht, m), (a + ht, d + ht, m), (d + ht, d + bas, m), (d + bas, a + bas, m)]
            for k, f in enumerate(q):
                face(f if s else f[::-1], (BACHE_OMBRE, BACHE, BACHE, "#7d674c")[(k + 2 * (i % 2)) % 4])
        for j in range(1, 5):
            ton = BACHE_HAUT if j in (2, 3) else "#94836c"
            if (i + j) % 2:
                face((a + j, d + j, d + j + 1), ton); face((a + j, d + j + 1, a + j + 1), "#8d8172")
            else:
                face((a + j, d + j, a + j + 1), "#8d8172"); face((d + j, d + j + 1, a + j + 1), ton)
    for d, sens in ((0, 1), (7 * (N - 1), -1)):
        m = len(pts)
        pts.append((0, 2.12, (0.06 if d == 0 else 3.34) - Z))
        for j in range(7):
            f = (d + j, d + (j + 1) % 7, m)
            face(f[::sens], (BACHE, BACHE_OMBRE, "#7d674c")[j % 3])
    c.triangles(pts, faces, lambda k: tons[k])

    # Cabine, capot, calandre et ailes avant.
    c.profil([(z - Z, y) for z, y in ((3.5, 0.92), (3.5, 2.46), (4.24, 2.46), (4.46, 1.86), (4.46, 0.92))], -0.86, 0.86, VERT, biseau=0.03)
    c.profil([(z - Z, y) for z, y in ((3.44, 2.44), (3.48, 2.58), (4.22, 2.58), (4.36, 2.44))], -0.91, 0.91, VERT_CLAIR, biseau=0.025)
    c.profil([(z - Z, y) for z, y in ((4.4, 1.0), (4.4, 1.88), (5.36, 1.76), (5.46, 1.68), (5.46, 1.0))], -0.6, 0.6, VERT, biseau=0.05)
    pare = math.atan2(0.22, 0.6)
    for x in (-0.4, 0.4):
        b(x, 2.15, 4.375, 0.7, 0.46, 0.03, VITRE, biseau=0, tour=Matrix.Rotation(-pare, 3, "X"))
    for s in (-1, 1):
        c.profil([(z - Z, y) for z, y in ((3.66, 1.86), (3.66, 2.34), (4.18, 2.34), (4.34, 1.86))], s * 0.855, s * 0.875, VITRE, biseau=0)
        b(s * 0.87, 2.1, 4.0, 0.03, 0.5, 0.04, VERT, biseau=0)
        for z in (3.6, 4.4):
            b(s * 0.865, 1.38, z, 0.02, 0.86, 0.025, VERT_SOMBRE, biseau=0)
        b(s * 0.885, 1.72, 3.76, 0.03, 0.035, 0.15, NOIR, biseau=0)
        b(s * 0.86, 0.8, 3.95, 0.36, 0.06, 0.8, NOIR)
        # Aile : arche à cinq pans au-dessus de la roue.
        ext = ((4.12, 0.72), (4.36, 1.24), (4.52, 1.36), (5.3, 1.3), (5.52, 0.98))
        inn = ((5.4, 0.98), (5.2, 1.17), (4.56, 1.22), (4.45, 1.14), (4.24, 0.72))
        c.profil([(z - Z, y) for z, y in ext + inn], s * 0.56, s * 1.13, VERT, biseau=0.022)
        # Rétroviseurs.
        b(s * 1.0, 1.98, 4.42, 0.3, 0.025, 0.025, NOIR, biseau=0, tour=Matrix.Rotation(s * 0.6, 3, "Z"))
        c.cylindre(s * 1.13, 2.1, 4.42 - Z, 0.1, 0.05, NOIR, axe="z", n=8)
        # Logement des phares.
        c.cylindre(s * 0.78, 1.36, 5.42 - Z, 0.17, 0.16, NOIR, axe="z", n=10)
        b(s * 0.84, 1.0, 0.0, 0.34, 0.16, 0.06, NOIR)
        for k in range(5):
            b(s * 0.605, 1.5, 4.72 + k * 0.1, 0.02, 0.17, 0.04, VERT_SOMBRE, biseau=0)
    b(0, 1.36, 5.465, 0.96, 0.66, 0.05, NOIR, biseau=0)
    for k in range(7):
        b(-0.4 + k * 0.4 / 3, 1.36, 5.5, 0.055, 0.64, 0.05, METAL, biseau=0.01)
    b(0, 0.8, 5.6, 2.34, 0.27, 0.2, METAL, biseau=0.03)

    phares = Piece("phares", matiere="lumiere")
    for s in (-1, 1):
        phares.cylindre(s * 0.78, 1.36, 5.51 - Z, 0.14, 0.03, "#fff0c4", axe="z", n=10)
    arriere = Piece("feux-arriere", matiere="lumiere")
    for s in (-1, 1):
        arriere.boite(s * 0.84, 1.0, -0.04 - Z, 0.28, 0.1, 0.03, "#ff5a33", biseau=0)

    # Une roue crantée, répétée six fois, qui tourne autour de son centre.
    roues = []
    for i, z in enumerate((1.03, 2.03, 4.83)):
        for s in (-1, 1):
            r = Piece(f"roue-{i}{'g' if s < 0 else 'd'}", (s * 0.93, 0.5, z - Z))
            r.cylindre(0, 0, 0, 0.44, 0.34, PNEU, axe="x", n=16, biseau=0.03, eclat=1.2)
            for k in range(16):
                t = 2 * math.pi * k / 16
                r.boite(0.0, 0.465 * math.sin(t), 0.465 * math.cos(t), 0.33, 0.07, 0.1, PNEU, biseau=0, tour=Matrix.Rotation(-t + math.pi / 2, 3, "X"))
            r.cylindre(s * 0.165, 0, 0, 0.27, 0.03, NOIR, axe="x", n=12)
            r.cylindre(s * 0.18, 0, 0, 0.2, 0.05, JANTE, axe="x", n=8)
            r.cylindre(s * 0.21, 0, 0, 0.09, 0.08, METAL, axe="x", n=6)
            r.modele = roues[s > 0] if i else None  # même maillage pour les trois essieux
            roues.append(r)
    return [c, phares, arriere, *roues]


PIVOT = 1.02
BRAS = 5.75


def barriere():
    s = Piece("socle")
    s.boite(0, 0.12, 0, 1.15, 0.24, 1.0, BETON, biseau=0.03, haut=0.92)
    s.boite(0, 0.29, 0, 0.92, 0.1, 0.74, VERT, biseau=0.02)
    s.profil([(-0.4, 0.32), (-0.4, 1.2), (-0.24, 1.38), (0.24, 1.38), (0.4, 1.2), (0.4, 0.32)], -0.26, 0.26, VERT, axe="z", biseau=0.035)
    for z in (-1, 1):
        for x in (-0.3, 0.3):
            s.cylindre(x, 0.4, z * 0.3, 0.05, 0.08, METAL, n=6)
    # Potelet et lanterne grillagée.
    s.boite(0, 1.6, -0.12, 0.17, 0.62, 0.17, VERT, biseau=0.02)
    s.boite(0, 1.92, -0.12, 0.42, 0.08, 0.42, VERT_CLAIR, biseau=0.015)
    for y in (1.99, 2.17, 2.36):
        s.cylindre(0, y, -0.12, 0.2, 0.025, NOIR, n=10)
    for k in range(6):
        t = math.pi * k / 3
        s.boite(0.185 * math.cos(t), 2.17, -0.12 + 0.185 * math.sin(t), 0.025, 0.38, 0.025, NOIR, biseau=0)
    s.cylindre(0, 2.42, -0.12, 0.19, 0.1, NOIR, n=10, r2=0.05)
    # Butée de l’autre côté de la route.
    x = BRAS + 0.12
    s.boite(x, 0.62, 0, 0.72, 1.24, 0.62, BETON, biseau=0.04, haut=0.62)
    for z in (-1, 1):
        s.boite(x - 0.1, PIVOT, z * 0.17, 0.3, 0.44, 0.06, VERT, biseau=0.015)

    feu = Piece("verre", matiere="feu")
    feu.cylindre(0, 2.17, -0.12, 0.155, 0.36, "#ffffff", n=10, r2=0.14)

    # Le bras, dans le repère de son axe : rayures en biais, tirées d’avant en arrière.
    a = Piece("bras", (0, PIVOT, 0))
    for z in (-1, 1):
        a.cylindre(0, 0, z * 0.3, 0.24, 0.09, VERT_CLAIR, axe="z", n=12, biseau=0.02)
        a.cylindre(0, 0, z * 0.36, 0.08, 0.05, METAL, axe="z", n=8)
        a.boite(0.36, 0, z * 0.17, 0.5, 0.24, 0.1, VERT, biseau=0.02)
    n, x0, pas, e, h = 13, 0.45, (BRAS - 0.45) / 13, 0.1, 0.13
    for k in range(n):
        g, d = x0 + k * pas, x0 + (k + 1) * pas
        pg, pd = (0 if k == 0 else e), (0 if k == n - 1 else e)
        a.profil([(g - pg, -h), (d - pd, -h), (d + pd, h), (g + pg, h)], -0.1, 0.1, "#b8402f" if k % 2 == 0 else "#ddd0b4", axe="z", biseau=0)
    return [s, feu, a]


def guerite():
    g = Piece("cabine")
    L, P, H = 1.0, 1.15, 2.35  # demi-largeur, demi-profondeur, hauteur des murs
    g.boite(0, 0.16, 0, 2 * L + 0.3, 0.32, 2 * P + 0.3, BETON, biseau=0.03, haut=0.96)
    g.profil([(-L, 0.3), (-L, H), (0, H + 0.72), (L, H), (L, 0.3)], -P, P, VERT, axe="z", biseau=0)
    # Bardage vertical.
    for z in (-1, 1):
        for k in range(8):
            x = -L + 0.14 + k * (2 * L - 0.28) / 7
            haut = H + 0.72 * (1 - abs(x) / L) - 0.06
            g.boite(x, (0.32 + haut) / 2, z * (P + 0.012), 0.2, haut - 0.32, 0.03, VERT if k % 2 else VERT_CLAIR, biseau=0.01, eclat=1.2)
    for s in (-1, 1):
        for k in range(8):
            z = -P + 0.15 + k * (2 * P - 0.3) / 7
            g.boite(s * (L + 0.012), (0.32 + H) / 2, z, 0.03, H - 0.32, 0.23, VERT if k % 2 else VERT_CLAIR, biseau=0.01, eclat=1.2)
        for z in (-1, 1):
            g.boite(s * L, (0.32 + H) / 2, z * P, 0.12, H - 0.32, 0.12, BOIS, biseau=0.015)
        # Toit : deux pans de tôle, joints debout et planche de rive.
        pente = math.atan2(0.72, L)
        t = Matrix.Rotation(-s * pente, 3, "Z")
        long = math.hypot(L, 0.72) + 0.34
        cx, cy = s * long / 2 * math.cos(pente), H + 0.84 - long / 2 * math.sin(pente)
        g.boite(cx, cy, 0, long, 0.08, 2 * P + 0.5, TOIT, biseau=0.015, tour=t)
        for k in range(6):
            g.boite(cx, cy + 0.055, -P - 0.15 + k * (2 * P + 0.3) / 5, long, 0.05, 0.04, "#7f8d98", biseau=0, tour=t)
        for z in (-1, 1):
            g.boite(cx, cy - 0.03, z * (P + 0.26), long + 0.02, 0.16, 0.07, "#8a7f6a", biseau=0.015, tour=t)
    # Porte sur le flanc droit.
    x = L + 0.05
    g.boite(x, 1.2, -0.05, 0.07, 1.74, 0.92, VERT_SOMBRE, biseau=0.01)
    for y, h in ((0.82, 0.62), (1.6, 0.7)):
        g.boite(x + 0.04, y, -0.05, 0.03, h, 0.62, VERT, biseau=0.02)
    for z in (-0.56, 0.46):
        g.boite(x, 1.22, z, 0.1, 1.84, 0.1, BOIS, biseau=0.012)
    g.boite(x, 2.12, -0.05, 0.1, 0.1, 1.12, BOIS, biseau=0.012)
    g.cylindre(x + 0.1, 1.2, -0.4, 0.045, 0.08, NOIR, axe="x", n=8)
    # Fenêtre : cadre et croisillons devant la vitre éclairée.
    y, z = 1.5, P + 0.06
    for yy, l in ((y + 0.44, 1.16), (y - 0.46, 1.24)):
        g.boite(0, yy, z, l, 0.13, 0.12, BOIS, biseau=0.015)
    for xx in (-0.5, 0.5):
        g.boite(xx, y, z, 0.13, 0.84, 0.1, BOIS, biseau=0.015)
    g.boite(0, y, z + 0.01, 0.06, 0.8, 0.05, BOIS, biseau=0)
    g.boite(0, y, z + 0.01, 0.9, 0.06, 0.05, BOIS, biseau=0)
    # Lampe col-de-cygne au-dessus de la fenêtre.
    g.boite(0, 2.62, P + 0.2, 0.06, 0.06, 0.4, NOIR, biseau=0)
    g.boite(0, 2.52, P + 0.4, 0.06, 0.24, 0.06, NOIR, biseau=0)
    g.cylindre(0, 2.36, P + 0.4, 0.3, 0.16, "#3a3f45", n=12, r2=0.09)
    # Cheminée.
    g.cylindre(0.42, 3.1, -0.55, 0.13, 0.9, "#59626b", n=8, biseau=0.01)
    g.cylindre(0.42, 3.4, -0.55, 0.17, 0.05, "#7a848d", n=8)
    g.cylindre(0.42, 3.62, -0.55, 0.2, 0.16, "#59626b", n=8, r2=0.03)

    v = Piece("vitre", matiere="lumiere")
    v.boite(0, y, P + 0.045, 0.9, 0.8, 0.03, "#ffc35a", biseau=0)
    v.cylindre(0, 2.275, P + 0.4, 0.2, 0.03, "#ffe6a6", n=12)
    return [g, v]


def sapin(nom, etages, graine):
    alea = random.Random(graine)
    a = Piece(nom)
    a.cylindre(0, 0.3, 0, 0.13, 0.7, "#3a2e28", n=5, r2=0.1)
    n = 7
    for i in range(etages):
        u = i / etages
        y0, r = 0.42 + 2.7 * u, 0.92 * (1 - u) ** 0.85 + 0.16
        haut = y0 + 1.25 - 0.35 * u
        pts = [(0, haut, 0), (0, y0 + 0.18, 0)]
        phase = alea.random() * 6
        for k in range(2 * n):
            t = phase + math.pi * k / n
            q = r * ((1.08 if k % 2 == 0 else 0.68) + 0.16 * (alea.random() - 0.5))
            pts.append((q * math.cos(t), y0 - (0.14 if k % 2 == 0 else -0.05), q * math.sin(t)))
        m = 2 * n
        f = [(0, 2 + (k + 1) % m, 2 + k) for k in range(m)] + [(1, 2 + k, 2 + (k + 1) % m) for k in range(m)]
        tons = ("#35605a", "#28504c", "#2f5953")
        a.triangles(pts, f, lambda k: tons[(k + i) % 3] if k < m else "#1b3636")
    return [a]


def rocher(nom, graine):
    import bmesh
    alea = random.Random(graine)
    bm = bmesh.new()
    pts = []
    for k in range(13):
        t, h = alea.random() * 2 * math.pi, alea.random()
        r = (1 - 0.55 * h) * (0.75 + 0.35 * alea.random())
        pts.append((r * math.cos(t), h * 0.85, 0.8 * r * math.sin(t)))
    for k in range(6):
        t = k * math.pi / 3
        pts.append((1.05 * math.cos(t), -0.15, 0.85 * math.sin(t)))
    for p in pts:
        bm.verts.new(p)
    r = bmesh.ops.convex_hull(bm, input=bm.verts)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    p = Piece(nom)
    p._ajouter(bm, "#5f7190", biseau=0.012, eclat=1.18)
    return [p]


def borne():
    p = Piece("bloc")
    p.boite(0, 0.36, 0, 0.6, 0.72, 0.6, "#b7a58c", biseau=0.04, haut=0.66)
    return [p]


CAMION = 0.285  # un camion de 5,7 m occupe 1,62 unité ; la route en fait 1,5
modeles = {
    "camion": camion(), "barriere": barriere(), "guerite": guerite(),
    "sapin-a": sapin("arbre-a", 4, 5), "sapin-b": sapin("arbre-b", 5, 11),
    "rocher-a": rocher("pierre-a", 4), "rocher-b": rocher("pierre-b", 9), "borne": borne(),
}
echelles = {**{k: 1 for k in modeles}, "camion": CAMION, "barriere": CAMION, "guerite": 0.36, "borne": 0.36, "sapin-a": 0.5, "sapin-b": 0.5}
for nom, (pieces, echelle) in lieux.modeles().items():
    modeles[nom], echelles[nom] = pieces, echelle
sortie = os.path.abspath(sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else "public/modeles/convoi.glb")
exporter(sortie, modeles, echelles)
for nom, pieces in modeles.items():
    print("MODELE", nom, sum(len(f) - 2 for p in pieces for f in p.faces), "triangles")
