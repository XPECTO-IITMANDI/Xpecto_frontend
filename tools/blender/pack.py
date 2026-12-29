"""
Packs what Blender made into the files the website loads, in public/village/world: python3 pack.py [part ...]
Needs numpy and Pillow. Parts: shapes land people light stuff plants sky ship clouds (all of them without an argument).
"""
import concurrent.futures, gzip, json, math, pathlib, re, sys
import numpy as np
from PIL import Image, ImageOps
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import land

HOME = pathlib.Path.home() / '.cache/xpecto-3d'; WORK, OUT = HOME / 'work', land.SITE / 'public/village/world'; OUT.mkdir(parents=True, exist_ok=True)
Image.MAX_IMAGE_PIXELS = None
source = (pathlib.Path(__file__).parent / 'kit.py').read_text(); MATERIALS = eval('{' + re.search(r'enumerate\(\{(.*?)\}\.items\(\)', source, re.S)[1] + '}'); TINTED = {name for name, spec in MATERIALS.items() if spec[2]}
GROUND = eval(re.search(r'^GROUND = (dict\(.*\))$', (pathlib.Path(__file__).parent / 'scene.py').read_text(), re.M)[1])


class Pack:
    """Many arrays in one gzipped file. Each is stored as the steps from one row to the next, high bytes apart from low ones, which gzip squeezes well."""
    def __init__(self): self.table, self.data, self.at, self.facts = {}, [], 0, {}
    def add(self, name, a, kind):
        a = np.asarray(a); a = a.reshape(len(a), -1).astype({'u4': np.uint32, 'u2': np.uint16, 'i2': np.int16, 'u1': np.uint8, 'i1': np.int8}[kind]); unsigned = a.view({4: np.uint32, 2: np.uint16, 1: np.uint8}[a.itemsize]); step = np.diff(unsigned, axis=0, prepend=np.zeros((1, a.shape[1]), unsigned.dtype)); bits = 8 * a.itemsize; step = ((step << 1) ^ (0 - (step >> (bits - 1)))).astype(unsigned.dtype)
        raw = np.ascontiguousarray(step.T).view(np.uint8).reshape(-1, a.itemsize).T.tobytes(); self.table[name] = [kind, a.shape[0], a.shape[1], self.at]; self.data.append(raw); self.at += len(raw)
    def save(self, file):
        head = json.dumps(dict(arrays=self.table, **self.facts), separators=(',', ':')).encode(); head += b' ' * (-(len(head) + 4) % 8); raw = np.uint32(len(head)).tobytes() + head + b''.join(self.data); done = gzip.compress(raw, 9, mtime=0); (OUT / file).write_bytes(done); print(f'{file:20} {len(done) / 1024:7.0f} KB')


def picture(a, file, quality=82, sizes=((1, ''),), lossless=False, edges=100):
    """Saves a picture given from its bottom row up, once for each (part of full size, ending)."""
    im = Image.fromarray((np.clip(a[::-1], 0, 1) * 255 + .5).astype(np.uint8)); total = []
    for part, end in sizes: q = im if part == 1 else im.resize((round(im.width * part), round(im.height * part)), Image.LANCZOS if im.mode == 'RGB' else Image.BOX); q.save(OUT / f'{file}{end}.webp', quality=quality, method=6, lossless=lossless, exact=True, alpha_quality=edges); total.append(f'{(OUT / f"{file}{end}.webp").stat().st_size / 1024:.0f}')
    print(f'{file:20} {im.width}×{im.height} {" / ".join(total)} KB')


def shapes():
    z = np.load(WORK / 'still.npz'); p = Pack(); objects = {}
    for key in [k[:-2] for k in z.files if k.endswith('/v')]:
        v, i = z[f'{key}/v'], z[f'{key}/i']; lo, hi = v[:, :3].min(0), v[:, :3].max(0); size = float((hi - lo).max()); objects[key] = dict(json.loads(str(z[f'{key}/at'])), low=[round(float(x), 5) for x in lo], span=round(size, 5), high=round(float(hi[1]), 3))
        p.add(f'{key}/at', ((v[:, :3] - lo) / size * 65535).round(), 'u2'); p.add(f'{key}/normal', (v[:, 3:6] * 127).round(), 'i1'); p.add(f'{key}/tile', (v[:, 6:8] * 1024).round().clip(-32767, 32767), 'i2'); p.add(f'{key}/light', (v[:, 8:10] * 65535).round(), 'u2')
        # Tints are kept as they look, not as light adds up, so that dark ones have enough steps.
        p.add(f'{key}/tint', np.concatenate([np.clip(v[:, 10:13], 0, 1) ** (1 / 2.2) * 255, v[:, 13:14]], 1).round(), 'u1'); p.add(f'{key}/index', i, 'u4')
    p.facts = dict(objects=objects, marks=json.loads(str(z['marks'])), places=land.PLACES); p.save('shapes.bin')


