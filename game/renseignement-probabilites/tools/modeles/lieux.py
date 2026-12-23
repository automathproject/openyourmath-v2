# Objets des lieux de mission et du poste d’arrivée, d’après conception/references-3d/planches.
# Le fichier est appelé par convoi.py. Sauf mention contraire, une unité du modèle vaut une
# demi-unité du jeu : les pièces mobiles et les points de visée sont placés en conséquence.
import math, random
from mathutils import Matrix
from atelier import Piece

FER, FER_CLAIR, FER_SOMBRE, LAITON = "#3d434c", "#535a63", "#262a30", "#8d744c"
VERT, VERT_CLAIR, VERT_SOMBRE, KAKI = "#5c6338", "#6f7643", "#3d4327", "#a08a4e"
BOIS, BOIS_CLAIR, NOIR, CREME = "#8a6f3e", "#c9a873", "#1b1d21", "#e9d9b4"
PIERRE, PIERRE_CLAIRE, BETON, PNEU = "#7a7071", "#a29a92", "#8f8a82", "#2d2b2b"
BLEU, BLEU_SOMBRE, VITRE, CHAUD = "#46566e", "#303c50", "#22344c", "#ffb84a"
COTES = ((1, 0), (0, 1), (-1, 0), (0, -1))


def tourner(x, z, c):
    """Le point (x, z) d’une face avant, reporté sur l’un des quatre côtés."""
    return x * c[1] + z * c[0], z * c[1] - x * c[0]


def balise():
    m = Piece("mat")
    m.boite(0, 0.07, 0, 1.9, 0.14, 1.9, FER, biseau=0.03, eclat=LAITON)
    m.boite(0, 0.46, 0, 1.6, 0.66, 1.6, FER, biseau=0.03, haut=0.8, eclat=LAITON)
    y0, y1, r0, r1 = 0.78, 4.0, 0.56, 0.26
    r = lambda y: r0 + (r1 - r0) * (y - y0) / (y1 - y0)
    for sx in (-1, 1):
        for sz in (-1, 1):
            m.poutre((sx * r0, y0, sz * r0), (sx * r1, y1, sz * r1), 0.11, 0.11, FER_CLAIR, biseau=0.015, eclat=LAITON)
            m.boite(sx * 0.62, 0.72, sz * 0.62, 0.22, 0.26, 0.22, FER_CLAIR, biseau=0.02, eclat=LAITON)
    paliers = (0.95, 1.95, 2.95, 3.85)
    for c in COTES:
        for k, y in enumerate(paliers):
            a, b = tourner(-r(y), r(y), c), tourner(r(y), r(y), c)
            m.poutre((a[0], y, a[1]), (b[0], y, b[1]), 0.09, 0.09, FER_CLAIR)
            if k == 3:
                continue
            h = paliers[k + 1]
            for s in (-1, 1):
                a, b = tourner(-s * r(y), r(y), c), tourner(s * r(h), r(h), c)
                m.poutre((a[0], y, a[1]), (b[0], h, b[1]), 0.06, 0.06, FER)
    m.cylindre(0, 4.06, 0, 0.33, 0.2, FER, n=10, biseau=0.015, eclat=LAITON)
    m.cylindre(0, 4.2, 0, 0.5, 0.09, FER_CLAIR, n=12, biseau=0.015, eclat=LAITON)
    for y in (4.42, 4.6, 4.78):
        m.cylindre(0, y, 0, 0.475, 0.035, FER, n=12)
    for k in range(8):
        t = math.pi * k / 4
        m.boite(0.45 * math.cos(t), 4.6, 0.45 * math.sin(t), 0.045, 0.76, 0.045, FER, biseau=0)
    m.cylindre(0, 5.0, 0, 0.56, 0.08, FER_CLAIR, n=12, biseau=0.015, eclat=LAITON)
    m.cylindre(0, 5.13, 0, 0.5, 0.2, FER, n=12, r2=0.16)
    m.cylindre(0, 5.45, 0, 0.03, 0.5, FER, n=5)
    v = Piece("verre", matiere="feu")
    v.cylindre(0, 4.6, 0, 0.4, 0.74, "#ffffff", n=12)
    f = Piece("feu-haut", matiere="lumiere")
    f.cylindre(0, 5.74, 0, 0.07, 0.12, "#ff4a33", n=6)
    return [m, v, f]


def emetteur():
    s = Piece("socle")
    s.cylindre(0, 0.1, 0, 1.34, 0.2, FER_SOMBRE, n=8, phase=0.5, biseau=0.03, eclat=LAITON)
    s.cylindre(0, 0.82, 0, 1.3, 1.26, FER, n=8, r2=0.86, phase=0.5, biseau=0.04, eclat=LAITON)
    for k in range(8):
        t = math.pi * k / 4
        s.cylindre(0.7 * math.cos(t), 1.5, 0.7 * math.sin(t), 0.06, 0.08, FER_CLAIR, n=6)
    s.cylindre(0, 1.58, 0, 0.56, 0.26, FER_CLAIR, n=14, biseau=0.02, eclat=LAITON)
    s.cylindre(0, 1.8, 0, 0.44, 0.2, FER, n=14, biseau=0.02, eclat=LAITON)
    # Tout ce qui suit tourne autour du centre de la lentille : hauteur 3,1.
    y = 3.1
    f = Piece("fourche", (0, y, 0))
    f.cylindre(0, 2.02 - y, 0, 0.4, 0.26, FER_CLAIR, n=12, biseau=0.02, eclat=LAITON)
    f.boite(0, 2.2 - y, 0, 1.24, 0.14, 0.42, FER, biseau=0.025, eclat=LAITON)
    for q in (-1, 1):
        f.poutre((q * 0.6, 2.2 - y, 0), (q * 0.66, 0.16, 0), 0.12, 0.4, FER, biseau=0.025, eclat=LAITON)
        f.cylindre(q * 0.75, 0, 0, 0.19, 0.12, FER_CLAIR, axe="x", n=8, biseau=0.015, eclat=LAITON)
    c = Piece("canon", (0, y, 0))
    c.profil([(-0.46, -0.3), (-0.3, -0.5), (0.3, -0.5), (0.46, -0.3), (0.46, 0.34), (0.3, 0.5), (-0.3, 0.5), (-0.46, 0.34)], -0.95, 0.45, FER, axe="z", biseau=0.03, eclat=LAITON)
    c.boite(0, 0, 0.6, 1.0, 1.04, 0.34, FER_CLAIR, biseau=0.06, eclat=LAITON)
    c.cylindre(0, 0, 0.8, 0.39, 0.1, FER_SOMBRE, axe="z", n=14, biseau=0.015, eclat=LAITON)
    for q in (-1, 1):
        for k in range(3):
            c.boite(q * 0.465, 0.2 - k * 0.17, -0.6, 0.03, 0.08, 0.5, NOIR, biseau=0)
        for h in (-1, 1):
            c.cylindre(q * 0.4, h * 0.42, 0.79, 0.045, 0.05, LAITON, axe="z", n=6)
    v = Piece("lentille", (0, y, 0), "lumiere")
    v.cylindre(0, 0, 0.855, 0.31, 0.03, "#ffca61", axe="z", n=14)
    return [s, f, c, v]


