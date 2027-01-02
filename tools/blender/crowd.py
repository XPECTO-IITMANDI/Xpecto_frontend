"""Who stands, sits, walks and dances where. The website and the film place people from this same list."""
import json, math, pathlib, random
import numpy as np
import land

WORK = pathlib.Path.home() / '.cache/xpecto-3d/work'
SCALE = .436  # Units per metre for people, a little larger than life so that they can be seen from above.
LADIES, MEN = ['salwar', 'jumper', 'tee', 'skirt'], ['polo', 'overalls', 'stripes', 'jacket', 'pullover', 'capped']
TOPS = ['#b3292e', '#d9822b', '#e0b23c', '#2f7d5b', '#1f6f8f', '#2f4f9d', '#6a3d8f', '#b8447a', '#e8e2d4', '#30343c', '#7f9b52', '#c65f43', '#8fb7cf', '#f0c9b0']
BOTTOMS = ['#2b3038', '#3c4a63', '#5a4636', '#6b6a5a', '#23262b', '#7a5c3d', '#4a3550', '#2f4a44']
FESTIVE = [('#a3192f', '#7d1428'), ('#1f6b4a', '#a3192f'), ('#d19a22', '#5a1f5c'), ('#7d1f5a', '#1f5a6b'), ('#e6dcc4', '#8f1d2c'), ('#c4501c', '#1f4f3c')]


