"""
The island and the valley behind it, as heights and as painted masks. One set of formulas makes the
coastline, the paths and the river, so that people walk on the paths and water fills the river's bed.
"""
import math, pathlib, re
import numpy as np

SITE = pathlib.Path(__file__).parents[2]
LAND, SEA, SQUARE = (32, 20), -1.3, (0, 4.6)
smooth = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(v, float) - a) / (b - a), 0, 1))
PLACES = {m[0]: (float(m[1]), float(m[2])) for m in re.findall(r"id: '(\w+)'.*?at: \[([-\d.]+), ([-\d.]+)\]", (SITE / 'src/village/destinations.js').read_text())}
LAMP = (-.5, -18.4)
SIZE = dict(home=1.12, events=1.0, team=1.0, workshops=1.02, map=1.0, ambassadors=1.0, gallery=1.0, qrs=1.02, accommodations=1.0, admin=1.0)


def facing(at): return 0 if at[0] == 0 else math.copysign(.52, -at[0])
def doorstep(at): return at[0] + math.sin(facing(at)) * 4.4, at[1] + math.cos(facing(at)) * 4.4
def bend(p): return p[0] * .55, SQUARE[1] + (p[1] - SQUARE[1]) * .22
def lane(at, t):
    door = doorstep(at); mid = bend(door); u = 1 - t; return [u * u * SQUARE[i] + 2 * u * t * mid[i] + t * t * door[i] for i in (0, 1)]


def edge(angle, out=0):
    c, s = np.cos(angle), np.sin(angle); reach = (np.abs(c) ** 2.9 + np.abs(s) ** 2.9) ** (-1 / 2.9)
    wobble = 1 + np.sin(angle * 3 + .6) * .022 + np.sin(angle * 5) * .02 + np.sin(angle * 9 + 1) * .013
    x, z = c * reach * LAND[0] * wobble, s * reach * LAND[1] * wobble; nx, nz = x / LAND[0] ** 2, z / LAND[1] ** 2; n = np.hypot(nx, nz); return x + nx / n * out, z + nz / n * out


# ---- Noise
def _lattice(i, j, seed):
    h = np.sin(i * 127.1 + j * 311.7 + seed * 74.7) * 43758.5453; return h - np.floor(h)
def noise(x, z, seed=0):
    """Smooth noise from 0 to 1, with its slope in x and z."""
    i, j = np.floor(x), np.floor(z); f, g = x - i, z - j; u, v = f ** 3 * (f * (f * 6 - 15) + 10), g ** 3 * (g * (g * 6 - 15) + 10); du, dv = 30 * f * f * (f - 1) ** 2, 30 * g * g * (g - 1) ** 2
    a, b, c, d = _lattice(i, j, seed), _lattice(i + 1, j, seed), _lattice(i, j + 1, seed), _lattice(i + 1, j + 1, seed); k = a - b - c + d
    return a + (b - a) * u + (c - a) * v + k * u * v, du * ((b - a) + k * v), dv * ((c - a) + k * u)
def worn(x, z, octaves=9, seed=0, soft=1.0):
    """Noise whose fine detail fades where the ground is steep, as weather leaves mountains. From about 0 to 1."""
    total, sx, sz, amp, p, q, top = 0, 0, 0, 1, x, z, 0
    for o in range(octaves):
        n, dx, dz = noise(p, q, seed + o); sx, sz = sx + dx * amp, sz + dz * amp; total = total + amp * n / (1 + soft * (sx * sx + sz * sz)); top += amp; amp *= .5
        p, q = (p * .8 - q * .6) * 2.02 + 1.7, (p * .6 + q * .8) * 2.02 + 9.2
    return total / top * 1.75