def vehicule():
    """En mètres ; l’avant regarde vers z positif, l’origine est au centre de l’empreinte."""
    R, RC, G = "#a3402f", "#b9503c", "#343c46"
    v = Piece("caisse")
    v.profil([(-1.62, 0.52), (-1.62, 1.1), (0.62, 1.16), (1.62, 1.02), (1.68, 0.9), (1.68, 0.52)], -0.74, 0.74, R, biseau=0.035)
    v.profil([(-1.58, 1.08), (-1.5, 1.68), (0.22, 1.68), (0.6, 1.12)], -0.7, 0.7, RC, biseau=0.045)
    v.boite(0, 1.7, -0.62, 1.26, 0.05, 1.6, R, biseau=0.015)
    v.poutre((0, 1.18, 0.6), (0, 1.62, 0.29), 1.18, 0.05, VITRE)
    v.boite(0, 1.4, -1.56, 1.1, 0.36, 0.05, VITRE, biseau=0)
    for s in (-1, 1):
        v.profil([(-1.42, 1.18), (-1.36, 1.56), (-0.66, 1.56), (-0.66, 1.18)], s * 0.695, s * 0.725, VITRE, biseau=0)
        v.profil([(-0.54, 1.18), (-0.54, 1.56), (0.14, 1.56), (0.42, 1.18)], s * 0.695, s * 0.725, VITRE, biseau=0)
        for z in (-0.6, 0.5):
            v.boite(s * 0.745, 0.86, z, 0.015, 0.56, 0.025, "#6d2a20", biseau=0)
        v.boite(s * 0.755, 1.04, -0.42, 0.03, 0.05, 0.16, NOIR, biseau=0)
        v.boite(s * 0.88, 1.28, 0.42, 0.16, 0.2, 0.09, NOIR, biseau=0.02)
        for z in (-1.0, 1.08):
            v.profil([(z - 0.52, 0.5), (z - 0.36, 0.9), (z + 0.36, 0.9), (z + 0.52, 0.5), (z + 0.4, 0.5), (z + 0.28, 0.78), (z - 0.28, 0.78), (z - 0.4, 0.5)], s * 0.68, s * 0.86, G, biseau=0.015)
            v.cylindre(s * 0.72, 0.38, z, 0.38, 0.26, PNEU, axe="x", n=14, biseau=0.03, eclat=1.3)
            v.cylindre(s * 0.86, 0.38, z, 0.2, 0.04, "#5b6068", axe="x", n=8)
            v.cylindre(s * 0.89, 0.38, z, 0.08, 0.04, NOIR, axe="x", n=6)
    for z in (1.76, -1.7):
        v.boite(0, 0.6, z, 1.62, 0.2, 0.16, G, biseau=0.03)
    v.boite(0, 0.88, 1.69, 0.66, 0.24, 0.04, NOIR, biseau=0)
    for k in range(6):
        v.boite(-0.25 + k * 0.1, 0.88, 1.715, 0.035, 0.24, 0.03, R, biseau=0)
    v.cylindre(0.1, 1.02, -1.74, 0.36, 0.2, PNEU, axe="z", n=14, biseau=0.03, eclat=1.3)
    v.cylindre(0.1, 1.02, -1.86, 0.18, 0.04, "#5b6068", axe="z", n=8)
    # Galerie de toit.
    for y in (1.79, 1.89):
        for s in (-1, 1):
            v.boite(s * 0.56, y, -0.65, 0.035, 0.035, 1.4, NOIR, biseau=0)
            v.boite(0, y, -0.65 + s * 0.7, 1.12, 0.035, 0.035, NOIR, biseau=0)
    for s in (-1, 1):
        for z in (-1.35, -0.65, 0.05):
            v.boite(s * 0.56, 1.8, z, 0.035, 0.18, 0.035, NOIR, biseau=0)
    f = Piece("phares", matiere="lumiere")
    for s in (-1, 1):
        f.cylindre(s * 0.52, 0.88, 1.7, 0.12, 0.04, "#fff0c4", axe="z", n=10)
        f.boite(s * 0.6, 0.62, 1.845, 0.18, 0.06, 0.02, "#ff9a2e", biseau=0)
        f.boite(s * 0.64, 0.86, -1.64, 0.1, 0.2, 0.03, "#ff4a2a", biseau=0)
    return [v, f]


def horloge():
    h = Piece("pied")
    h.boite(0, 0.22, 0, 1.0, 0.44, 1.0, "#a08c74", biseau=0.03, haut=0.72)
    h.boite(0, 0.6, 0, 0.5, 0.34, 0.5, FER, biseau=0.02, haut=0.85, eclat=LAITON)
    h.boite(0, 1.85, 0, 0.24, 2.3, 0.24, FER, biseau=0.02, eclat=LAITON)
    h.boite(0, 2.94, 0, 0.36, 0.16, 0.34, FER_CLAIR, biseau=0.02, eclat=LAITON)
    for k in range(5):
        h.cylindre(0, 1.0 + k * 0.42, 0.13, 0.03, 0.03, LAITON, axe="z", n=6)
    y = 4.1
    h.cylindre(0, y, 0, 1.12, 0.36, FER, axe="z", n=28, biseau=0.03, eclat=LAITON)
    for k in range(12):
        t = math.pi * k / 6
        l = 0.2 if k % 3 == 0 else 0.13
        h.boite(0.82 * math.sin(t), y + 0.82 * math.cos(t), 0.225, 0.06, l, 0.02, NOIR, biseau=0, tour=Matrix.Rotation(-t, 3, "Z"))
    c = Piece("cadran", matiere="lumiere")
    c.cylindre(0, y, 0.195, 1.0, 0.03, "#dccb9c", axe="z", n=28)
    aiguilles = []
    for nom, l, e, z in (("heures", 0.52, 0.12, 0.25), ("minutes", 0.78, 0.08, 0.28)):
        a = Piece(nom, (0, y, z))
        a.boite(0, l / 2 - 0.06, 0, e, l + 0.12, 0.025, NOIR, biseau=0, haut=0.7)
        aiguilles.append(a)
    aiguilles[1].cylindre(0, 0, 0.01, 0.09, 0.05, FER, axe="z", n=8)
    return [h, c, *aiguilles]