def layout(seed=12):
    rnd = random.Random(seed); people = []
    def add(clip, x, z, turn, y=None, who=None, seat=None, size=None, top=None, bottom=None, path=None, ring=None):
        who = who or rnd.choice([w for w in LADIES + MEN if seat is None or w != 'skirt']); s = SCALE * (size or rnd.uniform(.94, 1.06)); y = float(land.height(x, z)) if y is None else y
        if seat is not None: y = seat - {'sit1': .36, 'sit2': .32, 'sit3': .34, 'ground': .02}[clip] * s
        people.append(dict(who=who, clip=clip, phase=round(rnd.random(), 3), at=[round(float(v), 3) for v in (x, y, z)], turn=round(turn, 3), size=round(s, 4), top=top or rnd.choice(TOPS), bottom=bottom or rnd.choice(BOTTOMS), skin=round(rnd.uniform(.72, 1.12), 2), **({'path': path} if path else {}), **({'ring': ring} if ring else {})))
    def spot(id):
        at = land.PLACES.get(id, land.LAMP); a = land.facing(at) if id in land.PLACES else 0; s = land.SIZE.get(id, 1); c, n = math.cos(a), math.sin(a)
        return lambda x, z, turn=0, y=0: dict(x=at[0] + (x * c + z * n) * s, z=at[1] + (-x * n + z * c) * s, turn=a + turn, y=y * s)
    def toward(ax, az, bx, bz): return math.atan2(bx - ax, bz - az)
    # Nati: a ring of dancers round the fire, men and women by turns.
    count = 24; x0, z0 = land.SQUARE
    for i in range(count): a = i / count * math.tau; top, bottom = FESTIVE[i % len(FESTIVE)]; add(f'dance{1 + i % 2}', x0 + math.sin(a) * 3.7, z0 + math.cos(a) * 2.35, a + math.pi, .02, who='dancer-m' if i % 2 else 'dancer-f', top='#e3d9c3' if i % 2 else top, bottom='#4a4640' if i % 2 else bottom, ring=round(a, 4)); people[-1]['phase'] = round((i % 4) * .02, 3)
    for a in (.75, 2.45, 3.9, 5.5): add('drum' if a < 5 else 'clap', x0 + math.sin(a) * 4.9, z0 + math.cos(a) * 3.05, a + math.pi, .02, who=rnd.choice(['dancer-m', 'capped']), top=rnd.choice(['#a3192f', '#d19a22']))
    # The concert: a crowd before the stage and a band on it.
    p = spot('pronites')
    for i in range(170):
        x, z = rnd.uniform(-3.3, 3.3), 3.05 + rnd.random() ** 1.4 * 2.7; q = p(x, z, math.pi + rnd.uniform(-.25, .25) - x * .06)
        if any(math.hypot(q['x'] - o['at'][0], q['z'] - o['at'][2]) < .27 for o in people): continue
        if float(land.stream(q['x'], q['z'])[0]) < 2: continue
        add(rnd.choice(['cheer', 'wave', 'clap', 'dance3', 'dance4', 'cheer', 'photo', 'clap']), **q)
    for clip, x, z, who in (('dance4', 0, .12, 'jacket'), ('chat', -1.7, .1, 'jumper'), ('wave', 1.62, .1, 'pullover'), ('drum', 0, -1.95, 'stripes'), ('stir', 1.9, -1.55, 'tee')): q = p(x, z, y=.62 + (.22 if clip == 'drum' else 0)); add(clip, **q, who=who)
    # The arena's stands.
    p, a0, a1 = spot('events'), .5, math.tau - .5; taken = []
    for _ in range(400):
        i = rnd.randrange(7); r = 2.15 + .24 * (i + .62); t = rnd.uniform(a0 + .12, a1 - .12); block = (t - a0) / (a1 - a0) * 6 % 1
        if block < .1 or block > .9 or any(j == i and abs(t - u) * r < .24 for j, u in taken): continue
        taken.append((i, t)); q = p(math.sin(t) * r, math.cos(t) * r, t + math.pi); q.pop('y')
        if rnd.random() < .16: add(rnd.choice(['cheer', 'clap', 'wave']), **q, y=.34 + .17 * i + .02)
        else: add(rnd.choice(['sit1', 'sit2', 'sit3']), **q, seat=.34 + .17 * i + .08)
        if len(taken) > 52: break
    # Kitchen: cooks at the cauldrons, guests at the tables.
    p = spot('mess')
    for x, z, s in ((-2.3, 1.25, 1), (-1.2, 1.55, 1.12), (-.1, 1.3, 1)): add('stir', **p(x, z - .5 * s, 0, .1), who=rnd.choice(['polo', 'overalls', 'capped']), top='#e8e2d4')
    for x, z, ry in ((1.5, 1.35, .1), (2.6, 2.4, -.15), (.75, 2.65, .05), (-1.9, 2.75, -.1)):
        for sx in (-.22, .22):
            for side in (-1, 1):
                if rnd.random() < .25: continue
                dx, dz = sx, side * .42; q = p(x + dx * math.cos(ry) + dz * math.sin(ry), z - dx * math.sin(ry) + dz * math.cos(ry), ry + (0 if side < 0 else math.pi)); q.pop('y'); add(rnd.choice(['sit1', 'sit2', 'sit3']), **q, seat=.3)
    for x in (-1.9, -.7, .1): add(rnd.choice(['talk', 'wait', 'chat']), **p(x, -.55, 0, .24), who=rnd.choice(['overalls', 'polo', 'jumper']))
    # Camp: friends round the fire.
    p = spot('accommodations')
    for a in (.4, 1.5, 2.5, 3.8, 4.9):
        for d in (-.16, .17):
            if rnd.random() < .7: x, z = .1 + math.sin(a) * 1.0 + math.cos(a) * d, .55 + math.cos(a) * 1.0 - math.sin(a) * d; q = p(x, z, a + math.pi); q.pop('y'); add(rnd.choice(['sit1', 'sit2', 'sit3']), **q, seat=.19)
    # The gate: helpers at the desks, a queue, and friends who have just arrived.
    p = spot('qrs')
    for s in (-1, 1): add('chat' if s < 0 else 'talk', **p(s * .82, .55, -s * .25, .06), who='polo', top='#1f6f8f')
    for i in range(5): add('wait' if i % 2 else 'listen', **p(-.75 - .05 * i, 1.75 + i * .42, math.pi + rnd.uniform(-.3, .3), .06 if i == 0 else 0))
    # The market: sellers behind the counters, buyers in front.
    p = spot('merchandise')
    for x, z, turn in ((-1.55, -2.2, 0), (1.55, -2.2, 0), (-3.0, .55, math.pi / 2), (3.0, .55, -math.pi / 2), (0, .2, 0)): add(rnd.choice(['talk', 'chat', 'wait']), **p(x, z, turn, .16 if x == 0 else .06))
    for x, z, turn in ((-1.9, -.95, math.pi), (-1.2, -.9, math.pi), (1.7, -.95, math.pi), (-1.75, .45, -math.pi / 2), (1.75, .3, math.pi / 2), (1.7, .85, math.pi / 2), (-.35, 1.4, math.pi), (.2, 1.35, math.pi), (.65, 1.5, math.pi + .4)): add(rnd.choice(['look', 'wait', 'listen', 'chat']), **p(x, z, turn, .06))
    # Workshop, photo house, altar, lookout, treasury.
    p = spot('workshops'); [add(c, **p(x, z, t, .06), who=w) for c, x, z, t, w in (('look', -1.2, 2.95, 2.4, 'overalls'), ('photo', -.7, 3.1, 2.8, 'tee'), ('chat', -2.75, 2.4, 1.4, 'stripes'), ('talk', 2.2, 1.35, .2, 'overalls'), ('listen', 2.75, 1.75, -1.9, 'salwar'))]
    p = spot('gallery'); [add(c, **p(x, z, t)) for c, x, z, t in (('look', -2.2, 3.4, math.pi), ('photo', -1.3, 3.5, math.pi), ('talk', 1.6, 3.5, 2.6), ('listen', 2.1, 3.35, 3.9), ('wait', 2.75, 3.4, math.pi))]
    p = spot('account'); [add(c, **p(x, z, t, .3)) for c, x, z, t in (('photo', .9, 1.75, math.pi + .45), ('wait', -1.1, 1.75, math.pi - .5))]
    p = spot('map'); [add(c, **p(x, z, t)) for c, x, z, t in (('look', -1.5, 3.1, math.pi), ('chat', -2.1, 3.15, 2.6), ('look', 1.2, 3.5, 2.5))]
    p = spot('sponsors'); [add(c, **p(x, z, t)) for c, x, z, t in (('photo', -.8, 3.7, math.pi + .1), ('wave', .3, 3.0, 0), ('talk', 2.6, 3.0, -1.2), ('listen', 2.15, 3.3, 1.9))]
    p = spot('team'); [add(c, **p(x, z, t)) for c, x, z, t in (('talk', -.6, 3.6, .8), ('listen', -.15, 3.9, 3.8), ('chat', 1.5, 3.6, .1))]
    p = spot('home'); [add(c, **p(x, z, t)) for c, x, z, t in (('talk', -2.9, 5.0, .9), ('listen', -2.5, 5.25, -2.2), ('chat', 2.7, 5.05, -.8), ('wait', 2.35, 5.3, 2.2), ('photo', .2, 6.0, math.pi))]
    # Friends chatting on the grass, and the beach.
    for x, z in ((-4.4, 11.9), (5.6, 12.2), (-15.8, 4.6), (-9.6, -7.4), (9.4, 1.6), (12.6, 11.4), (-22.4, -8.0), (-12.4, 12.9), (22.8, 3.6), (4.9, -9.8)):
        a = rnd.random() * math.tau; n = rnd.choice([2, 3, 3]); down = rnd.random() < .4
        for i in range(n):
            b = a + i / n * math.tau; u, v = x + math.sin(b) * .36, z + math.cos(b) * .36
            if down: add('ground', u + math.sin(b) * .12, v + math.cos(b) * .12, b + math.pi, seat=float(land.height(u, v)) + .02)
            else: add(['talk', 'listen', 'chat'][i], u, v, b + math.pi)
    for x, z, turn in ((-9.1, 22.3, .3), (-7.0, 23.0, .2), (13.0, 21.9, -.4), (15.0, 21.2, -.5), (10.6, 22.6, .1), (-12.6, 21.6, .3)): add('ground', x, z, turn, seat=float(land.height(x, z)) + .02)
    for x, z, turn, clip in ((7.7, 21.2, .1, 'wave'), (8.9, 22.5, 3.0, 'cheer'), (8.2, 21.0, .3, 'clap'), (-3.2, 21.9, .5, 'photo'), (3.4, 21.4, -.3, 'wave')): add(clip, x, z, turn)
    for x, z, turn, clip in ((-.4, 26.6, .3, 'wait'), (.35, 27.4, -2.6, 'chat'), (0, 30.1, 0, 'photo')): add(clip, x, z, turn, -.375)
    # Walkers go from door to door: out on the left side of the path and back on the other.
    doors = [d for d in land.PLACES if d not in ('home',)]
    def leave(id): line = [land.lane(land.PLACES[id], t) for t in np.linspace(.94, 0, 60)]; return [q for q in line if math.hypot((q[0] - x0) / 5.15, (q[1] - z0) / 3.2) > 1]
    for i in range(52):
        one = doors[i % len(doors)]; two = rnd.choice([d for d in doors if d != one]); a, b = leave(one), leave(two)[::-1]
        if len(a) < 3 or len(b) < 3: continue
        s, e = (math.atan2((q[0] - x0) / 5.15, (q[1] - z0) / 3.2) for q in (a[-1], b[0])); turn = (e - s + math.pi) % math.tau - math.pi; line = a + [[x0 + math.sin(s + turn * t) * 5.15, z0 + math.cos(s + turn * t) * 3.2] for t in np.linspace(0, 1, max(3, int(abs(turn) * 7)))[1:-1]] + b; line = np.array(line); step = np.gradient(line, axis=0); step /= np.linalg.norm(step, axis=1, keepdims=True) + 1e-9; side = np.stack([step[:, 1], -step[:, 0]], 1) * (.2 + .22 * rnd.random()); loop = np.concatenate([line + side, (line - side)[::-1]]); loop = smooth_loop(loop)
        clip = f'walk{1 + rnd.randrange(4)}'; add(clip, loop[0][0], loop[0][1], 0, path=[[round(float(x), 2), round(walk_height(x, z), 2), round(float(z), 2)] for x, z in loop])
    return people