# ---- The river: [x, z, height of the water, half its width]
COURSE = [
    [33, -66, 10.6, 1.2], [30, -52, 9, 1.2], [25.6, -42, 7.8, 1.3], [28.4, -33, 6.6, 1.3], [26.2, -26.4, 5.7, 1.4], [25.7, -22, 5.4, 1.7], [25.5, -20.9, 2.7, 1.75], [25.3, -20.1, -.1, 1.95],
    [24.9, -18.2, -.34, 1.9], [23.8, -13, -.34, 1.5], [21.8, -8, -.34, 1.35], [19.8, -3.6, -.34, 1.28], [21, -.2, -.34, 1.3], [24.6, 2.6, -.34, 1.4], [28.4, 6, -.34, 1.6], [31.4, 9.6, -.38, 1.8],
    [32.9, 11.4, -.92, 2.1], [35, 14, -1.14, 2.6], [37.4, 17, -1.3, 3.2],
]
def _spline(rows, n=460):
    p = np.array(rows, float); p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); t = np.cumsum(np.r_[0, np.linalg.norm(np.diff(p[:, :2], axis=0), axis=1) ** .5]); out = []
    for s in np.linspace(t[1], t[-2] - 1e-6, n):
        i = np.searchsorted(t, s, 'right') - 1; i = min(max(i, 1), len(p) - 3); a, b, c, d = p[i - 1:i + 3]; ta, tb, tc, td = t[i - 1:i + 3]
        A, B, C = ((tb - s) * a + (s - ta) * b) / (tb - ta), ((tc - s) * b + (s - tb) * c) / (tc - tb), ((td - s) * c + (s - tc) * d) / (td - tc); D, E = ((tc - s) * A + (s - ta) * B) / (tc - ta), ((td - s) * B + (s - tb) * C) / (td - tb); out.append(((tc - s) * D + (s - tb) * E) / (tc - tb))
    return np.array(out)
RIVER = _spline(COURSE)
def stream(x, z):
    """How far each spot is from the middle of the river, with the water's height and half its width there."""
    x, z = np.broadcast_arrays(np.asarray(x, float), np.asarray(z, float)); best, at = np.full(x.shape, 1e4), np.zeros(x.shape, int); near = (x > 14) & (x < 45)
    if near.any():
        # The river runs mostly one way, so only its nearby bends need to be measured.
        p, q = x[near], z[near]; b, a = np.full(p.shape, 1e9), np.zeros(p.shape, int); order = np.argsort(q, kind='stable'); p, q = p[order], q[order]
        for i, row in enumerate(RIVER):
            s = slice(np.searchsorted(q, row[1] - 9), np.searchsorted(q, row[1] + 9)); d = (p[s] - row[0]) ** 2 + (q[s] - row[1]) ** 2; closer = d < b[s]; b[s] = np.where(closer, d, b[s]); a[s] = np.where(closer, i, a[s])
        back = np.empty_like(order); back[order] = np.arange(len(order)); best[near], at[near] = b[back], a[back]
    return np.sqrt(best), RIVER[at, 2], RIVER[at, 3]


# ---- Heights
PADS = dict(tower=(10.6, -25.6, 3.3, 3.6), temple=(36.4, -18.6, 2.6, 3.7), lake=(31.4, -15.4, 3.3, 2.3), hostels=(-13.5, -24.6, 3.4, 2.8), hostelsUp=(-9.6, -29, 3.6, 5.1), hostelsFar=(-18.8, -28.4, 3, 5))
FIELDS = [(18.4, -31.5, 5.2), (32.5, -27, 5.2), (-31.4, -21, 6), (0, -31.5, 4.4)]
HILLS = [(-37, -19, 5.4, 10), (-22, -34, 4, 9), (0, -34, 3.2, 9), (17, -31, 4.6, 7), (36, -17, 6, 9), (34, -31, 5, 9), (-47, -10, 6, 10), (48, -8, 6, 11)]
def beyond(x, z): return ((np.abs(x / LAND[0]) ** 2.9 + np.abs(z / LAND[1]) ** 2.9) ** (1 / 2.9) - 1) * 22