def tente():
    t = Piece("toile")
    L, E, H, F, P = 1.72, 1.36, 1.42, 2.4, 1.85  # bas, avant-toit, sa hauteur, faîtage, demi-longueur
    tons = (VERT, VERT_CLAIR, "#4d5430", "#646b3c")
    pts, faces, col = [], [], []

    def nappe(q, n, dedans="#3a2c1a", biais=0.35):
        """Quadrilatère découpé en laizes obliques, avec une doublure à l’intérieur."""
        a, b, c, d = q
        mix = lambda u, v, k: tuple(u[i] + (v[i] - u[i]) * k for i in range(3))
        for k in range(n):
            u0, u1 = k / n, (k + 1) / n
            s = lambda u: 0 if u == 0 else 1 if u == 1 else min(1, max(0, u + biais / n))
            i = len(pts)
            pts.extend([mix(a, b, u0), mix(a, b, u1), mix(d, c, s(u1)), mix(d, c, s(u0))])
            faces.append((i, i + 1, i + 2, i + 3)); col.append(tons[k % 4])
            faces.append((i + 3, i + 2, i + 1, i)); col.append(dedans)

    for s in (-1, 1):
        mur = [(s * L, 0, s * P), (s * L, 0, -s * P), (s * E, H, -s * P), (s * E, H, s * P)]
        toit = [(s * (E + 0.1), H - 0.08, s * (P + 0.08)), (s * (E + 0.1), H - 0.08, -s * (P + 0.08)), (0, F, -s * (P + 0.08)), (0, F, s * (P + 0.08))]
        nappe(mur, 6); nappe(toit, 6, "#5a4223")
    def plat(q, ton, dedans="#3a2c1a"):
        i = len(pts); pts.extend(q); n = tuple(range(i, i + len(q)))
        faces.append(n); col.append(ton); faces.append(n[::-1]); col.append(dedans)
    plat([(L, 0.15, P), (L, 0.15, -P), (-L, 0.15, -P), (-L, 0.15, P)], "#4a3a26")
    # Fond, puis façade : pignon, deux pans et rideaux relevés.
    plat([(L, 0, -P), (-L, 0, -P), (-E, H, -P)], tons[0]); plat([(L, 0, -P), (-E, H, -P), (E, H, -P)], tons[2]); plat([(E, H, -P), (-E, H, -P), (0, F, -P)], tons[1])
    porte = (0, 1.86)
    for s in (-1, 1):
        q = [(s * L, 0, P), (s * E, H, P), (0, F, P), (0, porte[1], P), (s * 0.86, 0.95, P), (s * 0.98, 0, P)]
        o = 1 if s < 0 else -1
        plat([q[0], q[5], q[4], q[1]][::o], tons[1]); plat([q[1], q[4], q[3], q[2]][::o], tons[0])
        r = [(s * 0.9, 0.95, P + 0.05), (0, porte[1], P + 0.05), (s * 0.62, 1.0, P + 0.12)]
        plat(r[::-o], KAKI)
        r = [(s * 0.98, 0.95, P + 0.05), (s * 0.66, 0.95, P + 0.12), (s * 0.6, 0.02, P + 0.2), (s * 1.12, 0.02, P + 0.05)]
        plat(r[::-o], "#7d7040")
    t.triangles(pts, faces, lambda k: col[k])
    for s in (-1, 1):
        t.boite(s * 0.82, 0.97, P + 0.12, 0.4, 0.1, 0.1, BOIS, biseau=0.01)
        for z in (-P, 0, P):
            x = s * (E + 0.1)
            t.cylindre(x, H - 0.06, z, 0.07, 0.06, BOIS_CLAIR, axe="z", n=6)
            t.poutre((x, H - 0.06, z), (s * 2.35, 0.2, z * 1.12), 0.035, 0.035, BOIS_CLAIR)
            t.poutre((s * 2.42, 0.32, z * 1.12), (s * 2.3, 0, z * 1.12), 0.11, 0.11, BOIS, biseau=0.01)
    t.boite(0, F + 0.02, 0, 0.08, 0.06, 2 * P + 0.24, KAKI, biseau=0)
    l = Piece("lanterne", matiere="lumiere")
    l.cylindre(0, 1.45, 0.7, 0.13, 0.24, "#ffd890", n=8)
    return [t, l]


def caisse(abimee=False):
    """Un cube de 1,24 posé au sol ; la caisse abîmée garde le même gabarit."""
    c = Piece("planches")
    A, h = 0.6, 1.24
    c.boite(0, h / 2, 0, 1.1, 1.14, 1.1, "#252818", biseau=0)
    tons = (VERT, VERT_CLAIR, "#525933", VERT)
    for k in range(4):
        y = 0.17 + k * 0.3
        for i, q in enumerate(COTES):
            x, z = tourner(0, 0.565, q)
            c.boite(x, y, z, 1.1 if q[1] else 0.05, 0.28, 0.05 if q[1] else 1.1, tons[(k + i) % 4], biseau=0)
        c.boite(0, h - 0.05, -0.42 + k * 0.28, 1.16, 0.06, 0.26, tons[(k + 1) % 4], biseau=0)
    for y in (0.1, h - 0.12):
        for q in COTES:
            x, z = tourner(0, A, q)
            c.boite(x, y, z, 1.26 if q[1] else 0.08, 0.18, 0.08 if q[1] else 1.26, VERT_CLAIR, biseau=0.016, eclat=KAKI)
    for y in (0.42, 0.78):
        for sx in (-1, 1):
            for sz in (-1, 1):
                c.boite(sx * A, y, sz * 0.52, 0.07, 0.2, 0.16, VERT_CLAIR, biseau=0.012, eclat=KAKI)
    for s in (-1, 1):
        if abimee and s > 0:
            c.poutre((-0.3, 0.2, 0.62), (-0.12, 0.4, 0.62), 0.14, 0.05, VERT_CLAIR, biseau=0.012, eclat=KAKI)
            c.poutre((0.12, 0.76, 0.62), (0.31, 0.99, 0.62), 0.14, 0.05, VERT_CLAIR, biseau=0.012, eclat=KAKI)
        else:
            c.poutre((-0.31, 0.2, s * 0.62), (0.31, 1.0, s * 0.62), 0.14, 0.05, VERT_CLAIR, biseau=0.012, eclat=KAKI)
        for z in (-1, 1):
            c.boite(s * 0.42, h / 2, z * 0.655, 0.16, h, 0.04, "#35363a", biseau=0.01)
            for y in (0.1, h - 0.12):
                c.cylindre(s * 0.42, y, z * 0.69, 0.045, 0.04, "#6a6c70", axe="z", n=6)
        c.boite(s * 0.42, h + 0.0, 0, 0.16, 0.04, 1.34, "#35363a", biseau=0.01)
    if abimee:
        # Un trou étoilé, bordé d’éclats de bois clair.
        alea, n, pts, faces = random.Random(4), 11, [(0, 0.58, 0.6)], []
        for k in range(2 * n):
            a, r = math.pi * k / n, (0.3 if k % 2 else 0.17) * (0.85 + 0.35 * alea.random())
            pts.append((r * 1.05 * math.cos(a), 0.58 + r * math.sin(a), 0.6))
        faces = [(0, k + 1, (k + 1) % (2 * n) + 1) for k in range(2 * n)]
        c.triangles(pts, faces, lambda k: "#0b0a08")
        eclats, f = [], []
        for k in range(n):
            a, b, e = pts[(2 * k) % (2 * n) + 1], pts[2 * k + 2], pts[(2 * k + 2) % (2 * n) + 1]
            i = len(eclats)
            eclats += [(b[0] * 1.12, 0.58 + (b[1] - 0.58) * 1.12, 0.6), (a[0], a[1], 0.63), (a[0] * 0.55, 0.58 + (a[1] - 0.58) * 0.55, 0.68), (e[0], e[1], 0.62)]
            f += [(i, i + 1, i + 2), (i, i + 2, i + 1)]
        c.triangles(eclats, f, lambda k: "#c79a4e" if k % 4 < 2 else "#a57c3a")
    return [c]