def smooth_loop(p, gap=.55):
    """A closed path with evenly spaced points and rounded corners."""
    for _ in range(3): p = (np.roll(p, 1, 0) + 2 * p + np.roll(p, -1, 0)) / 4
    q = np.vstack([p, p[:1]]); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; n = max(8, int(s[-1] / gap)); t = np.linspace(0, s[-1], n, endpoint=False); return np.stack([np.interp(t, s, q[:, i]) for i in (0, 1)], 1)


def walk_height(x, z):
    """The ground, or the deck of the bridge over the river."""
    dx, dz = x - 21.5, z - .35; c, s = math.cos(.36), math.sin(.36); u, v = dx * c - dz * s, dx * s + dz * c
    return .15 if abs(u) < 2.9 and abs(v) < 1 else float(land.height(x, z))


# ---- Moving them, for the film. The website does the same on the graphics card.
def load(): z = np.load(WORK / 'cast.npz', allow_pickle=False); return {k: z[k] for k in z.files}


def pose(cast, who, clip, t):
    """Turn and place of every bone, for people who have done `clip` for `t` seconds: (N×3×3, N×3)."""
    c = list(cast['clips']).index(clip); a, n = cast['begin'][c], cast['count'][c]; f = (t * 15) % n; i = int(f); j = (i + 1) % n; w = f - i; q, r = cast['turns'][a + i], cast['turns'][a + j]; q = q * (1 - w) + np.where((q * r).sum(1, keepdims=True) < 0, -r, r) * w; q /= np.linalg.norm(q, axis=1, keepdims=True); x, y, z, s = q.T
    m = np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * s), 2 * (x * z + y * s), 2 * (x * y + z * s), 1 - 2 * (x * x + z * z), 2 * (y * z - x * s), 2 * (x * z - y * s), 2 * (y * z + x * s), 1 - 2 * (x * x + y * y)], 1).reshape(-1, 3, 3); rest, parents = cast[f'{who}-joints'], cast['parents']; at = np.zeros((len(m), 3)); leg = cast[f'{who}-leg']; path = cast['path'][a + i] * (1 - w) + cast['path'][a + j] * w
    for b, p in enumerate(parents): at[b] = at[p] + m[p] @ (rest[b] - rest[p]) if p >= 0 else path * leg
    return m, at


