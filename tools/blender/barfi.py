"""Barfi, the snow leopard cub who guides visitors, with every hair of the coat: barfi.py [samples] writes work/stills/barfi.png."""
import math, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import bpy
import numpy as np
from mathutils import Vector
from mathutils.kdtree import KDTree
import stills

rnd = np.random.default_rng(27); A = lambda *v: np.array(v, float); unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9); step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
GREY, PALE, DARK = A(.36, .315, .265), A(.84, .78, .69), A(.012, .011, .012); NOSE = A(0, -.86, 1.79); DOWN = A(0, .15, -1); HEAD = 'head'
# Every part of the body: a ball (middle, radii) or a limb (start, end, thickness at each), then the length of its hair, its colour and the way the hair lies.
PARTS = [
    (A(0, .14, .5), A(.52, .48, .44), .1, GREY, DOWN), (A(0, -.03, .98), A(.42, .38, .5), .1, GREY, DOWN), (A(0, -.2, .82), A(.27, .3, .5), .14, PALE, DOWN),
    *[(A(s * .45, -.04, .36), A(.24, .42, .33), .075, GREY, A(0, -.6, -.7)) for s in (-1, 1)], *[(A(s * .5, -.44, .11), A(.17, .27, .12), .045, PALE, A(0, -1, -.1)) for s in (-1, 1)], *[(A(s * .5 + d, -.64, .09), A(.066, .1, .08), .03, PALE, A(0, -1, -.2)) for s in (-1, 1) for d in (-.1, 0, .1)],
    (A(-.25, -.24, 1.02), A(-.13, -.62, .16), .165, .125, .05, GREY, DOWN), (A(-.13, -.72, .11), A(.165, .19, .12), .04, PALE, A(0, -1, -.1)), *[(A(-.13 + d, -.87, .09), A(.066, .09, .08), .03, PALE, A(0, -1, -.2)) for d in (-.1, 0, .1)],
    (A(.3, -.16, 1.1), A(.66, -.36, 1.03), .18, .15, .06, GREY, A(1, -.4, -.3)), (A(.66, -.36, 1.03), A(.84, -.5, 1.42), .15, .125, .05, GREY, A(.3, -.2, 1)), (A(.88, -.53, 1.56), A(.18, .11, .18), .04, PALE, A(.1, 0, 1)), *[(A(.89 + d, -.545, 1.7 - abs(d) * .32), A(.064, .075, .085), .03, PALE, A(d * 3, 0, 1)) for d in (-.12, -.04, .05, .13)],
    (A(0, -.1, 1.42), A(.35, .33, .3), .13, GREY, DOWN),
    (A(0, -.15, 1.94), A(.6, .53, .49), .05, GREY, HEAD), *[(A(s * .33, -.33, 1.76), A(.25, .23, .21), .13, PALE, HEAD) for s in (-1, 1)], (A(0, -.63, 1.72), A(.2, .2, .145), .026, PALE, HEAD), *[(A(s * .095, -.72, 1.695), A(.125, .125, .1), .022, PALE, HEAD) for s in (-1, 1)], (A(0, -.65, 1.585), A(.12, .13, .075), .035, PALE, HEAD), (A(0, -.55, 1.89), A(.115, .23, .125), .024, GREY, HEAD),
    *[(A(s * .5, -.08, 2.33), A(.18, .085, .19), .055, GREY, A(s * .5, 0, 1)) for s in (-1, 1)],
]
TAIL = [A(*p) for p in stills.curve([(-.1, .5, .2), (-.6, .52, .2), (-.98, .3, .38), (-1.14, .12, .82), (-1.06, .02, 1.26), (-.84, -.06, 1.5), (-.68, -.12, 1.42)], 5)]
PARTS += [(a, b, .12 + .05 * i / len(TAIL), .12 + .05 * (i + 1) / len(TAIL), .16, GREY, unit(b - a)) for i, (a, b) in enumerate(zip(TAIL, TAIL[1:]))]
EYES = [A(s * .222, -.545, 1.975) for s in (-1, 1)]; EYE = .143