def ground():
    p = Pack(); near, far = (-38, 38, -24.5, 28), (-115, 115, -100, 30); boxes = {}
    for name, (x0, x1, z0, z1), step in (('near', near, .4), ('far', far, 1.15)):
        nx, nz = round((x1 - x0) / step) + 1, round((z1 - z0) / step) + 1; x, z = np.meshgrid(np.linspace(x0, x1, nx), np.linspace(z0, z1, nz)); y = land.height(x, z); boxes[name] = dict(box=[x0, x1, z0, z1], size=[nx, nz], low=-5, span=70); p.add(name, ((y + 5) / 70 * 65535).round(), 'u2')
    p.add('river', np.stack([(land.RIVER[:, 0] + 100) * 200, (land.RIVER[:, 1] + 120) * 200, (land.RIVER[:, 2] + 5) * 2000, land.RIVER[:, 3] * 10000], 1).round(), 'u2'); p.facts = dict(grids=boxes, pond=[land.PADS['lake'][0], land.PADS['lake'][3] + .03, land.PADS['lake'][1], 2.9], sea=land.SEA); p.save('land.bin')
    file = next(WORK.glob('near-*.npz')); s = np.load(file); one, two = s['arr_2'], s['arr_3']; nx = round(76 / .15) + 1; one, two = (np.pad(a.reshape(-1, nx, 4), 0) for a in (one, two)); three = np.concatenate([one[..., 3:], two[..., :2]], -1); picture(one[::-1, :, :3], 'masks-one', 88); picture(three[::-1], 'masks-two', 88)


def people():
    z = np.load(WORK / 'cast.npz'); p = Pack(); cast = [str(c) for c in z['cast']]
    for n in range(len(cast)):
        for level in (0, 1):
            g = lambda k: z[f'{n}-{level}-{k}']; web = lambda v: np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1); key = f'{n}/{level}'; w = (g('weight') * 255).round(); w[:, 0] += 255 - w.sum(1); p.add(f'{key}/at', (web(g('co')) * 10000).round(), 'i2'); p.add(f'{key}/normal', (web(g('no')) * 127).round(), 'i1'); p.add(f'{key}/uv', (g('uv') * 65535).round(), 'u2'); p.add(f'{key}/joint', g('joint'), 'u1'); p.add(f'{key}/weight', w, 'u1'); p.add(f'{key}/part', g('part'), 'u1'); p.add(f'{key}/index', g('tri').ravel(), 'u4')
    q = z['turns']; q = np.stack([q[..., 0], q[..., 2], -q[..., 1], q[..., 3]], -1); web = lambda v: np.stack([v[..., 0], v[..., 2], -v[..., 1]], -1); p.add('turns', (q.reshape(len(q), -1) * 32767).round(), 'i2'); p.add('path', (web(z['path']) * 10000).round(), 'i2')
    joints = [web(z[f'{n}-joints']).round(4).tolist() for n in range(len(cast))]; crowd = json.loads((WORK / 'crowd.json').read_text()); p.facts = dict(cast=cast, joints=joints, legs=[round(float(z[f'{n}-leg']), 4) for n in range(len(cast))], parents=z['parents'].tolist(), clips={str(c): [int(a), int(b), round(float(s), 3)] for c, a, b, s in zip(z['clips'], z['begin'], z['count'], z['speed'])}, crowd=crowd); p.save('people.bin')
    im = Image.open(WORK / 'cast.png').convert('RGBA'); a = np.asarray(im).copy(); used = a[..., 3].any(0).nonzero()[0].max(), a[..., 3].any(1).nonzero()[0].min(); picture(a[::-1].astype(np.float32) / 255, 'people', 84, ((1, ''), (.5, '-small')))


