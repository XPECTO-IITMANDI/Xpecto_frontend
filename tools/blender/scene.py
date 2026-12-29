"""The whole fest as one Blender scene: land, water, forest, buildings, sky and sun. Used to bake the website's light, to film the opening and to take its pictures."""
import hashlib, inspect, json, math, pathlib, random, sys
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import bpy
import numpy as np
from mathutils import Matrix, Vector
import buildings, crowd, dressing, kit, land, surfaces, trees

HOME = pathlib.Path.home() / '.cache/xpecto-3d'; WORK = HOME / 'work'; WORK.mkdir(exist_ok=True)
# Towards the sun, in the website's axes. The moon stands in the same place, so shadows fall the same way at night.
SUN = Vector((-.8, .62, .36)).normalized()
NEAR = (-38, 38, -24.5, 28)
FAR = (-115, 115, -100, 30)
bl = lambda x, y, z: Vector((x, -z, y))


def fresh():
    bpy.ops.wm.read_factory_settings(use_empty=True); kit._made.clear(); s = bpy.context.scene
    p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices()
    for d in p.devices: d.use = d.type == 'OPTIX'
    s.render.engine = 'CYCLES'; s.cycles.device = 'GPU'; s.cycles.use_denoising = True; s.cycles.denoiser = 'OPTIX'; s.cycles.max_bounces = 5; s.cycles.diffuse_bounces = 3; s.cycles.transparent_max_bounces = 64; s.cycles.caustics_reflective = s.cycles.caustics_refractive = False
    s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Medium High Contrast'; s.render.use_persistent_data = True; return s


def group(name):
    c = bpy.data.collections.new(name); bpy.context.scene.collection.children.link(c); return c


# ---- Nodes
class Nodes:
    """Short names for the shader nodes used here."""
    def __init__(self, name):
        self.m = bpy.data.materials.new(name); self.m.use_nodes = True; self.n = self.m.node_tree.nodes; self.l = self.m.node_tree.links; self.skin = self.n['Principled BSDF']
    def set(self, socket, value):
        if isinstance(value, bpy.types.NodeSocket): self.l.new(value, socket)
        elif isinstance(value, (tuple, list)) and socket.type == 'RGBA' and len(value) == 3: socket.default_value = (*value, 1)
        else: socket.default_value = value
    def mix(self, a, b, t, blend='MIX'):
        n = self.n.new('ShaderNodeMix'); n.data_type = 'RGBA'; n.blend_type = blend; self.set(n.inputs['Factor'], t); self.set(n.inputs['A'], a); self.set(n.inputs['B'], b); return n.outputs['Result']
    def math(self, op, a, b=0., c=0.):
        n = self.n.new('ShaderNodeMath'); n.operation = op
        for i, v in enumerate((a, b, c)): self.set(n.inputs[i], v)
        return n.outputs[0]
    def ramp(self, v, a, b, lo=0., hi=1.):
        n = self.n.new('ShaderNodeMapRange'); n.interpolation_type = 'SMOOTHSTEP'
        for s, q in zip(('Value', 'From Min', 'From Max', 'To Min', 'To Max'), (v, a, b, lo, hi)): self.set(n.inputs[s], q)
        return n.outputs[0]
    def attr(self, name):
        n = self.n.new('ShaderNodeAttribute'); n.attribute_name = name; return n
    def where(self): return self.n.new('ShaderNodeNewGeometry').outputs['Position']
    def scaled(self, v, s):
        n = self.n.new('ShaderNodeVectorMath'); n.operation = 'SCALE' if not isinstance(s, tuple) else 'MULTIPLY'; self.set(n.inputs[0], v)
        if isinstance(s, tuple): n.inputs[1].default_value = s
        else: n.inputs['Scale'].default_value = s
        return n.outputs[0]
    def noise(self, v, scale, detail=3., rough=.5):
        n = self.n.new('ShaderNodeTexNoise'); self.set(n.inputs['Vector'], v); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough; return n.outputs[0]
    def photo(self, tex, which, at, tile, box=False):
        n = self.n.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(str(HOME / 'tex' / tex / f'{which}.jpg'), check_existing=True); self.set(n.inputs[0], self.scaled(at, 1 / tile))
        if which != 'Diffuse': n.image.colorspace_settings.name = 'Non-Color'
        if box: n.projection = 'BOX'; n.projection_blend = .35
        return n.outputs[0]


# What the ground is made of: photograph, how many units a tile covers, a wash of colour, how much it is bumped.
GROUND = dict(lawn=('lawn', 1.5, (.92, 1.12, .7)), dry=('moss', 2.6, (1.0, 1.02, .8)), path=('gravel_road', 1.8, (1.2, 1.46, 1.62)), paved=('grey_stone_path', 1.7, (1.25, 1.18, 1.05)), sand=('coast_sand_01', 2.2, (1.62, 1.6, 1.5)), pebbles=('ganges_river_pebbles', 1.3, (.85, .85, .82)), rock=('rock_face_03', 6., (.66, .84, 1.12)), forest=('forest_ground_04', 2.4, (.7, .92, .5)))