def distance(p, part):
    if len(part) == 5: c, r = part[:2]; return (np.linalg.norm((p - c) / r, axis=1) - 1) * r.min()
    a, b, ra, rb = part[:4]; t = np.clip((p - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1); return np.linalg.norm(p - a - t[:, None] * (b - a), axis=1) - (ra + (rb - ra) * t)


def body():
    """One smooth skin over all the parts."""
    v, f, n = [], [], 0; ball = [(math.sin(i * math.pi / 16) * math.cos(j * math.pi / 14), math.sin(i * math.pi / 16) * math.sin(j * math.pi / 14), math.cos(i * math.pi / 16)) for i in range(17) for j in range(28)]; quads = [(i * 28 + j, (i + 1) * 28 + j, (i + 1) * 28 + (j + 1) % 28, i * 28 + (j + 1) % 28) for i in range(16) for j in range(28)]; ball = np.array(ball)
    for part in PARTS:
        some = [(part[0], part[1])] if len(part) == 5 else [(part[0] + (part[1] - part[0]) * t, A(1, 1, 1) * (part[2] + (part[3] - part[2]) * t)) for t in np.linspace(0, 1, max(2, int(np.linalg.norm(part[1] - part[0]) / .05)))]
        for c, r in some: v.append(ball * r + c); f += [tuple(i + n for i in q) for q in quads]; n += len(ball)
    mesh = bpy.data.meshes.new('barfi'); mesh.from_pydata(np.concatenate(v).tolist(), [], f); o = bpy.data.objects.new('barfi', mesh); bpy.context.scene.collection.objects.link(o)
    m = o.modifiers.new('one', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = .016; m.use_smooth_shade = True; m = o.modifiers.new('soft', 'SMOOTH'); m.factor = .5; m.iterations = 9
    made = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data = made; made.polygons.foreach_set('use_smooth', np.ones(len(made.polygons), bool)); return o


def scatter(mesh, n):
    """`n` even points on `mesh` and the way out at each."""
    mesh.calc_loop_triangles(); v = np.empty(len(mesh.vertices) * 3, np.float32); mesh.vertices.foreach_get('co', v); v = v.reshape(-1, 3); out = np.empty(len(mesh.vertices) * 3, np.float32); mesh.vertex_normals.foreach_get('vector', out); out = out.reshape(-1, 3); t = np.empty(len(mesh.loop_triangles) * 3, np.int32); mesh.loop_triangles.foreach_get('vertices', t); t = t.reshape(-1, 3)
    size = np.linalg.norm(np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]), axis=1); pick = rnd.choice(len(t), n, p=size / size.sum()); a, b = rnd.random(n), rnd.random(n); flip = a + b > 1; a[flip], b[flip] = 1 - a[flip], 1 - b[flip]; w = np.stack([1 - a - b, a, b], 1)[:, :, None]; return (v[t[pick]] * w).sum(1).astype(float), unit((out[t[pick]] * w).sum(1).astype(float))


def nearest(at, points):
    tree = KDTree(len(at)); [tree.insert(p, i) for i, p in enumerate(at.tolist())]; tree.balance(); return np.array([tree.find(p)[1:] for p in points.tolist()]).T


def spread(p, gap):
    """Some of the points `p`, at least `gap` apart."""
    tree = KDTree(len(p)); [tree.insert(q, i) for i, q in enumerate(p.tolist())]; tree.balance(); free = np.ones(len(p), bool); out = []
    for i in range(len(p)):
        if free[i]: out.append(i); free[[j for _, j, _ in tree.find_range(p[i], gap)]] = False
    return np.array(out)


def coat(p):
    """How long the hair is at `p`, its colour and the way it lies."""
    d = np.stack([distance(p, part) for part in PARTS]); w = np.exp(-(d - d.min(0)) / .028); w /= w.sum(0); long = w.T @ np.array([part[-3] for part in PARTS]); tone = w.T @ np.stack([part[-2] for part in PARTS]); lay = unit(p - NOSE - A(0, .1, 0)); flow = sum(w[i][:, None] * (lay if part[-1] is HEAD else unit(part[-1])) for i, part in enumerate(PARTS)); x, y, z = p.T; head = sum(w[i] for i, part in enumerate(PARTS) if part[-1] is HEAD)
    # The coat is pale underneath, around the eyes and down the cheeks.
    pale = np.maximum.reduce([head * step(1.86, 1.7, z) * step(-.05, -.3, y), *[step(.27, .17, np.linalg.norm((p - e - A(0, -.05, .06)) / A(1, 1, 1.15), axis=1)) * .8 for e in EYES]]); return long, tone + (PALE - tone) * pale[:, None], flow, head, w


