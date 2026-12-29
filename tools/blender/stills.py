"""
Photographs what the pages show: stills.py <icons|cards|day|night> [name ...]
  icons  every building on its own, on a clear background      cards  a thing for each kind of event, on a plinth
  valley  the mountains behind every page      day, night  the wide pictures at the top of the pages, from the whole scene
Writes PNGs to ~/.cache/xpecto-3d/work/stills; pack.py stills turns them into public/village.
"""
import math, os, pathlib, sys, time
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import bmesh, bpy
import numpy as np
from mathutils import Matrix, Vector
import buildings, kit, land, scene, surfaces
from kit import Kit, TAU, around

OUT = scene.WORK / 'stills'; MODELS = pathlib.Path.home() / '.cache/xpecto-3d/model'; bl = scene.bl; sin, cos, pi = math.sin, math.cos, math.pi


def frame(objects, size, tilt=.52, turn=.5, fov=20, room=.95):
    """A camera from which `objects` just fill the picture."""
    s = bpy.context.scene; bpy.context.view_layer.update(); points = [o.matrix_world @ v.co for o in objects if o.type == 'MESH' for v in list(o.data.vertices)[::max(1, len(o.data.vertices) // 6000)]]; back = Vector((-sin(turn) * cos(tilt), -cos(turn) * cos(tilt), sin(tilt))); right = Vector((cos(turn), -sin(turn), 0)); up = back.cross(right); half = math.tan(math.radians(fov / 2)); middle = sum(points, Vector()) / len(points); far = 30.
    for _ in range(12):
        eye = middle + back * far; seen = [((p - eye).dot(right) / -(p - eye).dot(back), (p - eye).dot(up) / -(p - eye).dot(back)) for p in points]; x0, x1, y0, y1 = min(a for a, _ in seen), max(a for a, _ in seen), min(b for _, b in seen), max(b for _, b in seen); middle += right * (x0 + x1) / 2 * far + up * (y0 + y1) / 2 * far; far *= max((x1 - x0) / (size[0] / max(size)), (y1 - y0) / (size[1] / max(size))) / 2 / half / room
    c = bpy.data.cameras.new('camera'); o = bpy.data.objects.new('camera', c); s.collection.objects.link(o); s.camera = o; c.sensor_fit = 'AUTO'; c.angle = math.radians(fov); c.clip_end = 1000; m = Matrix((right, up, back)).transposed().to_4x4(); m.translation = middle + back * far; o.matrix_world = m; s.render.resolution_x, s.render.resolution_y = size


def studio():
    """Sunlight from the left with an open sky, and nothing behind."""
    s = scene.fresh(); scene.sky(True); s.render.film_transparent = True; s.render.image_settings.color_mode = 'RGBA'; s.cycles.samples = 160; s.view_settings.exposure = .5; s.view_settings.look = 'AgX - Punchy'; return s


def shoot(name): s = bpy.context.scene; OUT.mkdir(exist_ok=True); s.render.filepath = str(OUT / f'{name}.png'); bpy.ops.render.render(write_still=True); print(name, flush=True)


def rounded(mesh, soft):
    """Rounds the edges of every part of `mesh` by `soft`, or less where the part is thin."""
    m = bmesh.new(); m.from_mesh(mesh); bmesh.ops.remove_doubles(m, verts=m.verts, dist=.0004); left = set(m.verts); parts = []
    while left:
        part, stack = [], [left.pop()]
        while stack:
            v = stack.pop(); part.append(v)
            for e in v.link_edges:
                w = e.other_vert(v)
                if w in left: left.discard(w); stack.append(w)
        parts.append(part)
    for part in parts:
        thin = min(max(v.co[i] for v in part) - min(v.co[i] for v in part) for i in range(3)); edges = list({e for v in part for e in v.link_edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > .6})
        if edges and thin > .003: bmesh.ops.bevel(m, geom=edges, offset=min(soft, thin * .3), offset_type='OFFSET', segments=4, profile=.5, affect='EDGES', clamp_overlap=True)
    m.to_mesh(mesh); m.free(); mesh.polygons.foreach_set('use_smooth', np.ones(len(mesh.polygons), bool))


def put(k, name, at=(0, 0, 0), size=1., turn=0., soft=0., tip=0.):
    """Stands what `k` has built at `at`. `soft` rounds its edges."""
    o = k.object(name); bpy.context.scene.collection.objects.link(o) if not o.users_collection else None; o.location = bl(*at); o.scale = [size] * 3; o.rotation_euler = (tip, 0, turn)
    if soft: rounded(o.data, soft); o.modifiers.new('even', 'WEIGHTED_NORMAL').keep_sharp = True
    return o


def curve(points, steps=8):
    """More points along a smooth line through `points`."""
    p = [Vector(q) for q in (points[0], *points, points[-1])]; out = []
    for a, b, c, d in zip(p, p[1:], p[2:], p[3:]):
        for i in range(steps): t = i / steps; out.append(tuple(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)))
    return [*out, tuple(points[-1])]


def icons(only):
    for id, make in buildings.BUILDINGS.items():
        if only and id not in only: continue
        s = studio(); k = Kit(); moving = make(k) or {}; body = put(k, id); all_ = [body]
        for name, (m, at) in moving.items(): o = put(m, f'{id}-{name}', at); all_.append(o)
        frame(all_, (840, 840), turn=-.5); shoot(f'icon-{id}')


def asset(name, wide, at, turn=0., only=None, lean=(0, 0), within=None):
    """A downloaded object, `wide` across its longest side, standing on `at`. `only` picks parts by name, `within` picks points."""
    with bpy.data.libraries.load(str(MODELS / name / f'{name}.blend')) as (a, b): b.objects = a.objects
    parts = [o for o in b.objects if o and o.type == 'MESH' and (not only or any(w in o.name for w in only))]
    for o in parts: bpy.context.scene.collection.objects.link(o)
    if within:
        for o in parts: m = bmesh.new(); m.from_mesh(o.data); bmesh.ops.delete(m, geom=[v for v in m.verts if not within(v.co)], context='VERTS'); m.to_mesh(o.data); m.free()
    bpy.context.view_layer.update(); tip = Matrix.Rotation(lean[0], 4, 'X') @ Matrix.Rotation(lean[1], 4, 'Y'); points = [o.matrix_world @ v.co for o in parts for v in o.data.vertices]; span = [max(p[i] for p in points) - min(p[i] for p in points) for i in range(3)]; points = [tip @ p for p in points]
    low, high = (Vector([pick(p[i] for p in points) for i in range(3)]) for pick in (min, max)); spin = Matrix.Translation(bl(*at)) @ Matrix.Rotation(turn, 4, 'Z') @ Matrix.Scale(wide / max(span), 4) @ Matrix.Translation(-Vector(((low.x + high.x) / 2, (low.y + high.y) / 2, low.z))) @ tip
    for o in parts:
        if o.parent not in parts: o.matrix_world = spin @ o.matrix_world
    return parts


def plinth():
    k = Kit(); k.turned([(1.42, 0), (1.42, .1), (1.3, .16), (1.3, .3), (0, .3)], 'stone', sides=8).turned([(1.24, .3), (1.24, .37), (1.18, .4), (0, .4)], 'darkwood', sides=8).turned([(1.245, .325), (1.255, .345), (1.245, .365)], 'gold', sides=8); return k


def drone(k):
    k.box(.5, .16, .34, 'paint', 0, .5, 0, '#e9ebee', taper=.8).box(.3, .05, .24, 'paint', 0, .66, 0, '#23272e').cyl(.09, .1, 'paint', 0, .38, .14, '#17191d', 16).cyl(.05, .03, 'glass', 0, .42, .22, sides=16, rx=pi / 2)
    for x in (-1, 1):
        for z in (-1, 1): k.beam((x * .18, .57, z * .12), (x * .68, .63, z * .55), .06, 'paint', '#23272e').cyl(.07, .13, 'sheet', x * .68, .6, z * .55, '#b9bec6', 16).turned([(.36, .745), (.37, .75), (0, .755)], 'glass', x * .68, 0, z * .55, sides=30).box(.03, .03, .03, 'glow', x * .7, .57, z * .57, '#ff3322' if x < 0 else '#3cff7a'); [k.box(.66, .012, .05, 'paint', x * .68, .75, z * .55, '#e2471f', x + z + .5)]
        k.pipe([(x * .2, .5, -.12), (x * .3, .2, -.2), (x * .3, .2, .26), (x * .2, .5, .16)], .016, 'paint', '#23272e')


def robot(k):
    white, dark, blue = '#e8eaed', '#1d2127', '#2c5fa8'
    for x in (-1, 1): k.box(.26, .14, .42, 'paint', x * .24, 0, .05, dark).cyl(.07, .3, 'sheet', x * .24, .14, 0, '#8d949e').cyl(.1, .2, 'paint', x * .24, .2, 0, white, 18).cyl(.1, .12, 'sheet', x * .5, .86, 0, '#8d949e', 18, rz=pi / 2).beam((x * .55, .86, 0), (x * .66, .56, .16), .1, 'paint', white).beam((x * .66, .56, .16), (x * .56, .5, .46), .085, 'paint', dark); [k.beam((x * .56 + d, .5, .46), (x * .56 + d * 1.5, .52, .6), .03, 'sheet', '#8d949e') for d in (-.045, .045)]
    k.box(.8, .6, .46, 'paint', 0, .4, 0, white, taper=1.12).box(.52, .34, .02, 'paint', 0, .54, .245, dark).box(.4, .2, .02, 'screen', 0, .62, .252, '#38c8ff').box(.82, .07, .48, 'paint', 0, .46, 0, blue).cyl(.09, .1, 'sheet', 0, 1.0, 0, '#8d949e').box(.62, .42, .44, 'paint', 0, 1.1, 0, white, taper=.94).box(.5, .26, .02, 'paint', 0, 1.18, .215, dark)
    for x in (-1, 1): k.cyl(.065, .02, 'glow', x * .12, 1.31, .222, '#7fe4ff', 24, rx=pi / 2).cyl(.06, .06, 'paint', x * .31, 1.31, 0, blue, 18, rz=pi / 2)
    k.beam((.2, 1.5, 0), (.24, 1.78, 0), .02, 'sheet').turned([(sin(a * pi / 8) * .05, .05 - cos(a * pi / 8) * .05) for a in range(9)], 'glow', .24, 1.75, 0, '#ff4a2e', 14)


def buggy(k):
    red, dark = '#c3281e', '#17191d'; k.box(.62, .1, 1.5, 'paint', 0, .24, 0, dark); k.prism([(-.8, .3), (.82, .3), (.86, .4), (.3, .5), (.1, .72), (-.35, .72), (-.6, .52), (-.8, .5)], .5, 'paint', -.0, 0, 0, red, ry=-pi / 2)
    k.box(.36, .16, .34, 'glass', 0, .56, -.02, taper=.7).box(.9, .035, .3, 'paint', 0, .86, -.78, dark, rx=-.16); [k.beam((x * .2, .5, -.66), (x * .24, .86, -.76), .035, 'paint', dark) for x in (-1, 1)]; k.box(.84, .04, .24, 'paint', 0, .24, .92, dark).box(.24, .24, .01, 'paint', 0, .585, .43, '#f1efe8', rx=-1.15).beam((.16, .7, -.3), (.2, 1.15, -.4), .012, 'paint', dark)
    for x in (-1, 1):
        for z in (-.55, .6): k.beam((x * .22, .3, z), (x * .5, .27, z), .06, 'sheet', '#8d949e')
        k.box(.02, .05, .7, 'paint', x * .255, .42, 0, '#f1efe8')


def trophy(k):
    k.turned([(.42, 0), (.42, .14), (.36, .18), (.36, .3), (0, .3)], 'darkwood', sides=32).turned([(.3, .3), (.28, .36), (.12, .44), (.07, .56), (.1, .62), (.07, .68), (.16, .78), (.42, .98), (.54, 1.28), (.58, 1.62), (.62, 1.66), (.57, 1.66), (.5, 1.3), (.36, 1.02), (0, .86)], 'gold', sides=48).box(.34, .1, .02, 'gold', 0, .19, .36)
    for s in (-1, 1): k.pipe(curve([(s * x, y, 0) for x, y in ((.52, 1.5), (.74, 1.55), (.88, 1.42), (.86, 1.2), (.7, 1.04), (.48, 1.06))]), .035, 'gold', sides=14)
    star = [(sin(i * pi / 5) * (.2 if i % 2 == 0 else .085), 1.3 + cos(i * pi / 5) * (.2 if i % 2 == 0 else .085)) for i in range(10)]; k.prism(star[::-1], .05, 'gold', 0, 0, .53)


def bridge(k):
    red = '#a8281f'; k.box(2.3, .06, .56, 'planks', 0, .42, 0)
    for z in (-.3, .3):
        k.beam((-1.15, .42, z), (1.15, .42, z), .06, 'paint', red); tops = [(-.86 + i * .43, .42 + .5 * sin((i + 1) / 6 * pi) + .14, z) for i in range(5)]; line = [(-1.15, .42, z), *tops, (1.15, .42, z)]
        for a, b in zip(line, line[1:]): k.beam(a, b, .06, 'paint', red)
        for i, (x, y, _) in enumerate(tops): k.beam((x, .42, z), (x, y, z), .035, 'paint', red).beam((x, y, z), (x + (.43 if i < 2 else -.43 if i > 2 else 0), .42, z), .03, 'paint', red)
    for i in range(1, 4): x, y = -.86 + i * .43, .42 + .5 * sin((i + 1) / 6 * pi) + .14; k.beam((x, y, -.3), (x, y, .3), .035, 'paint', red)
    for x in (-1.0, 1.0): k.box(.26, .42, .7, 'stacked', x, 0, 0)


def chip(k):
    k.box(1.7, .06, 1.7, 'paint', 0, 0, 0, '#0c4a34').box(1.05, .16, 1.05, 'paint', 0, .1, 0, '#15171b').box(.7, .03, .7, 'sheet', 0, .26, 0, '#9ba3ad')
    for i in range(8):
        for ry in range(4):
            with k.put(0, 0, 0, ry * pi / 2): k.box(.05, .03, .26, 'gold', -.42 + i * .12, .08, .62); k.box(.018, .008, .16, 'gold', -.42 + i * .12, .062, .77)


def cards(only):
    def card(name, make):
        if only and name not in only: return
        s = studio(); base = plinth(); put(base, 'plinth'); make(); surfaces.lamps(5, 2.); frame([o for o in s.objects if o.type == 'MESH'], (840, 840), .42, .5, room=.94); shoot(f'card-{name}')
    top = .4; made = lambda draw, size, at=(0, top, 0), turn=0., soft=0.: lambda: (lambda k: (draw(k), put(k, draw.__name__, at, size, turn, soft)))(Kit())
    card('aerial', made(drone, 1.45, (0, top + .12, 0), .3, .02)); card('robotics', made(robot, 1.12, turn=-.12, soft=.06)); card('racer', lambda: (made(buggy, 1.2, turn=.7, soft=.03)(), wheels()))
    card('general', made(trophy, 1.05)); card('design', made(bridge, .98, turn=.25)); card('ai', lambda: (made(chip, 1.12, (0, top, 0), .25, .012)(), put(Kit().text('AI', .5, 'glow', 0, -.17, 0, '#2fb8ff', .03), 'letters', (0, top + .33, 0), 1.12, .25, tip=-pi / 2)))
    card('chess', lambda: chess()); card('coding', lambda: (asset('classic_laptop', 1.75, (0, top, 0), -.45), put(code(), 'code', (0, top, 0), 1, -.45))); card('gaming', lambda: asset('gamepad', 2.0, (0, top, 0), .3, lean=(.5, 0), within=lambda p: p.y < -.156))
    card('football', lambda: asset('football', 1.45, (0, top, 0), .4, only=['inflated'])); card('electronics', lambda: asset('circuit_board', 1.8, (0, top, 0), .35, lean=(.3, 0))); card('business', lambda: asset('CashRegister_01', 1.6, (0, top, 0), -.4))
    card('debug', lambda: (asset('rubber_duck_toy', 1.25, (-.12, top, -.1), -.5), asset('magnifying_glass_01', 1.35, (.5, top, .5), .55, lean=(-.12, .2)))); card('quiz', lambda: (asset('book_encyclopedia_set_01', 1.15, (-.1, top, -.2), .35, only=[f'book{i:02}' for i in range(9, 19)]), asset('lightbulb_01', .8, (.5, top, .62), .4)))


def code():
    """What the laptop shows: lines of a program, coloured as an editor does."""
    import random
    rnd = random.Random(27); k = Kit(); k.box(1.22, .86, .002, 'paint', 0, .3, -.5555, '#0b1322')
    for row in range(11):
        x = -.55 + (0, 1, 1, 2, 2, 3, 2, 1, 1, 2, 0)[row] * .09; y = 1.09 - row * .072
        for tint in rnd.sample(('#ff9d4d', '#6fd3ff', '#b7f07a', '#f4f6ff', '#e58bff'), rnd.randint(2, 4)):
            wide = rnd.uniform(.07, .24)
            if x + wide > .56: break
            k.box(wide, .03, .002, 'glow', x + wide / 2, y, -.553, tint); x += wide + .035
    return k


def wheels():
    """Four tyres with bright rims for the buggy, which is turned by .7 and 1.2 times its size."""
    for x in (-1, 1):
        for z in (-.55, .6):
            k = Kit(); k.turned([(.17, -.1), (.27, -.11), (.3, -.07), (.3, .07), (.27, .11), (.17, .1)], 'paint', tint='#141518', sides=40).turned([(.175, -.09), (.15, -.02), (.05, -.05), (0, -.05)], 'sheet', tint='#c9ced6', sides=30).turned([(0, .05), (.05, .05), (.15, .02), (.175, .09)], 'sheet', tint='#c9ced6', sides=30)
            for a in around(30): k.box(.045, .2, .02, 'paint', sin(a) * .302, -.1, cos(a) * .302, '#0d0e10', a)
            for a in around(6): k.box(.03, .16, .14, 'sheet', sin(a) * .08, -.055, cos(a) * .08, '#c9ced6', a)
            o = k.object('wheel'); bpy.context.scene.collection.objects.link(o) if not o.users_collection else None; o.matrix_world = Matrix.Translation(bl(0, .4, 0)) @ Matrix.Rotation(.7, 4, 'Z') @ Matrix.Scale(1.2, 4) @ Matrix.Translation(bl(x * .56, .3, z)) @ Matrix.Rotation(pi / 2, 4, 'Y')


def chess():
    """Three pieces of the set, much larger than life, on a corner of the board."""
    parts = asset('chess_set', 1., (0, 0, 0)); names = [o.name for o in parts]; print(names[:40]); keep = {}
    for want, at, turn in (('king_white', (0, .47, -.25), .4), ('knight_black', (.55, .47, .4), 2.6), ('queen_black', (-.6, .47, .15), 0), ('pawn_white', (-.05, .47, .72), 0)):
        o = next((o for o in parts if want.split('_')[0] in o.name.lower() and want.split('_')[1] in o.name.lower()), None)
        if o: keep[o] = (at, turn)
    size = 1.5 / max(o.dimensions.z for o in keep)
    for o in parts:
        if o not in keep: bpy.data.objects.remove(o); continue
        at, turn = keep[o]; o.parent = None; low = min((o.matrix_world @ Vector(c)).z for c in o.bound_box); m = o.matrix_world.copy(); mid = sum((m @ Vector(c) for c in o.bound_box), Vector()) / 8; o.matrix_world = Matrix.Translation(bl(*at)) @ Matrix.Rotation(turn, 4, 'Z') @ Matrix.Scale(size, 4) @ Matrix.Translation((-mid.x, -mid.y, -low)) @ m
    k = Kit(); [k.box(.42, .07, .42, 'planks', (i - 1.5) * .42, 0, (j - 1.5) * .42, '#e6cfa4' if (i + j) % 2 else '#5a3218') for i in range(4) for j in range(4)]; put(k, 'board', (0, .4, 0), 1, .2)


def hang(o, day):
    """Puts the photographs of pack.py into the gallery's frames, once there are some."""
    file = land.SITE / 'public/village/world/prints.avif'
    if not file.exists(): return
    m = bpy.data.materials.new('photographs'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; skin = n['Principled BSDF']; pic = n.new('ShaderNodeTexImage'); pic.image = bpy.data.images.load(str(file)); l.new(pic.outputs[0], skin.inputs['Base Color']); l.new(pic.outputs[0], skin.inputs['Emission Color']); skin.inputs['Emission Strength'].default_value = .15 if day else 1.1; skin.inputs['Roughness'].default_value = .35
    for i in range(len(o.data.materials)): o.data.materials[i] = m


def wide(day, only):
    s, made = scene.everything(day, people='near'); s.render.film_transparent = False; s.cycles.samples = int(os.environ.get('SAMPLES', 112 if day else 220)); places = {**land.PLACES, 'lamp': land.LAMP}; scene.flames(made); s.render.image_settings.color_mode = 'RGB'; hang(made['gallery-prints'], day)
    for id, at in places.items():
        if id == 'home' or (only and id not in only): continue
        high = max(v.co.z for v in made[id].data.vertices) * made[id].scale.x; foot = 1.05 if id == 'lamp' else 0; turn = land.facing(at) * .55 + .12 if id != 'lamp' else .1; pitch = .3; far = 15.5 + high * .7; look = Vector((at[0], foot + high * .46, at[1])); eye = look + Vector((sin(turn) * cos(pitch), sin(pitch), cos(turn) * cos(pitch))) * far
        scene.look(eye, look, 30, (2100, 756)); c = s.camera.data; c.shift_x = -.235; c.sensor_fit = 'HORIZONTAL'; c.angle_x = 2 * math.atan(math.tan(math.radians(15)) * 2100 / 756)
        # Leave out what stands between the camera and the building.
        away = []
        for other, o in made.items():
            if other in places and hasattr(o, 'hide_render'): q = places[other]; front = (q[0] - at[0]) * sin(turn) + (q[1] - at[1]) * cos(turn); hide = other != id and (front >= 3 or (id == 'workshops' and other == 'home')); o.hide_render = hide; [setattr(child, 'hide_render', hide) for child in o.children]; away.append((q, max(o.dimensions[:2]) * .5)) if hide else None
        # Their guests and fires go with them.
        for o in (*bpy.data.collections['people'].objects, *bpy.data.collections['flames'].objects): o.hide_render = any(math.hypot(o.location.x - q[0], -o.location.y - q[1]) < r for q, r in away)
        for o in bpy.data.collections['growth'].objects: p = o.location; d = Vector((p.x - eye.x, -p.y - eye.z)); way = Vector((look.x - eye.x, look.z - eye.z)); t = d.dot(way) / way.length_squared; o.hide_render = 0 < t < .86 and abs(d.x * way.y - d.y * way.x) / way.length < 5.2 and max(o.dimensions) > 1.6
        lit = scene.lantern() if id == 'lamp' and not day else None; shoot(f'{"day" if day else "night"}-{id}')
        if lit: [bpy.data.objects.remove(o) for o in lit]


def valley():
    """The mountains and forests behind every page, without a sky."""
    s, made = scene.everything(True, people=False); s.render.film_transparent = True; s.render.image_settings.color_mode = 'RGBA'; s.cycles.samples = 144
    for o in s.objects:
        if o.type == 'MESH' and (o.name in land.PLACES or o.name.split('-')[0].split('/')[0] in (*land.PLACES, 'lamp', 'square', 'shore')): o.hide_render = True
    scene.look(Vector((-6, 12, 40)), Vector((-6, 25, -60)), 35, (2600, 1060)); shoot('valley')


if __name__ == '__main__':
    what, *only = sys.argv[sys.argv.index('--') + 1:]; t = time.time()
    if what == 'icons': icons(only)
    elif what == 'cards': cards(only)
    elif what == 'valley': valley()
    else: wide(what == 'day', only)
    print(what, 'done', round(time.time() - t, 1))