def skin(cast, who, level, clip, t):
    """The person's mesh in that moment, in metres, z up."""
    m, at = pose(cast, who, clip, t); get = lambda k: cast[f'{who}-{level}-{k}']; j, w = get('joint'), get('weight')[..., None, None]; turn = (m[j] * w).sum(1); move = ((at - np.einsum('bij,bj->bi', m, cast[f'{who}-joints']))[j] * w[..., 0]).sum(1); return np.einsum('nij,nj->ni', turn, get('co')) + move, np.einsum('nij,nj->ni', turn, get('no'))


def along(path, s):
    """Where someone is after walking `s` units round a closed path, and which way they face."""
    p = np.array(path); q = np.vstack([p, p[:1]]); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; s %= d[-1]; i = min(int(np.searchsorted(d, s, 'right')) - 1, len(p) - 1); u = (s - d[i]) / max(1e-6, d[i + 1] - d[i]); at = q[i] * (1 - u) + q[i + 1] * u; a = q[i + 1] - q[i]; b = q[(i + 2) % len(p)] - q[(i + 1) % len(p)]; w = a * (1 - u) + b * u; return at, math.atan2(w[0], w[2]), d[-1]


def place(cast, person, t):
    """(x, y, z), turn and seconds into the clip at time `t`."""
    c = list(cast['clips']).index(person['clip']); long = cast['count'][c] / 15; at, turn = person['at'], person['turn']
    if 'path' in person: _, _, whole = along(person['path'], 0); at, turn, _ = along(person['path'], person['phase'] * whole * 7.3 + t * float(cast['speed'][c]) * person['size'])
    if 'ring' in person: a = person['ring'] + t * .06; at = [land.SQUARE[0] + math.sin(a) * 3.7, .02, land.SQUARE[1] + math.cos(a) * 2.35]; turn = math.atan2(-math.sin(a) * 3.7, -math.cos(a) * 2.35)
    return at, turn, person['phase'] * long + t


