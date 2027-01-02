"""Everything between the buildings, and the campus on the hills behind them. The same axes and units as in kit.py."""
import math, random
from kit import Kit, TAU, around, curl
from buildings import AMBER, BLUE, PLUM, RED, SAND, SHEET, TEAL, WHITE, brazier, lantern, row
import land

sin, cos, pi = math.sin, math.cos, math.pi
ground = lambda x, z: float(land.height(x, z))


def street_lamp(k, x, z, turn=0, y=0):
    with k.put(x, y, z, turn):
        k.turned([(.07, 0), (.06, .06), (.035, .1), (.028, 1.18), (.04, 1.22), (0, 1.24)], 'paint', tint='#23272d', sides=8).pipe([(0, 1.16, 0), (.0, 1.34, .02), (0, 1.38, .14), (0, 1.32, .22)], .014, 'paint', '#23272d', 5)
        k.turned([(.1, 0), (.06, .06), (.02, .1)], 'paint', 0, 1.24, .22, '#23272d', 8).turned([(0, -.1), (.05, -.07), (.075, 0)], 'glow', 0, 1.24, .22, sides=8).mark('lamp', 0, 1.16, .22, 1)


def bench(k, x, z, turn, y=0):
    with k.put(x, y, z, turn):
        for i in range(3): k.box(.72, .02, .07, 'wood', 0, .19, -.02 + i * .08, '#a9713f', along=0).box(.72, .06, .016, 'wood', 0, .27 + i * .075, -.075 - i * .012, '#a9713f', along=0)
        for s in (-1, 1): k.box(.03, .19, .24, 'paint', s * .3, 0, .05, '#23272d').beam((s * .3, .19, -.05), (s * .3, .5, -.11), .026, 'paint', '#23272d').beam((s * .33, .3, -.06), (s * .33, .3, .16), .022, 'paint', '#23272d').beam((s * .33, .2, .15), (s * .33, .3, .15), .022, 'paint', '#23272d')


def square(k):
    x0, z0 = land.SQUARE
    for a in around(12): k.turned([(.15, -.04), (.17, .06), (.11, .15), (0, .17)], 'stone', x0 + sin(a) * .86, 0, z0 + cos(a) * .86, sides=7)
    k.disc(.8, 'rust', x0, .015, z0, sides=20).mark('flame', x0, .1, z0, 1.7)
    for i, a in enumerate(around(7)): k.pipe([(x0 + sin(a) * .56, .04, z0 + cos(a) * .56), (x0 - sin(a) * .05, .78, z0 - cos(a) * .05)], .055, 'darkwood', sides=7)
    for a in around(4, .4): k.pipe([(x0 + sin(a) * .5, .07, z0 + cos(a) * .5), (x0 + sin(a + 2) * .5, .1, z0 + cos(a + 2) * .5)], .05, 'darkwood', sides=7)
    for i, a in enumerate(around(12, pi / 12)):
        x, z = x0 + sin(a) * 5.75, z0 + cos(a) * 3.5
        if i % 3 == 1 and abs(x) > 1.6: bench(k, x, z, a + pi)
    poles = [(x0 + sin(a) * 6.0, z0 + cos(a) * 3.75) for a in (.62, 1.35, 2.2, 2.62, -2.62, -2.2, -1.35, -.62)]
    for x, z in poles: k.cyl(.035, 2.3, 'darkwood', x, 0, z, sides=8).turned([(.1, 0), (.1, .1), (.05, .14)], 'stone', x, 0, z, sides=8)
    for (x, z), (u, v) in zip(poles, poles[1:] + poles[:1]):
        if abs(x - u) < 6.8 or z < 4: k.lights((x, 2.26, z), (u, 2.26, v), .34)


def lanes(k):
    """Lamps beside every path, clear of the plots and of the river."""
    placed = []
    for at in land.PLACES.values():
        for t, side in ((.42, 1), (.72, -1), (.95, 1)):
            x, z = land.lane(at, t); u, v = land.lane(at, t + .02); turn = math.atan2(u - x, v - z); x, z = x + cos(turn) * 1.12 * side, z - sin(turn) * 1.12 * side
            if any(math.hypot(x - p, z - q) < 2.6 for p, q in placed) or math.hypot((x - land.SQUARE[0]) / 6.2, (z - land.SQUARE[1]) / 4) < 1 or float(land.stream(x, z)[0]) < 2.3: continue
            if any(math.hypot(x - a, z - b) < 4.1 for a, b in land.PLACES.values()): continue
            placed.append((x, z)); street_lamp(k, x, z, turn - side * pi / 2)
    for z in (17.6, 19.4): street_lamp(k, 1.2, z, -pi / 2, ground(1.2, z)); street_lamp(k, -1.2, z, pi / 2, ground(-1.2, z))
    return placed


