"""
A small modelling kit for the village. Shapes are written in the website's own axes, x to the right, y up and z towards
the viewer, and turned into Blender's when the mesh is made. One unit is 2.4 metres, so a person stands about 0.72 tall.
Every face remembers its material (a layer of the website's texture array), a tint, and texture coordinates in units.
"""
import json, math, pathlib
import bpy
import numpy as np

TAU = math.tau
FONT = pathlib.Path(__file__).parents[2] / 'public/fonts/lilita-one.woff2'
# Layer number, photograph, how many units one tile covers, whether the picture is greyed so a tint can colour it, and a wash of colour over it.
MATERIALS = {name: (i, *row) for i, (name, row) in enumerate({
    'plaster': ('clay_plaster', 1.6, True), 'concrete': ('concrete_wall_001', 1.8, True), 'slate': ('roof_slates_02', 1.7, False, (.5, .56, .66)), 'stone': ('rustic_stone_wall', 1.15, False, (.95, .98, 1.12)),
    'stacked': ('castle_wall_slates', 1.1, False, (.9, .92, .98)), 'wood': ('weathered_planks', 1.0, True), 'darkwood': ('dark_wooden_planks', 1.0, False), 'planks': ('brown_planks_03', 1.1, False),
    'sheet': (None, 1.0, True), 'corrugated': ('corrugated_iron_02', 1.0, True), 'rust': ('rusty_metal_02', 1.2, False), 'cloth': ('rough_linen', .5, True),
    'weave': ('quatrefoil_jacquard_fabric', .6, True), 'cobble': ('cobblestone_floor_08', 1.1, False), 'paving': ('grey_stone_path', 1.3, False, (1.25, 1.2, 1.1)), 'thatch': ('reed_roof_03', 1.0, False),
    'tile': ('clay_roof_tiles_02', 1.0, False), 'grass': ('lawn', 1.3, False), 'paint': (None, 1.0, True), 'glass': (None, 1.0, True), 'glow': (None, 1.0, True), 'gold': (None, 1.0, True), 'screen': (None, 1.0, True), 'pane': (None, 1.0, False),
}.items())}
GRAIN = {'wood', 'darkwood', 'planks'}


def rgb(css):
    """A CSS colour as linear light."""
    c = [int(css[i:i + 2], 16) / 255 for i in (1, 3, 5)] if len(css) == 7 else [int(d * 2, 16) / 255 for d in css[1:]]
    return tuple(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in c)


