"""
Trees and bushes of the Himalaya, grown from photographed sprigs: layered deodars, broad ban oaks, and buransh
(rhododendron, Himachal's state flower) with its red blossom. Every plant is one unit tall and stands on the origin.
"""
import math, pathlib
import bpy
import numpy as np

HOME = pathlib.Path.home() / '.cache/xpecto-3d'
unit = lambda v: v / np.maximum(1e-9, np.linalg.norm(v, axis=-1, keepdims=True))


def sprig(asset, name, wash):
    """A twig that points along +y, as arrays, with its material tinted by `wash`."""
    with bpy.data.libraries.load(str(HOME / 'model' / asset / f'{asset}.blend'), link=False) as (_, here): here.objects = [name]
    mesh = here.objects[0].data; mesh.calc_loop_triangles(); n = len(mesh.vertices); co = np.empty(n * 3, np.float32); mesh.vertices.foreach_get('co', co); t = len(mesh.loop_triangles); tri = np.empty(t * 3, np.int32); mesh.loop_triangles.foreach_get('vertices', tri); loops = np.empty(t * 3, np.int32); mesh.loop_triangles.foreach_get('loops', loops); uv = np.empty(len(mesh.loops) * 2, np.float32); mesh.uv_layers.active.data.foreach_get('uv', uv)
    leaf = next(m for m in mesh.materials if m and ('twig' in m.name or 'lea' in m.name)); keep = np.ones(t, bool); return dict(co=co.reshape(-1, 3), tri=tri.reshape(-1, 3)[keep], uv=uv.reshape(-1, 2)[loops].reshape(-1, 3, 2)[keep], leaf=tint(leaf, wash))


def tint(old, wash):
    """A leaf made from the photograph's colour and outline. It lets light through, and its colour varies from place to place."""
    name = f'{old.name} leaf'
    if name in bpy.data.materials: return bpy.data.materials[name]
    picture = lambda part: next(n.image for n in old.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image and part in n.image.name)
    m = bpy.data.materials.new(name); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; skin = n['Principled BSDF']; photo, alpha = n.new('ShaderNodeTexImage'), n.new('ShaderNodeTexImage'); photo.image, alpha.image = picture('_diff'), picture('_alpha')
    mix, place, noise, vary = n.new('ShaderNodeMix'), n.new('ShaderNodeNewGeometry'), n.new('ShaderNodeTexNoise'), n.new('ShaderNodeMix'); mix.data_type = vary.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 1; noise.inputs['Scale'].default_value = .9; l.new(photo.outputs[0], mix.inputs['A']); l.new(place.outputs['Position'], noise.inputs['Vector']); l.new(noise.outputs[0], vary.inputs['Factor'])
    vary.inputs['A'].default_value = (wash[0] * .72, wash[1] * .8, wash[2] * .9, 1); vary.inputs['B'].default_value = (wash[0] * 1.3, wash[1] * 1.18, wash[2], 1); l.new(vary.outputs['Result'], mix.inputs['B']); l.new(mix.outputs['Result'], skin.inputs['Base Color']); skin.inputs['Roughness'].default_value = .75; skin.inputs['Specular IOR Level'].default_value = .12
    thin, both, hole, cut = n.new('ShaderNodeBsdfTranslucent'), n.new('ShaderNodeMixShader'), n.new('ShaderNodeBsdfTransparent'), n.new('ShaderNodeMixShader'); l.new(mix.outputs['Result'], thin.inputs[0]); both.inputs[0].default_value = .36
    l.new(skin.outputs[0], both.inputs[1]); l.new(thin.outputs[0], both.inputs[2]); l.new(alpha.outputs[0], cut.inputs[0]); l.new(hole.outputs[0], cut.inputs[1]); l.new(both.outputs[0], cut.inputs[2]); l.new(cut.outputs[0], n['Material Output'].inputs[0]); return m


def plain(name, colour, rough=.85):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; skin = n['Principled BSDF']; noise, ramp = n.new('ShaderNodeTexNoise'), n.new('ShaderNodeMix'); noise.inputs['Scale'].default_value = 9; noise.inputs['Detail'].default_value = 5; ramp.data_type = 'RGBA'; ramp.inputs['A'].default_value = (*[c * .55 for c in colour], 1); ramp.inputs['B'].default_value = (*[c * 1.4 for c in colour], 1); l.new(noise.outputs[0], ramp.inputs['Factor']); l.new(ramp.outputs['Result'], skin.inputs['Base Color']); skin.inputs['Roughness'].default_value = rough; return m