def walls(k):
    """Dry-stone walls either side of the gate, with a slate on top."""
    for s in (-1, 1):
        line = [(4.1, 14), (6.6, 14.35), (9, 14.6), (11.4, 14.55), (13.6, 14.2), (15.6, 13.7)]
        for (x, z), (u, v) in zip(line, line[1:]):
            long = math.dist((x, z), (u, v)); turn = math.atan2(z - v, u - x)
            with k.put(s * (x + u) / 2, 0, (z + v) / 2, s * turn): k.box(long + .1, .52, .3, 'stacked', 0, -.05, 0).box(long + .16, .05, .4, 'slate', 0, .47, 0)
        for x, z in line[::2] + line[-1:]: k.box(.42, .72, .42, 'stacked', s * x, -.05, z).box(.54, .06, .54, 'slate', s * x, .67, z).turned([(.1, 0), (.12, .07), (.04, .2), (0, .24)], 'stone', s * x, .73, z, sides=8)


def pier(k):
    rnd = random.Random(1); y = -.42; z0, long, wide = 21.2, 9.4, 1.9
    for i in range(int(long / .17)): k.box(wide + rnd.random() * .1, .045, .15, 'planks', rnd.random() * .06 - .03, y, z0 + i * .17, ry=(rnd.random() - .5) * .02, along=0)
    for s in (-1, 1):
        k.box(.09, .12, long, 'darkwood', s * .72, y - .12, z0 + long / 2 - .1, along=2)
        for i in range(6):
            z = z0 + .3 + i * (long - .6) / 5; k.cyl(.075, 2.5, 'darkwood', s * .92, -2.05, z, sides=8).turned([(.082, 0), (.082, .05), (0, .08)], 'rust', s * .92, .44, z, sides=8)
            if i: p = z - (long - .6) / 5; k.pipe([(s * .92, .36 - .12 * sin(t * pi), p + (z - p) * t) for t in (0, .2, .4, .6, .8, 1)], .016, 'cloth', '#c9b48a', 5)
    for x, z, s in ((-.55, 28.6, .42), (-.2, 28.95, .34), (-.6, 28.05, .3), (.62, 23.6, .3)): k.box(s, s * .85, s, 'planks', x, y + .04, z, ry=x)
    for x, z in ((.6, 29.1), (.62, 28.65), (.3, 29.3)): k.turned([(.12, 0), (.155, .12), (.155, .22), (.12, .34), (0, .34)], 'wood', x, y + .04, z, '#a77b4c', 12); [k.turned([(.148, h), (.152, h + .025)], 'rust', x, y + .04, z, sides=12) for h in (.07, .24)]
    street_lamp(k, .8, 30.2, pi, y); street_lamp(k, -.8, 30.2, pi, y)


def boat(k):
    """A rowing boat, 1.9 long, with its keel along z."""
    def hull(u, v):
        t = v * 2 - 1; w = .36 * (1 - abs(t) ** 2.6) ** .7 + .012; a = (u - .5) * pi; return sin(a) * w, .3 - cos(a) * .3 * (1 - abs(t) ** 4 * .7) + .1 * abs(t) ** 3, t * .95
    k.sheet(hull, 10, 14, 'wood', lambda u, v: '#8a3a2a' if .16 < u < .84 else '#e8e2d6'); [k.box(.6, .025, .13, 'wood', 0, .2, z, '#b98850', along=0) for z in (-.42, .05, .5)]
    for s in (-1, 1): k.pipe([(s * .1, .24, -.5), (s * .16, .27, .62)], .014, 'wood', '#c9a26c', 5).box(.1, .012, .26, 'wood', s * .165, .265, .72, '#c9a26c')