def simulateur():
    s = Piece("remorque")
    s.boite(0, 0.86, 0, 6.0, 0.28, 3.0, VERT, biseau=0.04, eclat=KAKI)
    s.boite(0, 1.02, 0, 5.8, 0.06, 2.8, VERT_SOMBRE, biseau=0)
    for x in (-1, 1):
        for z in (-0.42, 0.42):
            s.cylindre(x * 2.75, 0.46, z - 0.1, 0.43, 0.36, PNEU, axe="x", n=14, biseau=0.03, eclat=1.3)
            s.cylindre(x * 2.95, 0.46, z - 0.1, 0.22, 0.05, KAKI, axe="x", n=8)
        for z in (-1.4, 1.4):
            s.boite(x * 2.9, 0.75, z, 0.24, 0.86, 0.24, VERT_SOMBRE, biseau=0.02)
            for k in range(3):
                s.boite(x * 2.9, 0.52 + k * 0.22, z + 0.125, 0.22, 0.09, 0.01, "#d99a2b", biseau=0, tour=Matrix.Rotation(0.5, 3, "Z"))
            s.boite(x * 2.9, 0.2, z, 0.13, 0.36, 0.13, FER_CLAIR, biseau=0)
            s.boite(x * 2.9, 0.05, z, 0.5, 0.1, 0.5, KAKI, biseau=0.02)
        # Jambes de l’écran.
        s.poutre((x * 2.52, 1.02, 0.2), (x * 2.52, 2.5, -0.62), 0.14, 0.22, VERT_CLAIR, biseau=0.02, eclat=KAKI)
        s.poutre((x * 2.52, 1.02, -1.2), (x * 2.52, 2.5, -0.62), 0.14, 0.22, VERT_CLAIR, biseau=0.02, eclat=KAKI)
        s.cylindre(x * 2.64, 2.45, -0.62, 0.17, 0.14, KAKI, axe="x", n=8)
    # Timon vers l’avant.
    for x in (-1, 1):
        s.poutre((x * 0.9, 0.82, 1.45), (0, 0.82, 2.6), 0.16, 0.16, VERT_CLAIR, biseau=0.02, eclat=KAKI)
    s.boite(0, 0.42, 2.45, 0.12, 0.7, 0.12, FER_CLAIR, biseau=0)
    s.boite(0, 0.05, 2.45, 0.4, 0.1, 0.4, KAKI, biseau=0.02)
    # Pupitre et clavier.
    incline = Matrix.Rotation(0.3, 3, "X")
    s.boite(0, 1.3, 0.62, 2.5, 0.5, 0.4, VERT_SOMBRE, biseau=0.02)
    s.boite(0, 1.58, 0.85, 2.9, 0.09, 0.86, VERT_CLAIR, biseau=0.025, tour=incline, eclat=KAKI)
    for j in range(3):
        for k in range(10):
            s.boite(-1.08 + k * 0.24, 1.7 - j * 0.066, 0.64 + j * 0.21, 0.2, 0.05, 0.16, FER_CLAIR if (j + k) % 4 else FER, biseau=0, tour=incline)
    # Caisses de matériel à gauche, groupe électrogène à droite.
    for x, y, z, l, h, p in ((-2.05, 1.27, 1.0, 1.1, 0.46, 0.7), (-2.1, 1.3, -1.05, 1.2, 0.52, 0.6)):
        s.boite(x, y, z, l, h, p, VERT, biseau=0.03, eclat=KAKI)
        for q in (-0.28, 0.28):
            s.boite(x + q, y + 0.03, z + p / 2 + 0.02, 0.1, 0.16, 0.04, KAKI, biseau=0)
    s.boite(2.0, 1.45, 0.95, 1.1, 0.84, 0.8, VERT, biseau=0.04, eclat=KAKI)
    for k in range(4):
        s.boite(1.95, 1.2 + k * 0.14, 1.36, 0.7, 0.06, 0.03, "#23271a", biseau=0)
    for k in range(3):
        s.poutre((1.3 + 0.1 * k, 1.1, 0.75), (1.0 + 0.12 * k, 1.75, -0.35), 0.06, 0.06, NOIR)
    # Lampe sur potence.
    s.boite(2.86, 2.6, 0.95, 0.09, 3.2, 0.09, FER_CLAIR, biseau=0)
    s.boite(2.62, 4.16, 0.95, 0.56, 0.08, 0.08, FER_CLAIR, biseau=0)
    s.cylindre(2.4, 3.96, 0.95, 0.3, 0.26, FER, n=10, r2=0.1)
    f = Piece("feux", matiere="lumiere")
    f.cylindre(2.4, 3.81, 0.95, 0.2, 0.06, "#ffd27a", n=10)
    for x in (-1, 1):
        f.boite(x * 1.9, 0.86, 1.52, 0.34, 0.12, 0.03, "#ff9a2e", biseau=0)
    # L’écran bascule autour de son bord inférieur ; la dalle reste au jeu.
    y = 1.5
    e = Piece("ecran", (0, y, -0.55))
    e.boite(0, 1.62, 0, 5.0, 3.2, 0.3, VERT, biseau=0.12, eclat=KAKI)
    e.boite(0, 1.62, 0.16, 4.62, 2.86, 0.05, VERT_SOMBRE, biseau=0)
    for x in (-1, 1):
        e.poutre((x * 1.4 - 0.4, 3.42, 0), (x * 1.4 + 0.4, 3.42, 0), 0.1, 0.1, FER_CLAIR)
        for q in (-0.4, 0.4):
            e.boite(x * 1.4 + q, 3.3, 0, 0.1, 0.28, 0.1, FER_CLAIR, biseau=0)
        for h in (0.18, 3.06):
            e.cylindre(x * 2.34, h, 0.17, 0.06, 0.05, LAITON, axe="z", n=6)
    d = Piece("dalle", (0, y, -0.55), "lumiere")
    d.boite(0, 1.62, 0.2, 4.5, 2.74, 0.03, "#0d1b2e", biseau=0)
    return [s, f, e, d]


def pont():
    """Le tablier est la route du jeu : le modèle apporte les culées, les poutres et les garde-corps."""
    p = Piece("ouvrage")
    alea = random.Random(5)
    for s in (-1, 1):
        z = s * 1.86
        p.boite(0, 0.36, z, 5.6, 0.34, 0.2, FER, biseau=0.02, eclat=1.3)
        p.boite(0, 0.6, z, 6.2, 0.16, 0.36, PIERRE_CLAIRE, biseau=0.02)
        for x in (-1, 1):
            p.poutre((x * 2.6, -0.1, z), (x * 1.7, 0.3, z), 0.12, 0.14, FER_SOMBRE)
            # Pile maçonnée : trois assises de blocs décalés.
            for k in range(3):
                l, y = 1.36 - 0.12 * k, -0.05 + k * 0.31
                for j in range(2):
                    ton = 0.88 + 0.26 * alea.random()
                    c = [int(q * ton) for q in (122, 112, 113)]
                    part = 0.42 if (j + k) % 2 else 0.58
                    a = -l / 2 if j == 0 else l / 2 - part * l
                    p.boite(x * 3.15 + a + part * l / 2, y, z + s * 0.06, part * l - 0.02, 0.29, 0.86 - 0.08 * k, "#%02x%02x%02x" % tuple(c), biseau=0.025, eclat=1.25)
            p.boite(x * 3.15, 0.84, z + s * 0.06, 1.24, 0.16, 0.82, PIERRE_CLAIRE, biseau=0.03)
            p.boite(x * 3.15, 1.28, z, 0.26, 0.76, 0.26, PIERRE_CLAIRE, biseau=0.03)
        for k in range(5):
            p.boite(-2.1 + k * 1.05, 1.06, z, 0.15, 0.94, 0.17, PIERRE_CLAIRE, biseau=0.02)
        for y, e in ((0.92, 0.07), (1.18, 0.07), (1.48, 0.13)):
            p.boite(0, y, z, 6.1, e, e, "#b7afa3", biseau=0)
    return [p]