def markings(p, tone, head, w, skin):
    """Rosettes on the back and sides, rings round the tail, spots on the face and legs."""
    at, _ = skin; rough = p + rnd.normal(0, .0055, p.shape) + .012 * np.sin(p[:, [1, 2, 0]] * 31) * np.cos(p[:, [2, 0, 1]] * 23); dark = np.zeros(len(p)); d = np.stack([distance(at, part) for part in PARTS]); who = d.argmin(0); tail = len(PARTS) - len(TAIL) + 1; x, y, z = at.T
    back = at[np.isin(who, (0, 1, 3, 4, 22)) & ~((y < -.24) & (abs(x) < .24)) & (z < 1.6)]; spots = back[spread(back, .19)]; gap, near = nearest(spots, rough)[[1, 0]]; near = near.astype(int); size = rnd.uniform(.074, .094, len(spots))[near]; way = rough - spots[near]; angle = np.arctan2(way[:, 2], way[:, 0] + way[:, 1]) + rnd.uniform(0, 6, len(spots))[near]; broken = step(-.75, -.35, np.sin(angle * 3)); dark = np.maximum(dark, step(1.05, .85, gap / size) * step(.42, .62, gap / size) * broken); inner = step(.7, .4, gap / size); tone = tone * (1 - .22 * inner[:, None])
    limb = at[(np.isin(who, (*range(5, 13), *range(13, 17), *range(17, 24), 24)) & (y < 9)) | (np.isin(who, (3, 4)) & (z < .4))]; limb = limb[(limb[:, 2] > .16)]; spots = limb[spread(limb, .105)]; near, gap = nearest(spots, rough); dark = np.maximum(dark, step(1.15, .8, gap / rnd.uniform(.03, .042, len(spots))[near.astype(int)]) * step(.75, .45, w[[i for i, part in enumerate(PARTS) if part[-2] is PALE]].sum(0)))
    face = at[(d[[i for i, part in enumerate(PARTS) if part[-1] is HEAD]].min(0) < .02) & (z > 1.62) & (y > -.6) & ((z > 2.02) | (abs(x) > .4))]; face = face[np.min([np.linalg.norm(face - e, axis=1) for e in EYES], 0) > .22]; spots = face[spread(face, .1)]; near, gap = nearest(spots, rough); dark = np.maximum(dark, step(1.15, .75, gap / rnd.uniform(.024, .038, len(spots))[near.astype(int)]) * head)
    line = np.array(TAIL); k, away = nearest(line, rough); on = w[tail:].sum(0); dark = np.maximum(dark, on * step(.15, .5, np.sin(k * .98 + .4))); dark = np.maximum(dark, on * step(len(TAIL) - 4.5, len(TAIL) - 2.5, k))
    for e in EYES: s = np.sign(e[0]); q = p - e; dark = np.maximum(dark, step(.172, .158, np.linalg.norm(q * A(1, .7, 1.12), axis=1)) * .92); streak = np.abs((q[:, 2] - .03) - (s * q[:, 0] - .15) * .35); dark = np.maximum(dark, step(.024, .01, streak) * step(.14, .18, s * q[:, 0]) * step(.36, .26, s * q[:, 0]) * (p[:, 1] < 0))
    for s in (-1, 1):
        ear = w[-(len(TAIL) - 1) - (2 if s < 0 else 1)]; inside = ear * step(-.1, -.14, p[:, 1]) * step(1.05, .75, np.linalg.norm((p - A(s * .5, -.1, 2.32)) / A(.13, 1, .14), axis=1)); dark = np.maximum(dark, ear * step(.105, .15, np.linalg.norm((p - A(s * .5, -.1, 2.33)) * A(1, .2, 1), axis=1)) * .85); tone = tone + (A(.78, .6, .52) - tone) * inside[:, None] * .7
        for i, (a, b) in enumerate(((.11, .02), (.15, .045), (.125, -.02), (.17, .005))): dark = np.maximum(dark, step(.0135, .008, np.linalg.norm((p - A(s * a, -.8, 1.7 + b)) * A(1, .3, 1), axis=1)) * .9)
    return tone + (DARK - tone) * np.clip(dark, 0, 1)[:, None] * .97