def ground_material():
    g = Nodes('ground'); at = g.where(); wide = g.noise(at, .16, 4.); fine = g.noise(at, 1.1, 3.); one, two = (g.attr(n) for n in ('masks', 'more'))
    split = lambda a: (lambda n: (g.set(n.inputs[0], a.outputs['Color']), (n.outputs[0], n.outputs[1], n.outputs[2]))[1])(g.n.new('ShaderNodeSeparateColor'))
    path, paved, sand = split(one); shore = one.outputs['Alpha']; worn, rock, snow = split(two); forest = two.outputs['Alpha']
    look = lambda name: g.mix(g.photo(GROUND[name][0], 'Diffuse', at, GROUND[name][1], name == 'rock'), GROUND[name][2], 1., 'MULTIPLY')
    colour = g.mix(look('lawn'), g.mix(look('lawn'), (1.25, 1.08, .62), 1., 'MULTIPLY'), g.ramp(wide, .42, .7)); colour = g.mix(colour, look('dry'), g.math('MULTIPLY', worn, .8)); colour = g.mix(colour, look('forest'), forest)
    colour = g.mix(colour, look('rock'), rock); colour = g.mix(colour, look('path'), path); colour = g.mix(colour, look('paved'), paved); colour = g.mix(colour, look('sand'), sand); colour = g.mix(colour, look('pebbles'), shore)
    # Wet sand by the water, and snow on the peaks.
    y = g.n.new('ShaderNodeSeparateXYZ'); g.set(y.inputs[0], at); wet = g.ramp(y.outputs[2], -.98, -1.24); colour = g.mix(colour, (.42, .4, .38), g.math('MULTIPLY', wet, .75), 'MULTIPLY'); crisp = g.ramp(g.math('ADD', snow, g.math('MULTIPLY', g.math('SUBTRACT', g.noise(at, .8, 8., .62), .5), 1.1)), .42, .56); colour = g.mix(colour, (.86, .9, .96), crisp); colour = g.mix(colour, (1.12, 1.08, 1.0), fine, 'MULTIPLY')
    g.set(g.skin.inputs['Base Color'], colour); g.set(g.skin.inputs['Roughness'], g.math('SUBTRACT', .92, g.math('MULTIPLY', wet, .6))); g.skin.inputs['Specular IOR Level'].default_value = .3
    bump = None
    for name, much in (('lawn', .5), ('rock', 1.), ('paved', 1.), ('pebbles', 1.)):
        n = g.n.new('ShaderNodeBump'); n.inputs['Distance'].default_value = .02 if name != 'rock' else .12; h = g.photo(GROUND[name][0], 'AO' if name != 'rock' else 'Diffuse', at, GROUND[name][1], name == 'rock'); g.set(n.inputs['Height'], h); g.set(n.inputs['Strength'], {'lawn': much, 'rock': rock, 'paved': paved, 'pebbles': shore}[name])
        if bump: g.set(n.inputs['Normal'], bump)
        bump = n.outputs[0]
    g.set(g.skin.inputs['Normal'], bump); return g.m


def kept(name, make):
    """The result of `make`, remembered until the landscape's code changes."""
    here = pathlib.Path(__file__).parent; key = hashlib.md5((here / 'land.py').read_bytes() + inspect.getsource(shape).encode() + str((NEAR, FAR)).encode()).hexdigest()[:12]; file = WORK / f'{name}-{key}.npz'
    if not file.exists():
        for old in WORK.glob(f'{name}-*.npz'): old.unlink()
        np.savez(file, *make())
    with np.load(file) as saved: return [saved[k] for k in saved.files]


def shape(box, step, where=None):
    """Heights and what the ground is made of: faces, corners, (path, paving, sand, pebbles) and (wear, rock, snow, forest)."""
    x0, x1, z0, z1 = box; xs, zs = np.arange(x0, x1 + step / 2, step), np.arange(z0, z1 + step / 2, step); x, z = np.meshgrid(xs, zs); y = land.height(x, z); h, w = x.shape
    e = .35; slope = np.hypot(land.height(x + e, z) - land.height(x - e, z), land.height(x, z + e) - land.height(x, z - e)) / (2 * e) if step > e else np.hypot(*np.gradient(y, step))
    m = land.masks(x, z); out = land.beyond(x, z); hills = land.smooth(.3, 1.6, out) * land.smooth(-5, -9, z); n = land.noise(x * .5, z * .5, 31)[0] - .5
    high = y + 5 * n + 3 * (land.noise(x * .11, z * .11, 32)[0] - .5); rock = np.clip(land.smooth(1.3, 2.0, slope + n * 1.1) + land.smooth(14, 20, high) * .85, 0, 1) * hills; snow = land.smooth(15, 23, high) * land.smooth(3.2, 1.3, slope) * hills
    away, _, wide = land.stream(x, z); gorge = land.smooth(1.1, .1, away - wide) * land.smooth(-20, -22, z); rock = np.maximum(rock, gorge)
    field = np.zeros(x.shape)
    for fx, fz, r in land.FIELDS: field = np.maximum(field, land.smooth(r, r - 1.2, np.hypot((x - fx) / 1.35, z - fz)))
    forest = hills * land.smooth(.2, .42, land.noise(x * .12 + 7, z * .12, 90)[0]) * (1 - field) * .85 * land.smooth(17, 11, y); sand = m['sand'] * (1 - hills); shore = m['shore'] * (1 - hills * .4)
    one = np.stack([m['path'] * (1 - hills), m['paved'], sand, shore], -1); two = np.stack([np.maximum(m['worn'] * (1 - hills), field * .35), rock, snow, forest], -1)
    keep = where(x, z) if where else np.ones(x.shape, bool); at = np.stack([x, -z, y], -1).reshape(-1, 3).astype(np.float32); i = np.arange(h * w).reshape(h, w); q = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1); q = q[keep[:-1, :-1]]; return q, at, one, two