def telemetre():
    y = 2.36
    t = Piece("trepied")
    for k in range(3):
        a = math.pi / 6 + 2 * math.pi * k / 3
        c, s = math.cos(a), math.sin(a)
        t.poutre((0.2 * c, 2.1, 0.2 * s), (0.62 * c, 0.86, 0.62 * s), 0.17, 0.17, VERT_CLAIR, biseau=0.02, eclat=LAITON)
        t.poutre((0.6 * c, 0.92, 0.6 * s), (0.88 * c, 0.08, 0.88 * s), 0.1, 0.1, FER_CLAIR, biseau=0.01, eclat=LAITON)
        t.boite(0.9 * c, 0.05, 0.9 * s, 0.3, 0.1, 0.3, VERT_CLAIR, biseau=0.02, eclat=LAITON)
    t.cylindre(0, 2.1, 0, 0.24, 0.26, FER, n=10)
    t.cylindre(0, 2.24, 0, 0.36, 0.12, VERT_CLAIR, n=14, biseau=0.015, eclat=LAITON)
    # La tête pivote sur le trépied ; l’axe de visée passe 0,46 au-dessus.
    h = Piece("tete", (0, y, 0))
    m = 0.46
    h.cylindre(0, 0.03, 0, 0.24, 0.14, FER, n=10)
    octo = [(-0.4, m - 0.24), (-0.28, m - 0.36), (0.28, m - 0.36), (0.4, m - 0.24), (0.4, m + 0.24), (0.28, m + 0.36), (-0.28, m + 0.36), (-0.4, m + 0.24)]
    h.profil(octo, -0.7, 0.55, VERT, axe="z", biseau=0.025, eclat=KAKI)
    h.profil([(x * 1.12, m + (v - m) * 1.1) for x, v in octo], 0.5, 0.84, VERT_CLAIR, axe="z", biseau=0.03, eclat=KAKI)
    h.cylindre(0, m, 0.85, 0.32, 0.06, FER_SOMBRE, axe="z", n=12)
    h.cylindre(0, m, -0.82, 0.2, 0.24, NOIR, axe="z", n=10)
    for s in (-1, 1):
        h.cylindre(s * 0.45, m, -0.1, 0.17, 0.12, FER_CLAIR, axe="x", n=10, biseau=0.01)
    h.boite(0, m + 0.42, -0.2, 0.34, 0.12, 0.5, VERT_CLAIR, biseau=0.03, eclat=KAKI)
    h.boite(0, m + 0.46, 0.3, 0.12, 0.05, 0.4, FER, biseau=0)
    v = Piece("lentille", (0, y, 0), "lumiere")
    v.cylindre(0, m, 0.89, 0.27, 0.03, "#5fe0a0", axe="z", n=12)
    return [t, h, v]


def capteur():
    c = Piece("coffret")
    c.boite(0, 0.17, 0, 3.0, 0.34, 2.2, BETON, biseau=0.04)
    for x in (-1, 1):
        for z in (-1, 1):
            c.poutre((x * 1.02, 0.36, z * 0.66), (x * 0.8, 1.2, z * 0.52), 0.2, 0.2, BLEU, biseau=0.02)
            c.boite(x * 1.06, 0.4, z * 0.68, 0.42, 0.1, 0.36, BLEU_SOMBRE, biseau=0.015)
    c.boite(0, 2.26, 0, 2.1, 2.2, 1.5, BLEU, biseau=0.045, eclat="#8a7a68")
    c.boite(0, 3.42, 0, 2.3, 0.2, 1.7, BLEU, biseau=0.03, haut=0.86, eclat="#8a7a68")
    c.boite(0, 1.52, 0.77, 1.86, 0.62, 0.05, "#3e4d64", biseau=0.015)
    for x in (-0.6, 0.6):
        c.boite(x, 1.8, 0.81, 0.16, 0.26, 0.06, LAITON, biseau=0.01)
    c.cylindre(0, 2.6, 0.77, 0.8, 0.1, FER, axe="z", n=22, biseau=0.02, eclat=LAITON)
    for k in range(9):
        t = -1.25 + 2.5 * k / 8
        c.boite(0.56 * math.sin(t), 2.52 + 0.56 * math.cos(t), 0.845, 0.035, 0.16 if k % 2 == 0 else 0.1, 0.015, NOIR, biseau=0, tour=Matrix.Rotation(-t, 3, "Z"))
    c.profil([(-0.66, 2.26), (-0.42, 2.02), (0.42, 2.02), (0.66, 2.26), (0, 2.44)], 0.8, 0.85, "#5d7590", axe="z", biseau=0)
    for k in range(4):
        c.boite(1.06, 2.9 - k * 0.13, 0.05, 0.03, 0.06, 0.7, NOIR, biseau=0)
    c.boite(1.14, 1.95, 0.1, 0.18, 0.5, 0.5, FER_CLAIR, biseau=0.02, eclat=LAITON)
    c.poutre((1.12, 2.2, 0.45), (1.12, 1.5, 0.45), 0.09, 0.09, FER)
    # Câbles entre le coffret et la dalle.
    for k in range(3):
        x = -0.2 + k * 0.2
        for a, b in (((x, 1.18, 0.4), (x - 0.12, 0.72, 0.5)), ((x - 0.12, 0.74, 0.5), (x - 0.75, 0.4, 0.72))):
            c.poutre(a, b, 0.08, 0.08, NOIR)
    c.cylindre(0, 3.6, 0, 0.28, 0.12, FER_CLAIR, n=8)
    c.cylindre(0, 3.76, 0, 0.13, 0.24, FER, n=8)
    c.cylindre(0, 3.9, 0, 0.26, 0.08, FER_CLAIR, n=10)
    for k in range(4):
        t = math.pi * k / 2 + 0.4
        c.boite(0.235 * math.cos(t), 4.12, 0.235 * math.sin(t), 0.03, 0.42, 0.03, FER, biseau=0)
    c.cylindre(0, 4.36, 0, 0.24, 0.07, FER, n=8, r2=0.1)
    d = Piece("cadran", matiere="lumiere")
    d.cylindre(0, 2.6, 0.815, 0.71, 0.03, "#dccfae", axe="z", n=22)
    v = Piece("voyant", matiere="feu")
    v.cylindre(0, 4.12, 0, 0.2, 0.4, "#ffffff", n=10, r2=0.17)
    a = Piece("aiguille", (0, 2.44, 0.88), "lumiere")
    a.boite(0, 0.27, 0, 0.1, 0.62, 0.03, "#e0402f", biseau=0, haut=0.3)
    a.cylindre(0, 0, 0.01, 0.1, 0.05, "#3a3f46", axe="z", n=8)
    return [c, d, v, a]


def mire():
    m = Piece("panneau")
    y = 2.82  # hauteur de l’axe du télémètre
    for s in (-1, 1):
        m.boite(s * 1.12, 2.1, 0, 0.22, 4.1, 0.22, BOIS, biseau=0.02, eclat=BOIS_CLAIR)
        m.boite(s * 1.3, 0.13, 0, 0.3, 0.26, 1.7, BOIS, biseau=0.025, eclat=BOIS_CLAIR)
        for z in (-1, 1):
            m.poutre((s * 1.3, 0.24, z * 0.66), (s * 1.27, 1.62, 0), 0.15, 0.17, BOIS, biseau=0.015, eclat=BOIS_CLAIR)
        m.cylindre(s * 1.38, 1.6, 0, 0.07, 0.06, FER_CLAIR, axe="x", n=6)
    m.boite(0, y, 0.0, 2.06, 2.5, 0.12, "#a3823f", biseau=0.015)
    m.boite(0, y, 0.09, 2.02, 2.44, 0.06, "#efdcb6", biseau=0.015)
    for l, h in ((1.0, 0.2), (0.2, 1.0)):
        m.boite(0, y, 0.13, l, h, 0.03 if l > h else 0.032, "#14181f", biseau=0)
    for sx in (-1, 1):
        for sy in (-1, 1):
            m.cylindre(sx * 0.76, y + sy * 0.95, 0.13, 0.06, 0.04, LAITON, axe="z", n=6)
    return [m]