def beach(k):
    for x, z, turn, tint in ((-9.8, 21.7, .4, RED), (-7.6, 22.4, .1, BLUE), (12.6, 21.3, -.5, TEAL), (15.2, 20.2, -.7, AMBER)):
        y = ground(x, z)
        with k.put(x, y, z, turn):
            k.pipe([(0, 0, 0), (.16, 1.02, 0)], .016, 'wood', '#d8c39a', 6); n = 8
            k.sheet(lambda u, v: (.17 + sin(u * TAU) * .72 * v, 1.06 - .26 * v * v - .025 * abs(sin(u * n * pi)) * v, cos(u * TAU) * .72 * v), n * 4, 4, 'cloth', lambda u, v: tint if int(u * n) % 2 else '#f6f0e2')
            for s in (-1, 1): k.box(.3, .03, .74, 'cloth', s * .3 + .05, .13, .32, tint if s < 0 else '#f6f0e2').box(.3, .03, .36, 'cloth', s * .3 + .05, .14, -.2, tint if s < 0 else '#f6f0e2', rx=-.7); [k.box(.022, .13, .022, 'wood', s * .3 + .05 + a * .13, 0, b, '#d8c39a') for a in (-1, 1) for b in (0, .66)]
    with k.put(-5.4, ground(-5.4, 23.0) + .02, 23.0, .7, rz=.16): boat(k)
    with k.put(-3.9, ground(-3.9, 23.6) + .02, 23.6, -.35, rz=-.14): boat(k)
    # A volleyball net and a wind-worn sign.
    y = ground(8.2, 21.8)
    for s in (-1, 1): k.cyl(.025, 1.05, 'wood', 8.2 + s * 1.5, y, 21.8, '#d8c39a', 7)
    for i in range(6): k.pipe([(6.7, y + .62 + i * .07, 21.8), (9.7, y + .62 + i * .07, 21.8)], .005, 'cloth', '#f6f0e2', 3)
    for i in range(26): k.pipe([(6.75 + i * .116, y + .62, 21.8), (6.75 + i * .116, y + .97, 21.8)], .004, 'cloth', '#f6f0e2', 3)
    k.turned([(0, -.1), (.07, -.07), (.1, 0), (.07, .07), (0, .1)], 'paint', 7.4, y + .1, 22.4, '#f3e3a0', 12)


def bridge(k):
    """A steel truss bridge with a plank deck, painted red like the ones over the Uhl."""
    steel, long, bays, high = '#a83a2c', 5.4, 6, 1.0
    with k.put(21.5, .1, .35, .36):
        for i in range(30): k.box(long / 30 - .02, .05, 1.5, 'planks', -long / 2 + (i + .5) * long / 30, 0, 0, along=2)
        step = long / bays; x = lambda i: -long / 2 + i * step
        for s in (-1, 1):
            z = s * .8; k.beam((x(0), .02, z), (x(bays), .02, z), .09, 'paint', steel, d=.13).beam((x(1), high, z), (x(bays - 1), high, z), .09, 'paint', steel, d=.11).beam((x(0), .04, z), (x(1), high, z), .08, 'paint', steel).beam((x(bays), .04, z), (x(bays - 1), high, z), .08, 'paint', steel)
            for i in range(1, bays): k.beam((x(i), 0, z), (x(i), high, z), .055, 'paint', steel)
            for i in range(1, bays - 1): k.beam((x(i), .04, z), (x(i + 1), high, z), .035, 'paint', steel).beam((x(i + 1), .04, z), (x(i), high, z), .035, 'paint', steel)
            k.pipe([(x(0), .42, z - s * .06), (x(bays), .42, z - s * .06)], .012, 'paint', '#e3e6ea', 5); [k.box(.7, .9, .5, 'stacked', e * (long / 2 + .1), -.9, z) for e in (-1, 1)]
        for i in range(bays + 1): k.beam((x(i), -.05, -.82), (x(i), -.05, .82), .07, 'paint', steel)


