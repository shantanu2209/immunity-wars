# YOUR SEVEN CELLS FOR THE OVAL BOARD, in clay (docs/LOOK_PLAN.md section 91).
#
#     blender -b --python-exit-code 1 --python tools/art-pipeline/clay/oval_cells.py -- [cell ...]
#
# with IW_ROOT set to the repository's folder. Each cell is rendered on its base, from straight above,
# to tools/art-pipeline/clay/_png/oval/cell-<key>.png.
#
# THE OUTLINES ARE THE ONES SHANTANU CHOSE as sketches on 26 December 2026
# (packages/app/src/prototypes/cellArt.tsx), inflated into clay: a shape is not a ball any more, so
# each is raised from its own outline, highest where it is widest. The materials and lamps are
# pieces.py's, read from that file, so the cells sit in the same light as the germs and the organs.
#
# WHAT EACH SHAPE CLAIMS, so it can be defended to a scientist. An outline says what a cell DOES, and is
# a sign, not a portrait; what is inside it is what a microscope shows.
#   Monocyte       a mouth: it engulfs. One large kidney-shaped nucleus; bubbles where it digests
#   Neutrophil     the web it casts, round it. A nucleus of several lobes joined by thin strands
#   B-Cell         antibody receptors on its surface, stems in the membrane, arms outward. Nearly all
#                  nucleus
#   Killer T-Cell  a spear: it strikes one target. Its killing granules gathered to the side it
#                  strikes from
#   Helper T-Cell  the signals (cytokines) it sends outward, as waves
#   NK Cell        a crescent that closes on a cell. An indented nucleus; coarse granules
#   Eosinophil     two lobes above, as its nucleus has; large granules filling the cell
import bpy, bmesh, math, os, re, sys
import numpy as np

ROOT = os.environ.get("IW_ROOT")
if not ROOT:
    raise SystemExit("Set IW_ROOT to the repository's folder.")
SRC = open(os.path.join(ROOT, "tools", "art-pipeline", "clay", "pieces.py"), encoding="utf8").read()


def part(start, end):
    i = SRC.index(start)
    return SRC[i:SRC.index(end, i)]


ns = globals()
ns["ROOT"] = ROOT
# pieces.py's own helpers: its colours, materials, solids and lamps. Not its models.
exec(compile(part("import bpy, bmesh, json", "FLAT = 0.6"), "pieces.py", "exec"), ns)
exec(compile(part("def setup_render(", "# ── THE BOARD VIEW"), "pieces.py", "exec"), ns)

COLOUR = {  # fill, dark, light: the sketch page's ruled colours (cellMetrics.ts)
    "macrophage": ("#E8B84B", "#9A7214", "#FFF2C2"),
    "neutrophil": ("#78C7F2", "#28729C", "#E0F5FF"),
    "bcell": ("#7CA8F0", "#315491", "#E0EBFF"),
    "tcell": ("#5EC978", "#236E36", "#D9FFE2"),
    "helper": ("#F2E8D5", "#8E7D60", "#FFFFFF"),
    "nk": ("#A98BFF", "#5C3FB5", "#ECE6FF"),
    "eosinophil": ("#F29CC4", "#99436D", "#FFE3F0"),
}
SIZE = {"macrophage": 1.0, "neutrophil": 0.9, "bcell": 0.68, "tcell": 0.66, "helper": 0.63, "nk": 0.65, "eosinophil": 0.88}
RIM = 1.2


def path(d, n=26):
    """An SVG path of M, L, V, Q, C and Z, absolute, as points."""
    out, cur, tok = [], (0, 0), re.findall(r"[MLVQCZ]|-?\d+\.?\d*", d)
    i, cmd = 0, None
    num = lambda k: [float(tok[i + j]) for j in range(k)]
    while i < len(tok):
        if tok[i].isalpha():
            cmd = tok[i]
            i += 1
            if cmd == "Z":
                continue
        if cmd in "ML":
            x, y = num(2)
            i += 2
            if cmd == "L":
                out += [(cur[0] + (x - cur[0]) * t / 8, cur[1] + (y - cur[1]) * t / 8) for t in range(1, 8)]
            cur = (x, y)
            out.append(cur)
        elif cmd == "V":
            cur = (cur[0], num(1)[0])
            i += 1
            out.append(cur)
        else:
            k = 6 if cmd == "C" else 4
            v = num(k)
            i += k
            p = [cur] + [(v[j], v[j + 1]) for j in range(0, k, 2)]
            for s in range(1, n + 1):
                t = s / n
                q = p
                while len(q) > 1:
                    q = [((1 - t) * a[0] + t * b[0], (1 - t) * a[1] + t * b[1]) for a, b in zip(q, q[1:])]
                out.append(q[0])
            cur = p[-1]
    return out