def strands(name, points, colour, thick, look):
    """Hair curves through `points` (hairs × steps × 3)."""
    n, k = points.shape[:2]; c = bpy.data.hair_curves.new(name); c.add_curves([k] * n); c.attributes['position'].data.foreach_set('vector', points.astype(np.float32).ravel()); r = c.attributes.get('radius') or c.attributes.new('radius', 'FLOAT', 'POINT'); r.data.foreach_set('value', np.broadcast_to(thick * (1 - .8 * np.linspace(0, 1, k) ** 1.5), (n, k)).astype(np.float32).ravel()); t = c.attributes.new('tone', 'FLOAT_COLOR', 'CURVE'); t.data.foreach_set('color', np.concatenate([colour, np.ones((n, 1))], 1).astype(np.float32).ravel()); c.materials.append(look); o = bpy.data.objects.new(name, c); bpy.context.scene.collection.objects.link(o); return o


def look(name, colour=None, rough=.5, attribute=None, hair=False, coat=0., bump=None, image=None, shine=.5):
    m = bpy.data.materials.new(name); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']
    if hair: n.remove(b); b = n.new('ShaderNodeBsdfHairPrincipled'); b.parametrization = 'COLOR'; b.inputs['Roughness'].default_value = rough; b.inputs['Radial Roughness'].default_value = .5; b.inputs['Random Roughness'].default_value = .2; l.new(b.outputs[0], n['Material Output'].inputs[0]); slot = b.inputs['Color']
    else: b.inputs['Roughness'].default_value = rough; b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = .02; b.inputs['Specular IOR Level'].default_value = shine; slot = b.inputs['Base Color']
    if attribute: a = n.new('ShaderNodeAttribute'); a.attribute_name = attribute; l.new(a.outputs['Color'], slot)
    elif image: a = n.new('ShaderNodeTexImage'); a.image = image; l.new(a.outputs[0], slot)
    else: slot.default_value = (*colour, 1)
    if bump: t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = bump[0]; t.inputs['Detail'].default_value = 6; h = n.new('ShaderNodeBump'); h.inputs['Strength'].default_value = bump[1]; h.inputs['Distance'].default_value = .02; at = n.new('ShaderNodeTexCoord'); l.new(at.outputs['Object'], t.inputs[0]); l.new(t.outputs[0], h.inputs['Height']); l.new(h.outputs[0], b.inputs['Normal'])
    return m


def mesh(name, v, f, mat, smooth=True, uv=None):
    m = bpy.data.meshes.new(name); m.from_pydata(np.asarray(v, float).tolist(), [], [tuple(int(i) for i in q) for q in f]); m.polygons.foreach_set('use_smooth', np.full(len(m.polygons), smooth)); m.materials.append(mat); o = bpy.data.objects.new(name, m); bpy.context.scene.collection.objects.link(o)
    if uv is not None: m.uv_layers.new().uv.foreach_set('vector', np.asarray(uv, np.float32)[[i for q in f for i in q]].ravel())
    return o


def grid(rows, cols, at, closed=True):
    """The points and faces of a surface: `at(u, v)` for u round (0 to 1) and v along."""
    v = [at(j / cols, i / (rows - 1)) for i in range(rows) for j in range(cols + (not closed))]; w = cols + (not closed); return v, [(i * w + j, i * w + (j + 1) % w, (i + 1) * w + (j + 1) % w, (i + 1) * w + j) for i in range(rows - 1) for j in range(cols)]