class Kit:
    def __init__(self):
        self.v, self.loops, self.sizes, self.uv, self.layer, self.tint, self.count = [], [], [], [], [], [], 0
        self.ops, self.marks = [], []

    # ---- Placing things
    def put(self, x=0, y=0, z=0, ry=0, rx=0, rz=0, s=1):
        """`with k.put(x, y, z, ry):` moves and turns everything made inside it."""
        cy, sy, cx, sx, cz, sz = math.cos(ry), math.sin(ry), math.cos(rx), math.sin(rx), math.cos(rz), math.sin(rz)
        turn = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]) @ np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
        m = np.eye(4); m[:3, :3] = turn * s; m[:3, 3] = x, y, z
        return _Pushed(self.ops, m)

    def warp(self, bend):
        """`with k.warp(f):` runs every point through `f` (an N×3 array in, the same out)."""
        return _Pushed(self.ops, bend)

    def add(self, points, faces, material, tint='#ffffff', uv=None, along=None):
        """Adds one shape. Without `uv`, each face is textured flat from the side it faces; `along` is the axis wood grain follows."""
        p = np.asarray(points, float).reshape(-1, 3)
        layer, tile = MATERIALS[material][0], MATERIALS[material][2]
        colour = rgb(tint) if isinstance(tint, str) else tint
        if along is None and material in GRAIN: along = int(np.argmax(np.ptp(p, axis=0)))
        shift = (hash((round(float(p[0, 0]), 2), round(float(p[0, 1]), 2), len(self.v))) % 97) / 97
        for n, face in enumerate(faces):
            q = p[list(face)]
            if uv is not None: self.uv.append(np.asarray(uv[n], float))
            else:
                normal = np.cross(q[1] - q[0], q[2] - q[0]) if len(q) == 3 else np.cross(q[2] - q[0], q[3] - q[1])
                a = np.abs(normal)
                if a[1] >= max(a[0], a[2]): u, v = 0, 2
                elif a[0] > a[2]: u, v = 2, 1
                else: u, v = 0, 1
                if along is not None and along == v: u, v = v, u
                self.uv.append(np.stack([q[:, u] / tile + shift, q[:, v] / tile + shift * .37], 1))
            self.loops.append(np.asarray(face) + self.count); self.sizes.append(len(face)); self.layer.append(layer); self.tint.append(colour)
        for op in reversed(self.ops): p = op(p) if callable(op) else p @ op[:3, :3].T + op[:3, 3]
        self.v.append(p); self.count += len(p)
        return self

    def mark(self, kind, x, y, z, size=1.):
        """Notes a spot for the website and the film: a 'flame', 'lamp', 'smoke' or 'steam'."""
        p = np.array([[x, y, z]], float)
        for op in reversed(self.ops): p = op(p) if callable(op) else p @ op[:3, :3].T + op[:3, 3]
        self.marks.append([kind, *(round(float(v), 3) for v in p[0]), size]); return self

    # ---- Shapes. Boxes, cylinders and turned shapes stand on y.
    def box(self, w, h, d, material, x=0, y=0, z=0, tint='#ffffff', ry=0, rx=0, rz=0, cut=1, along=None, taper=1):
        a, b = w / 2, d / 2
        with self.put(x, y, z, ry, rx, rz):
            if cut == 1:
                p = [(-a, 0, b), (a, 0, b), (a, 0, -b), (-a, 0, -b), (-a * taper, h, b * taper), (a * taper, h, b * taper), (a * taper, h, -b * taper), (-a * taper, h, -b * taper)]
                return self.add(p, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7), (3, 2, 1, 0)], material, tint, along=along)
            # Cut into slices along x, so that a warp can bend it.
            p, f = [], []
            for i in range(cut + 1):
                s = -a + w * i / cut; p += [(s, 0, b), (s, h, b), (s, h, -b), (s, 0, -b)]
                if i: o = i * 4 - 4; f += [(o, o + 4, o + 5, o + 1), (o + 1, o + 5, o + 6, o + 2), (o + 2, o + 6, o + 7, o + 3), (o + 3, o + 7, o + 4, o)]
            return self.add(p, f + [(0, 1, 2, 3), (cut * 4 + 3, cut * 4 + 2, cut * 4 + 1, cut * 4)], material, tint, along=along)

    def turned(self, profile, material, x=0, y=0, z=0, tint='#ffffff', sides=20, a=0, b=TAU, squash=1, caps=False):
        """A shape turned on a lathe: `profile` is (radius, height) pairs from the bottom up. `a` to `b` is the part of the circle, from the front round to the right."""
        tile, whole = MATERIALS[material][2], abs(b - a - TAU) < 1e-6
        turns = sides if whole else sides + 1; p, f, uv = [], [], []
        reach = max(r for r, _ in profile); laps = max(1, round((b - a) * reach / tile)) if whole else (b - a) * reach / tile
        runs = [0]
        for (r, h), (r2, h2) in zip(profile, profile[1:]): runs.append(runs[-1] + math.hypot(r2 - r, h2 - h) / tile)
        for r, h in profile:
            for i in range(turns): t = a + (b - a) * i / sides; p.append((math.sin(t) * r, h, math.cos(t) * r * squash))
        for j in range(len(profile) - 1):
            for i in range(sides):
                n = (i + 1) % turns; u, v = i / sides * laps, (i + 1) / sides * laps
                corners = [(j * turns + i, u, runs[j]), (j * turns + n, v, runs[j]), ((j + 1) * turns + n, v, runs[j + 1]), ((j + 1) * turns + i, u, runs[j + 1])]
                if profile[j][0] < 1e-6: corners = [corners[0], *corners[2:]]
                elif profile[j + 1][0] < 1e-6: corners = corners[:3]
                f.append([c[0] for c in corners]); uv.append([c[1:] for c in corners])
        with self.put(x, y, z): self.add(p, f, material, tint, uv)
        if caps:
            for j, up in ((0, False), (len(profile) - 1, True)):
                r, h = profile[j]
                if r > 1e-6: self.disc(r, material, x, y + h, z, tint, sides, up)
        return self

    def disc(self, r, material, x=0, y=0, z=0, tint='#ffffff', sides=20, up=True, squash=1):
        ring = [(math.sin(i / sides * TAU) * r, 0, math.cos(i / sides * TAU) * r * squash) for i in range(sides)]
        with self.put(x, y, z): return self.add(ring, [tuple(range(sides)) if up else tuple(reversed(range(sides)))], material, tint)

    def cyl(self, r, h, material, x=0, y=0, z=0, tint='#ffffff', sides=14, top=None, ry=0, rx=0, rz=0, caps=True):
        with self.put(x, y, z, ry, rx, rz): return self.turned([(r, 0), (r if top is None else top, h)], material, tint=tint, sides=sides, caps=caps)

    def beam(self, p, q, w, material, tint='#ffffff', d=None, roll=0):
        """A square stick from `p` to `q`."""
        p, q = np.array(p, float), np.array(q, float); way = q - p; long = np.linalg.norm(way); up = way / long
        side = np.cross([0, 1, 0] if abs(up[1]) < .99 else [0, 0, 1], up); side /= np.linalg.norm(side); front = np.cross(side, up)
        side, front = side * math.cos(roll) + front * math.sin(roll), front * math.cos(roll) - side * math.sin(roll)
        a, b = side * w / 2, front * (d or w) / 2
        ends = [e + s * a + t * b for e in (p, q) for s, t in ((-1, 1), (1, 1), (1, -1), (-1, -1))]
        tile = MATERIALS[material][2]; faces = [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7), (3, 2, 1, 0)]
        wide = [w, d or w] * 2
        uv = [[(0, 0), (0, m / tile), (long / tile, m / tile), (long / tile, 0)] for m in wide] + [[(0, 0), (.1, 0), (.1, .1), (0, .1)]] * 2
        return self.add(ends, faces, material, tint, uv)

    def pipe(self, points, r, material, tint='#ffffff', sides=6, closed=False):
        """A round bar or cable through `points`."""
        pts = [np.array(p, float) for p in points]; n = len(pts); p, f, uv = [], [], []; run = 0; tile = MATERIALS[material][2]; runs = []
        for i, c in enumerate(pts):
            before, after = pts[i - 1] if i or closed else c, pts[(i + 1) % n] if i < n - 1 or closed else c
            way = after - before; way /= np.linalg.norm(way) or 1
            side = np.cross([0, 1, 0] if abs(way[1]) < .95 else [1, 0, 0], way); side /= np.linalg.norm(side); up = np.cross(way, side)
            if i: run += np.linalg.norm(c - pts[i - 1])
            runs.append(run / tile); p += [c + (side * math.cos(t) + up * math.sin(t)) * r for t in (k / sides * TAU for k in range(sides))]
        for i in range(n if closed else n - 1):
            j = (i + 1) % n
            for k in range(sides): m = (k + 1) % sides; f.append((i * sides + k, i * sides + m, j * sides + m, j * sides + k)); uv.append([(runs[i], k / sides), (runs[i], (k + 1) / sides), (runs[j], (k + 1) / sides), (runs[j], k / sides)])
        if not closed: f += [tuple(reversed(range(sides))), tuple(range((n - 1) * sides, n * sides))]; uv += [[(0, 0)] * sides] * 2
        return self.add(p, f, material, tint, uv)

    def prism(self, outline, d, material, x=0, y=0, z=0, tint='#ffffff', ry=0, rx=0, rz=0):
        """A flat outline of (x, y) corners, anticlockwise, `d` thick and standing up to face z."""
        n = len(outline); p = [(a, b, d / 2) for a, b in outline] + [(a, b, -d / 2) for a, b in outline]
        sides = [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
        with self.put(x, y, z, ry, rx, rz): return self.add(p, [tuple(range(n)), tuple(reversed(range(n, 2 * n))), *sides], material, tint)

    def sheet(self, f, across, down, material, tint='#ffffff', both=True, scale=1):
        """A curved surface: `f(u, v)` gives a point for u and v from 0 to 1. `tint` may be a function of (u, v)."""
        tile = MATERIALS[material][2]; grid = np.array([[f(i / across, j / down) for i in range(across + 1)] for j in range(down + 1)], float)
        wide, tall = np.linalg.norm(np.diff(grid, axis=1), axis=2).sum(1).max() / tile * scale, np.linalg.norm(np.diff(grid, axis=0), axis=2).sum(0).max() / tile * scale
        p = grid.reshape(-1, 3); w = across + 1
        faces = [(j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i) for j in range(down) for i in range(across)]
        uv = [[(i / across * wide, j / down * tall), ((i + 1) / across * wide, j / down * tall), ((i + 1) / across * wide, (j + 1) / down * tall), (i / across * wide, (j + 1) / down * tall)] for j in range(down) for i in range(across)]
        tints = [tint((i + .5) / across, (j + .5) / down) for j in range(down) for i in range(across)] if callable(tint) else None
        for turn in (False, True) if both else (False,):
            q = p - .006 * self._normals(grid) if turn else p
            start = len(self.tint); self.add(q, [tuple(reversed(g)) for g in faces] if turn else faces, material, '#ffffff' if tints else tint, [list(reversed(c)) for c in uv] if turn else uv)
            if tints: self.tint[start:] = [rgb(t) for t in tints]
        return self

    @staticmethod
    def _normals(grid):
        u, v = np.gradient(grid, axis=1), np.gradient(grid, axis=0); n = np.cross(u, v); return (n / np.maximum(1e-9, np.linalg.norm(n, axis=2, keepdims=True))).reshape(-1, 3)

    # ---- Parts of buildings
    def wall(self, w, h, material, holes=(), tint='#ffffff', deep=.12, frame='darkwood', glass='glass', cut=None, lined=False, frame_tint='#ffffff', bars=(1, 1)):
        """
        A wall facing z with real openings. Each hole is (middle x, bottom y, width, height, kind); kind is 'window', 'door',
        'lit' (a window with a light on after dark) or 'open'. `cut` is the widest slice allowed, for walls that a warp bends.
        """
        xs, ys = {-w / 2, w / 2}, {0, h}
        for x, y, a, b, *_ in holes: xs |= {x - a / 2, x + a / 2}; ys |= {y, y + b}
        if cut:
            n = math.ceil(w / cut); xs |= {-w / 2 + w * i / n for i in range(n + 1)}
        xs, ys = sorted(xs), sorted(ys); xs = [v for i, v in enumerate(xs) if not i or v - xs[i - 1] > 1e-5]
        inside = lambda x, y: any(abs(x - q[0]) < q[2] / 2 and q[1] < y < q[1] + q[3] for q in holes)
        p, f = [], []
        for i in range(len(xs) - 1):
            for j in range(len(ys) - 1):
                if inside((xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2): continue
                o = len(p); p += [(xs[i], ys[j], 0), (xs[i + 1], ys[j], 0), (xs[i + 1], ys[j + 1], 0), (xs[i], ys[j + 1], 0)]; f.append((o, o + 1, o + 2, o + 3))
                if lined: o = len(p); p += [(xs[i + 1], ys[j], -deep), (xs[i], ys[j], -deep), (xs[i], ys[j + 1], -deep), (xs[i + 1], ys[j + 1], -deep)]; f.append((o, o + 1, o + 2, o + 3))
        self.add(p, f, material, tint)
        for x, y, a, b, *kind in holes:
            kind = kind[0] if kind else 'window'; l, r, t = x - a / 2, x + a / 2, y + b
            self.add([(l, y, 0), (r, y, 0), (r, t, 0), (l, t, 0), (l, y, -deep), (r, y, -deep), (r, t, -deep), (l, t, -deep)], [(0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], material, tint)
            if kind == 'open': continue
            pane = 'pane' if kind == 'lit' else glass if kind == 'window' else 'darkwood'
            slices = max(1, math.ceil(a / cut)) if cut else 1
            for i in range(slices):
                s, e = l + a * i / slices, l + a * (i + 1) / slices
                self.add([(s, y, -deep * .8), (e, y, -deep * .8), (e, t, -deep * .8), (s, t, -deep * .8)], [(0, 1, 2, 3)], pane, '#ffffff', along=1)
            if frame:
                thick = min(.05, a * .12)
                for sx in (l + thick / 2, r - thick / 2): self.box(thick, b, deep * .5, frame, sx, y, -deep * .6, frame_tint)
                for sy in (y, t - thick): self.box(a, thick, deep * .5, frame, x, sy, -deep * .6, frame_tint, cut=slices)
                if kind != 'door':
                    for i in range(bars[0]): self.box(thick * .6, b, deep * .35, frame, l + a * (i + 1) / (bars[0] + 1), y, -deep * .62, frame_tint)
                    for i in range(bars[1]): self.box(a, thick * .6, deep * .35, frame, x, y + b * (i + 1) / (bars[1] + 1), -deep * .62, frame_tint, cut=slices)
        return self

    def house(self, w, h, d, material, front=(), back=(), left=(), right=(), **options):
        """Four walls round the origin, standing on y. Holes are measured along each wall as seen from outside."""
        for turn, wide, away, holes in ((0, w, d / 2, front), (math.pi, w, d / 2, back), (-math.pi / 2, d, w / 2, left), (math.pi / 2, d, w / 2, right)):
            with self.put(math.sin(turn) * away, 0, math.cos(turn) * away, turn): self.wall(wide, h, material, holes, **options)
        return self

    def gable(self, w, d, h, material='slate', over=.3, thick=.09, tint='#ffffff', wall=None, wall_tint='#ffffff', trim='darkwood', rafters=True, y=0):
        """A ridged roof over a block `w` wide and `d` deep; the ridge runs along z. `wall` fills the gable ends."""
        slope = math.hypot(w / 2, h); up = (w / 2) / slope, h / slope
        with self.put(0, y, 0):
            for s in (-1, 1):
                a, b = np.array([0., h + thick, 0]), np.array([s * (w / 2 + over * up[0]), -over * up[1] + thick, 0])
                out = np.array([s * up[1], up[0], 0]) * thick; z = d / 2 + over
                p = [a + [0, 0, z], b + [0, 0, z], b + [0, 0, -z], a + [0, 0, -z]]; q = [c - out for c in p]
                tile, long = MATERIALS[material][2], np.linalg.norm(b - a); uv = [[(0, long / tile), (0, 0), (2 * z / tile, 0), (2 * z / tile, long / tile)]]
                self.add(p, [(0, 1, 2, 3)] if s > 0 else [(3, 2, 1, 0)], material, tint, uv if s > 0 else [uv[0][::-1]])
                self.add([*p, *q], [(4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3)] if s > 0 else [(5, 6, 7, 4), (1, 5, 4, 0), (2, 6, 5, 1), (3, 7, 6, 2)], trim)
                for e in (-1, 1): self.beam(a + [0, -.03, e * z], b + [0, -.05, e * z], .05, trim, d=.13)
                if rafters:
                    n = max(2, round(d / .5))
                    for i in range(n + 1): zz = -d / 2 + d * i / n; self.beam([s * w / 2 * .7, h * .3 - .03, zz], b + [-s * .04, -.1, zz], .055, trim)
            self.beam([0, h + thick + .03, -z], [0, h + thick + .03, z], .11, trim)
            if wall:
                for e in (-1, 1): self.prism([(-w / 2, 0), (w / 2, 0), (0, h)], .06, wall, 0, 0, e * (d / 2 - .03), wall_tint)
        return self

    def hip(self, w, d, h, material='slate', over=.35, thick=.09, tint='#ffffff', trim='darkwood', y=0, top=0, curve=.12, seams=False):
        """A four-sided roof with slightly swept eaves. `top` is the size of a flat top, for tiers that carry another storey."""
        a, b = w / 2 + over, d / 2 + over; ridge = max(0, a - b); rings = []
        for t in (0, .12, .45, 1):
            y2 = h * (t + curve * (t * t - t)) ; rings.append(((a - (a - max(top / 2, ridge if ridge > top / 2 else top / 2)) * t), y2, (b - (b - top / 2) * t)))
        tile = MATERIALS[material][2]
        with self.put(0, y, 0):
            for (x0, y0, z0), (x1, y1, z1) in zip(rings, rings[1:]):
                for (p0, q0, p1, q1) in (((-x0, y0, z0), (x0, y0, z0), (-x1, y1, z1), (x1, y1, z1)), ((x0, y0, z0), (x0, y0, -z0), (x1, y1, z1), (x1, y1, -z1)), ((x0, y0, -z0), (-x0, y0, -z0), (x1, y1, -z1), (-x1, y1, -z1)), ((-x0, y0, -z0), (-x0, y0, z0), (-x1, y1, -z1), (-x1, y1, z1))):
                    along = 0 if abs(q0[0] - p0[0]) > abs(q0[2] - p0[2]) else 2; rise = lambda c: math.hypot(c[1], (a - abs(c[0])) if along == 2 else (b - abs(c[2]))) / tile
                    c = [p0, q0, q1, p1]
                    if math.dist(p1, q1) < 1e-4: c = c[:3]
                    self.add(c, [tuple(range(len(c)))], material, tint, [[(v[along] / tile, rise(v)) for v in c]])
            self.add([(-a, 0, b), (a, 0, b), (a, 0, -b), (-a, 0, -b)], [(3, 2, 1, 0)], trim)
            for sx, sz in ((1, 1), (1, -1), (-1, 1), (-1, -1)):
                for (x0, y0, z0), (x1, y1, z1) in zip(rings, rings[1:]):
                    if math.dist((x0, y0, z0), (x1, y1, z1)) > 1e-3: self.beam((sx * x0, y0 + .02, sz * z0), (sx * x1, y1 + .02, sz * z1), .07, trim)
            for s in (-1, 1):
                self.box(2 * a + .04, thick, .05, trim, 0, -thick + .02, s * b); self.box(.05, thick, 2 * b + .04, trim, s * a, -thick + .02, 0)
            if ridge > top / 2: self.beam((-ridge, h + .02, 0), (ridge, h + .02, 0), .09, trim)
            if seams:
                n = round(2 * a / .3)
                for i in range(1, n):
                    x = -a + 2 * a * i / n; t = 1 - max(0, abs(x) - ridge) / max(1e-6, a - ridge)
                    for s in (-1, 1): self.beam((x, .025, s * b), (x, h * t + .025, s * b * (1 - t)), .025, 'sheet', tint)
        return self

    def courses(self, w, d, h, rows=None, open_front=None, y=0):
        """Kath-kuni, the old way of building in Himachal: courses of dry stone between deodar beams that cross at the corners."""
        rows = rows or max(2, round(h / .34)); step = h / rows; beam = step * .36
        with self.put(0, y, 0):
            for i in range(rows):
                self.box(w, step - beam, d, 'stacked', 0, i * step, 0)
                for s in (-1, 1):
                    self.box(w + .16, beam, .12, 'darkwood', 0, i * step + step - beam, s * (d / 2 - .035)); self.box(.12, beam, d + .16, 'darkwood', s * (w / 2 - .035), i * step + step - beam - .004, 0)
        return self

    def rail(self, points, h=.36, material='darkwood', gap=.16, post=.055, tint='#ffffff', panel=False):
        """A balustrade along `points`, each (x, y, z) on the floor."""
        for p, q in zip(points, points[1:]):
            p, q = np.array(p, float), np.array(q, float); long = np.linalg.norm(q - p); n = max(1, round(long / gap))
            up = np.array([0, h, 0])
            self.beam(p + up, q + up, post, material, tint); self.beam(p + up * .18, q + up * .18, post * .7, material, tint)
            for i in range(n + 1): c = p + (q - p) * i / n; self.beam(c, c + up * (1.08 if i in (0, n) else 1), post if i in (0, n) else post * .5, material, tint)
            if panel: self.beam(p + up * .58, q + up * .58, .02, material, tint, d=h * .5)
        return self

    def steps(self, w, n, rise=.075, run=.12, material='stone', x=0, y=0, z=0, ry=0, tint='#ffffff'):
        """Steps coming out towards z, from the height of `n` risers down to the ground at `y`."""
        with self.put(x, y, z, ry):
            for i in range(n): self.box(w, rise * (n - i), run, material, 0, 0, run * (i + .5), tint)
        return self

    def truss(self, p, q, size=.16, r=.012, material='sheet', tint='#c9ced6', bay=None):
        """An aluminium box truss, as concert stages are built from."""
        p, q = np.array(p, float), np.array(q, float); way = q - p; long = np.linalg.norm(way); up = way / long
        a = np.cross([0, 1, 0] if abs(up[1]) < .9 else [0, 0, 1], up); a /= np.linalg.norm(a); b = np.cross(a, up); a, b = a * size / 2, b * size / 2
        corners = [a + b, a - b, -a - b, -a + b]; n = max(1, round(long / (bay or size * 1.25)))
        for c in corners: self.beam(p + c, q + c, r * 2, material, tint)
        for i in range(n):
            s, e = p + way * i / n, p + way * (i + 1) / n
            for k in range(4):
                c, m = corners[k], corners[(k + 1) % 4]
                self.beam(s + c, e + m, r * 1.2, material, tint) if (i + k) % 2 else self.beam(s + m, e + c, r * 1.2, material, tint)
                if not i % 2: self.beam(s + c, s + m, r * 1.2, material, tint)
        return self

    def lights(self, p, q, sag=.3, gap=.3, bulb=.03, r=.006):
        """A string of bulbs that hangs between two points."""
        p, q = np.array(p, float), np.array(q, float); long = np.linalg.norm(q - p); n = max(3, round(long / gap))
        spot = lambda t: p + (q - p) * t - np.array([0, math.sin(t * math.pi) * sag, 0])
        self.pipe([spot(i / 10) for i in range(11)], r, 'paint', '#22242a', sides=3)
        for i in range(1, n): c = spot(i / n); self.turned([(0, -bulb * 2.2), (bulb, -bulb * 1.2), (bulb * .55, 0), (0, 0)], 'glow', *c, sides=5)
        return self

    def flag(self, x, y, z, h, w=.7, tall=.42, tint='#f0473d', pole=True):
        if pole: self.cyl(.022, h, 'paint', x, y, z, '#d8dbe0', 6).turned([(0, 0), (.04, .03), (0, .08)], 'gold', x, y + h, z, sides=8)
        return self

    def text(self, words, size, material, x=0, y=0, z=0, tint='#ffffff', deep=.04, ry=0, font=None):
        """Raised letters that stand on y, centred on x and facing z."""
        curve = bpy.data.curves.new('words', 'FONT'); curve.body = words; curve.size = size; curve.align_x = 'CENTER'; curve.extrude = deep / 2; curve.resolution_u = 2
        curve.font = bpy.data.fonts.load(str(font or FONT), check_existing=True)
        shell = bpy.data.objects.new('words', curve); bpy.context.scene.collection.objects.link(shell); mesh = shell.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
        points, faces = [tuple(v.co) for v in mesh.vertices], [tuple(f.vertices) for f in mesh.polygons]
        with self.put(x, y, z, ry): self.add(points, faces, material, tint)
        bpy.data.objects.remove(shell); return self

    # ---- Into Blender
    def object(self, name):
        """Makes a Blender object: one material slot per layer, a `tile` UV map, and a `tint` colour on every corner."""
        v = np.concatenate(self.v); v = np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1)
        sizes = np.array(self.sizes, np.int32); loops = np.concatenate(self.loops).astype(np.int32)
        mesh = bpy.data.meshes.new(name); mesh.vertices.add(len(v)); mesh.vertices.foreach_set('co', v.ravel().astype(np.float32))
        mesh.loops.add(len(loops)); mesh.loops.foreach_set('vertex_index', loops); mesh.polygons.add(len(sizes))
        starts = np.concatenate([[0], np.cumsum(sizes)[:-1]]).astype(np.int32); mesh.polygons.foreach_set('loop_start', starts)
        layers = np.array(self.layer, np.int32); used = sorted(set(layers.tolist())); slot = {layer: i for i, layer in enumerate(used)}; names = list(MATERIALS)
        for layer in used: mesh.materials.append(material(names[layer]))
        mesh.polygons.foreach_set('material_index', np.array([slot[i] for i in layers.tolist()], np.int32)); mesh.polygons.foreach_set('use_smooth', np.ones(len(sizes), bool))
        mesh.uv_layers.new(name='tile').uv.foreach_set('vector', np.concatenate(self.uv).astype(np.float32).ravel())
        tint = np.ones((len(loops), 4), np.float32); tint[:, :3] = np.repeat(np.array(self.tint, np.float32), sizes, axis=0)
        mesh.color_attributes.new('tint', 'FLOAT_COLOR', 'CORNER').data.foreach_set('color', tint.ravel())
        mesh.update(calc_edges=True); mesh.validate(clean_customdata=False); mesh.set_sharp_from_angle(angle=math.radians(38))
        made = bpy.data.objects.new(name, mesh); made['marks'] = json.dumps(self.marks); bpy.context.scene.collection.objects.link(made)
        return made


class _Pushed:
    def __init__(self, stack, item): self.stack = stack; stack.append(item)
    def __enter__(self): return self
    def __exit__(self, *_): self.stack.pop()


def around(n, start=0, whole=TAU):
    """`n` angles round a circle, or evenly along part of one."""
    return [start + whole * i / n for i in range(n)]


def curl(radius, inside=False):
    """A warp that wraps a flat wall round a cylinder, facing out or in; its middle is at the front, towards z."""
    s = -1 if inside else 1
    return lambda p: np.stack([np.sin(s * p[:, 0] / radius) * (radius + s * p[:, 2]), p[:, 1], np.cos(p[:, 0] / radius) * (radius + s * p[:, 2])], 1)


# ---- Materials for Blender's own pictures and for baking
_made = {}
def material(name):
    if name in _made and _made[name].name in bpy.data.materials: return _made[name]
    from surfaces import build
    _made[name] = build(name, MATERIALS[name]); return _made[name]