# Light is kept as its square root, up to this much of a white wall in full sun.
RANGE = {'day': 2.4, 'night': 2.4}


def light(only=None):
    for when in ('day', 'night'):
        for name in ('still', 'near', 'far'):
            file = WORK / f'{name}-{when}.npy'
            if only and name not in only: continue
            if not file.exists(): print('no', file.name); continue
            a = np.load(file).astype(np.float32)
            if name != 'still': a = smoothed(a, when)
            if name != 'still': a = filled(a, buried(name, a.shape[:2]))
            picture(np.sqrt(a / RANGE[when]), f'{name}-{when}', {'still': 80, 'near': 80, 'far': 82}[name], ((1, ''), (.5, '-small')))


def filled(a, hole):
    """Paints over the part of `a` marked by `hole` with the colours around it, coarse far from the edge and fine close to it."""
    steps = [(a * ~hole[..., None], (~hole).astype(np.float32))]
    while min(steps[-1][1].shape) > 2:
        b, w = steps[-1]; h, k = (n + n % 2 for n in w.shape); b, w = (np.pad(q, [(0, h - q.shape[0]), (0, k - q.shape[1])] + [(0, 0)] * (q.ndim - 2)) for q in (b, w)); steps.append(tuple(q[::2, ::2] + q[1::2, ::2] + q[::2, 1::2] + q[1::2, 1::2] for q in (b, w)))
    b, w = steps.pop(); out = b / np.maximum(w, 1e-6)[..., None]
    for b, w in steps[::-1]:
        h, k = w.shape; out = np.stack([np.asarray(Image.fromarray(out[..., c]).resize((k, h), Image.BILINEAR)) for c in range(3)], -1) if min(out.shape[:2]) > 1 else np.broadcast_to(out[:1, :1], (h, k, 3)); sure = np.minimum(w, 1)[..., None]; out = b / np.maximum(w, 1e-6)[..., None] * sure + out * (1 - sure)
    return np.where(hole[..., None], out, a).astype(np.float32)


def buried(name, shape):
    """Where the island's ground and the hills lie over each other, so that one of them baked black."""
    h, w = shape; x, z = np.meshgrid((np.arange(w) + .5) / w, (np.arange(h) + .5) / h); dark = np.load(WORK / f'{name}-day.npy').mean(-1) < .02
    if name == 'near': edge = np.minimum(np.minimum(x, 1 - x) * 76, np.minimum(z, 1 - z) * 52.5); hole = (dark & (edge < 3.2)) | (edge < .5)
    else: x, z = x * 230 - 115, z * 130 - 30; inside = np.minimum(38 - abs(x), np.minimum(z + 28, 24.5 - z)); hole = (dark & (inside > -2)) | (inside > 1)
    for _ in range(3): hole = hole | np.roll(hole, 1, 0) | np.roll(hole, -1, 0) | np.roll(hole, 1, 1) | np.roll(hole, -1, 1)
    return hole


def smoothed(a, when):
    """Takes the last grain out of the light on the ground, but leaves the edges of shadows alone."""
    grey = a.mean(-1); soft = a; r = 1 if when == 'day' else 2
    for _ in range(2):
        total, weight = np.zeros_like(a), np.zeros(grey.shape, np.float32)
        for dy in range(-r, r + 1):
            for dx in range(-r, r + 1): q, g = np.roll(soft, (dy, dx), (0, 1)), np.roll(grey, (dy, dx), (0, 1)); w = np.exp(-((g - grey) / (.07 * grey + .012)) ** 2 - (dx * dx + dy * dy) / (r * r * 1.4)); total += q * w[..., None]; weight += w
        soft = total / weight[..., None]; grey = soft.mean(-1)
    return soft


def tile(name, which, size=512): return np.asarray(Image.open(HOME / 'tex' / name / f'{which}.jpg').convert('RGB').resize((size, size), Image.LANCZOS), np.float32) / 255