def ring(cx, cy, rx, ry=None, n=64):
    ry = ry or rx
    return [(cx + rx * math.cos(2 * math.pi * k / n), cy + ry * math.sin(2 * math.pi * k / n)) for k in range(n)]


class Cell:
    """One cell on its base. Its drawing is in the sketch's own frame, 100 by 100, y downward."""

    def __init__(self, key, coll):
        self.key, self.coll = key, coll
        self.k = RIM * (0.72 + 0.3 * SIZE[key]) / 50
        self.fill, self.dark, self.light = COLOUR[key]
        self.fields = []
        self.z0 = 0.17
        self.n = 0

    def name(self, s):
        self.n += 1
        return f"{self.key}_{s}{self.n}"

    def at(self, x, y):
        return ((x - 50) * self.k, -(y - 50) * self.k)

    def top(self, x, y):
        """How high the clay stands at a point, so that what is laid on it follows it."""
        X, Y = self.at(x, y)
        best = self.z0
        for xs, ys, h, z0 in self.fields:
            i, j = int(np.searchsorted(xs, X)), int(np.searchsorted(ys, Y))
            if 0 < i < len(xs) and 0 < j < len(ys) and h[j, i] > 0:
                best = max(best, z0 + h[j, i])
        return best

    def puff(self, pts, col, high, on=False, rough=0.55, sink=0.0, cells=150):
        """An outline raised into clay. The height solves the soap-film equation over the outline, whose
        square root is a round shoulder all along the edge and has no crease down the middle."""
        P2 = np.array([self.at(*p) for p in pts])
        lo, hi = P2.min(0) - 0.02, P2.max(0) + 0.02
        step = max(hi - lo) / cells
        xs, ys = np.arange(lo[0], hi[0] + step, step), np.arange(lo[1], hi[1] + step, step)
        X, Y = np.meshgrid(xs, ys)
        inside = np.zeros(X.shape, bool)
        A, B = P2, np.roll(P2, -1, 0)
        for (ax, ay), (bx, by) in zip(A, B):
            hit = (ay > Y) != (by > Y)
            with np.errstate(divide="ignore", invalid="ignore"):
                cross = (bx - ax) * (Y - ay) / (by - ay) + ax
            inside ^= hit & (X < cross)
        u = np.zeros(X.shape)
        for _ in range(2600):
            u[1:-1, 1:-1] = 0.25 * (u[2:, 1:-1] + u[:-2, 1:-1] + u[1:-1, 2:] + u[1:-1, :-2] + step * step)
            u[~inside] = 0
        h = np.sqrt(np.maximum(u, 0))
        h = high * (h / h.max())
        # A shape laid on another follows the surface under it.
        mid = P2.mean(0)
        z0 = self.z0
        lift = np.zeros(X.shape)
        if on:
            for fx, fy, fh, fz in self.fields[:1]:
                gi = np.clip(np.searchsorted(fx, xs), 0, len(fx) - 1)
                gj = np.clip(np.searchsorted(fy, ys), 0, len(fy) - 1)
                lift = fh[np.ix_(gj, gi)] - sink
        bm = bmesh.new()
        verts = {}

        def vert(j, i):
            if (j, i) in verts:
                return verts[(j, i)]
            x, y, z = X[j, i], Y[j, i], h[j, i]
            if not inside[j, i]:
                # The first point outside is drawn in to the outline itself, so the edge is smooth.
                d = B - A
                t = np.clip(((x - A[:, 0]) * d[:, 0] + (y - A[:, 1]) * d[:, 1]) / np.maximum((d * d).sum(1), 1e-12), 0, 1)
                q = A + d * t[:, None]
                m = ((q - (x, y)) ** 2).sum(1).argmin()
                x, y, z = q[m][0], q[m][1], 0.0
            v = bm.verts.new((x, y, z0 + z + lift[j, i]))
            verts[(j, i)] = v
            return v

        for j in range(len(ys) - 1):
            for i in range(len(xs) - 1):
                if inside[j, i] or inside[j + 1, i] or inside[j, i + 1] or inside[j + 1, i + 1]:
                    f = [vert(j, i), vert(j, i + 1), vert(j + 1, i + 1), vert(j + 1, i)]
                    try:
                        bm.faces.new(f)
                    except ValueError:
                        pass
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=step * 0.05)
        ob = mesh_obj(self.name("puff"), bm, mat(col, rough=rough, sss=0.16), self.coll)
        sm = ob.modifiers.new("smooth", "SMOOTH")
        sm.factor = 0.5
        sm.iterations = 3
        if not on:
            self.fields.append((xs, ys, h, z0))
            # A wall under the edge, so that the clay stands on the well and throws a shadow there.
            bm = bmesh.new()
            top = [bm.verts.new((x, y, z0 + 0.012)) for x, y in P2]
            low = [bm.verts.new((x * 0.985 + mid[0] * 0.015, y * 0.985 + mid[1] * 0.015, z0 - 0.09)) for x, y in P2]
            for a in range(len(P2)):
                b = (a + 1) % len(P2)
                if (P2[a] - P2[b]).any():
                    bm.faces.new([low[a], low[b], top[b], top[a]])
            mesh_obj(self.name("wall"), bm, mat(col, rough=rough, sss=0.16), self.coll)
        return ob

    def ball(self, x, y, r, col, sink=0.45, flat=0.8):
        X, Y = self.at(x, y)
        R = r * self.k
        sphere(self.name("ball"), (X, Y, self.top(x, y) + R * flat * (1 - 2 * sink)), (R, R, R * flat), mat(col, rough=0.45, sss=0.14), self.coll, seg=32)

    def rope(self, pts, r, col, z=0.2, bez=True):
        """A rounded cord lying in the well: a receptor, a strand, a wave."""
        tube(self.name("rope"), [(*self.at(x, y), self.z0 + z) for x, y in pts], r * self.k, mat(col, rough=0.5, sss=0.14), self.coll, bez=bez)

    def strand(self, a, b, r, col):
        pts = [(a[0] + (b[0] - a[0]) * t / 6, a[1] + (b[1] - a[1]) * t / 6) for t in range(7)]
        tube(self.name("strand"), [(*self.at(x, y), self.top(x, y)) for x, y in pts], r * self.k, mat(col, rough=0.45), self.coll)