def piquet(h=1.5, fanion=False):
    p = Piece("bois")
    p.boite(0, 0.1 + h / 2, 0, 0.13, h - 0.2, 0.13, BOIS_CLAIR, biseau=0.015)
    p.cylindre(0, 0.1, 0, 0.02, 0.2, "#7a6242", n=4, r2=0.09, phase=0.5)
    if fanion:
        for y in (h - 0.12, h - 0.58):
            p.boite(0, y, 0, 0.17, 0.05, 0.17, KAKI, biseau=0)
        a, b, c, m = (0.08, h - 0.1, 0), (0.08, h - 0.62, 0), (0.98, h - 0.36, 0.05), (0.4, h - 0.37, 0.1)
        f = [(0, 3, 2), (0, 1, 3), (1, 2, 3)]
        p.triangles([a, b, c, m], [*f, *[q[::-1] for q in f]], lambda k: ("#d8402f", "#b93224", "#a52a1f")[k % 3])
    return [p]


def tour():
    """En mètres."""
    t = Piece("charpente")
    B, BO, H, a, b = "#8a5a35", "#a9713f", 6.3, 1.75, 1.08
    r = lambda y: a + (b - a) * (y - 0.8) / (H - 0.8)
    for sx in (-1, 1):
        for sz in (-1, 1):
            t.boite(sx * a, 0.4, sz * a, 1.0, 0.8, 1.0, "#a08c74", biseau=0.05, haut=0.66)
            t.poutre((sx * a, 0.75, sz * a), (sx * b, H, sz * b), 0.26, 0.26, B, biseau=0.03, eclat=BO)
    niveaux = (0.95, 2.85, 4.55, 6.0)
    for c in COTES:
        for k in range(4):
            y = niveaux[k]
            if k:
                p, q = tourner(-r(y), r(y), c), tourner(r(y), r(y), c)
                t.poutre((p[0], y, p[1]), (q[0], y, q[1]), 0.18, 0.16, B)
            if k < 3:
                h = niveaux[k + 1]
                for s in (-1, 1):
                    p, q = tourner(-s * r(y), r(y), c), tourner(s * r(h), r(h), c)
                    t.poutre((p[0], y, p[1]), (q[0], h, q[1]), 0.12, 0.1, "#5b4334")
    # Escalier : trois volées entre les pieds.
    for (x0, y0, z0), (x1, y1, z1) in (((-0.9, 0, 0.7), (0.7, 2.1, 0.7)), ((0.7, 2.1, -0.1), (-0.7, 4.2, -0.1)), ((-0.6, 4.2, -0.6), (0.6, H, -0.6))):
        for z in (-0.28, 0.28):
            t.poutre((x0, y0, z0 + z), (x1, y1, z1 + z), 0.07, 0.07, FER)
        for k in range(1, 7):
            u = k / 7
            t.boite(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, z0, 0.24, 0.05, 0.56, FER_CLAIR, biseau=0)
    # Plateforme, garde-corps, cabine et toit.
    t.boite(0, H + 0.12, 0, 4.0, 0.26, 4.0, B, biseau=0.04, eclat=BO)
    for c in COTES:
        for y in (H + 0.6, H + 0.92):
            p, q = tourner(-1.9, 1.9, c), tourner(1.9, 1.9, c)
            t.poutre((p[0], y, p[1]), (q[0], y, q[1]), 0.06, 0.06, FER)
        for k in range(4):
            x, z = tourner(-1.9 + k * 3.8 / 3, 1.9, c)
            t.boite(x, H + 0.6, z, 0.07, 0.7, 0.07, FER, biseau=0)
        for x in (-1, -0.34, 0.34, 1):
            p, q = tourner(x * 1.24, 1.24, c), tourner(x * 1.42, 1.42, c)
            t.poutre((p[0], H + 0.65, p[1]), (q[0], H + 1.95, q[1]), 0.09, 0.09, FER)
    t.boite(0, H + 0.45, 0, 2.5, 0.42, 2.5, "#4c3a30", biseau=0.02)
    t.boite(0, H + 2.02, 0, 3.7, 0.2, 3.7, B, biseau=0.04, eclat=BO)
    t.boite(0, H + 2.28, 0, 3.6, 0.34, 3.6, "#3c3f47", biseau=0, haut=0.12)
    for x, z, h in ((0, 0, 1.7), (0.28, 0, 0.9), (-0.28, 0, 0.9), (-1.0, 0.5, 0.95)):
        t.boite(x, H + 2.3 + h / 2, z, 0.06, h, 0.06, FER, biseau=0)
    t.cylindre(0.95, H + 2.85, 0.5, 0.12, 0.14, FER_CLAIR, axe="z", n=12, r2=0.42)
    t.boite(0.95, H + 2.5, 0.4, 0.07, 0.6, 0.07, FER, biseau=0)
    v = Piece("vitres", matiere="lumiere")
    v.boite(0, H + 1.3, 0, 2.72, 1.3, 2.72, "#ffb23f", biseau=0)
    f = Piece("feux", matiere="lumiere")
    f.cylindre(0, H + 4.05, 0, 0.12, 0.2, "#ff5033", n=6)
    f.cylindre(-1.0, H + 3.3, 0.5, 0.1, 0.17, "#ff5033", n=6)
    # La cabine évasée : les vitres s’élargissent vers le haut.
    v.sommets = [q.__class__((q.x * (1 + 0.07 * (q.y - H - 1.3)), q.y, q.z * (1 + 0.07 * (q.y - H - 1.3)))) for q in v.sommets]
    return [t, v, f]