def stuff():
    """The photographed surfaces, sixteen to a sheet side by side: colours in one picture, bumps and roughness in the other."""
    linear, seen = lambda v: np.where(v <= .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4), lambda v: np.where(v <= .0031308, v * 12.92, 1.055 * np.clip(v, 0, None) ** (1 / 2.4) - .055); rows = []
    plain = {'paint': (.42, 0), 'glass': (.08, 0), 'glow': (.5, 0), 'gold': (.24, 1), 'screen': (.3, 0), 'sheet': (.36, .35)}; layers = []
    for name, (photo, size, tinted, *wash) in MATERIALS.items(): layers.append((name, photo, size, tinted, wash[0] if wash else (1, 1, 1), plain.get(name, (.8, .55 if name == 'corrugated' else 0))))
    for name in ('dry', 'path', 'sand', 'pebbles', 'rock', 'forest'): photo, size, wash = GROUND[name]; layers.append((name, photo, size, False, wash, (.9, 0)))
    side, across = 512, 6; down = math.ceil(len(layers) / across); colour, relief = np.zeros((down * side, across * side, 3), np.float32), np.zeros((down * side, across * side, 3), np.float32); relief[..., :2] = .5
    for i, (name, photo, size, tinted, wash, (rough, metal)) in enumerate(layers):
        r, c = i // across * side, i % across * side; box = np.s_[r:r + side, c:c + side]
        if photo:
            a = tile(photo, 'Diffuse')
            if tinted: light_ = a @ np.array([.3, .59, .11], np.float32); tone = a / np.maximum(.02, light_[..., None]); tone /= tone.mean((0, 1)); a = np.clip((.82 * light_ / light_.mean()).clip(0, 1)[..., None] * (1 + (tone - 1) * .35), 0, 1)
            # A wash may brighten; what goes beyond white is kept back and made up for in `gain`.
            a = linear(a) * np.array(wash); gain = max(1., float(np.quantile(a, .995))); colour[box] = seen(np.clip(a / gain, 0, 1)); n = tile(photo, 'nor_gl'); relief[box] = np.stack([n[..., 0], n[..., 1], tile(photo, 'Rough')[..., 0]], -1); mean = a.mean((0, 1))
        else: gain, mean = 1., np.ones(3); colour[box] = seen(np.array((.83, .52, .14)))if name == 'gold' else seen(np.array((.03, .045, .055))) if name == 'glass' else 1.; relief[box] = (.5, .5, rough)
        rows.append(dict(name=name, tile=size, gain=round(gain, 3), metal=metal, mean=[round(float(m), 3) for m in mean]))
    picture(colour[::-1], 'stuff', 82, ((1, ''), (.5, '-small'))); picture(relief[::-1], 'relief', 80, ((1, ''), (.5, '-small'))); (OUT / 'stuff.json').write_text(json.dumps(dict(across=across, layers=rows), separators=(',', ':')))


def plants():
    facts = json.loads((WORK / 'sprites.json').read_text()); names = list(facts['kinds']); a = np.asarray(Image.open(WORK / 'sprites.png').convert('RGBA'), np.float32) / 255; picture(a[::-1], 'plants', 80, ((1, ''), (.5, '-small')), edges=60)
    rng = np.random.default_rng(1); grown = facts.pop('grown'); rows = []
    for kind, x, y, z, tall, turn in grown: n = len(facts['kinds'][kind]); rows.append(((x + 160) * 200, (y + 5) * 1000, (z + 160) * 200, tall * 5000, names.index(kind) * 16 + (int(turn) if kind == 'rock' else rng.integers(n))))
    p = Pack(); order = np.lexsort((np.array(rows)[:, 0], np.array(rows)[:, 4])); p.add('grown', np.array(rows)[order].round(), 'u2'); p.facts = facts; p.save('plants.bin')