def populate(where, material, level=0, people=None):
    """One mesh per person. Returns a function that moves everyone to time `t`."""
    import bpy
    cast = load(); ids = list(cast['cast']); all_ = []; colour = lambda css: [((int(css[i:i + 2], 16) / 255 + .055) / 1.055) ** 2.4 for i in (1, 3, 5)]
    for n, person in enumerate(people or layout()):
        w = ids.index(person['who']); lv = level(person) if callable(level) else level; get = lambda k: cast[f'{w}-{lv}-{k}']; tri, uv, part = get('tri'), get('uv'), get('part'); mesh = bpy.data.meshes.new(f'person{n}'); count = len(get('co')); mesh.vertices.add(count); mesh.loops.add(tri.size); mesh.loops.foreach_set('vertex_index', tri.ravel()); mesh.polygons.add(len(tri)); mesh.polygons.foreach_set('loop_start', np.arange(len(tri), dtype=np.int32) * 3); mesh.polygons.foreach_set('use_smooth', np.ones(len(tri), bool)); mesh.update()
        mesh.uv_layers.new(name='uv').data.foreach_set('uv', uv[tri.ravel()].ravel()); dye = np.ones((count, 4), np.float32); dye[part == 1, :3] = colour(person['top']); dye[part == 2, :3] = colour(person['bottom']); dye[part == 3, :3] *= person['skin']; mesh.attributes.new('dye', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', dye.ravel()); mesh.materials.append(material); o = bpy.data.objects.new(f'person{n}', mesh); where.objects.link(o); all_.append((o, w, lv, person))
    def move(t, near=None):
        for o, w, lv, person in all_:
            at, turn, s = place(cast, person, t); co, _ = skin(cast, w, lv, person['clip'], s); o.data.vertices.foreach_set('co', co.astype(np.float32).ravel()); o.data.update(); o.location = (at[0], -at[2], at[1]); o.rotation_euler = (0, 0, turn); o.scale = [person['size']] * 3
    return move


def material():
    import bpy
    m = bpy.data.materials.new('people'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; skin_ = n['Principled BSDF']; t, a, mix = n.new('ShaderNodeTexImage'), n.new('ShaderNodeAttribute'), n.new('ShaderNodeMix'); t.image = bpy.data.images.load(str(WORK / 'cast.png'), check_existing=True); a.attribute_name = 'dye'; mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 1
    l.new(t.outputs[0], mix.inputs['A']); l.new(a.outputs[0], mix.inputs['B']); l.new(mix.outputs['Result'], skin_.inputs['Base Color']); l.new(t.outputs[1], skin_.inputs['Alpha']); skin_.inputs['Roughness'].default_value = .75; skin_.inputs['Specular IOR Level'].default_value = .3; return m


if __name__ == '__main__': people = layout(); (WORK / 'crowd.json').write_text(json.dumps(people)); print(len(people), 'people', {c: sum(p['clip'] == c for p in people) for c in sorted({p['clip'] for p in people})})