def eyes():
    white, rim, lens = look('eyewhite', (.62, .58, .52), .15, coat=1), look('rim', (.012, .01, .011), .55), None; res = 256; y, x = np.mgrid[-1:1:res * 1j, -1:1:res * 1j]; r = np.hypot(x, y); a = np.arctan2(y, x); ray = .5 + .5 * np.sin(a * 37 + 4 * np.sin(a * 5) + r * 6); ray = ray * .6 + .4 * (.5 + .5 * np.sin(a * 83 + 2 * np.sin(a * 11)))
    iris = np.stack([.20 + .22 * ray, .46 + .26 * ray, .52 + .24 * ray], -1) * (1.15 - .35 * r[..., None]) + np.array([.34, .28, .06]) * np.exp(-((r - .55) / .12) ** 2)[..., None] * .8; iris *= (1 - step(.86, .99, r) * .93)[..., None]; iris *= step(.47, .52, r)[..., None]; pic = bpy.data.images.new('iris', res, res); pic.pixels.foreach_set(np.concatenate([iris.clip(0, 1), np.ones((res, res, 1))], -1).astype(np.float32).ravel()); lens = look('iris', image=pic, rough=.12, coat=1)
    for e in EYES:
        s = np.sign(e[0]); face = unit(A(s * .13, -1, -.03)); right = unit(np.cross(face, A(0, 0, 1))) * -1; up = np.cross(face, right) * (1 if np.cross(face, right)[2] > 0 else -1); lift = lambda px, py, r: e + right * px + up * py + face * math.sqrt(max(r * r - px * px - py * py, 0))
        ball = lambda u, v, r=EYE: e + r * (right * math.cos(u * 2 * math.pi) * math.sin(v * math.pi) + up * math.sin(u * 2 * math.pi) * math.sin(v * math.pi) + face * math.cos(v * math.pi)); mesh('eye', *grid(24, 40, ball), white); cap = .122; pts = [(math.cos(u * 2 * math.pi) * v * cap, math.sin(u * 2 * math.pi) * v * cap) for v in np.linspace(.02, 1, 14) for u in np.arange(48) / 48]; f = grid(14, 48, lambda u, v: A(0, 0, 0))[1]; mesh('iris', [lift(a, b, EYE + .0025) for a, b in pts] + [lift(0, 0, EYE + .0025)], f + [(j, (j + 1) % 48, 672) for j in range(48)], lens, uv=[(.5 + a / cap / 2, .5 + b / cap / 2) for a, b in pts] + [(.5, .5)])
        # The lids leave an opening like an almond, a little higher at the outer corner.
        def lid(u, v):
            a = u * 2 * math.pi; c, d = math.cos(a), math.sin(a); wide, high = .137, .088 if d > 0 else .096; q = (abs(c) ** 1.0 * math.copysign(wide, c), abs(d) ** 1.15 * math.copysign(high, d)); tilt = s * .3; q = (q[0] * math.cos(tilt) - q[1] * math.sin(tilt), q[0] * math.sin(tilt) + q[1] * math.cos(tilt)); grow = 1 + v * .42; r = EYE + .012 + .012 * math.sin(min(v * 2, 1) * math.pi / 2) - .05 * max(v - .5, 0); p = (q[0] * grow, q[1] * grow); d2 = p[0] ** 2 + p[1] ** 2; return e + right * p[0] + up * p[1] + face * (math.sqrt(max(r * r - d2, 0)) if d2 < r * r else -.0)
        mesh('lid', *grid(8, 64, lid), rim)