def height(x, z):
    x, z = np.asarray(x, float), np.asarray(z, float); out = beyond(x, z) - (noise(x * .13, z * .13, 5)[0] - .5) * .5; coast = z + 7 * (noise(x * .07 + 3, z * .02, 51)[0] - .5) * smooth(33, 44, np.abs(x)) + 2 * (noise(x * .31, z * .2, 52)[0] - .5) + .06 * np.maximum(np.abs(x) - 40, 0); back = smooth(-3.5, -11, coast)
    # The island: a lawn with the least of rises, a bank, and a beach that runs under the water.
    lawn = (worn(x * .09, z * .09, 4, 3) - .45) * .10 * smooth(-.2, -3, out)
    beach = np.interp(out, [-.3, .15, .5, 1, 2.4, 3.6, 5.2, 7.6, 12, 60], [0, -.12, -.5, -.72, -.95, -1.2, -1.62, -2.3, -3.6, -4.4]) + (noise(x * .5, z * .5, 8)[0] - .5) * .1 * smooth(.6, 2, out)
    front = np.where(out < 0, lawn, beach)
    # The valley's sides and the high range beyond them.
    y = 3.4 * smooth(.1, 2.6, out) + smooth(1.5, 16, out) * 3
    for hx, hz, h, reach in HILLS: y = y + h * np.exp(-((x - hx) ** 2 + (z - hz) ** 2) / reach ** 2) * smooth(.5, 6, out)
    rough = worn(x * .085, z * .085, 8, 21, .8); y = y + (rough - .42) * (2.2 * smooth(.6, 6, out) + 7 * smooth(6, 26, out))
    far = smooth(-37, -78, z + 9 * (noise(x * .05, z * .05, 40)[0] - .5) - np.abs(x) * .06); ridge = worn(x * .032 + 3.1, z * .036, 9, 60, .55); tall = 1 - np.abs(2 * noise(x * .043 + 7.7, z * .03, 77)[0] - 1)
    y = y + far * (7 + 26 * ridge + 13 * tall ** 2)
    for px, pz, r, level in PADS.values(): d = np.hypot(x - px, z - pz); y = level + (y - level) * smooth(r, r + 3, d)
    for fx, fz, r in FIELDS:
        # Fields in steps, cut along the slope.
        d = np.hypot((x - fx) / 1.35, z - fz) + (noise(x * .35, z * .35, 33)[0] - .5) * 1.6; step = .42; s = y / step + .15 * np.sin(x * .5); flat = (np.floor(s) + smooth(.72, .98, s - np.floor(s))) * step; y = y + (flat - y) * smooth(r, r - 1.1, d)
    away, water, wide = stream(x, z); gorge = np.where(z > -21.2, water + (-2.6 - water) * smooth(-21.2, -20.6, z), water)
    y = np.where(z < -10, np.minimum(y, gorge - .55) + (y - np.minimum(y, gorge - .55)) * smooth(wide * .9, wide + 2.4, away), y)
    behind = y * back - 2.4 * (1 - back)
    land = front + (behind - front) * smooth(-.4, .5, out) * smooth(-2.5, -9, coast)
    # The river's bed on the island, with its banks.
    bed = water - .62 + .5 * smooth(0, 1.02, away / wide) ** 2; bank = smooth(wide - .1, wide + .95, away + (noise(x * 1.3, z * 1.3, 12)[0] - .5) * .5); low = z > -20.5
    land = np.where(low, np.minimum(land, bed + (land - bed) * bank), land)
    lx, lz = LAMP; d = np.hypot(x - lx, z - lz); knoll = 1.04 * smooth(3.7, 2.45, d); return land + np.maximum(0, knoll - np.maximum(land, 0)) * (d < 3.7)