def monocyte(c):
    c.puff(path("M14 52 C12 24 30 12 52 16 C70 10 88 22 86 38 C76 34 62 38 58 50 C62 62 76 66 86 62 C88 80 68 90 48 84 C26 88 12 74 14 52 Z"), c.fill, 0.5)
    # a kidney, its dent toward the mouth
    c.puff(path("M30 36 C40 30 50 38 44 47 C40 52 41 56 46 61 C52 70 40 76 31 69 C21 61 21 43 30 36 Z"), c.dark, 0.09, on=True, sink=0.02)
    for x, y, r in ((62, 25, 4.6), (73, 27, 3.0), (60, 76, 4.2), (71, 74, 2.8)):
        c.ball(x, y, r, c.light)


def neutrophil(c):
    web = path("M50 8 Q61 8 72 14 Q92 8 80 26 Q96 48 82 70 Q92 90 70 82 Q50 96 30 82 Q8 90 18 70 Q4 48 20 26 Q8 8 28 14 Q39 8 50 8 Z", n=10)
    c.rope(web, 2.5, c.light, z=0.13)
    for a, b in (((20, 20), (38, 36)), ((80, 22), (62, 36)), ((82, 74), (62, 64)), ((18, 74), (38, 64))):
        c.rope([a, b], 2.0, c.light, z=0.13, bez=False)
    c.puff(ring(50, 50, 27), c.fill, 0.46)
    lobes = [(39, 43), (50, 38), (61, 45), (57, 58)]
    for a, b in zip(lobes, lobes[1:]):
        c.strand(a, b, 2.2, c.dark)
    for x, y in lobes:
        c.ball(x, y, 6.6, c.dark, sink=0.38, flat=0.6)
    for x, y in ((37, 58), (44, 65), (33, 51), (47, 53), (66, 56)):
        c.ball(x, y, 1.7, c.light)


def bcell(c):
    for deg in (90, 18, 162, 234, 306):
        a = math.radians(deg)
        u, v = (math.cos(a), -math.sin(a)), (math.sin(a), math.cos(a))
        P1 = lambda r, s=0.0: (50 + u[0] * r + v[0] * s, 52 + u[1] * r + v[1] * s)
        c.rope([P1(20), P1(34)], 4.6, c.fill, z=0.2, bez=False)
        c.rope([P1(34), P1(45, 10)], 4.2, c.fill, z=0.2, bez=False)
        c.rope([P1(34), P1(45, -10)], 4.2, c.fill, z=0.2, bez=False)
        c.ball(*P1(45, 10), 4.6, c.light, sink=-0.9)
        c.ball(*P1(45, -10), 4.6, c.light, sink=-0.9)
    c.puff(ring(50, 52, 25), c.fill, 0.52)
    c.puff(ring(50, 52, 15.5), c.dark, 0.08, on=True, sink=0.02)