def clothes():
    """The Kullu cap with its woven band, and a red scarf. Returns the meshes that get a fuzz of wool."""
    wool, red, gold = look('wool', (.33, .32, .32), .95, bump=(70, .7)), look('scarf', (.5, .022, .018), .95, bump=(60, .8)), look('edge', (.75, .42, .05), .6); w, h = 1536, 160; x, y = np.meshgrid(np.arange(w), np.arange(h)); pic = np.empty((h, w, 3)); pic[:] = (.42, .012, .03); u, v = (x % 96) / 96 - .5, y / h - .5; diamond = abs(u) * 1.35 + abs(v) * 1.15; colours = np.array([(.85, .5, .04), (.02, .28, .12), (.86, .82, .74), (.03, .09, .4)])[(x // 96) % 4]
    pic[diamond < .46] = (.86, .82, .74); pic[diamond < .4] = colours[diamond < .4]; pic[diamond < .24] = (.42, .012, .03); pic[diamond < .13] = (.9, .62, .06); zig = abs(((x % 24) / 24) - .5) * .09; edge = abs(v) - .4; pic[(edge > zig - .0) & (edge < .055)] = (.02, .02, .03); pic[abs(v) > .455] = (.9, .56, .05); pic *= (.82 + .18 * ((x // 3 + y // 3) % 2))[..., None]; image = bpy.data.images.new('band', w, h); image.pixels.foreach_set(np.concatenate([pic, np.ones((h, w, 1))], -1).astype(np.float32).ravel()); band = look('band', image=image, rough=.9, bump=(90, .35))
    lean = lambda p: A(p[0], p[1] * .995 + (p[2] - 2.2) * .16, p[2] - p[1] * .1); shape = [(.455, 0), (.46, .03), (.452, .2), (.44, .33), (.425, .37), (.39, .392), (.3, .385), (.15, .38), (0, .38)]; pts = stills.curve([(r, z, 0) for r, z in shape], 5); at = lambda u, v: (lambda r, z: lean(A(math.sin(u * 2 * math.pi) * r * (1 + .012 * math.sin(u * 19)), -.11 + math.cos(u * 2 * math.pi) * r * .97, 2.27 + z + .012 * math.sin(u * 12.6 + 1) * z)))(*pts[min(int(v * (len(pts) - 1) + .5), len(pts) - 1)][:2]); cap = mesh('cap', *grid(len(pts), 96, at), wool)
    def strip(u, v): a = u * 2 * math.pi; r = .478 + .008 * math.sin(v * math.pi); return lean(A(math.sin(a) * r, -.11 - math.cos(a) * r * .97, 2.262 + v * .2))
    b = grid(9, 128, strip, False); mesh('band', *b, band, uv=[(j / 128 * 1, i / 8) for i in range(9) for j in range(129)])
    for z in (2.262, 2.462): p, f = grid(96, 10, lambda u, v: lean(A(math.sin(v * 2 * math.pi) * (.482 + .012 * math.cos(u * 6.283)), -.11 - math.cos(v * 2 * math.pi) * (.468 + .012 * math.cos(u * 6.283)), z + .012 * math.sin(u * 6.283)))); mesh('edge', p, f, gold)
    def loop(turn, r, z, thick, high):
        def at(u, v):
            a, b = v * 2 * math.pi, u * 2 * math.pi; fold = 1 + .1 * math.sin(a * 7 + turn * 3) * math.sin(b * 2) + .05 * math.sin(a * 13 + b); c = A(math.sin(a) * r, -.13 - math.cos(a) * r * .93, z + .035 * math.cos(a + turn) - .05 * math.cos(a)); out = A(math.sin(a), -math.cos(a), 0); return c + out * math.cos(b) * thick * fold + A(0, 0, 1) * math.sin(b) * high * fold
        return mesh('scarf', *grid(140, 26, at), red)
    path = stills.curve([(.2, -.5, 1.4), (.24, -.6, 1.26), (.25, -.62, 1.08), (.27, -.62, .9), (.29, -.6, .74)], 9)
    def end(u, v): i = min(int(v * (len(path) - 1)), len(path) - 1); c = A(*path[i]); b = u * 2 * math.pi; wide = .1 + .045 * min(v * 2.2, 1); return c + A(math.cos(b) * wide, math.sin(b) * .028 - .03 * math.cos(v * 9) * math.cos(b) ** 2 + .012 * math.sin(b * 3 + v * 14), .012 * math.sin(v * 20 + b))
    some = [cap, loop(0, .39, 1.44, .085, .085), loop(2, .4, 1.36, .08, .075), mesh('end', *grid(46, 24, end), red)]; knot = grid(14, 24, lambda u, v: A(.2, -.545, 1.38) + A(.095, .07, .085) * A(math.cos(u * 6.283) * math.sin(v * math.pi), math.sin(u * 6.283) * math.sin(v * math.pi), math.cos(v * math.pi)) * (1 + .06 * math.sin(u * 19 + v * 9))); some.append(mesh('knot', *knot, red)); return some


def fringe(): p = A(.29, -.6, .74) + np.stack([rnd.uniform(-.14, .14, 900), rnd.uniform(-.02, .02, 900), np.zeros(900)], 1); p[:, 0] = np.round(p[:, 0] / .031) * .031 + rnd.normal(0, .006, 900); s = np.linspace(0, 1, 6)[None, :, None]; return p[:, None] + A(0, 0, -.1) * s + rnd.normal(0, .005, (900, 1, 3)) * s


def main(samples=256, count=430_000):
    s = stills.studio(); s.cycles.samples = samples; s.cycles.max_bounces = 10; s.cycles.transmission_bounces = 8; s.cycles.glossy_bounces = 6; skin = body(); at, out = scatter(skin.data, count); wearing = clothes(); long, tone, flow, head, w = coat(at); tone = markings(at, tone, head, w, scatter(skin.data, 26_000)); tone = tone * rnd.normal(1, .09, len(at))[:, None]
    # The skin under the hair has the same colours.
    v = np.empty(len(skin.data.vertices) * 3, np.float32); skin.data.vertices.foreach_get('co', v); v = v.reshape(-1, 3); near = nearest(at[::12], v)[0].astype(int); colour = skin.data.color_attributes.new('tone', 'FLOAT_COLOR', 'POINT'); colour.data.foreach_set('color', np.concatenate([tone[::12][near] * .55, np.ones((len(v), 1))], 1).astype(np.float32).ravel()); skin.data.materials.clear(); skin.data.materials.append(look('skin', attribute='tone', rough=.8))
    under = (np.hypot(at[:, 0], at[:, 1] + .11) < .475) & (at[:, 2] - (at[:, 1] + .11) * -.0 > 2.25 - at[:, 1] * .1); ring = np.hypot(np.hypot(at[:, 0], (at[:, 1] + .13) / .93) - .39, at[:, 2] - 1.4) < .1; eye = np.min([np.linalg.norm(at - e, axis=1) for e in EYES], 0) < .163; bare = np.linalg.norm((at - NOSE) / A(.07, .06, .048), axis=1) < 1; pads = (np.linalg.norm((at - A(.885, -.64, 1.53)) / A(.085, .06, .07), axis=1) < 1) | np.any([np.linalg.norm((at - A(.89 + d, -.62, 1.715 - abs(d) * .32)) / A(.036, .06, .042), axis=1) < 1 for d in (-.12, -.04, .05, .13)], 0); keep = ~(under | ring | eye | bare | pads); at, out, long, tone, flow, head = (a[keep] for a in (at, out, long, tone, flow, head))
    long = long * rnd.uniform(.72, 1.18, len(at)); lie = unit(flow - (flow * out).sum(1, keepdims=True) * out); lift = (.42 - .14 * head)[:, None]; stray = rnd.normal(0, .13, at.shape); t = np.linspace(0, 1, 6)[None, :, None]; way = unit(out * lift + lie * (1 - lift) + stray); hair = at[:, None] + long[:, None, None] * (way[:, None] * t + (lie + A(0, 0, -.35))[:, None] * t ** 2 * .22)
    # Hairs lean together into tufts towards their tips.
    lead = rnd.choice(len(at), len(at) // 38, replace=False); near = lead[nearest(at[lead], at)[0].astype(int)]; tuft = hair[near] + (at - at[near])[:, None] * .25; hair = hair + (tuft - hair) * t ** 1.6 * (.42 * step(.03, .1, long))[:, None, None]; fur = look('fur', attribute='tone', hair=True, rough=.38); strands('fur', hair, tone, .0033, fur)
    for o in wearing: # wool
        p, q = scatter(o.data, 9000 if o.name[0] == 'k' else 26000); red = o.name[0] != 'c'; h = p[:, None] + (unit(q + rnd.normal(0, .8, q.shape))[:, None] * t + rnd.normal(0, .5, (len(p), 1, 3)) * t ** 2) * rnd.uniform(.005, .014, (len(p), 1, 1)); strands('wool', h, np.tile((.6, .03, .025) if red else (.42, .41, .41), (len(p), 1)), .0011, fur)
    f = fringe(); strands('fringe', f, np.tile((.55, .025, .02), (len(f), 1)), .004, fur); eyes(); pink, line = look('nose', (.42, .16, .15), .32, coat=.35, bump=(60, .25)), look('mouth', (.035, .018, .018), .5); ball = lambda c, r, m, shape=lambda p: p: mesh('part', *grid(20, 32, lambda u, v: A(*c) + A(*r) * shape(A(math.cos(u * 6.283) * math.sin(v * math.pi), math.sin(u * 6.283) * math.sin(v * math.pi), math.cos(v * math.pi)))), m)
    ball(NOSE + A(0, .012, .005), (.082, .055, .052), pink, lambda p: A(p[0] * (.72 + .36 * p[2]), p[1], p[2] if p[2] > 0 else p[2] * 1.1)); [ball(NOSE + A(s * .036, -.034, -.004), (.017, .012, .012), line) for s in (-1, 1)]
    ball((.885, -.622, 1.53), (.082, .035, .066), pink); [ball((.89 + d, -.607, 1.715 - abs(d) * .32), (.034, .03, .04), pink) for d in (-.12, -.04, .05, .13)]
    def ray(x, z): hit = skin.ray_cast(Vector((x, -3, z)), Vector((0, 1, 0))); return A(*hit[1]) + A(0, -.012, 0)
    mouth = [[ray(0, z) for z in np.linspace(1.745, 1.655, 6)], *[[ray(s * x, z) for x, z in ((0, 1.655), (.04, 1.632), (.09, 1.622), (.14, 1.635), (.185, 1.668), (.21, 1.705))] for s in (-1, 1)]]
    for m in mouth: p = np.array(stills.curve([tuple(q) for q in m], 6)); c = np.repeat(p[None], 1, 0); o = strands('mouth', c, np.array([[.03, .015, .015]]), .011, line)
    whisk = []
    for s_ in (-1, 1):
        for a, b, tilt in ((.11, .02, .16), (.15, .045, .26), (.125, -.02, .02), (.17, .005, .1), (.14, .02, .2), (.16, -.02, -.06)): root = ray(s_ * a, 1.7 + b); end_ = root + A(s_ * rnd.uniform(.48, .66), rnd.uniform(.02, .16), tilt + rnd.normal(0, .03)); mid = (root + end_) / 2 + A(0, -.08, .06); k = np.linspace(0, 1, 6)[:, None]; whisk.append((1 - k) ** 2 * root + 2 * k * (1 - k) * mid + k ** 2 * end_)
        for x in (.0, .03, .06): root = ray(s_ * (.2 + x), 2.2); k = np.linspace(0, 1, 6)[:, None]; whisk.append(root + A(s_ * (.06 + x), -.12, .2) * k + A(0, .05, .02) * k ** 2)
    strands('whiskers', np.array(whisk), np.full((len(whisk), 3), .93), .0042, look('whisker', (.9, .9, .88), .3))
    # A soft light from behind shows the edge of the coat.
    for place, power, tint, size in (((2.6, 2.6, 3.4), 210, (1, .82, .6), 1.6), ((-2.4, -3.6, 2.6), 60, (.8, .9, 1), 2.2)): d = bpy.data.lights.new('soft', 'AREA'); d.energy = power; d.color = tint; d.size = size; o = bpy.data.objects.new('soft', d); o.location = place; o.rotation_euler = (Vector((0, -.2, 1.4)) - Vector(place)).to_track_quat('-Z', 'Y').to_euler(); s.collection.objects.link(o)
    stills.frame([skin, *wearing], (960, 1056), .1, -.12, 24, .9); s.view_settings.exposure = .7; stills.shoot('barfi')


if __name__ == '__main__': a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []; main(*[int(v) for v in a])