def sky():
    """The day's and the night's sky above the horizon, and a tile of ripples for the water."""
    for when, name in (('day', 'kloofendal_48d_partly_cloudy_puresky'), ('night', 'qwantani_night_puresky')):
        file = WORK / f'sky-{when}.npy'
        if not file.exists(): print('no', file.name, '(run skies.py in Blender first)'); continue
        a = np.load(file).astype(np.float32); print(when, a.shape, a.mean((0, 1)))
        # The website draws its own stars. Without them the night is small and smooth, so it needs no compression, which left blocks in the dark.
        if when == 'night': h, w = a.shape[0] // 8, a.shape[1] // 8; a = np.median(a[:h * 8, :w * 8].reshape(h, 8, w, 8, 3), (1, 3)); a = np.sqrt(np.clip(a / 6, 0, 1)); picture(a + (np.random.default_rng(1).random(a.shape) - .5) / 255, 'sky-night', 100, lossless=True)
        else: picture(np.sqrt(np.clip(a / 3, 0, 1)), 'sky-day', 84)
    n = 512; rng = np.random.default_rng(3); y, x = np.mgrid[0:n, 0:n] / n * math.tau; h = np.zeros((n, n))
    for _ in range(90): kx, ky = rng.integers(-14, 15), rng.integers(-14, 15); k = math.hypot(kx, ky); h += np.sin(kx * x + ky * y + rng.random() * math.tau) * math.exp(-(k - 5) ** 2 / 60) / max(k, 1.5) if k else 0
    dx, dy = (np.roll(h, -1, 1) - np.roll(h, 1, 1)), (np.roll(h, -1, 0) - np.roll(h, 1, 0)); s = 1 / np.abs(np.stack([dx, dy])).max(); picture(np.stack([dx * s * .5 + .5, dy * s * .5 + .5, (h - h.min()) / np.ptp(h)], -1), 'waves', 90)


def ship():
    z = np.load(WORK / 'ship.npz'); at = z['at'] - [.085, -1.7, 0]; web = lambda v: np.stack([-v[:, 1], v[:, 2], -v[:, 0]], 1); row = np.concatenate([web(at).round(3), web(z['no']).round(2), z['uv'].round(4)], 1).astype(np.float32); rows, first, index = np.unique(row, axis=0, return_index=True, return_inverse=True); order = np.argsort(first); back = np.empty_like(order); back[order] = np.arange(len(order)); v = rows[order]
    p = Pack(); p.add('at', (v[:, :3] * 1000).round(), 'i2'); p.add('normal', (v[:, 3:6] * 127).round(), 'i1'); p.add('uv', (np.stack([v[:, 6], 1 - v[:, 7]], 1) * 65535).round().clip(0, 65535), 'u2'); p.add('index', back[index.ravel()], 'u4'); p.save('ship.bin'); picture(np.asarray(Image.open(WORK / 'ship.png').convert('RGBA'), np.float32)[::-1] / 255, 'ship', 80, ((1, ''), (.5, '-small')))


def clouds():
    """The pictures of clouds.py, cut to size, for day and night. The one that drifts behind the pages has to join up with itself."""
    folder = land.SITE / 'public/village/clouds'; names = [n for n in ('1', '2', '3', '4', 'drift') if (WORK / f'cloud-{n}-day.png').exists()]
    for when in ('day', 'night'):
        made = {n: graded(Image.open(WORK / f'cloud-{n}-day.png').convert('RGBA'), when) for n in names}
        for name, im in made.items():
            if name == 'drift': im = drift(made)
            else: im = im.resize((round(im.width * min(700 / im.width, 372 / im.height)), round(im.height * min(700 / im.width, 372 / im.height))), Image.LANCZOS)
            im.save(folder / f'{name}-{when}.webp', quality=80, method=6); print(name, when, im.size, round((folder / f'{name}-{when}.webp').stat().st_size / 1024), 'KB')


def graded(im, when):
    """White tops by day. By night the moon stands where the sun was, so the same relief shows in blue."""
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 6 else 0).getbbox()); a = np.asarray(im, np.float32) / 255; c = np.clip((a[..., :3] - .3) / .58, 0, 1)
    c = c ** .9 * .6 + .4 if when == 'day' else (c.mean(-1, keepdims=True) ** 1.5 * .74 + .13) * (.66, .75, 1)
    return Image.fromarray((np.concatenate([c.clip(0, 1), a[..., 3:]], -1) * 255).astype(np.uint8), 'RGBA')


def drift(made):
    """A row of clouds 1200 wide that can be repeated."""
    row = Image.new('RGBA', (1200, 255))
    for name, x, y, wide in (('drift', 20, 30, 620), ('4', 700, 110, 210), ('3', 850, 20, 330), ('2', 560, 6, 170)):
        if name in made: im = made[name]; row.alpha_composite(im.resize((wide, round(im.height * wide / im.width)), Image.LANCZOS), (x, y))
    return row