# ---- Where things are on the island, from 0 to 1, for painting: paths, paving, sand, worn earth
def masks(x, z):
    x, z = np.broadcast_arrays(np.asarray(x, float), np.asarray(z, float))
    out = beyond(x, z); away, _, wide = stream(x, z); wob = (noise(x * .9, z * .9, 14)[0] - .5) * .34 + (noise(x * 3.1, z * 3.1, 15)[0] - .5) * .14
    near = np.full(np.shape(x), 1e9)
    for name, at in [*PLACES.items(), ('pier', None), ('lamp', None)]:
        line = [lane(at, t) for t in np.linspace(0, 1, 40)] if at else [(0, SQUARE[1] + (22 - SQUARE[1]) * t) for t in np.linspace(0, 1, 30)] if name == 'pier' else [(3.9 * math.sin(t * math.pi) * (1 - .15 * t) + 4.8 * 0 - .5 * t, SQUARE[1] - 1 + (-14.6 - SQUARE[1]) * t) for t in np.linspace(0, 1, 40)]
        for (ax, az), (bx, bz) in zip(line, line[1:]):
            dx, dz = bx - ax, bz - az; by = (np.abs(x - ax) < 2.6) & (np.abs(z - az) < 2.6)
            if by.any(): p, q = x[by] - ax, z[by] - az; t = np.clip((p * dx + q * dz) / (dx * dx + dz * dz + 1e-9), 0, 1); near[by] = np.minimum(near[by], np.hypot(p - dx * t, q - dz * t))
    path = smooth(.98, .7, near + wob); round_ = np.hypot((x - SQUARE[0]) / 5.3, (z - SQUARE[1]) / 3.15); paved = smooth(1.03, .985, round_ + wob * .03)
    plots = np.zeros(np.shape(x)); touch = np.zeros(np.shape(x))
    for at in PLACES.values():
        a = facing(at); u, v = (x - at[0]) * math.cos(a) - (z - at[1]) * math.sin(a), (x - at[0]) * math.sin(a) + (z - at[1]) * math.cos(a); d = np.maximum(np.abs(u), np.abs(v)); plots = np.maximum(plots, smooth(3.95, 3.6, d + wob * 1.2))
    sand = np.maximum(smooth(.05, .5, out + wob * .8), 0); shore = smooth(wide + .75, wide + .2, away + wob * .6)
    worn_ = np.clip(smooth(1.9, .8, near + wob) * .55 + plots * .5 + smooth(.62, .8, worn(x * .22, z * .22, 5, 70)) * .55, 0, 1)
    return dict(path=np.clip(np.maximum(path, plots * .72), 0, 1), paved=paved, sand=sand, shore=shore, worn=worn_)