def hangar():
    """En mètres ; la façade regarde vers z positif."""
    h = Piece("coque")
    R, Y, P, n = 3.6, 1.6, 4.6, 14  # rayon, naissance de la voûte, demi-longueur, pans
    arc = lambda r, m=n: [(r * math.cos(math.pi * k / m), Y + r * math.sin(math.pi * k / m)) for k in range(m + 1)]
    h.profil([(R, 0.3), *arc(R), (-R, 0.3)], -P, P, BLEU, axe="z", biseau=0)
    q = arc(R + 0.05)
    for z in (-3.3, -2.0, -0.7, 0.6, 1.9, 3.2):
        for k in range(n):
            h.poutre((*q[k], z), (*q[k + 1], z), 0.1, 0.1, "#5a6c86")
    q = arc(R + 0.08)
    for z in (-P, P):
        for k in range(n):
            h.poutre((*q[k], z), (*q[k + 1], z), 0.34, 0.34, "#8c7a68", biseau=0.02)
        for s in (-1, 1):
            h.boite(s * (R + 0.08), 0.95, z, 0.34, 1.4, 0.34, "#8c7a68", biseau=0.03)
    for s in (-1, 1):
        # Bas-côtés : un appentis de part et d’autre.
        h.profil([(s * R, 0.3), (s * (R + 1.2), 0.3), (s * (R + 1.2), 2.3), (s * R, 2.95)], -P + 0.2, P - 0.2, BLEU, axe="z", biseau=0.03)
        h.poutre((s * (R - 0.1), 3.06, 0), (s * (R + 1.35), 2.27, 0), 0.12, 2 * P - 0.2, BLEU_SOMBRE, biseau=0.02)
        h.boite(s * (R + 0.7), 0.2, 0, 1.5, 0.4, 2 * P + 0.1, "#8c7a68", biseau=0.04)
        for z in (-2.8, 0, 2.8):
            h.boite(s * (R + 1.22), 1.45, z, 0.08, 0.96, 1.2, FER_SOMBRE, biseau=0.02, eclat=LAITON)
        h.boite(s * (R + 0.66), 1.4, P - 0.18, 0.66, 0.92, 0.08, FER_SOMBRE, biseau=0.02, eclat=LAITON)
    # Portes coulissantes et leur rail.
    for s in (-1, 1):
        h.boite(s * 1.18, 1.32, P + 0.1, 2.3, 2.3, 0.12, "#4d525b", biseau=0.02, eclat=LAITON)
        for k in range(6):
            h.boite(s * (0.22 + k * 0.38), 1.32, P + 0.17, 0.035, 2.16, 0.02, FER_SOMBRE, biseau=0)
        for x in (0.45, 1.9):
            h.boite(s * x, 2.5, P + 0.2, 0.14, 0.4, 0.08, FER, biseau=0)
        h.boite(s * 0.17, 1.3, P + 0.2, 0.09, 0.4, 0.08, NOIR, biseau=0)
    h.boite(0, 2.58, P + 0.12, 5.6, 0.12, 0.12, FER, biseau=0.015, eclat=LAITON)
    # Lanterneau.
    h.boite(0, Y + R + 0.22, 0, 1.3, 0.44, 1.5, BLEU_SOMBRE, biseau=0.03)
    h.boite(0, Y + R + 0.48, 0, 1.6, 0.12, 1.8, BLEU, biseau=0.03)
    v = Piece("vitres", matiere="lumiere")
    r = 3.12
    demi = [(r * math.cos(t), Y + r * math.sin(t)) for t in (0.4 + (math.pi - 0.8) * k / 12 for k in range(13))]
    v.profil(demi, P + 0.02, P + 0.06, CHAUD, axe="z", biseau=0)
    for x in (-2, -1, 0, 1, 2):
        haut = math.sqrt(r * r - x * x) + Y
        h.boite(x, (2.8 + haut) / 2, P + 0.09, 0.07, haut - 2.8, 0.05, FER_SOMBRE, biseau=0)
    for y in (3.35, 4.0):
        l = 2 * math.sqrt(r * r - (y - Y) ** 2)
        h.boite(0, y, P + 0.09, l, 0.07, 0.05, FER_SOMBRE, biseau=0)
    for s in (-1, 1):
        for z in (-2.8, 0, 2.8):
            for a in (-0.26, 0.26):
                for b in (-0.21, 0.21):
                    v.boite(s * (R + 1.27), 1.45 + b, z + a, 0.02, 0.36, 0.46, CHAUD, biseau=0)
        for a in (-0.14, 0.14):
            for b in (-0.2, 0.2):
                v.boite(s * (R + 0.66) + a, 1.4 + b, P - 0.13, 0.24, 0.34, 0.02, CHAUD, biseau=0)
    return [h, v]


def sacs():
    """Un tronçon de trois rangs, en mètres."""
    s = Piece("toile")
    alea = random.Random(8)
    for rang, (n, y) in enumerate(((4, 0), (4, 0.36), (3, 0.72))):
        l = (1.12, 1.0, 1.06)[rang]
        for k in range(n):
            x, w, p = (k - (n - 1) / 2) * l, l * 1.04, 0.72 - 0.08 * rang
            a = (alea.random() - 0.5) * 0.14
            pts, faces = [], []
            for h, q in ((0.0, 0.8), (0.15, 1.0), (0.3, 0.86), (0.4, 0.42)):
                for u, v in ((-1, -0.62), (-0.5, -1), (0.5, -1), (1, -0.62), (1, 0.62), (0.5, 1), (-0.5, 1), (-1, 0.62)):
                    g = 1 + 0.07 * (alea.random() - 0.5)
                    X, Z = u * w / 2 * (q if h != 0.15 else 1) * g, v * p / 2 * q * g
                    pts.append((x + X * math.cos(a) - Z * math.sin(a), y + h, X * math.sin(a) + Z * math.cos(a)))
            for h in range(3):
                for j in range(8):
                    b, c = h * 8 + j, h * 8 + (j + 1) % 8
                    faces.append((b, b + 8, c + 8)); faces.append((b, c + 8, c))
            faces.append(tuple(range(31, 23, -1)))
            tons = ("#8f7142", "#a5834c", "#7a5f37", "#977847")
            s.triangles(pts, faces, lambda i, d=alea.randrange(4): tons[(i * 3 + d) % 4])
    return [s]