class Plant:
    def __init__(self, seed): self.rnd = np.random.default_rng(seed); self.parts = []
    def limb(self, points, r0, r1, sides=6):
        """A tapering limb through `points`."""
        p = np.array(points, float); n = len(p); along = unit(np.gradient(p, axis=0)); u = unit(np.cross(along, [.31, .17, .93])); v = np.cross(along, u); r = np.linspace(r0, r1, n); a = np.linspace(0, math.tau, sides, endpoint=False); ring = p[:, None] + (u[:, None] * np.cos(a)[None, :, None] + v[:, None] * np.sin(a)[None, :, None]) * r[:, None, None]; i = np.arange(n * sides).reshape(n, sides); j = np.roll(i, -1, 1); q = np.stack([i[:-1], j[:-1], j[1:], i[1:]], -1).reshape(-1, 4); tri = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); self.parts.append((ring.reshape(-1, 3), tri, np.zeros((len(tri), 3, 2)), 'bark'))
    def sprigs(self, s, at, forward, up, size, name='leaf'):
        """Copies of a sprig at `at`, growing `forward`, with their faces towards `up`."""
        at, f, size = np.array(at, float), unit(np.array(forward, float)), np.asarray(size, float); right = unit(np.cross(f, np.array(up, float))); top = np.cross(right, f); n, m = len(at), len(s['co']); c = s['co'] * size[:, None, None]; co = at[:, None] + c[..., 0:1] * right[:, None] + c[..., 1:2] * f[:, None] + c[..., 2:3] * top[:, None]; self.parts.append((co.reshape(-1, 3), (s['tri'][None] + np.arange(n)[:, None, None] * m).reshape(-1, 3), np.tile(s['uv'], (n, 1, 1)), name))
    def blooms(self, at, size, name):
        """Round heads of blossom."""
        g = (1 + 5 ** .5) / 2; ball = unit(np.array([(-1, g, 0), (1, g, 0), (-1, -g, 0), (1, -g, 0), (0, -1, g), (0, 1, g), (0, -1, -g), (0, 1, -g), (g, 0, -1), (g, 0, 1), (-g, 0, -1), (-g, 0, 1)], float)); tri = np.array([(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)])
        many = [(np.array(p) + unit(self.rnd.normal(size=3)) * s * .62, s * (.42 + .2 * self.rnd.random())) for p, s in zip(at, size) for _ in range(9)]; co = np.concatenate([c + ball * s * (.75 + .5 * self.rnd.random((12, 1))) for c, s in many]); self.parts.append((co, (tri[None] + np.arange(len(many))[:, None, None] * 12).reshape(-1, 3), np.zeros((len(many) * 20, 3, 2)), name))
    def mesh(self, name, materials):
        co, tri, uv, slot, base = [], [], [], [], 0; names = list(materials)
        for c, t, u, m in self.parts: co.append(c); tri.append(t + base); uv.append(u); slot.append(np.full(len(t), names.index(m))); base += len(c)
        co, tri, uv, slot = (np.concatenate(v) for v in (co, tri, uv, slot)); tall = co[:, 2].max(); co = co / tall; made = bpy.data.meshes.new(name); made.vertices.add(len(co)); made.vertices.foreach_set('co', co.astype(np.float32).ravel()); made.loops.add(tri.size); made.loops.foreach_set('vertex_index', tri.astype(np.int32).ravel()); made.polygons.add(len(tri)); made.polygons.foreach_set('loop_start', np.arange(len(tri), dtype=np.int32) * 3); made.polygons.foreach_set('material_index', slot.astype(np.int32)); made.uv_layers.new(name='UVMap').data.foreach_set('uv', uv.astype(np.float32).ravel()); [made.materials.append(m) for m in materials.values()]; made.update(); return made


def deodar(seed, fir, full=1.):
    p = Plant(seed); r = p.rnd; at, fw, up, size = [], [], [], []; h, lean = .07, r.normal(size=2) * .012; p.limb([(lean[0] * t * t, lean[1] * t * t, t) for t in np.linspace(0, 1, 9)], .017, .0015, 7)
    while h < .985:
        reach = (.255 * (1 - h) ** .72 + .012) * full; count = int(5 + r.integers(3)); start = r.random() * math.tau
        for b in range(count):
            a = start + b * math.tau / count + r.normal() * .22; long = reach * (.72 + .42 * r.random()); out = np.array([math.cos(a), math.sin(a), 0]); side = np.array([-out[1], out[0], 0]); rise = .1 + .34 * h; line = lambda t: np.array([lean[0] * h * h, lean[1] * h * h, h]) + out * long * t + np.array([0, 0, long * (rise * t - (.34 + rise * .5) * t * t)]); p.limb([line(t) for t in (0, .35, .7, 1)], .0042 * (1 - h) + .0008, .0006, 4); steps = max(3, int(long / .0135))
            for i in range(steps):
                t = .1 + .9 * (i + r.random()) / steps; spot = line(t); ahead = unit(line(min(1.02, t + .05)) - line(t - .05))
                for s in (-1, 1): turn = .95 - .35 * t + r.normal() * .16; at.append(spot); fw.append(ahead * math.cos(turn) + side * s * math.sin(turn) + np.array([0, 0, -.1 + r.normal() * .1])); up.append(np.array([0, 0, 1]) + r.normal(size=3) * .22); size.append((.082 - .03 * t) * (.55 + .45 * (1 - h)) * (.85 + .4 * r.random()) / .78)
            at.append(line(.97)); fw.append(unit(line(1) - line(.9))); up.append((0, 0, 1)); size.append(.06 * (.6 + .4 * (1 - h)) / .78)
        h += .02 + .022 * (1 - h) * (.8 + .4 * r.random())
    at.append((lean[0], lean[1], .965)); fw.append((0, 0, 1)); up.append((1, 0, 0)); size.append(.05); p.sprigs(fir, at, fw, up, size); return p.mesh(f'deodar{seed}', dict(bark=plain('deodar bark', (.13, .085, .06)), leaf=fir['leaf']))


