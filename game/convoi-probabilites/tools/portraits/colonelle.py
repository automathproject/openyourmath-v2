"""Pièces du portrait animé de la colonelle, tirées de la planche dessinée du premier jeu.

    python tools/portraits/colonelle.py planche.png public/portraits/colonelle.webp

La feuille contient le portrait de face au repos (460 × 460, jusqu’aux épaules), puis une rangée de bouches
et une rangée d’yeux. Rien n’est redessiné : les lèvres, le menton, les paupières et les
sourcils du dessin sont déplacés. Seul l’intérieur de la bouche est peint.
Les positions sont en pixels de la planche. Demande numpy et Pillow.
"""
import sys
import numpy as np
from PIL import Image

X0, Y0, COTE = 546, 0, 460
BOUCHE = (692, 212, 172, 116)  # x, y, largeur, hauteur
YEUX = (694, 114, 168, 66)
MILIEU = 778

planche = np.asarray(Image.open(sys.argv[1]).convert("RGB"), float)


def lire(xs, ys):
    """Couleur de la planche en des points quelconques, par interpolation bilinéaire."""
    x0, y0 = np.floor(xs).astype(int), np.floor(ys).astype(int)
    a, b = (xs - x0)[..., None], (ys - y0)[..., None]
    p = planche
    return (p[y0, x0] * (1 - a) + p[y0, x0 + 1] * a) * (1 - b) + (p[y0 + 1, x0] * (1 - a) + p[y0 + 1, x0 + 1] * a) * b


def bouche(ouvert, large):
    """ouvert : écart des lèvres en pixels ; large : 1 au repos, moins pour un « o »."""
    x, y, l, h = BOUCHE
    image = np.zeros((h, l, 3))
    ys = np.arange(y, y + h) + 0.0
    for i in range(l):
        cx = x + i
        w = np.exp(-(((ys - 248) / 22) ** 2)) * np.exp(-(((cx - MILIEU) / 48) ** 4))
        xs = MILIEU + (cx - MILIEU) / (1 + (large - 1) * w)
        xl = MILIEU + (cx - MILIEU) / (1 + (large - 1) * np.exp(-(((cx - MILIEU) / 48) ** 4)))
        ligne = 245.2 + 2.0 * min(1, ((xl - MILIEU) / 32) ** 2)
        fente = max(0, 1 - ((xl - MILIEU) / 31) ** 2) ** 0.6 * ouvert
        haut, bas = 0.22 * fente, 0.78 * fente
        # Le menton suit, moins que la lèvre ; les joues ne bougent pas.
        d = abs(cx - MILIEU) / 80
        menton = 0.6 * ouvert * (np.cos(np.pi * d / 2) ** 2 if d < 1 else 0)
        sous = max(menton, 0.92 * bas)
        source = [y - 1, 224, ligne, ligne, ligne + 14, 297, 322, y + h + 1]
        but = [y - 1, 224, ligne - haut, ligne + bas, ligne + 14 + sous, 297 + menton, 322, y + h + 1]
        s = np.where(ys < but[2], np.interp(ys, but[:3], source[:3]), np.interp(ys, but[3:], source[3:]))
        colonne = lire(xs, s)
        # Dents en haut, langue en bas, ombre autour.
        dedans = np.clip(np.minimum(ys - but[2] + 0.5, but[3] - ys + 0.5), 0, 1)
        if fente > 1.5:
            p = (ys - but[2]) / fente
            fond = np.tile(np.array([52.0, 20, 20]), (h, 1))
            dent = np.clip((min(0.42 * fente, 5.5) - (ys - but[2]) + 0.5), 0, 1) * np.clip((24 - abs(xl - MILIEU)) / 5, 0, 1)
            if large < 0.9:
                dent = dent * 0.35
            fond += dent[:, None] * (np.array([226.0, 212, 196]) - fond)
            langue = np.clip((p - 0.7) * 5, 0, 1) * np.clip((18 - abs(xl - MILIEU)) / 7, 0, 1) * (ouvert > 8)
            fond += langue[:, None] * (np.array([150.0, 72, 64]) - fond)
            colonne = colonne * (1 - dedans[:, None]) + fond * dedans[:, None]
        image[:, i] = colonne
    return image