def drapeau():
    m = Piece("mat")
    m.boite(0, 0.06, 0, 1.0, 0.12, 1.0, FER, biseau=0.02, eclat=LAITON)
    m.boite(0, 0.36, 0, 0.8, 0.5, 0.8, FER, biseau=0.02, haut=0.6, eclat=LAITON)
    m.cylindre(0, 3.3, 0, 0.1, 5.5, FER_CLAIR, n=6, r2=0.07)
    m.cylindre(0, 6.12, 0, 0.13, 0.18, "#c98f35", n=8, r2=0.05)
    m.boite(0.13, 3.7, 0.02, 0.025, 4.2, 0.025, KAKI, biseau=0)
    # La toile bat autour du mât : son bord bleu est sur l’axe de la pièce.
    t = Piece("toile", (0.12, 5.75, 0))
    pts, faces, tons, n = [], [], [], 9
    for k in range(n + 1):
        x, z = 1.95 * k / n, 0.13 * math.sin(1.9 * k * 0.55) * min(1, k / 3)
        for j in range(3):
            pts.append((x, -0.65 * j - 0.1 * (k / n) ** 2, z * (1 + 0.35 * j)))
    for k in range(n):
        for j in range(2):
            a, b, c, d = 3 * k + j, 3 * k + 3 + j, 3 * k + 4 + j, 3 * k + 1 + j
            coul = (("#2a4793", "#223b7d"), ("#efe6d6", "#d8cdbb"), ("#d23b2c", "#b52f23"))[k // 3]
            for f, i in (((a, d, c), 0), ((a, c, b), 1)):
                faces.append(f); tons.append(coul[i]); faces.append(f[::-1]); tons.append(coul[i])
    t.triangles(pts, faces, lambda k: tons[k])
    return [m, t]


def baraque():
    """Bâtiment long à toit plat, en mètres ; la façade regarde vers z positif."""
    b, v = Piece("murs"), Piece("vitres", matiere="lumiere")
    MUR, TOIT, BORD = "#7d6a5a", "#4b5262", "#a08672"
    b.boite(0, 0.2, 0, 10.4, 0.4, 4.4, BETON, biseau=0.04)
    b.boite(0, 1.7, 0, 10, 2.7, 4, MUR, biseau=0.03)
    b.boite(0, 3.14, 0.15, 10.7, 0.22, 4.9, TOIT, biseau=0.04, eclat=BORD)
    # Étage de commandement, en retrait.
    b.boite(3, 3.95, -0.5, 3.4, 1.4, 2.6, MUR, biseau=0.03)
    b.boite(3, 4.74, -0.4, 3.9, 0.18, 3.2, TOIT, biseau=0.03, eclat=BORD)
    b.boite(-2.6, 3.5, -0.7, 0.9, 0.5, 0.9, BLEU_SOMBRE, biseau=0.03)
    for x in (-3.9, -2.5, -1.1, 0.3):
        b.boite(x, 2, 2.03, 1.24, 1.06, 0.08, FER_SOMBRE, biseau=0.02, eclat=LAITON)
        for s in (-0.27, 0.27):
            v.boite(x + s, 2, 2.08, 0.46, 0.86, 0.02, CHAUD, biseau=0)
    b.boite(2, 1.45, 2.03, 1.1, 2.1, 0.1, BOIS, biseau=0.02)
    b.boite(3.9, 2, 2.03, 1.24, 1.06, 0.08, FER_SOMBRE, biseau=0.02, eclat=LAITON)
    v.boite(3.9, 2, 2.08, 1.0, 0.86, 0.02, CHAUD, biseau=0)
    for x in (2.2, 3, 3.8):
        v.boite(x, 4.05, 0.82, 0.56, 0.6, 0.03, CHAUD, biseau=0)
    return [b, v]


def antenne():
    """Pylône radio, en mètres."""
    p, H, a, h = Piece("pylone"), 9.0, 0.8, 0.2
    r = lambda y: a + (h - a) * y / H
    p.boite(0, 0.15, 0, 2.2, 0.3, 2.2, BETON, biseau=0.04)
    for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
        p.poutre((sx * a, 0.25, sz * a), (sx * h, H, sz * h), 0.13, 0.13, FER, eclat=LAITON)
    for k in range(5):
        y, z = k * H / 5 + 0.3, (k + 1) * H / 5
        for c in COTES:
            for s in (-1, 1):
                q, w = tourner(s * r(y), r(y), c), tourner(-s * r(z), r(z), c)
                p.poutre((q[0], y, q[1]), (w[0], z, w[1]), 0.07, 0.07, FER_CLAIR)
    p.boite(0, H, 0, 0.8, 0.1, 0.8, FER, biseau=0.02)
    p.boite(0, H + 0.7, 0, 0.08, 1.3, 0.08, FER, biseau=0)
    f = Piece("feu", matiere="lumiere")
    f.cylindre(0, H + 1.45, 0, 0.15, 0.24, "#ff5033", n=6)
    return [p, f]


def herbe():
    """Touffe de brins secs, visible des deux côtés."""
    p, alea = Piece("brins"), random.Random(12)
    pts, faces, tons = [], [], []
    for k in range(11):
        a, d = alea.random() * 6.28, 0.18 * alea.random()
        x, z, h, i = d * math.cos(a), d * math.sin(a), 0.45 + 0.5 * alea.random(), 0.12 + 0.3 * alea.random()
        l = 0.045
        e = len(pts)
        pts += [(x - l * math.sin(a), 0, z + l * math.cos(a)), (x + l * math.sin(a), 0, z - l * math.cos(a)), (x + i * math.cos(a), h, z + i * math.sin(a))]
        t = ("#c99a3f", "#a87c33", "#e0b558")[k % 3]
        faces += [(e, e + 1, e + 2), (e, e + 2, e + 1)]
        tons += [t, t]
    p.triangles(pts, faces, lambda k: tons[k])
    return [p]


def depot():
    """Garage du départ, en mètres ; la baie ouverte regarde vers z positif."""
    d, l = Piece("murs"), Piece("interieur", matiere="lumiere")
    MUR, TOIT, BORD = "#6f665f", "#46566e", "#8c7a68"
    d.boite(0, 0.1, 0.3, 13.4, 0.2, 9, BETON, biseau=0.04)
    # Bureau à gauche, baie à droite, un toit à deux pentes pour les deux.
    d.boite(-4.1, 2, 0, 4.8, 3.8, 7.6, MUR, biseau=0.03)
    d.boite(2.3, 2.1, -3.7, 8.2, 4, 0.3, MUR, biseau=0.02)
    d.boite(6.3, 2.1, 0, 0.3, 4, 7.6, MUR, biseau=0.02)
    d.boite(2.4, 3.95, 3.75, 8.1, 0.6, 0.34, FER, biseau=0.02, eclat=LAITON)
    for x in (-1.6, 6.25):
        d.boite(x, 2, 3.75, 0.42, 3.8, 0.42, BORD, biseau=0.03)
    d.profil([(-4.5, 3.95), (4.5, 3.95), (0, 6.1)], -6.45, 6.45, MUR, biseau=0.02)
    for s in (-1, 1):
        d.poutre((0, 5.05 + 1.2, 0), (0, 3.95, s * 5), 13.9, 0.22, TOIT, biseau=0.03)
        for k in range(8):
            x = -6.1 + 12.2 * k / 7
            d.poutre((x, 6.4, s * 0.05), (x, 4.1, s * 4.95), 0.1, 0.12, "#5a6c86")
    # Intérieur éclairé.
    l.boite(2.3, 2.1, -3.5, 7.6, 3.5, 0.06, "#d8923c", biseau=0)
    l.boite(6.1, 2.1, 0, 0.06, 3.5, 7, "#b87430", biseau=0)
    l.boite(-1.66, 2.1, 0, 0.06, 3.5, 7, "#b87430", biseau=0)
    l.boite(2.3, 3.7, 1, 1.6, 0.12, 0.5, "#fff0c0", biseau=0)
    for k, (x, y, z, t) in enumerate(((5, 0.75, -2.4, 1.1), (3.8, 0.7, -2.6, 1), (4.6, 1.8, -2.5, 0.9), (-0.8, 0.75, -2.5, 1.1))):
        d.boite(x, y, z, t, t, t, VERT_CLAIR if k % 2 else VERT, biseau=0.03, eclat=KAKI)
    for x in (-5.3, -3.1):
        d.boite(x, 2.3, 3.84, 1.5, 1.24, 0.1, FER_SOMBRE, biseau=0.02, eclat=LAITON)
        for a in (-0.33, 0.33):
            for b in (-0.27, 0.27):
                l.boite(x + a, 2.3 + b, 3.9, 0.56, 0.46, 0.03, CHAUD, biseau=0)
    return [d, l]


def lampadaire():
    """Lampadaire de cour, en mètres ; le bras part vers x positif."""
    m, f = Piece("mat"), Piece("ampoule", matiere="lumiere")
    m.boite(0, 0.2, 0, 0.7, 0.4, 0.7, BETON, biseau=0.04)
    m.cylindre(0, 2.6, 0, 0.12, 4.8, FER, n=6, r2=0.08)
    m.poutre((0, 4.9, 0), (1.3, 5.2, 0), 0.1, 0.1, FER)
    m.cylindre(1.3, 5.08, 0, 0.5, 0.3, FER_CLAIR, n=8, r2=0.16)
    f.cylindre(1.3, 4.88, 0, 0.34, 0.12, "#ffe2a0", n=8)
    return [m, f]


def modeles():
    """{nom: (pièces, échelle)}"""
    return {
        "balise": (balise(), 0.5), "emetteur": (emetteur(), 0.5), "vehicule": (vehicule(), 0.33),
        "horloge": (horloge(), 0.5), "tente": (tente(), 0.5), "caisse": (caisse(), 0.5), "caisse-abimee": (caisse(True), 0.5),
        "simulateur": (simulateur(), 0.5), "pont": (pont(), 0.5), "telemetre": (telemetre(), 0.5),
        "capteur": (capteur(), 0.5), "mire": (mire(), 0.5), "piquet": (piquet(0.95), 0.5), "fanion": (piquet(1.8, True), 0.5),
        "tour": (tour(), 0.4), "hangar": (hangar(), 0.3), "sacs": (sacs(), 0.36), "drapeau": (drapeau(), 0.5),
        "baraque": (baraque(), 0.3), "antenne": (antenne(), 0.3), "herbe": (herbe(), 0.5),
        "depot": (depot(), 0.3), "lampadaire": (lampadaire(), 0.36),
    }