def block(k, x, y, z, w, floors, d, ry, accent=SAND):
    """A hostel: white walls, bands of windows, balconies and a hipped roof of pale blue metal."""
    storey = .72; h = floors * storey + .1; n, m = max(3, round(w / .52)), max(2, round(d / .55))
    holes = lambda wide, count: [hole for f in range(floors) for hole in row(wide, count, f * storey + .22, wide / count * .5, .36, 'lit' if f % 2 else 'window')]
    with k.put(x, y, z, ry):
        k.box(w + .14, .7, d + .14, 'stacked', 0, -.66, 0); k.house(w, h, d, 'plaster', holes(w, n), holes(w, n), holes(d, m), holes(d, m), tint=WHITE, deep=.07, frame='paint', frame_tint='#3b4653', bars=(1, 0))
        for f in range(floors):
            k.box(w + .1, .05, d + .1, 'concrete', 0, f * storey + .06, 0, '#e8e2d2')
            if f: k.box(w * .34, .04, .3, 'concrete', w * .22, f * storey + .06, d / 2 + .15, '#e8e2d2'); k.rail([(w * .05, f * storey + .1, d / 2 + .28), (w * .39, f * storey + .1, d / 2 + .28)], .2, 'paint', .1, .018, '#e3e6ea')
        k.box(w * .16, h + .24, d + .08, 'plaster', -w * .32, 0, 0, accent)
        k.hip(w, d, .5 + d * .12, 'sheet', .2, .06, SHEET, 'sheet', y=h + .06, curve=0, seams=True)


def campus(k):
    x, z, _, y = land.PADS['tower']; r, floors, storey = 2.4, 5, .84
    with k.put(x, y, z):
        k.turned([(r + .5, -.8), (r + .45, .06), (0, .06)], 'stacked', sides=40)
        with k.warp(curl(r)):
            wide = TAU * r; n = 28; k.wall(wide, floors * storey + .1, 'plaster', [hole for f in range(floors) for hole in row(wide, n, f * storey + .28, wide / n * .78, .4, 'lit' if f % 2 else 'window')], WHITE, .08, 'paint', cut=.3, frame_tint='#3b4653', bars=(1, 0))
            for f in range(floors): k.box(wide, .05, .2, 'concrete', 0, f * storey + .75, .1, '#e8e2d2', cut=n)
            for i in range(0, n, 4): k.box(.12, floors * storey + .1, .1, 'concrete', -wide / 2 + wide * i / n, 0, .05, SAND)
        top = floors * storey + .1; k.turned([(r - .1, 0), (r + .42, 0), (r + .5, .05), (r + .5, .12), (r * .5, .62), (.36, .78), (.36, .96), (0, 1.12)], 'sheet', 0, top, 0, SHEET, 44); [k.beam((sin(a) * (r + .48), top + .13, cos(a) * (r + .48)), (sin(a) * .4, top + .79, cos(a) * .4), .022, 'sheet', SHEET) for a in around(32)]
        k.box(1, top + .3, .9, 'plaster', -r - .15, 0, .3, SAND).box(1.1, .1, 1, 'sheet', -r - .15, top + .3, .3, SHEET); k.box(.7, .8, .06, 'glow', 0, .06, r + .06).box(1.3, .06, .6, 'concrete', 0, .95, r + .3, '#e8e2d2')
    for pad, blocks in (('hostels', ((-1.9, .6, 2.7, 3, 1.35, .25, SAND), (1.7, 1.0, 2.6, 3, 1.35, .1, '#e8b45a'), (-.2, -1.7, 3.3, 4, 1.4, .18, SAND))), ('hostelsUp', ((-1.7, .5, 2.7, 3, 1.35, .1, '#e8b45a'), (1.8, .2, 2.7, 4, 1.35, -.05, SAND), (.2, -2.2, 3.4, 4, 1.4, 0, SAND))), ('hostelsFar', ((-1.2, .5, 2.6, 4, 1.35, .3, SAND), (1.6, -.5, 2.4, 3, 1.3, .2, '#e8b45a')))):
        px, pz, _, py = land.PADS[pad]
        for dx, dz, w, floors, d, ry, accent in blocks: block(k, px + dx, py, pz + dz, w, floors, d, ry, accent)