# ---- Trees and bushes: (kind, x, y, z, height, turn)
def growth(seed=47):
    rnd = np.random.default_rng(seed); found = []
    def clear(x, z, room): return all(math.hypot(x - at[0], z - at[1]) > room for at in PLACES.values()) and math.hypot(x - LAMP[0], z - LAMP[1]) > 3.6 and math.hypot(x - SQUARE[0], (z - SQUARE[1]) * 1.4) > 6.6
    # Deodar forest on the hills, thinner towards the snow line.
    n = 15000; x, z = (rnd.random(n) - .5) * 150, -8 - rnd.random(n) ** 1.2 * 56; y = height(x, z); out = beyond(x, z); away, _, _ = stream(x, z); slope = np.hypot(height(x + .5, z) - height(x - .5, z), height(x, z + .5) - height(x, z - .5)); patch = noise(x * .12 + 7, z * .12, 90)[0]
    for i in range(n):
        if out[i] < 1.2 or y[i] < .6 or y[i] > 13 + 3 * patch[i] or slope[i] > 1.35 or away[i] < 2.7 or patch[i] < .24 + .2 * rnd.random(): continue
        if any(math.hypot(x[i] - p[0], z[i] - p[1]) < p[2] + .7 for p in PADS.values()) or any(math.hypot((x[i] - f[0]) / 1.35, z[i] - f[1]) < f[2] - .3 for f in FIELDS): continue
        if x[i] ** 2 / 9 < 1 and z[i] > -22: continue
        if any(math.hypot(x[i] - q[1], z[i] - q[3]) < .7 for q in found[-160:]): continue
        found.append(('deodar', x[i], y[i], z[i], (2.6 + 2.3 * rnd.random()) * (1 - .035 * max(0, y[i] - 5)), rnd.random() * math.tau))
    # On the island: groups of trees between the buildings and along the shore.
    spots = [(-31, -9), (-30.5, -8), (-22.3, -8.4), (-21.6, 2.4), (-23.5, 3.2), (-27, 6), (-28.5, 5), (-25.4, 11.4), (-22, 14.6), (-14.4, 13.4), (-13, 14.8), (-13.6, 4.2), (-14.2, 5.0), (-3.4, -9.2), (3.6, -9.4), (-11.6, -8.3), (-12.6, -8.9), (10.6, -8.6), (9.9, -9.2), (20.7, -13.4), (17.3, 1.8), (18, 2.7), (14.2, 14), (15.2, 13.2), (24.5, 11.6), (25.6, 12.4), (22.4, 14.2), (30.2, 1.6), (29.2, 2.4), (31, -9.5), (30.4, -1.4), (-9.2, 14.6), (9.4, 14.8), (-31.4, .4), (-30.6, 1.6), (-18.2, 14.4), (18.6, 14.8), (-4.6, -15.8), (3.4, -18.2), (-3.6, -19.4), (12.2, -17.6), (21.2, -16.8), (-13.2, -17.8), (-22, -17.6), (-29.6, -15.4)]
    for i, (x, z) in enumerate(spots):
        if not clear(x, z, 4.5) or stream(x, z)[0] < 2.2: continue
        kind = 'deodar' if z < -7 or i % 5 == 0 else 'oak' if i % 3 else 'bloom'; found.append((kind, x, float(height(x, z)), z, {'deodar': 3.7, 'oak': 2.7, 'bloom': 2.6}[kind] * (.85 + .35 * rnd.random()), rnd.random() * math.tau))
    # Bushes and tufts, away from the paths.
    n = 2600; x, z = (rnd.random(n) - .5) * 68, (rnd.random(n) - .5) * 44; out = beyond(x, z); m = masks(x, z); away, _, wide = stream(x, z); y = height(x, z); clump = noise(x * .3, z * .3, 95)[0]
    for i in range(n):
        if out[i] > -.35 or m['path'][i] > .15 or m['paved'][i] > .1 or away[i] < wide[i] + .5 or not clear(x[i], z[i], 4.25): continue
        if i < 620 and clump[i] > .46: found.append(('bush' if i % 3 else 'flowers', x[i], y[i], z[i], .34 + .4 * rnd.random(), rnd.random() * math.tau))
        elif i >= 620: found.append(('grass', x[i], y[i], z[i], .15 + .12 * rnd.random(), rnd.random() * math.tau))
    return found


def rocks(seed=5):
    """Boulders along the river, the shore and the foot of the hills: (which, x, y, z, size, turn)."""
    rnd = np.random.default_rng(seed); found = []
    for i in range(150):
        row = RIVER[int(rnd.integers(40, 455))]; side = rnd.choice([-1, 1]); a = rnd.random() * math.tau; r = row[3] + rnd.random() * .9 - .25; x, z = row[0] + math.cos(a) * r * side, row[1] + math.sin(a) * r; found.append((int(rnd.integers(6)), x, float(height(x, z)) - .06, z, .14 + .34 * rnd.random() ** 2, a))
    for i in range(46):
        a = rnd.random() * math.tau; x, z = edge(a, .4 + 5 * rnd.random())
        if z < -6 or (abs(x) < 4 and z > 0): continue
        found.append((int(rnd.integers(6)), float(x), float(height(x, z)) - .08, float(z), .2 + .5 * rnd.random() ** 2, a))
    return found


if __name__ == '__main__':
    import time; t = time.time(); g = growth(); kinds = {k: sum(q[0] == k for q in g) for k in {q[0] for q in g}}; print(kinds, len(rocks()), round(time.time() - t, 1), 's')