def killer(c):
    c.puff(path("M50 6 C67 27 88 58 86 84 L50 69 L14 84 C12 58 33 27 50 6 Z"), c.fill, 0.5)
    c.puff(ring(50, 52, 13, 11.5), c.dark, 0.08, on=True, sink=0.02)
    for x, y, r in ((50, 21, 3.4), (45, 30, 3.0), (55, 30, 3.0), (50, 36, 2.6)):
        c.ball(x, y, r, c.light)


def helper(c):
    c.rope([(14, 27), (30, 14), (50, 10), (70, 14), (86, 27)], 4.4, c.fill, z=0.15)
    c.rope([(24, 41), (36, 30), (50, 27), (64, 30), (76, 41)], 4.4, c.fill, z=0.15)
    c.puff(path("M26 54 C26 38 74 38 74 54 C74 79 61 90 50 90 C39 90 26 79 26 54 Z"), c.fill, 0.5)
    c.puff(ring(50, 64, 12.5, 12), c.dark, 0.08, on=True, sink=0.02)


def natural_killer(c):
    c.puff(path("M78 10 C32 6 8 34 14 68 C20 94 60 98 84 74 C52 74 36 52 46 30 C52 18 64 12 78 10 Z"), c.fill, 0.48)
    c.puff(path("M22 52 C30 48 33 56 33 62 C36 70 44 72 46 78 C46 86 32 86 25 76 C18 68 17 56 22 52 Z"), c.dark, 0.08, on=True, sink=0.02)
    for x, y, r in ((36, 27, 3.6), (45, 20, 3.0), (30, 37, 3.0), (55, 82, 3.4), (64, 81, 2.7)):
        c.ball(x, y, r, c.light)


def eosinophil(c):
    c.puff(path("M14 38 C14 16 40 12 50 28 C60 12 86 16 86 38 C90 66 72 88 50 88 C28 88 10 66 14 38 Z"), c.fill, 0.5)
    c.strand((36, 38), (64, 38), 3.0, c.dark)
    for x in (34, 66):
        c.puff(ring(x, 38, 10.5, 10), c.dark, 0.08, on=True, sink=0.02)
    for x, y, r in ((30, 58, 5.2), (43, 56, 4.6), (57, 56, 4.6), (70, 58, 5.2), (37, 70, 5.0), (50, 68, 5.0), (63, 70, 5.0), (50, 80, 4.2)):
        c.ball(x, y, r, c.light)


BUILD = {"macrophage": monocyte, "neutrophil": neutrophil, "bcell": bcell, "tcell": killer, "helper": helper, "nk": natural_killer, "eosinophil": eosinophil}


def stand(c):
    """The base: a cream rim round a well, dark and tinted with the cell's own colour."""
    cyl(c.name("rim"), (0, 0, 0), RIM, 0.13, mat(CREAM, rough=0.5), c.coll, bevel=0.05)
    h = c.dark.lstrip("#")
    w = WELL.lstrip("#")
    mix = "#" + "".join("%02x" % round(int(w[i:i + 2], 16) * 0.88 + int(h[i:i + 2], 16) * 0.12) for i in (0, 2, 4))
    cyl(c.name("well"), (0, 0, 0.09), RIM * 0.875, 0.045, mat(mix, rough=0.8, sss=0.0, spec=0.12), c.coll, bevel=0.0)


sc = bpy.data.scenes.new(P + "oval")
setup_render(sc, int(os.environ.get("IW_SAMPLES", 160)))
sc.render.resolution_x = sc.render.resolution_y = 384
catcher("oval_catcher", 0.0, 8, sc.collection)
area("oval_key", (-5.5, 5.0, 9.0), (0, 0, 0), 5.0, 1750, "#FFF2E2", sc.collection)
area("oval_fill", (6, -6, 6.0), (0, 0, 0), 10.0, 300, "#DCE9FF", sc.collection)
cam = bpy.data.cameras.new(P + "oval_cam")
cam.type = "ORTHO"
cam.ortho_scale = 2 * RIM / 0.86  # the rim is 86% of the picture; the rest is for its shadow
cam_ob = bpy.data.objects.new(P + "oval_cam", cam)
cam_ob.location = (0, 0, 12)
sc.collection.objects.link(cam_ob)
sc.camera = cam_ob

only = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
colls = {}
for key in BUILD:
    if only and key not in only:
        continue
    colls[key] = bpy.data.collections.new(P + "oval_" + key)
    sc.collection.children.link(colls[key])
    c = Cell(key, colls[key])
    stand(c)
    BUILD[key](c)
for key in colls:
    for k, coll in colls.items():
        coll.hide_render = k != key
    sc.render.filepath = os.path.join(PNG, "oval", f"cell-{key}.png")
    bpy.ops.render.render(write_still=True, scene=sc.name)
    print("RENDERED", key)