def grid(name, box, step, where=None):
    """A sheet of land over `box`, with its masks as colours."""
    x0, x1, z0, z1 = box; q, at, one, two = kept(name, lambda: shape(box, step, where))
    mesh = bpy.data.meshes.new(name); mesh.vertices.add(len(at)); mesh.vertices.foreach_set('co', at.ravel()); mesh.loops.add(q.size); mesh.loops.foreach_set('vertex_index', q.ravel().astype(np.int32)); mesh.polygons.add(len(q)); mesh.polygons.foreach_set('loop_start', np.arange(len(q), dtype=np.int32) * 4); mesh.polygons.foreach_set('use_smooth', np.ones(len(q), bool)); mesh.update()
    for label, data in (('masks', one), ('more', two)): a = mesh.attributes.new(label, 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', data.reshape(-1, 4).astype(np.float32).ravel())
    uv = mesh.uv_layers.new(name='light'); pts = at[q.ravel()]; uv.data.foreach_set('uv', np.stack([(pts[:, 0] - x0) / (x1 - x0), (pts[:, 1] + z1) / (z1 - z0)], -1).astype(np.float32).ravel())
    return bpy.data.objects.new(name, mesh)


def sea():
    """Clear shallows that deepen to blue, ripples, and foam where the water meets the sand."""
    box, step = (-120, 120, -14, 190), .5; near = np.arange(-46, 46.1, .4); xs = np.unique(np.r_[np.linspace(-190, -46, 24), near, np.linspace(46, 190, 24)]); zs = np.unique(np.r_[np.arange(-14, 34, .4), np.linspace(34, 200, 40)]); x, z = np.meshgrid(xs, zs); depth = land.SEA - land.height(x, z); h, w = x.shape
    i = np.arange(h * w).reshape(h, w); q = np.stack([i[:-1, :-1], i[1:, :-1], i[1:, 1:], i[:-1, 1:]], -1); wet = depth > -.5; q = q[(wet[:-1, :-1] | wet[1:, :-1] | wet[1:, 1:] | wet[:-1, 1:])].reshape(-1, 4)
    mesh = bpy.data.meshes.new('sea'); mesh.from_pydata(np.stack([x, -z, np.full(x.shape, land.SEA)], -1).reshape(-1, 3), [], q.tolist()); a = mesh.attributes.new('depth', 'FLOAT', 'POINT'); a.data.foreach_set('value', depth.ravel().astype(np.float32)); mesh.materials.append(water_material('sea')); return bpy.data.objects.new('sea', mesh)


def water_material(name, colour=((.055, .33, .33), (.012, .115, .165), (.004, .035, .075))):
    g = Nodes(name); at = g.where(); depth = g.attr('depth').outputs['Fac']; time = g.n.new('ShaderNodeValue'); time.name = time.label = 'time'; time.outputs[0].default_value = 0
    slide = lambda v, dx, dy, s: (lambda n, c: (g.set(n.inputs[0], v), g.set(c.inputs[0], g.math('MULTIPLY', time.outputs[0], dx)), g.set(c.inputs[1], g.math('MULTIPLY', time.outputs[0], dy)), g.set(c.inputs[2], g.math('MULTIPLY', time.outputs[0], s)), g.set(n.inputs[1], c.outputs[0]), n.outputs[0])[-1])(g.n.new('ShaderNodeVectorMath'), g.n.new('ShaderNodeCombineXYZ'))
    swell = g.noise(g.scaled(slide(at, .22, .16, .1), (1, 1.7, 1)), .8, 2.); chop = g.noise(slide(at, -.3, .22, .25), 3.4, 4., .55); base = g.mix(colour[0], colour[1], g.ramp(depth, .05, 1.1)); base = g.mix(base, colour[2], g.ramp(depth, .9, 3.4)); g.set(g.skin.inputs['Base Color'], base)
    line = g.math('ADD', depth, g.math('MULTIPLY', g.math('SUBTRACT', g.noise(slide(at, .1, .3, .22), 1.5, 4.), .5), .34)); foam = g.math('MULTIPLY', g.ramp(line, .13, .03), g.ramp(g.noise(slide(at, .1, .1, .2), 7., 3.), .4, .58)); second = g.math('MULTIPLY', g.math('MULTIPLY', g.ramp(line, .26, .3), g.ramp(line, .38, .32)), .55); foam = g.math('MAXIMUM', foam, second)
    white = g.n.new('ShaderNodeBsdfDiffuse'); white.inputs[0].default_value = (.86, .9, .92, 1); clear = g.n.new('ShaderNodeBsdfTransparent'); clear.inputs[0].default_value = (.86, .97, .95, 1)
    one, two = g.n.new('ShaderNodeMixShader'), g.n.new('ShaderNodeMixShader'); g.set(one.inputs[0], g.ramp(depth, 0., .95, .1, .97)); g.set(one.inputs[1], clear.outputs[0]); g.set(one.inputs[2], g.skin.outputs[0]); g.set(two.inputs[0], foam); g.set(two.inputs[1], one.outputs[0]); g.set(two.inputs[2], white.outputs[0]); g.l.new(two.outputs[0], g.n['Material Output'].inputs[0])
    g.skin.inputs['Roughness'].default_value = .06; g.skin.inputs['IOR'].default_value = 1.33; bump = g.n.new('ShaderNodeBump'); bump.inputs['Distance'].default_value = .1; bump.inputs['Strength'].default_value = .55; g.set(bump.inputs['Height'], g.math('ADD', swell, g.math('MULTIPLY', chop, .4))); g.set(g.skin.inputs['Normal'], bump.outputs[0]); return g.m


def river():
    rows = land.RIVER; n = len(rows); across = np.gradient(rows[:, :2], axis=0); across = np.stack([-across[:, 1], across[:, 0]], -1) / np.linalg.norm(across, axis=1)[:, None]; steps = np.linspace(-1, 1, 11); run = np.r_[0, np.cumsum(np.linalg.norm(np.diff(rows[:, :3], axis=0), axis=1))]; fall = np.clip(-np.gradient(rows[:, 2]) / np.maximum(1e-6, np.gradient(run)) * 1.25, 0, 1)
    pts, faces, uv, steep = [], [], [], []
    for i, (x, z, y, w) in enumerate(rows):
        for s in steps: pts.append((x + across[i, 0] * s * (w + .12), -(z + across[i, 1] * s * (w + .12)), y)); uv.append((s * w, run[i])); steep.append(fall[i])
        if i: a = (i - 1) * 11; faces += [(a + k, a + k + 11, a + k + 12, a + k + 1) for k in range(10)]
    mesh = bpy.data.meshes.new('river'); mesh.from_pydata(pts, [], faces); [mesh.attributes.new(nm, 'FLOAT', 'POINT').data.foreach_set('value', v) for nm, v in (('side', [u[0] for u in uv]), ('flow', [u[1] for u in uv]), ('steep', steep), ('room', [rows[i // 11, 3] - abs(uv[i][0]) for i in range(len(uv))]))]
    g = Nodes('river'); at = g.n.new('ShaderNodeCombineXYZ'); time = g.n.new('ShaderNodeValue'); time.name = time.label = 'time'; time.outputs[0].default_value = 0; fallen = g.ramp(g.attr('steep').outputs['Fac'], .3, .85); g.set(at.inputs[0], g.math('MULTIPLY', g.attr('side').outputs['Fac'], 1.5)); g.set(at.inputs[1], g.math('SUBTRACT', g.math('MULTIPLY', g.attr('flow').outputs['Fac'], .5), g.math('MULTIPLY', time.outputs[0], .9)))
    streak = g.noise(at.outputs[0], 2.2, 5., .6); room = g.attr('room').outputs['Fac']; foam = g.math('MAXIMUM', g.math('MULTIPLY', g.ramp(streak, .56, .7), .6), g.math('MULTIPLY', g.ramp(g.math('ADD', room, g.math('MULTIPLY', g.math('SUBTRACT', streak, .5), .5)), .2, .04), .8)); foam = g.math('MAXIMUM', foam, g.math('MULTIPLY', fallen, g.ramp(streak, .38, .6, .12, 1.)))
    g.set(g.skin.inputs['Base Color'], g.mix(g.mix((.03, .16, .15), (.05, .26, .24), streak), (.86, .92, .95), foam)); g.set(g.skin.inputs['Roughness'], g.math('ADD', .07, g.math('MULTIPLY', foam, .6))); bump = g.n.new('ShaderNodeBump'); bump.inputs['Distance'].default_value = .12; bump.inputs['Strength'].default_value = .7; g.set(bump.inputs['Height'], streak); g.set(g.skin.inputs['Normal'], bump.outputs[0])
    mesh.materials.append(g.m); [setattr(p, 'use_smooth', True) for p in mesh.polygons]; return bpy.data.objects.new('river', mesh)


def pond():
    x, z, _, y = land.PADS['lake']; mesh = bpy.data.meshes.new('pond'); n = 40; ring = [(x + math.sin(a) * r, -(z + math.cos(a) * r), y + .03) for r in (2.9, 1.6) for a in kit.around(n)]; mesh.from_pydata(ring + [(x, -z, y + .03)], [], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [(n + i, n + (i + 1) % n, 2 * n) for i in range(n)]); mesh.attributes.new('depth', 'FLOAT', 'POINT').data.foreach_set('value', [.32] * n + [2.] * n + [3.]); mesh.materials.append(water_material('pond')); return bpy.data.objects.new('pond', mesh)


# ---- Trees, grass and rocks
FOUND = dict(grass=[('grass_medium_01', f'grass_medium_01_geonodes_large_{v}_LOD1') for v in 'abc'], rock=[('rock_moss_set_01', f'rock_moss_set_01_rock0{i}') for i in range(1, 7)])
WASH = dict(rock=(1.15, 1.12, 1.1))


def model(asset, names):
    """Meshes from a downloaded file, without its scripts."""
    with bpy.data.libraries.load(str(HOME / 'model' / asset / f'{asset}.blend'), link=False) as (there, here): here.objects = [n for n in names if n in there.objects]
    return [o for o in here.objects if o]


def growth(only=None):
    found = {kind: [(mesh, 1.) for mesh in meshes] for kind, meshes in trees.grow(only).items()}
    for kind, sources in FOUND.items():
        if only and kind not in only: continue
        found[kind] = []
        for asset, name in sources:
            o = model(asset, [name])
            if not o: print('missing', asset, name); continue
            o = o[0]; o.modifiers.clear(); co = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', co); co = co.reshape(-1, 3); low = co[:, 2] < co[:, 2].min() + .03 * np.ptp(co[:, 2]); foot = co[low].mean(0) if kind != 'rock' else co.mean(0); foot[2] = 0 if kind != 'rock' else co[:, 2].min(); tall = co[:, 2].max() - foot[2] if kind != 'rock' else max(np.ptp(co[:, 0]), np.ptp(co[:, 1])); o.data.transform(Matrix.Translation(-Vector(foot))); found[kind].append((o.data, float(tall)))
            if kind == 'grass': o.data.materials[0] = trees.tint(o.data.materials[0], (1.5, 1.75, .85))
            else: [recolour(m, WASH.get(kind)) for m in o.data.materials]
    return found


def recolour(m, wash):
    if not wash or not m or not m.use_nodes or m.get('washed'): return
    m['washed'] = 1
    for skin in [n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED']:
        if skin.inputs['Base Color'].links:
            link = skin.inputs['Base Color'].links[0]; mix = m.node_tree.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 1; mix.inputs['B'].default_value = (*wash, 1); m.node_tree.links.new(link.from_socket, mix.inputs['A']); m.node_tree.links.new(mix.outputs['Result'], skin.inputs['Base Color'])


def plant(where, models=None, kinds=None):
    models = models or growth(); rnd = random.Random(3)
    for kind, x, y, z, tall, turn in land.growth():
        if kind not in models or (kinds and kind not in kinds): continue
        pick = rnd.randrange(len(models[kind])); mesh, size = models[kind][pick]; o = bpy.data.objects.new(kind, mesh); s = tall / size; o.location = bl(x, y - .02, z); o.rotation_euler = (0, 0, turn); o.scale = (s, s, s); where.objects.link(o)
    if not kinds or 'rock' in kinds:
        for i, x, y, z, size, turn in land.rocks(): mesh, span = models['rock'][i]; o = bpy.data.objects.new('rock', mesh); o.location = bl(x, y, z); o.rotation_euler = (0, 0, turn); o.scale = [size * 1.6 / span] * 3; where.objects.link(o)
    return models


def village(where):
    """The buildings, each with its moving parts, on their plots."""
    made = {}
    for id, make in buildings.BUILDINGS.items():
        k = kit.Kit(); moving = make(k) or {}; at = land.PLACES.get(id, land.LAMP); turn = land.facing(at) if id in land.PLACES else 0; s = land.SIZE.get(id, 1); y = 1.05 if id == 'lamp' else 0
        o = k.object(id); o.location = bl(at[0], y, at[1]); o.rotation_euler = (0, 0, turn); o.scale = (s, s, s); where.objects.link(o) if o.name not in where.objects else None; made[id] = o
        for name, (part, spot) in moving.items(): p = part.object(f'{id}-{name}'); p.parent = o; p.location = bl(*spot); made[f'{id}-{name}'] = p
    for name, k in dressing.everything().items(): made[name] = k.object(name)
    return made


def sky(day=True, turn=0.):
    """A photographed sky with its sun taken out, and a sun of our own."""
    s = bpy.context.scene; name = 'kloofendal_48d_partly_cloudy_puresky' if day else 'qwantani_night_puresky'; flat = WORK / f'sky-{"day" if day else "night"}.exr'
    if not flat.exists():
        im = bpy.data.images.load(str(HOME / 'hdri' / name / 'sky.hdr')); a = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(-1, 4); top = a[:, :3].max(1, keepdims=True); limit = np.quantile(top, .985) * 1.4; a[:, :3] *= np.minimum(1, limit / np.maximum(top, 1e-6)); im.pixels.foreach_set(a.ravel()); im.filepath_raw = str(flat); im.file_format = 'OPEN_EXR'; im.save()
    w = bpy.data.worlds.new('sky'); s.world = w; w.use_nodes = True; n, l = w.node_tree.nodes, w.node_tree.links; e = n.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(str(flat)); m = n.new('ShaderNodeMapping'); m.inputs['Rotation'].default_value = (0, 0, turn); c = n.new('ShaderNodeTexCoord'); l.new(c.outputs['Generated'], m.inputs[0]); l.new(m.outputs[0], e.inputs[0]); l.new(e.outputs[0], n['Background'].inputs[0]); n['Background'].inputs[1].default_value = .95 if day else .16
    sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 5.6 if day else .42; sun.angle = .012 if day else .02; sun.color = (1, .84, .62) if day else (.56, .7, 1); o = bpy.data.objects.new('sun', sun); s.collection.objects.link(o); o.rotation_euler = bl(*SUN).to_track_quat('Z', 'Y').to_euler(); surfaces.lamps(0 if day else 14, 0.35 if day else 2.6); s.view_settings.exposure = .1 if day else .55
    return o


def haze(s, start=84., depth=210.):
    """Air between the camera and the hills, a glow round bright things, and slightly darker corners."""
    s.view_layers[0].use_pass_mist = True; s.world.mist_settings.start = 0; s.world.mist_settings.depth = start + depth; s.world.mist_settings.falloff = 'LINEAR'
    tree = bpy.data.node_groups.new('finish', 'CompositorNodeTree'); s.compositing_node_group = tree; tree.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor'); n, l = tree.nodes, tree.links; view, out, mix, much, glow = n.new('CompositorNodeRLayers'), n.new('NodeGroupOutput'), n.new('ShaderNodeMix'), n.new('ShaderNodeMath'), n.new('CompositorNodeGlare')
    mix.data_type = 'RGBA'; much.operation = 'MULTIPLY_ADD'; much.use_clamp = True; much.inputs[1].default_value = .62 * (start + depth) / depth; much.inputs[2].default_value = -.62 * start / depth; l.new(view.outputs['Mist'], much.inputs[0]); l.new(much.outputs[0], mix.inputs['Factor']); l.new(view.outputs['Image'], mix.inputs['A']); mix.inputs['B'].default_value = (.46, .6, .78, 1) if s.world.node_tree.nodes['Background'].inputs[1].default_value > .5 else (.012, .022, .05, 1); mix.name = 'air'
    for name, value in (('Type', 'Bloom'), ('Threshold', 1.6), ('Strength', .32), ('Size', .55)):
        if name in glow.inputs: glow.inputs[name].default_value = value
    l.new(mix.outputs['Result'], glow.inputs['Image']); l.new(glow.outputs['Image'], out.inputs[0]); return tree


def marks(made):
    """Every noted flame, lamp and plume of smoke, in the world: [kind, x, y, z, size]."""
    bpy.context.view_layer.update(); out = []
    for o in made.values():
        for kind, x, y, z, size in json.loads(o.get('marks', '[]')) if hasattr(o, 'get') else []: p = o.matrix_world @ bl(x, y, z); out.append([kind, round(p.x, 3), round(p.z, 3), round(-p.y, 3), size])
    return out


def burning(name, hot=1.):
    """What a flame is made of: light that is white at its heart, orange further up, and frays out at its edges."""
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; n, l = t.nodes, t.links; n.clear(); out = n.new('ShaderNodeOutputMaterial'); light, clear, mix = n.new('ShaderNodeEmission'), n.new('ShaderNodeBsdfTransparent'), n.new('ShaderNodeMixShader'); at = n.new('ShaderNodeTexCoord'); split = n.new('ShaderNodeSeparateXYZ'); l.new(at.outputs['Object'], split.inputs[0]); face = n.new('ShaderNodeLayerWeight'); face.inputs[0].default_value = .5; noise = n.new('ShaderNodeTexNoise'); noise.inputs['Scale'].default_value = 5.5; noise.inputs['Detail'].default_value = 4; l.new(at.outputs['Object'], noise.inputs[0])
    ramp = n.new('ShaderNodeValToRGB'); e = ramp.color_ramp.elements; e[0].position, e[0].color = 0, (1, .36, .05, 1); e[1].position, e[1].color = 1, (.8, .035, .002, 1); e.new(.42).color = (1, .15, .012, 1); l.new(split.outputs[2], ramp.inputs[0]); l.new(ramp.outputs[0], light.inputs[0]); light.inputs[1].default_value = 2.6 * hot
    def calc(op, a, b): q = n.new('ShaderNodeMath'); q.operation = op; q.use_clamp = True; [l.new(x, q.inputs[i]) if not isinstance(x, (int, float)) else setattr(q.inputs[i], 'default_value', x) for i, x in enumerate((a, b))]; return q.outputs[0]
    solid = calc('MULTIPLY', calc('POWER', calc('SUBTRACT', 1, face.outputs['Facing']), 1.7), calc('SUBTRACT', calc('MULTIPLY', noise.outputs[0], 3.4), calc('ADD', .62, calc('MULTIPLY', split.outputs[2], .95)))); l.new(solid, mix.inputs[0]); l.new(clear.outputs[0], mix.inputs[1]); l.new(light.outputs[0], mix.inputs[2]); l.new(mix.outputs[0], out.inputs[0]); return m


def tongues(own, size=192):
    """One still flame, drawn with the same formula as src/village/fire.js: its light, and how solid it is."""
    v, u = np.mgrid[0:1:size * 1j, -1:1:size * 1j]; puffs = lambda k, more: land.noise((u * 1.6 + own * 7) * k + more, (v * 1.7 - own * 13) * k + more, 5)[0]; step = lambda a, b, x: (lambda q: q * q * (3 - 2 * q))(np.clip((x - a) / np.where(np.abs(b - a) < 1e-6, 1e-6, b - a), 0, 1))
    n = puffs(1.6, 0) * .55 + puffs(3.7, 4) * .3 + puffs(8., 9) * .15; x = u + (n - .5) * 1.15 * v; wide = .62 * np.clip(1 - v, 0, 1) ** .55 * step(-.08, .16, v) + 1e-4; body = step(wide, wide * .35, np.abs(x)) * step(1., .55, v + (.62 - n) * 1.15); core = body * body * step(.9, 0., v)
    colour = np.array([.95, .24, .006]) * (1 - core[..., None]) + np.array([2.2, 1.02, .06]) * core[..., None] + np.array([1.5, 1.2, .45]) * core[..., None] ** 5
    return np.dstack([colour, body]).astype(np.float32)


def flames(made, seed=1):
    """Fire on every brazier, under the pots, in the camp and in the square: cards that look() turns to the camera."""
    rnd = random.Random(seed); where = group('flames'); shapes = []
    for i in range(7):
        a = tongues(i * .37 + .11); h, w = a.shape[:2]; im = bpy.data.images.new(f'flame{i}', w, h, float_buffer=True, alpha=True); im.colorspace_settings.name = 'Non-Color'; im.alpha_mode = 'CHANNEL_PACKED'; im.pixels.foreach_set(a.ravel()); im.pack()
        m = bpy.data.materials.new(f'flame{i}'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; n.clear(); pic, light, clear, mix, out = [n.new(f'ShaderNode{q}') for q in ('TexImage', 'Emission', 'BsdfTransparent', 'MixShader', 'OutputMaterial')]; pic.image = im; pic.extension = 'CLIP'; light.inputs[1].default_value = 1.5
        l.new(pic.outputs[0], light.inputs[0]); l.new(pic.outputs[1], mix.inputs[0]); l.new(clear.outputs[0], mix.inputs[1]); l.new(light.outputs[0], mix.inputs[2]); l.new(mix.outputs[0], out.inputs[0])
        mesh = bpy.data.meshes.new(f'flame{i}'); mesh.from_pydata([(-.82, 0, -.06), (.82, 0, -.06), (.82, 0, 1.49), (-.82, 0, 1.49)], [], [(0, 1, 2, 3)]); mesh.uv_layers.new().data.foreach_set('uv', [0, 0, 1, 0, 1, 1, 0, 1]); mesh.materials.append(m); shapes.append(mesh)
    for kind, x, y, z, size in marks(made):
        if kind != 'flame': continue
        for j in range(5 if size > 1 else 1):
            o = bpy.data.objects.new('flame', rnd.choice(shapes)); r = .34 if j else 0; o.location = bl(x + math.sin(j * 2.4) * r, y, z + math.cos(j * 2.4) * r); o.scale = [size * (.72 if j else 1)] * 3; o.visible_shadow = False; where.objects.link(o)


def lantern():
    """The great lamp, lit: its flame, the light it casts and the beam over the valley."""
    x, z = land.LAMP; y = 6.4; where = group('lantern'); k = kit.Kit(); k.turned([(0, 0), (.34, .3), (.29, .8), (.1, 1.4), (0, 1.75)], 'glow', sides=24); o = k.object('wick'); [c.objects.unlink(o) for c in list(o.users_collection)]; where.objects.link(o); o.data.materials.clear(); o.data.materials.append(burning('wick', 5.)); o.location = bl(x, y - 1.2, z); o.visible_shadow = False
    d = bpy.data.lights.new('wick', 'POINT'); d.energy = 1500; d.color = (1, .6, .24); d.shadow_soft_size = .3; q = bpy.data.objects.new('wick light', d); q.location = bl(x, y, z); where.objects.link(q)
    k = kit.Kit(); k.turned([(.55, 0), (1.3, 40)], 'glow', sides=40); b = k.object('beam'); [c.objects.unlink(b) for c in list(b.users_collection)]; where.objects.link(b); b.location = bl(x, y + 1.2, z); b.visible_shadow = b.visible_diffuse = b.visible_glossy = False; m = bpy.data.materials.new('beam'); m.use_nodes = True; t = m.node_tree; n, l = t.nodes, t.links; n.clear(); out = n.new('ShaderNodeOutputMaterial'); e, c, add = n.new('ShaderNodeEmission'), n.new('ShaderNodeBsdfTransparent'), n.new('ShaderNodeAddShader'); face = n.new('ShaderNodeLayerWeight'); face.inputs[0].default_value = .5; inv = n.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1; l.new(face.outputs['Facing'], inv.inputs[1]); p = n.new('ShaderNodeMath'); p.operation = 'POWER'; p.inputs[1].default_value = 4; l.new(inv.outputs[0], p.inputs[0]); s = n.new('ShaderNodeMath'); s.operation = 'MULTIPLY'; s.inputs[1].default_value = .55; l.new(p.outputs[0], s.inputs[0]); e.inputs[0].default_value = (1, .7, .32, 1); l.new(s.outputs[0], e.inputs[1]); l.new(e.outputs[0], add.inputs[0]); l.new(c.outputs[0], add.inputs[1]); l.new(add.outputs[0], out.inputs[0]); b.data.materials.clear(); b.data.materials.append(m)
    return [o, q, b]


def after_dark(made):
    """The lamps and fires of the evening, and the coloured lights of the stage and the arena."""
    where = group('lamps')
    def lamp(x, y, z, watts, colour, r=.05, to=None, wide=1.):
        d = bpy.data.lights.new('lamp', 'SPOT' if to else 'POINT'); d.energy = watts; d.color = colour; d.shadow_soft_size = r
        if to: d.spot_size = wide; d.spot_blend = .6
        o = bpy.data.objects.new('lamp', d); o.location = bl(x, y, z); where.objects.link(o)
        if to: o.rotation_euler = (bl(*to) - bl(x, y, z)).to_track_quat('-Z', 'Y').to_euler()
    for kind, x, y, z, size in marks(made):
        if kind == 'flame': lamp(x, y + .3 * size + .12, z, 26 * size ** 1.6, (1, .47, .14), .1 * size)
        elif kind == 'lamp': lamp(x, y - .06, z, 9 * size, (1, .72, .38), .04)
    def spot(id):
        at = land.PLACES[id]; a = land.facing(at); s = land.SIZE.get(id, 1); c, n = math.cos(a), math.sin(a); return lambda x, y, z: (at[0] + (x * c + z * n) * s, y * s, at[1] + (-x * n + z * c) * s)
    p = spot('pronites')
    for x, tx, c in ((-2.8, -1.2, (1, .2, .55)), (-1.4, .4, (.35, .4, 1)), (0, 0, (1, .85, .7)), (1.4, -.4, (.6, .25, 1)), (2.8, 1.3, (.15, .7, 1))): lamp(*p(x, 3.7, .75), 150, c, .05, p(tx, .6, -.6), 1.1)
    for x, c in ((-3, (1, .2, .6)), (-1, (.45, .3, 1)), (1, (.2, .55, 1)), (3, (.8, .25, 1))): lamp(*p(x, 3.6, 1), 110, c, .05, p(x * .8, 0, 4.4), 1.1)
    p = spot('events')
    for a in (.9, 2.2, 4.1, 5.4): lamp(*p(math.sin(a) * 3.6, 3.7, math.cos(a) * 3.6), 210, (1, .95, .86), .12, p(0, 0, 0), 1.3)
    for x, z, w in ((0, 5.6, 45), (-3.4, 4.0, 26), (3.4, 4.0, 26)): lamp(x, .25, z - 3.5 + 1.2, w, (1, .76, .46), .1, (x * .7, 3.4, -3.5), 1.5)
    lamp(18.9 + 2.4, .2, 10.6, 60, (1, .7, .3), .1, (18.9, 3.4, 8), 1.5); lamp(18.9 - 2.6, .2, 10.4, 60, (1, .7, .3), .1, (18.9, 3.4, 8), 1.5)
    x, z = land.LAMP; lamp(x + 2.6, 1.4, z + 3, 45, (1, .74, .42), .1, (x, 4, z), 1.2)
    tx, tz, _, ty = land.PADS['temple']; lamp(tx - 2.6, ty + .3, tz + 3.4, 60, (1, .66, .3), .1, (tx, ty + 2, tz), 1.4)


def look(eye, to, fov, size):
    """Points the scene's camera like the website's: `fov` is the angle from top to bottom."""
    s = bpy.context.scene; o = s.camera
    if not o: c = bpy.data.cameras.new('camera'); o = bpy.data.objects.new('camera', c); s.collection.objects.link(o); s.camera = o
    c = o.data; c.sensor_fit = 'VERTICAL'; c.angle = math.radians(fov); c.clip_end = 900; c.clip_start = .05; o.location = bl(*eye); [setattr(f, 'rotation_euler', (0, 0, math.atan2(eye[0] - f.location.x, eye[2] + f.location.y))) for f in (bpy.data.collections['flames'].objects if 'flames' in bpy.data.collections else ())]; o.rotation_euler = (bl(*to) - bl(*eye)).to_track_quat('-Z', 'Y').to_euler(); s.render.resolution_x, s.render.resolution_y = size; return o


def overview(aspect):
    fit = min(125, max(78, 39.5 / (math.tan(math.radians(11)) * aspect))); rest = -4.2 if aspect < 1 else -2.5; return (0, math.sin(.72) * fit, rest + math.cos(.72) * fit), (0, 0, rest), 22


def lay_land():
    where = group('land'); soil = ground_material(); x0, x1, z0, z1 = NEAR; inside = lambda x, z: (x > x0 + .5) & (x < x1 - .9) & (z > z0 + .5) & (z < z1 - .9)
    for o in (grid('near', NEAR, .15), grid('far', FAR, .55, lambda x, z: ~inside(x, z))): o.data.materials.append(soil); where.objects.link(o)
    for make in (sea, river, pond): where.objects.link(make())
    return where


def everything(day=True, trees=True, people=True):
    s = fresh(); lay_land(); made = village(group('buildings'))
    if trees: plant(group('growth'))
    if people: made['move'] = crowd.populate(group('people'), crowd.material(), 0 if people == 'near' else 1); made['move'](0)
    sky(day); haze(s)
    if not day: after_dark(made)
    return s, made