def temple(k):
    """A three-tiered temple of deodar and slate beside a round lake, after Prashar above Mandi."""
    x, z, _, y = land.PADS['temple']
    with k.put(x, y, z, -.35):
        k.box(4.3, .5, 4.3, 'stacked', 0, -.35, 0).box(3.6, .22, 3.6, 'stone', 0, .15, 0).courses(2.1, 2.1, 1.5, 5, y=.37)
        with k.put(0, .37, 1.06): k.box(.66, 1.15, .08, 'darkwood').box(.46, .98, .04, 'glow', 0, .04, .03, '#ffb868').box(.9, .1, .2, 'darkwood', 0, 1.15, .04)
        for a in (-1, -.33, .33, 1):
            for b in (-1, 1): k.box(.1, 1.5, .1, 'darkwood', a * 1.55, .37, b * 1.55); k.box(.1, 1.5, .1, 'darkwood', b * 1.55, .37, a * 1.55)
        k.rail([(-1.55, .37, 1.55), (-.55, .37, 1.55)], .3, gap=.12).rail([(.55, .37, 1.55), (1.55, .37, 1.55)], .3, gap=.12)
        k.hip(3.3, 3.3, 1.05, 'slate', .5, y=1.95, top=1.5).box(1.44, .5, 1.44, 'planks', 0, 2.9, 0).hip(1.6, 1.6, .85, 'slate', .5, y=3.45, top=.8).cyl(.42, .45, 'planks', 0, 4.2, 0, sides=16)
        k.turned([(.98, -.04), (1.0, .02), (.62, .5), (.24, 1.1), (0, 1.35)], 'slate', 0, 4.65, 0, sides=20).turned([(.1, 0), (.06, .1), (.13, .22), (.05, .36), (0, .6)], 'gold', 0, 5.95, 0, sides=10); k.steps(1, 4, .08, .14, 'stone', 0, .0, 1.8)
        for s in (-1, 1): lantern(k, s * .5, 1.8, 1.6, 1.3); k.cyl(.02, 2.2, 'darkwood', s * 2.0, 0, 1.9, sides=5).sheet(lambda u, v, s=s: (s * 2.0 + .02 + u * .22, 2.15 - v * 1.6, 1.9 + .02 * sin(v * 9)), 2, 8, 'cloth', '#c4501c')
    lx, lz, _, ly = land.PADS['lake']
    for i, a in enumerate(around(34)): k.turned([(.16, -.1), (.2, .02), (.1, .12), (0, .13)], 'stone', lx + sin(a) * 2.86, ly, lz + cos(a) * 2.86, sides=6)


def shrubs_in_beds(k):
    """Stone-edged flower beds beside the hall and the gate."""
    for x, z, w, turn in ((-6.3, -.2, 1.6, .5), (6.2, -.3, 1.6, -.5), (-4.4, 10.9, 1.8, .2), (4.4, 10.9, 1.8, -.2)):
        with k.put(x, 0, z, turn): [k.box(w, .14, .08, 'stacked', 0, 0, s * .34) for s in (-1, 1)]; [k.box(.08, .14, .6, 'stacked', s * w / 2, 0, 0) for s in (-1, 1)]; k.box(w - .06, .1, .62, 'rust', 0, 0, 0)


def balloon(k, one, two):
    """A hot-air balloon, 3.6 high, that stands on its basket."""
    shape = [(.2, 0), (.42, .3), (.8, .95), (1.08, 1.6), (1.18, 2.15), (1.06, 2.65), (.72, 3.02), (.3, 3.2), (0, 3.22)]; n = 16
    def skin(u, v):
        i = v * (len(shape) - 1); j = min(int(i), len(shape) - 2); t = i - j; r, y = (shape[j][m] * (1 - t) + shape[j + 1][m] * t for m in (0, 1)); r *= 1 + .02 * abs(sin(u * n * pi)); return sin(u * TAU) * r, .72 + y, cos(u * TAU) * r
    k.sheet(skin, n * 3, 24, 'cloth', lambda u, v: ('#f3ecdc' if .52 < v < .6 else two if v > .82 else one if int(u * n) % 2 else '#f3ecdc'), scale=.6)
    k.box(.36, .26, .36, 'thatch').box(.4, .04, .4, 'darkwood', 0, .24, 0); [k.pipe([(a * .17, .27, b * .17), (a * .14, .74, b * .14)], .008, 'cloth', '#4b4038', 4) for a in (-1, 1) for b in (-1, 1)]; k.cyl(.05, .07, 'sheet', 0, .52, 0, sides=8)


def everything():
    """All that never moves, as named Kits."""
    parts = {}
    for name, makers in {'square': (square, lanes, walls, shrubs_in_beds), 'shore': (pier, beach, bridge), 'hills': (campus, temple)}.items():
        parts[name] = Kit()
        for make in makers: make(parts[name])
    return parts
