# Atelier de modélisation : formes à facettes, couleurs par face, arêtes éclaircies et
# ombres de contact cuites dans les couleurs. Aucune texture.
# Repère du jeu : x à droite, y en haut, z vers l’avant. Cotes en mètres.
import math, random
import bpy, bmesh
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree


def lineaire(c):
    c = c.lstrip("#")
    v = [int(c[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return Vector([x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in v])


class Piece:
    """Un maillage du modèle. matiere : « mat », « lumiere » (non éclairée) ou « feu » (couleur du jeu)."""

    def __init__(self, nom, origine=(0, 0, 0), matiere="mat"):
        self.nom, self.origine, self.matiere = nom, Vector(origine), matiere
        self.modele = None  # autre pièce dont reprendre le maillage
        self.sommets, self.faces, self.teintes = [], [], []

    def _ajouter(self, bm, couleur, biseau=0.0, eclat=1.4):
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        nettes = set()
        if biseau:
            r = bmesh.ops.bevel(bm, geom=list(bm.edges), offset=biseau, segments=1, affect="EDGES", profile=0.5, clamp_overlap=True)
            nettes = set(r["faces"])
        c, d = lineaire(couleur), len(self.sommets)
        vif = lineaire(eclat) if isinstance(eclat, str) else c * eclat  # eclat : facteur, ou couleur des arêtes
        bm.verts.index_update()
        self.sommets += [v.co.copy() for v in bm.verts]
        for f in bm.faces:
            self.faces.append([d + v.index for v in f.verts])
            self.teintes.append(vif if f in nettes and f.calc_area() < biseau * 60 else c)
        bm.free()
        return self

    def polyedre(self, points, faces, couleur, biseau=0.0, tour=None, eclat=1.4):
        bm = bmesh.new()
        v = [bm.verts.new((tour @ Vector(p)) if tour else p) for p in points]
        for f in faces:
            bm.faces.new([v[i] for i in f])
        return self._ajouter(bm, couleur, biseau, eclat)

    def boite(self, x, y, z, l, h, p, couleur, biseau=0.02, haut=1.0, tour=None, eclat=1.4):
        """Boîte centrée ; haut : rétrécissement du dessus."""
        pts = [(sx * l / 2 * k, sy * h / 2, sz * p / 2 * k) for sy, k in ((-1, 1), (1, haut)) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        m = Matrix.Translation((x, y, z)) @ (tour.to_4x4() if tour else Matrix())
        return self.polyedre(pts, [(0, 1, 2, 3), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], couleur, biseau, m, eclat)

    def profil(self, contour, a, b, couleur, axe="x", biseau=0.02, eclat=1.4):
        """Contour plan tiré le long d’un axe : (z, y) si axe = x, (x, y) si axe = z."""
        pt = (lambda u, v, w: (w, v, u)) if axe == "x" else (lambda u, v, w: (u, v, w))
        n = len(contour)
        pts = [pt(u, v, w) for w in (a, b) for u, v in contour]
        faces = [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
        return self.polyedre(pts, faces, couleur, biseau, None, eclat)

    def cylindre(self, x, y, z, r, h, couleur, axe="y", n=12, r2=None, biseau=0.0, phase=0.0, eclat=1.4):
        r2 = r if r2 is None else r2
        pt = {"y": lambda u, v, w: (u, w, v), "x": lambda u, v, w: (w, u, v), "z": lambda u, v, w: (u, v, w)}[axe]
        pts = []
        for w, q in ((-h / 2, r), (h / 2, max(r2, 1e-4))):
            for k in range(n):
                t = 2 * math.pi * (k + phase) / n
                a, b, c = pt(q * math.cos(t), q * math.sin(t), w)
                pts.append((x + a, y + b, z + c))
        faces = [tuple(range(n)), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
        return self.polyedre(pts, faces, couleur, biseau, None, eclat)

    def poutre(self, a, b, l, p, couleur, biseau=0.0, eclat=1.4):
        """Barre de section l × p tendue entre deux points."""
        a, b = Vector(a), Vector(b)
        v = (b - a).normalized()
        u = v.cross(Vector((0, 0, 1)) if abs(v.z) < 0.95 else Vector((1, 0, 0))).normalized()
        tour = Matrix((u, v, u.cross(v))).transposed()
        m = (a + b) / 2
        return self.boite(m.x, m.y, m.z, l, (b - a).length, p, couleur, biseau, 1.0, tour, eclat)

    def triangles(self, points, faces, teinte):
        """Nappe ouverte : teinte(k) donne la couleur de la face k."""
        d = len(self.sommets)
        self.sommets += [Vector(p) for p in points]
        vues = set()
        for k, f in enumerate(faces):
            cle = frozenset(f)
            if cle in vues:
                # Envers d’une face déjà posée : avec les mêmes sommets, l’export la perdrait.
                e = len(self.sommets)
                self.sommets += [Vector(points[i]) for i in f]
                self.faces.append(list(range(e, e + len(f))))
            else:
                vues.add(cle)
                self.faces.append([d + i for i in f])
            self.teintes.append(lineaire(teinte(k)))
        return self


def vers_blender(v):
    return Vector((v[0], -v[2], v[1]))


def ombre(pieces, portee, rayons=40, sol=True, graine=3):
    """Occlusion ambiante par lancer de rayons, évaluée à chaque coin de face."""
    pts, faces = [], []
    for p in pieces:
        d = len(pts)
        pts += [v + p.origine for v in p.sommets]
        faces += [[d + i for i in f] for f in p.faces]
    if sol:
        d, m = len(pts), 60
        pts += [Vector((-m, 0, -m)), Vector((-m, 0, m)), Vector((m, 0, m)), Vector((m, 0, -m))]
        faces.append([d, d + 1, d + 2, d + 3])
    arbre = BVHTree.FromPolygons(pts, faces)
    alea = random.Random(graine)
    directions = []
    for _ in range(rayons):
        a, u = 2 * math.pi * alea.random(), alea.random()
        r = math.sqrt(u)
        directions.append((r * math.cos(a), r * math.sin(a), math.sqrt(1 - u)))
    res = []
    for p in pieces:
        coins = []
        for f in p.faces:
            s = [p.sommets[i] + p.origine for i in f]
            centre = sum(s, Vector()) / len(s)
            n = Vector()
            for i in range(len(s)):
                n += (s[i] - centre).cross(s[(i + 1) % len(s)] - centre)
            n = n.normalized() if n.length > 1e-12 else Vector((0, 1, 0))
            t = n.orthogonal().normalized()
            b = n.cross(t)
            valeurs = []
            for v in s:
                o = v.lerp(centre, 0.12) + n * 0.004
                cache = 0
                for x, y, z in directions:
                    touche = arbre.ray_cast(o, t * x + b * y + n * z, portee)
                    if touche[0] is not None:
                        cache += 1 - touche[3] / portee
                valeurs.append(1 - cache / rayons)
            coins.append(valeurs)
        res.append(coins)
    return res


def exporter(chemin, modeles, echelles):
    """modeles : {nom: [Piece, …]}. Une racine par modèle, une maille par pièce."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    matieres = {}
    for nom, pieces in modeles.items():
        s = echelles[nom]
        racine = bpy.data.objects.new(nom, None)
        bpy.context.scene.collection.objects.link(racine)
        alea = random.Random(nom)
        mailles = {}
        for piece, coins in zip(pieces, ombre(pieces, portee=1.4)):
            if piece.modele:
                o = bpy.data.objects.new(f"{nom}-{piece.nom}", mailles[piece.modele.nom])
                o.location = vers_blender(piece.origine * s)
                o.parent = racine
                bpy.context.scene.collection.objects.link(o)
                continue
            me = mailles[piece.nom] = bpy.data.meshes.new(piece.nom)
            me.from_pydata([vers_blender(v * s) for v in piece.sommets], [], piece.faces)
            attribut = me.color_attributes.new("Col", "FLOAT_COLOR", "CORNER")
            k = 0
            for teinte, valeurs in zip(piece.teintes, coins):
                # Un léger grain d’une facette à l’autre, comme sur les planches.
                grain = 1 + 0.12 * (alea.random() - 0.5)
                for a in valeurs:
                    f = grain * (0.22 + 0.78 * a ** 1.3) if piece.matiere == "mat" else 1
                    attribut.data[k].color = (*[min(1, x * f) for x in teinte], 1)
                    k += 1
            if piece.matiere not in matieres:
                matieres[piece.matiere] = bpy.data.materials.new(piece.matiere)
            me.materials.append(matieres[piece.matiere])
            o = bpy.data.objects.new(f"{nom}-{piece.nom}", me)
            o.location = vers_blender(piece.origine * s)
            o.parent = racine
            bpy.context.scene.collection.objects.link(o)
    bpy.ops.export_scene.gltf(
        filepath=chemin, export_format="GLB", export_normals=False, export_texcoords=False,
        export_vertex_color="ACTIVE", export_all_vertex_colors=False, export_animations=False, export_yup=True,
    )