def backdrop(im, folder):
    """The mountains behind every page. The haze of the render also lies on its empty sky, so that comes off first."""
    a = np.asarray(im, np.float32) / 255; clear = float(np.median(a[:40, :, 3])); solid = np.clip((a[..., 3] - clear) / (1 - clear), 0, 1); rows = np.linspace(0, 1, len(a))[:, None]
    for when in ('day', 'night'):
        c = a[..., :3]
        if when == 'night': c = (c.mean(-1, keepdims=True) * .7 + c * .3) ** 1.5 * (.3, .4, .74)
        far = np.array((.42, .66, .92) if when == 'day' else (.05, .1, .3)); c = c + (far - c) * (.34 * (1 - np.clip((rows - .3) / .5, 0, 1)))[..., None]
        out = Image.fromarray((np.dstack([c.clip(0, 1), solid]) * 255).astype(np.uint8), 'RGBA').crop((0, 60, im.width, im.height)).resize((2000, round((im.height - 60) * 2000 / im.width)), Image.LANCZOS)
        out.save(folder / f'valley-{when}.webp', quality=72, method=6); print('valley', when, out.size, round((folder / f'valley-{when}.webp').stat().st_size / 1024), 'KB')


def still(file):
    """Cuts one photograph of stills.py or barfi.py to size for the pages."""
    folder = land.SITE / 'public/village'; kind, _, name = file.stem.partition('-'); im = Image.open(file)
    if kind == 'valley': return backdrop(im, folder)
    to, size, quality = {'icon': (f'{name}.webp', (420, 420), 86), 'card': (f'cards/{name}.webp', (420, 420), 86), 'barfi': ('barfi.webp', (480, 528), 88), 'day': (f'scenes/{name}.webp', (1500, 540), 80), 'night': (f'scenes/night/{name}.webp', (1500, 540), 80)}[kind]
    if to == 'lamp.webp': return
    im = im.resize(size, Image.LANCZOS)
    if kind == 'night': # Moonlight in the shadows.
        a = (np.asarray(im.convert('RGB'), np.float32) / 255) ** .84; dim = 1 - np.clip(a.max(-1, keepdims=True) * 1.8, 0, 1); im = Image.fromarray(((a * (1 + dim * np.array((-.16, .04, .55), np.float32))).clip(0, 1) * 255).astype(np.uint8))
    im.save(folder / to, quality=quality, method=6); print(to, round((folder / to).stat().st_size / 1024), 'KB')


def stills():
    """All photographs for the pages, several at a time."""
    for part in ('cards', 'scenes/night'): (land.SITE / 'public/village' / part).mkdir(parents=True, exist_ok=True)
    with concurrent.futures.ProcessPoolExecutor(6) as pool: list(pool.map(still, sorted((WORK / 'stills').glob('*.png'))))


def prints():
    """The photographs in the gallery's frames, from the pictures of stills.py: four by four on a sheet."""
    sheet = Image.new('RGB', (1024, 1024)); cell = lambda im: im.resize((256, 256), Image.LANCZOS)
    for i, name in enumerate(('day-events', 'night-pronites', 'day-map', 'night-sponsors', 'day-mess', 'night-merchandise', 'night-events', 'valley', 'night-accommodations', 'day-workshops')):
        file = WORK / f'stills/{name}.png'
        if not file.exists(): print('no', file.name); continue
        im = Image.open(file); im = ImageOps.autocontrast(im.convert('RGB').crop((500, 80, 1900, 1060) if name == 'valley' else (1010, 0, 2090, 756)), cutoff=.3); sheet.paste(cell(im), (i % 4 * 256, i // 4 * 256))
    file = OUT / 'prints.webp'; sheet.crop((0, 0, 1024, 1024)).save(file, quality=80, method=6); print('prints', round(file.stat().st_size / 1024), 'KB')


PARTS = dict(stills=stills, prints=prints, shapes=shapes, land=ground, people=people, light=light, stuff=stuff, plants=plants, sky=sky, ship=ship, clouds=clouds)
if __name__ == '__main__':
    for part in sys.argv[1:] or PARTS: PARTS[part]()