def broad(name, seed, leaves, many, blobs, trunk=.34, spread=.42, flat=.72, size=.1, bloom=None, blooms=0):
    """A round-headed tree or bush: leaves on the outside of a cloud of rounded masses."""
    p = Plant(seed); r = p.rnd; centres = []
    for i in range(blobs): a = i * 2.4 + r.random(); d = spread * math.sqrt((i + .5) / blobs); centres.append((np.array([math.cos(a) * d, math.sin(a) * d, trunk + (1 - trunk) * (.62 - .42 * (d / spread) ** 1.6 + r.normal() * .06)]), (.17 + .09 * r.random()) * (spread / .42) ** .8))
    if trunk > .05:
        bend = r.normal(size=2) * .05; fork = np.array([bend[0], bend[1], trunk * .82]); p.limb([(0, 0, -.02), (bend[0] * .3, bend[1] * .3, trunk * .4), fork], .036, .026, 9)
        for c, s in centres: mid = (fork + c) / 2 + np.array([0, 0, .04]) + r.normal(size=3) * .03; p.limb([fork, mid, c + np.array([0, 0, s * .3])], .014, .003, 5)
    else:
        for c, s in centres: p.limb([(0, 0, 0), c * .6, c], .008, .003, 4)
    at, fw, up, scale = [], [], [], []; share = np.array([s * s for _, s in centres]); share /= share.sum()
    for (c, s), part in zip(centres, share):
        for _ in range(int(many * part)):
            d = unit(r.normal(size=3) + np.array([0, 0, .35])); q = c + d * np.array([1, 1, flat]) * s * (.55 + .5 * r.random() ** .5)
            if q[2] < .02 or any(np.linalg.norm((q - o) / np.array([1, 1, flat])) < z * .62 for o, z in centres if o is not c): continue
            at.append(q); fw.append(d * .75 + r.normal(size=3) * .45 + np.array([0, 0, .1])); up.append(d + np.array([0, 0, .9]) + r.normal(size=3) * .3); scale.append(size * (.7 + .6 * r.random()))
    p.sprigs(leaves, at, fw, up, np.array(scale) / .38); slots = dict(bark=plain('broad bark', (.16, .125, .09)), leaf=leaves['leaf'])
    if bloom:
        pick = [i for i in r.permutation(len(at)) if at[i][2] > trunk * .7 + .1][:blooms]; p.blooms([np.array(at[i]) + unit(np.array(fw[i])) * size * .55 for i in pick], [size * .25 * (.8 + .5 * r.random()) for _ in pick], 'bloom'); slots['bloom'] = plain(f'bloom {bloom[0]}', bloom[1], .6)
    return p.mesh(f'{name}{seed}', slots)


def grow(only=None):
    """Kind → list of meshes, each one unit tall."""
    fir = sprig('fir_tree_01', 'fir_tree_01_twig_tip_c_LOD1', (1.55, 2.0, 1.5)); leaf = sprig('tree_small_02', 'tree_small_02_leaves_a_LOD1', (.95, 1.25, .62)); dark = sprig('island_tree_02', 'island_tree_02_leaves_b_LOD1', (.8, 1.35, .8)); dark['co'] = dark['co'] * 1.5; red, pink, gold, white = ('red', (.62, .02, .035)), ('pink', (.75, .16, .3)), ('gold', (.85, .5, .03)), ('white', (.85, .82, .74))
    makers = dict(
        deodar=lambda: [deodar(1, fir), deodar(2, fir, .86), deodar(3, fir, 1.12), deodar(4, fir, .95)],
        oak=lambda: [broad('oak', 5, leaf, 3000, 12), broad('oak', 6, leaf, 2800, 10, .3, .47, .7), broad('oak', 7, leaf, 2600, 11, .38, .38, .8)],
        bloom=lambda: [broad('buransh', 8, dark, 1500, 10, .3, .4, .8, .1, red, 260), broad('buransh', 9, dark, 1400, 9, .26, .44, .75, .1, red, 240)],
        bush=lambda: [broad('bush', 10, leaf, 420, 6, 0, .62, .8, .24), broad('bush', 11, leaf, 380, 5, 0, .72, .8, .24)],
        flowers=lambda: [broad('flowers', 12 + i, leaf, 340, 5, 0, .75, .8, .24, c, 60) for i, c in enumerate((pink, gold, white, red))])
    return {kind: make() for kind, make in makers.items() if not only or kind in only}