# Paupières : bas des cils du haut, puis bord du bas, de gauche à droite.
OEILS = [
    ([716, 722, 730, 738, 748, 756, 761], [165, 161.5, 157.5, 156.5, 159, 164.5, 168], [166, 167.5, 170, 171, 170.5, 169, 168.5]),
    ([797, 803, 811, 821, 830, 838, 845], [169, 164.5, 159, 157, 158.5, 162.5, 166], [169.5, 170, 171.5, 172, 171, 168.5, 167]),
]


def yeux(ferme, sourcil=0):
    """ferme : de 0 à 1 ; sourcil : hauteur du haussement, en pixels."""
    x, y, l, h = YEUX
    image = np.zeros((h, l, 3))
    ys = np.arange(y, y + h) + 0.0
    for i in range(l):
        cx = x + i
        bord = np.clip(min(cx - x, x + l - 1 - cx) / 12, 0, 1)
        leve = sourcil * bord
        s = np.interp(ys, [y - 1, 134 - leve, 150 - leve, 153.5, y + h + 1], [y - 1, 134, 150, 153.5, y + h + 1])
        colonne = lire(np.full(h, float(cx)), s)
        for xs, hauts, bas in OEILS:
            if ferme and xs[0] < cx < xs[-1]:
                u, b = np.interp(cx, xs, hauts), np.interp(cx, xs, bas)
                d = ferme * max(0, b - u)
                # La peau de la paupière couvre l’œil, puis un trait de cils la borde.
                bas_cils, trait = u + d, 1.6 + 1.6 * np.clip(d / 6, 0, 1)
                fondu = np.clip(min(cx - xs[0], xs[-1] - cx) / 5, 0, 1)
                pli = np.clip((ys - (u - 7)) / 1.5, 0, 1) * np.clip(bas_cils - ys + 0.5, 0, 1) * fondu
                ombre = np.clip((ys - (u - 7)) / max(1, d + 7), 0, 1)[:, None]
                peau = np.array([205.0, 132, 90]) * (1 - ombre) + np.array([184.0, 110, 72]) * ombre
                colonne = colonne * (1 - pli[:, None]) + peau * pli[:, None]
                for centre, epais, force in [(bas_cils - trait / 2, trait, 1), (u - 5.5, 0.9, 0.45)]:
                    m = np.clip(epais / 2 + 0.6 - np.abs(ys - centre), 0, 1) * force * fondu
                    colonne = colonne * (1 - m[:, None]) + np.array([38.0, 22, 18]) * m[:, None]
        image[:, i] = colonne
    return image


# L’ordre est celui de FORMES et de REGARDS dans public/parole.js.
bouches = [bouche(o, w) for o, w in [(0, 1), (5, 1), (13, 0.97), (8, 0.74), (6, 1.1)]]
regards = [yeux(0), yeux(0.5), yeux(1), yeux(0, 3.5)]
feuille = np.zeros((COTE + BOUCHE[3] + YEUX[3], len(bouches) * BOUCHE[2], 3))
feuille[:COTE, :COTE] = planche[Y0:Y0 + COTE, X0:X0 + COTE]
for k, b in enumerate(bouches):
    feuille[COTE:COTE + BOUCHE[3], k * BOUCHE[2]:(k + 1) * BOUCHE[2]] = b
for k, r in enumerate(regards):
    feuille[COTE + BOUCHE[3]:, k * YEUX[2]:(k + 1) * YEUX[2]] = r
sortie = Image.fromarray(np.clip(feuille + 0.5, 0, 255).astype("uint8"))
sortie.save(sys.argv[2], quality=90, method=6)
print(sortie.size)
