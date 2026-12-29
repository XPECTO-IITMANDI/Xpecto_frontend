"""
The fifteen buildings of the village and the great lamp, each as a function that fills a Kit. They face z, stand on y = 0
and fit a plot 7.4 across. A building returns the parts that move as {name: (Kit, where it sits)}; the website moves them.
The old houses follow Himachal's kath-kuni towers of stone and deodar, and the hall follows the ring-shaped block at IIT Mandi.
"""
import math, random
from kit import Kit, TAU, around, curl

WHITE, SAND, SHEET, STONE = '#f4f1ea', '#ecd29a', '#9db8cc', '#cfc3ae'
RED, BLUE, AMBER, TEAL, PLUM = '#b5312a', '#2c5fa8', '#e2a32d', '#1f7f78', '#6a3f8f'
sin, cos, pi = math.sin, math.cos, math.pi


def row(w, n, y, hw, hh, kind='window'):
    """`n` holes for a wall `w` wide, evenly apart."""
    return [(-w / 2 + (i + .5) * w / n, y, hw, hh, kind) for i in range(n)]


def lantern(k, x, y, z, s=1):
    """A hanging brass lantern; its glass shines after dark."""
    with k.put(x, y, z, s=s):
        k.cyl(.008, .1, 'gold', 0, 0, 0, sides=4).turned([(.02, .02), (.07, -.02), (.055, -.04)], 'gold', sides=6).turned([(.045, -.17), (.055, -.05)], 'glow', sides=6).turned([(.0, -.2), (.06, -.18), (.05, -.16)], 'gold', sides=6).mark('lamp', 0, -.12, 0, .5)


def brazier(k, x, z, h=.62, y=0):
    """A stone pedestal with a bronze fire bowl. The website adds the flame."""
    k.box(.3, .1, .3, 'stone', x, y, z).box(.2, h - .1, .2, 'stacked', x, y + .1, z).turned([(.05, 0), (.19, .06), (.22, .14), (.18, .13), (0, .1)], 'gold', x, y + h, z, '#8a6a48', 12).mark('flame', x, y + h + .08, z, .42)


def banner(k, x, y, z, w, h, tint, ry=0, letter=None):
    with k.put(x, y, z, ry):
        k.cyl(.018, w + .12, 'darkwood', -w / 2 - .06, h, 0, sides=6, rz=-pi / 2).sheet(lambda u, v: ((u - .5) * w, h * (1 - v), .03 * sin(u * 9 + v * 3) * v), 6, 5, 'weave', tint)
        if letter: k.text(letter, w * .8, 'gold', 0, h * .4, .05, deep=.015)


def campus_hall(k):
    inner, outer, base, floor = 2.7, 4.0, .24, .92
    k.turned([(4.75, 0), (4.75, .08), (4.6, .08), (4.6, .16), (4.45, .16), (4.45, base), (0, base)], 'paving', sides=48)
    k.turned([(1.55, 0), (1.55, .06), (1.45, .06)], 'concrete', 0, base, -.7, '#d9d4c8', 32).disc(1.46, 'grass', 0, base + .05, -.7, sides=32)
    # The long curved block at the back has three floors; two lower wings reach round to the front.
    for middle, span, floors in ((pi, 2.86, 3), (1.1, .86, 2), (-1.1, .86, 2)):
        h = floors * floor + .16
        for radius, facing_in in ((outer, False), (inner, True)):
            wide = radius * span; n = round(wide / .52); holes = [hole for f in range(floors) for hole in row(wide, n, f * floor + .3, wide / n * .72, .46, 'lit' if f % 2 else 'window')]
            with k.put(0, base, 0, middle), k.warp(curl(radius, facing_in)):
                k.wall(wide, h, 'plaster', holes, WHITE, .1, 'paint', cut=.3, frame_tint='#3b4653', bars=(1, 0))
                for f in range(floors):
                    k.box(wide, .06, .1, 'concrete', 0, f * floor + .2, .05, '#e8e2d2', cut=n); k.box(wide, .05, .16, 'concrete', 0, f * floor + .8, .08, '#e8e2d2', cut=n)
                for i in range(n + 1):
                    if i % 4 == 0: k.box(.09, h, .12, 'concrete', -wide / 2 + wide * i / n, 0, .06, SAND)
        a, b = middle - span / 2, middle + span / 2; mid = (inner + outer) / 2; parts = max(8, round(span * 10)); over = .22
        k.turned([(inner - over, h + base - .06), (inner - over, h + base), (mid, h + base + .42), (outer + over, h + base), (outer + over, h + base - .06), (inner - over, h + base - .06)], 'sheet', tint=SHEET, sides=parts, a=a, b=b)
        for i in range(parts * 2 + 1):
            t = a + (b - a) * i / parts / 2; s, c = sin(t), cos(t)
            for r in (inner - over, outer + over): k.beam((s * r, h + base + .015, c * r), (s * mid, h + base + .435, c * mid), .022, 'sheet', SHEET)
        k.turned([(mid - .05, h + base + .4), (mid, h + base + .47), (mid + .05, h + base + .4)], 'sheet', tint='#86a3b8', sides=parts, a=a, b=b)
        for t, turn in ((a, a - pi / 2), (b, b + pi / 2)):
            with k.put(sin(t) * mid, base, cos(t) * mid, turn):
                d = outer - inner; k.wall(d, h, 'plaster', [(0, f * floor + .3, .3, .46) for f in range(1, floors)] + [(0, 0, .4, .78, 'door')], SAND, .1); k.prism([(-d / 2 - over, h), (d / 2 + over, h), (0, h + .4)], .04, 'plaster', 0, 0, -.02, SAND)
    # The auditorium in front: glass behind white columns, under a wide metal roof.
    z, r = 2.75, 1.72
    k.turned([(r + .42, 0), (r + .42, .1), (0, .1)], 'concrete', 0, base, z, '#ddd6c8', 40)
    with k.put(0, base + .1, z), k.warp(curl(r)):
        n = 26; wide = TAU * r; k.wall(wide, 2.05, 'plaster', row(wide, n, .1, wide / n * .8, 1.15, 'lit') + row(wide, n, 1.42, wide / n * .8, .34), WHITE, .1, 'paint', cut=.22, frame_tint='#3b4653', bars=(0, 2))
        k.box(wide, .07, .2, 'concrete', 0, 1.3, .1, SAND, cut=n)
    for a in around(16, TAU / 32):
        if cos(a) > -.55: k.cyl(.06, 2.05, 'concrete', sin(a) * (r + .3), base + .1, z + cos(a) * (r + .3), '#f3efe6', 10, caps=False)
    top = base + 2.15; k.turned([(r + .5, 0), (r + .62, .05), (r + .62, .14), (r + .5, .17), (r * .55, .58), (.42, .74), (.42, .98), (.5, 1), (.46, 1.06), (0, 1.22)], 'sheet', 0, top, z, SHEET, 48).turned([(0, 0), (r + .5, 0)], 'plaster', 0, top + .001, z, WHITE, 40)
    for a in around(36): k.beam((sin(a) * (r + .6), top + .17, z + cos(a) * (r + .6)), (sin(a) * .44, top + .755, z + cos(a) * .44), .02, 'sheet', SHEET)
    k.turned([(.425, .76), (.425, .96)], 'glow', 0, top, z, sides=16).turned([(.05, 0), (.03, .1), (.07, .2), (.02, .34), (0, .52)], 'gold', 0, top + 1.2, z, sides=10)
    # The way in.
    with k.put(0, base, z + r + .28):
        k.box(1.9, .09, 1.05, 'concrete', 0, 1.42, .1, '#f3efe6').box(1.96, .2, .05, 'paint', 0, 1.4, .63, '#24466e').text('XPECTO', .2, 'gold', 0, 1.44, .67, deep=.02)
        for s in (-1, 1): k.cyl(.055, 1.42, 'concrete', s * .82, 0, .5, '#f3efe6', 10); lantern(k, s * .5, 1.4, .4)
        k.box(.86, 1.05, .06, 'glow', 0, .1, -.22); [k.box(.03, 1.1, .1, 'paint', x, .1, -.2, '#2b333d') for x in (-.44, -.22, 0, .22, .44)]
        k.steps(1.9, 4, .06, .13, 'concrete', 0, -base, .62, tint='#d5cfc2')
    for s in (-1, 1):
        banner(k, s * 2.35, .7, z + 1.35, .42, 1.1, BLUE if s < 0 else AMBER, s * .75, 'X'); brazier(k, s * 1.35, z + r + 1.15, .55)
        for t in (1.75, 2.2): k.box(.34, .22, .34, 'concrete', s * t, base, z + 1.75 - (t - 1.75), '#d9d4c8').turned([(.13, 0), (.17, .12), (.1, .26), (0, .3)], 'grass', s * t, base + .2, z + 1.75 - (t - 1.75), sides=8)
    k.cyl(.03, 2.6, 'paint', 0, base, -.7, '#e6e8ec', 8).turned([(.05, 0), (0, .09)], 'gold', 0, base + 2.6, -.7, sides=8)
    return {}


def arena(k):
    rnd = random.Random(4); a0, a1 = .5, TAU - .5
    k.turned([(4.55, 0), (4.55, .05), (0, .05)], 'paving', sides=48)
    rows, r0, step, rise = 7, 2.15, .24, .17
    profile = [(r0, .05), (r0, .34)]
    for i in range(rows): profile += [(r0 + step * (i + 1), .34 + rise * i), (r0 + step * (i + 1), .34 + rise * (i + 1))]
    end = r0 + step * rows; high = .34 + rise * rows; profile += [(end + .14, high), (end + .14, .05)]
    k.turned(profile, 'concrete', sides=44, a=a0, b=a1, tint='#cbc6bc')
    for t, s in ((a0, 1), (a1, -1)):
        with k.put(0, 0, 0, t): k.add([(0, h, r) for r, h in profile], [tuple(range(len(profile)))[::s]], 'concrete', '#c2bdb2')
    # Rows of seats, in blocks between the stairs.
    for i in range(rows):
        r, y = r0 + step * (i + .62), .34 + rise * i; n = int((a1 - a0) * r / .155)
        for j in range(n):
            t = a0 + (a1 - a0) * (j + .5) / n; block = (t - a0) / (a1 - a0) * 6 % 1
            if block < .07 or block > .93: continue
            with k.put(sin(t) * r, y, cos(t) * r, t + pi):
                tint = '#c23a30' if (int((t - a0) / (a1 - a0) * 6) + (i > 4)) % 2 else '#e9e4da'; k.add([(-.06, .075, .06), (.06, .075, .06), (.06, .07, -.04), (-.06, .07, -.04), (-.06, .19, -.06), (.06, .19, -.06), (-.06, .0, .055), (.06, .0, .055)], [(0, 1, 2, 3), (3, 2, 5, 4), (4, 5, 2, 3), (6, 7, 1, 0)], 'paint', tint)
    # Timber fins round the outside.
    for i in range(72):
        t = a0 + .03 + (a1 - a0 - .06) * i / 71; k.box(.05, high + .16, .2, 'wood', sin(t) * (end + .3), .05, cos(t) * (end + .3), '#a9713f', t)
    k.turned([(end + .2, 0), (end + .42, 0), (end + .42, .07), (end + .2, .07), (end + .2, 0)], 'darkwood', 0, high + .18, 0, sides=44, a=a0, b=a1)
    # Masts hold a white canopy over the stands.
    masts, front, back = 11, 2.5, end + .55
    spots = [a0 + .05 + (a1 - a0 - .1) * i / (masts - 1) for i in range(masts)]
    for i, t in enumerate(spots):
        s, c = sin(t), cos(t); k.pipe([(s * back, .05, c * back), (s * (back + .06), 3.5, c * (back + .06))], .045, 'sheet', '#e3e6ea', 8); k.pipe([(s * (back + .06), 3.45, c * (back + .06)), (s * front, 2.8, c * front)], .012, 'sheet', '#c9ced6', 4)
        k.pipe([(s * back, 2.2, c * back), (s * front, 2.62, c * front)], .03, 'sheet', '#e3e6ea', 6)
        if i % 3 == 1:
            with k.put(s * (back + .02), 3.45, c * (back + .02), t + pi, .5): k.box(.5, .26, .06, 'paint', 0, 0, 0, '#33383f'); [k.box(.13, .1, .02, 'glow', -.16 + .16 * a, .02 + .12 * b, .035) for a in range(3) for b in range(2)]
    for t, u in zip(spots, spots[1:]):
        def cover(p, q, t=t, u=u):
            a = t + (u - t) * p; dip = 1 - (2 * p - 1) ** 2; r = back + (front - back) * q - dip * (.22 if q > .99 else 0) - dip * .22 * (q > .85) * (q <= .99); return sin(a) * r, 2.22 + .42 * q - dip * .16 * (.4 + q), cos(a) * r
        k.sheet(cover, 6, 6, 'cloth', '#f6f3ec')
    # The ring, behind clear screens.
    k.turned([(0, .02), (1.95, .02), (1.95, 0)], 'paint', 0, .1, 0, '#2a2f38', 40).turned([(1.95, 0), (1.95, .14), (2.02, .14), (2.02, 0)], 'paint', 0, .05, 0, AMBER, 40)
    for i in range(16):
        t = i / 16 * TAU; k.box(.1, .16, .022, 'paint', sin(t) * 1.985, .05, cos(t) * 1.985, '#1d2026', t); k.pipe([(sin(t) * 1.98, .1, cos(t) * 1.98), (sin(t) * 1.98, .62, cos(t) * 1.98)], .012, 'sheet', '#e3e6ea', 5)
    k.pipe([(sin(t) * 1.98, .62, cos(t) * 1.98) for t in around(40)], .014, 'sheet', '#e3e6ea', 5, closed=True)
    k.turned([(1.2, .125), (1.26, .125)], 'paint', sides=40, tint='#e9e4da'); k.box(1.9, .004, .05, 'paint', 0, .122, 0, '#e9e4da')
    # The way in.
    for s in (-1, 1): k.truss((s * 1.15, .05, 3.5), (s * 1.15, 2.5, 3.5), .2); banner(k, s * 1.5, .9, 3.62, .5, 1.35, RED if s < 0 else BLUE)
    k.truss((-1.25, 2.4, 3.5), (1.25, 2.4, 3.5), .2); k.box(2.1, .52, .06, 'paint', 0, 1.72, 3.56, '#1d232c').text('ARENA', .38, 'glow', 0, 1.84, 3.6, deep=.03)
    bots = {}
    for name, tint in (('bot-a', BLUE), ('bot-b', RED)):
        b = Kit(); b.prism([(-.24, 0), (.24, 0), (.24, .11), (.02, .17), (-.24, .15)], .36, 'paint', 0, .03, 0, tint, ry=pi).box(.2, .012, .22, 'sheet', .08, .165, 0, '#cfd4da')
        for x in (-.15, .15): [b.cyl(.075, .05, 'paint', x, .075, z, '#17191d', 12, rx=pi / 2) for z in (-.24, .19)]
        b.cyl(.015, .1, 'sheet', -.3, .1, -.05, sides=6, rx=pi / 2); [b.beam((-.2, .1, s * .07), (-.32, .1, s * .07), .025, 'sheet', '#cfd4da') for s in (-1, 1)]; b.cyl(.12, .03, 'gold', -.32, .1, -.015, '#c9b48a', 10, rx=pi / 2); b.pipe([(.12, .17, .1), (.13, .36, .11)], .005, 'paint', '#17191d', 3)
        bots[name] = (b, (-.75 if name == 'bot-a' else .75, .12, 0))
    return bots


def workshop(k):
    w, d, h = 5.2, 3.9, 1.75; z = -.75
    k.box(7, .08, 7, 'concrete', 0, 0, 0, '#c9c3b6').box(w + .3, .14, d + .3, 'stacked', 0, .06, z)
    with k.put(0, .2, z):
        front = [(-1.25, 0, 1.9, 1.4, 'open'), (.6, .5, .62, .72, 'lit'), (1.42, .5, .62, .72, 'lit'), (2.2, 0, .46, 1, 'door')]
        side = row(d, 4, .7, .6, .7); k.house(w, h, d, 'corrugated', front, row(w, 6, .7, .56, .7), side, side, tint='#5d8a87', frame='paint', frame_tint='#23292f', deep=.1, bars=(1, 1), lined=True)
        # Saw-tooth roof, with glass that faces north.
        n = 3; wide = w / n
        for i in range(n):
            x = -w / 2 + wide * i
            with k.put(x, h, 0):
                k.add([(0, 0, d / 2 + .12), (0, .78, d / 2 + .12), (0, .78, -d / 2 - .12), (0, 0, -d / 2 - .12)], [(3, 2, 1, 0)], 'glow', '#dfeaf0'); [k.beam((-.01, 0, -d / 2 + d * j / 6), (-.01, .78, -d / 2 + d * j / 6), .035, 'paint', '#23292f') for j in range(7)]
                k.beam((0, .39, -d / 2), (0, .39, d / 2), .03, 'paint', '#23292f')
                p = [(0, .8, d / 2 + .16), (wide + .05, .02, d / 2 + .16), (wide + .05, .02, -d / 2 - .16), (0, .8, -d / 2 - .16)]; k.add(p + [(a, b - .06, c) for a, b, c in p], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], 'corrugated', '#b9c4c9', along=0)
                for s in (-1, 1): k.prism([(0, 0), (wide, 0), (0, .78)], .04, 'corrugated', 0, 0, s * d / 2, '#5d8a87')
        # Inside: benches, shelves and lights.
        k.box(w - .1, .02, d - .1, 'concrete', 0, 0, 0, '#a8a49a')
        for x in (-1.9, -.9): k.box(.8, .05, .4, 'wood', x, .42, -.4, '#c08a52'); [k.box(.05, .42, .05, 'sheet', x + a, 0, -.4 + b, '#4a5058') for a in (-.36, .36) for b in (-.16, .16)]
        for i in range(5): k.box(.16, .1 + .05 * (i % 3), .14, 'paint', -2.2 + i * .33, .47, -.4, ['#c23a30', '#2c5fa8', '#e2a32d', '#3a3f47', '#d8dbe0'][i])
        for x in (-2, -.8): k.box(1, .04, .1, 'glow', x, 1.6, .4)
        k.box(1.9, .3, .16, 'corrugated', -1.25, 1.42, .02, '#4a5058')
    with k.put(w / 2 - .5, .2, z + d / 2 + .06):
        g = 14; pts = []
        for i in range(g):
            for t, r in ((-.28, .36), (-.18, .46), (.18, .46), (.28, .36)): a = (i + t) / g * TAU; pts.append((sin(a) * r, cos(a) * r))
        k.prism(pts[::-1], .06, 'sheet', -.55, 1.95, 0, AMBER).cyl(.14, .1, 'paint', -.55, 1.95, -.02, '#23292f', 14, rx=pi / 2)
    k.text('WORKSHOP', .27, 'paint', -1.25, 1.68, z + d / 2 + .1, '#f4f1ea', .03)
    # The yard: a drone pad, stock, and an arm that picks and places.
    k.cyl(.78, .05, 'concrete', 1.95, .08, 2.35, '#3a3f47', 32).turned([(.6, .056), (.68, .056)], 'paint', 1.95, .08, 2.35, '#f4f1ea', 32); [k.box(a, .008, b, 'paint', 1.95 + x, .128, 2.35, '#f4f1ea') for a, b, x in ((.1, .56, -.18), (.1, .56, .18), (.3, .1, 0))]
    k.box(.7, .1, .7, 'sheet', -1.9, .08, 2.3, '#4a5058').cyl(.22, .16, 'paint', -1.9, .18, 2.3, '#33383f', 18)
    k.box(.9, .32, .5, 'wood', -.55, .08, 2.55, '#c08a52'); [k.box(.16, .16, .16, 'paint', -.8 + i * .24, .4, 2.55 + .08 * (i % 2), [RED, BLUE, AMBER][i]) for i in range(3)]
    for i, (x, zz, s) in enumerate(((3.05, .4, .46), (3.1, -.15, .4), (3.02, .95, .36), (3.06, .34, .32))): k.box(s, s, s, 'planks', x, .08 + (.46 if i == 3 else 0), zz, ry=.2 * i)
    for i in range(5): k.pipe([(-3.2, .16 + .09 * (i // 3), .2 + .1 * (i % 3)), (-3.2, .16 + .09 * (i // 3), 2 + .1 * (i % 3))], .045, 'rust' if i % 2 else 'sheet', sides=7)
    arm = Kit(); arm.cyl(.17, .14, 'paint', 0, 0, 0, '#e2701d', 16).box(.2, .3, .16, 'paint', 0, .12, 0, '#e2701d').cyl(.09, .26, 'paint', 0, .36, -.13, '#33383f', 12, rx=pi / 2)
    upper = Kit(); upper.beam((0, 0, 0), (0, .72, 0), .13, 'paint', '#e2701d', d=.1).cyl(.08, .2, 'paint', 0, .72, -.1, '#33383f', 12, rx=pi / 2).pipe([(.07, .1, .06), (.13, .4, .07), (.07, .7, .06)], .014, 'paint', '#17191d', 5)
    fore = Kit(); fore.beam((0, 0, 0), (.62, 0, 0), .1, 'paint', '#e2701d', d=.08).cyl(.05, .12, 'paint', .62, -.12, 0, '#33383f', 10); [fore.beam((.62 + s * .035, -.12, 0), (.62 + s * .045, -.24, 0), .022, 'sheet', '#cfd4da') for s in (-1, 1)]
    drone = Kit(); drone.box(.2, .06, .13, 'paint', 0, 0, 0, '#23272e').box(.07, .05, .06, 'paint', 0, -.05, .05, '#17191d')
    for sx in (-1, 1):
        for sz in (-1, 1): drone.beam((sx * .06, .03, sz * .04), (sx * .24, .05, sz * .22), .022, 'paint', '#3a3f47').cyl(.022, .05, 'paint', sx * .24, .03, sz * .22, '#17191d', 8).turned([(.0, .085), (.13, .087)], 'glass', sx * .24, 0, sz * .22, '#9fb3c4', 14)
        drone.beam((sx * .1, -.1, -.1), (sx * .1, -.1, .12), .012, 'paint', '#17191d').beam((sx * .06, 0, 0), (sx * .1, -.1, 0), .012, 'paint', '#17191d')
    return {'arm-base': (arm, (-1.9, .34, 2.3)), 'arm-upper': (upper, (-1.9, .7, 2.3)), 'arm-fore': (fore, (-1.9, 1.42, 2.3)), 'drone': (drone, (1.95, 1.3, 2.35))}


def stage(k):
    w, d, y = 7, 4, .62; z = -.9
    k.box(w, .05, d, 'wood', 0, y - .05, z, '#4b4038', along=0).box(w - .06, y - .05, d - .06, 'cloth', 0, 0, z, '#15161a')
    for i in range(9): k.box(.5, .035, .03, 'glow', -3.2 + i * .8, y - .07, z + d / 2 + .005)
    # Four towers and a roof of box truss, with a dark cover stretched over it.
    top, fx, fz, bz = 4.15, w / 2 - .22, z + d / 2 - .25, z - d / 2 + .3
    for x in (-fx, fx):
        for zz in (fz, bz): k.truss((x, 0, zz), (x, top, zz), .26); k.box(.5, .08, .5, 'sheet', x, 0, zz, '#4a5058')
        k.truss((x, top - .1, bz), (x, top - .1, fz), .24)
    for zz in (bz, z, fz): k.truss((-fx, top - .1, zz), (fx, top - .1, zz), .24)
    crown = lambda u, v: ((u - .5) * (w + .5), top + .12 + sin(u * pi) * .78 + .12 * (v > .98), bz - .35 + (fz - bz + 1) * v); k.sheet(crown, 14, 6, 'cloth', '#23242b')
    k.sheet(lambda u, v: ((u - .5) * (w + .5), top + .12 + sin(u * pi) * .78 * (1 - v) - .1 * v, fz + .66), 14, 2, 'cloth', PLUM)
    with k.put(0, top + .28, fz + .7): k.text('XPECTO', .5, 'glow', 0, 0, 0, '#ffe2b0', .05)
    # Speakers hang in curved lines on both sides; the big ones stand below.
    for s in (-1, 1):
        for i in range(8):
            t = i * .055; k.box(.56, .2, .34, 'paint', s * (fx - .02), 3.5 - i * .215 - .05, fz + .42 - .02 * i * i * .35, '#1a1b1f', rx=t); k.box(.5, .15, .01, 'paint', s * (fx - .02), 3.52 - i * .215 - .05, fz + .6 - .02 * i * i * .35, '#33353c', rx=t)
        k.pipe([(s * (fx - .02), 3.72, fz + .42), (s * (fx - .02), top, fz + .1)], .012, 'sheet', sides=4)
        for i in range(3): k.box(.62, .42, .5, 'paint', s * (fx - .1 - (i % 2) * .64), (i // 2) * .43, fz + .75, '#1a1b1f'); k.cyl(.16, .01, 'paint', s * (fx - .1 - (i % 2) * .64), .21 + (i // 2) * .43, fz + 1.005, '#33353c', 16, rx=pi / 2)
    # Moving-head lamps along the trusses.
    for i in range(9):
        x = -2.8 + i * .7
        for zz in (fz, bz + .1): k.box(.12, .06, .1, 'paint', x, top - .34, zz, '#1a1b1f').cyl(.055, .15, 'paint', x, top - .4, zz, '#23262d', 9, rx=pi - .5).cyl(.045, .012, 'glow', x, top - .535, zz + .072, ['#ffd9a8', '#ff8fc0', '#8fd0ff'][i % 3], 9, rx=pi - .5)
    # The band's things.
    k.box(1.6, .22, 1.1, 'paint', 0, y, z - .75, '#1a1b1f')
    with k.put(0, y + .22, z - .75):
        k.cyl(.2, .22, 'paint', 0, .2, .1, RED, 18, rx=pi / 2).cyl(.19, .005, 'paint', 0, .2, .325, '#f4f1ea', 18, rx=pi / 2)
        for x, yy, zz, r in ((-.17, .42, .12, .09), (.14, .42, .12, .1), (.32, .28, -.08, .13), (-.34, .3, -.1, .11)): k.cyl(r, r * 1.1, 'paint', x, yy, zz, RED, 14, rx=.25).cyl(r * .98, .006, 'paint', x, yy + r * 1.08, zz + .03, '#f4f1ea', 14, rx=.25)
        for x, yy, zz in ((-.46, .62, .16), (.46, .66, .14), (-.52, .5, -.08)): k.pipe([(x, 0, zz), (x, yy, zz)], .008, 'sheet', sides=4).cyl(.14, .008, 'gold', x, yy, zz, '#d9b566', 16, top=.02, rx=.2)
        k.cyl(.1, .22, 'paint', 0, 0, -.25, '#17191d', 12)
    for x in (-1.7, 0, 1.6): k.pipe([(x, y, z + .95), (x, y + .52, z + .95), (x + .04, y + .6, z + 1.05)], .007, 'paint', '#17191d', 4).turned([(0, 0), (.022, .02), (.018, .06), (0, .07)], 'sheet', x + .04, y + .59, z + 1.06, sides=7); [k.box(.4, .16, .24, 'paint', x, y, z + 1.55, '#1a1b1f', rx=-.5) for x in (-1.7, 0, 1.6)]
    k.box(.8, .04, .26, 'paint', 1.9, y + .38, z - .4, '#17191d').box(.74, .015, .14, 'paint', 1.9, y + .42, z - .34, '#f4f1ea'); [k.beam((1.9 + a * .3, y, z - .4 + b * .1), (1.9 - a * .3, y + .38, z - .4 + b * .1), .02, 'sheet', '#4a5058') for a in (-1, 1) for b in (-1, 1)]
    for x in (-2.3, 2.9): k.box(.36, .42, .26, 'paint', x, y, z - .95, '#2b2320').box(.32, .28, .01, 'cloth', x, y + .05, z - .815, '#8a7a5c')
    # The crowd barrier, side ramps and cases.
    for i in range(11): x = -3.3 + i * .6; k.box(.58, .012, .3, 'sheet', x + .3, 0, 2.65, '#9aa0a8'); k.box(.58, .42, .015, 'sheet', x + .3, .01, 2.55, '#b7bcc4'); k.beam((x + .3, .4, 2.56), (x + .3, .02, 2.82), .02, 'sheet', '#9aa0a8')
    k.steps(.7, 8, .078, .11, 'wood', 2.7, 0, z + d / 2, tint='#4b4038')
    for i, (x, zz) in enumerate(((-3.25, 1.7), (-3.2, 2.2), (3.3, 2.1))): k.box(.44, .32 + .1 * (i % 2), .3, 'paint', x, 0, zz, '#26282e', ry=.3 * i).box(.46, .02, .32, 'sheet', x, .2, zz, '#b7bcc4', ry=.3 * i)
    screen = Kit(); sw, sh = 4.6, 2.35; screen.add([(-sw / 2, 0, 0), (sw / 2, 0, 0), (sw / 2, sh, 0), (-sw / 2, sh, 0)], [(0, 1, 2, 3)], 'screen', '#8a6cff', [[(0, 0), (1, 0), (1, 1), (0, 1)]])
    k.box(sw + .1, sh + .1, .12, 'paint', 0, y + .85, bz + .22, '#101116')
    for s in (-1, 1): k.box(1, 1.7, .08, 'paint', s * 2.95, y + 1.1, bz + .4, '#101116', ry=-s * .35); screen.add([(s * 2.95 - .46 * cos(.35), 1.1 - .8, .235 + .46 * sin(.35) * (1 if s < 0 else -1) * -1), (s * 2.95 + .46 * cos(.35), .3, .235 + .46 * sin(.35) * (1 if s < 0 else -1)), (s * 2.95 + .46 * cos(.35), 1.9, .235 + .46 * sin(.35) * (1 if s < 0 else -1)), (s * 2.95 - .46 * cos(.35), 1.9, .235 - .46 * sin(.35) * (1 if s < 0 else -1))], [(0, 1, 2, 3)], 'screen', '#8a6cff', [[(.1 + .4 * (s > 0), .05), (.4 + .4 * (s > 0), .05), (.4 + .4 * (s > 0), .95), (.1 + .4 * (s > 0), .95)]])
    return {'screen': (screen, (0, y + .9, bz + .29))}


def tent(k, r=.95, wall=.32, h=1.35, tint='#efe6d2', seed=0, rug=RED):
    """A canvas bell tent on a timber deck, with its door tied back."""
    n = 10; gap = .34
    k.cyl(r * 1.22, .1, 'planks', 0, 0, 0, sides=20)
    a0, a1 = gap, TAU - gap; at = lambda a, rr, y: (sin(a) * rr, y, cos(a) * rr); fold = lambda a: 1 + .012 * math.cos(a * n)
    k.sheet(lambda u, v: at(a0 + (a1 - a0) * u, r * fold(a0 + (a1 - a0) * u) * (1.01 - .02 * v), .1 + wall * (1 - v)), 40, 2, 'cloth', tint)
    def roof(u, v):
        a = a0 + (a1 - a0) * u; scallop = abs(math.cos((a - pi) * n / 2)); s = 1 - v; rr = (.05 + (r * 1.05 - .05) * s ** 1.12) * (1 - .045 * sin(pi * v) * (1 - scallop)); return at(a, rr, .1 + wall + (h - wall) * (1 - s ** .92) - .03 * (1 - v) * (1 - scallop))
    k.sheet(roof, 40, 8, 'cloth', tint)
    k.sheet(lambda u, v: at(a0 + (a1 - a0) * u, r * 1.055, .1 + wall - .1 * v * (.55 + .45 * abs(math.cos((a0 + (a1 - a0) * u) * n)))), 60, 1, 'cloth', rug)
    # The open door shows rugs, a bed and a lamp inside.
    for s in (-1, 1): k.sheet(lambda u, v: (s * (sin(gap) * r * (1 + .1 * u) + .03 * sin(v * 6)), .1 + (h * .62) * (1 - v), cos(gap) * r * (1.02 - .5 * (1 - v) * .62) + .07 * u), 3, 6, 'cloth', tint)
    k.sheet(lambda u, v: at(gap * (2 * u - 1) * (1 - .55 * v), r * (1 - .62 * v) * 1.03, .1 + wall + .32 + (h - wall - .34) * v), 4, 5, 'cloth', tint)
    k.cyl(.022, h - .05, 'darkwood', 0, .1, 0, sides=7).cyl(r * .8, .015, 'weave', 0, .1, 0, rug, 24).box(.34, .16, .8, 'cloth', -.42, .1, -.2, '#e8e2d6').box(.35, .05, .5, 'weave', -.42, .26, -.06, BLUE).box(.3, .07, .14, 'cloth', -.42, .26, -.5, '#ffffff'); lantern(k, .02, h - .3, .05, 1.2)
    k.turned([(.055, 0), (.03, .05), (.045, .1), (0, .18)], 'gold', 0, h + .06, 0, sides=8)
    for i in range(n):
        a = (i + .5) / n * TAU
        if abs((a + pi) % TAU - pi) < .3: continue
        k.pipe([at(a, r * 1.05, .1 + wall), at(a, r * 1.62, .0)], .006, 'cloth', '#d8cdb4', 3).beam(at(a, r * 1.62, .06), at(a, r * 1.66, -.04), .025, 'darkwood')


def camp(k):
    rnd = random.Random(8)
    k.disc(3.7, 'grass', 0, .012, 0, sides=36).disc(1.0, 'cobble', .1, .02, .55, sides=24)
    for i, (x, z, ry, s, tint, rug) in enumerate(((-2.3, -1.9, .5, 1, '#efe6d2', RED), (.1, -2.55, 0, 1.08, '#f3ecdc', AMBER), (2.45, -1.75, -.55, 1, '#e9dfc8', TEAL), (-2.6, .95, 1.15, .9, '#f3ecdc', BLUE), (2.65, .95, -1.15, .9, '#efe6d2', PLUM))):
        with k.put(x, .01, z, ry, s=s): tent(k, tint=tint, seed=i, rug=rug)
    # Seats round the fire, and lights strung from poles.
    k.mark('flame', .1, .1, .55, .8)
    for a in (.4, 1.5, 2.5, 3.8, 4.9):
        with k.put(.1 + sin(a) * 1.02, 0, .55 + cos(a) * 1.02, a + pi): k.beam((-.34, .1, 0), (.34, .1, 0), .15, 'darkwood', d=.17); [k.cyl(.05, .08, 'darkwood', s * .25, 0, 0, sides=6) for s in (-1, 1)]
    for i in range(10): a = i / 10 * TAU; k.turned([(0, .1), (.075, .06), (.08, 0)], 'stone', .1 + sin(a) * .36, .02, .55 + cos(a) * .36, sides=6)
    for i in range(5): a = i / 5 * TAU; k.pipe([(.1 + sin(a) * .26, .05, .55 + cos(a) * .26), (.1 - sin(a) * .02, .36, .55 - cos(a) * .02)], .032, 'darkwood', sides=6)
    poles = [(-1.25, 2.4), (-1.35, -.45), (1.45, -.45), (1.35, 2.4)]
    for x, z in poles: k.cyl(.03, 1.75, 'darkwood', x, 0, z, sides=7)
    for (x, z), (u, v) in zip(poles, poles[1:]): k.lights((x, 1.72, z), (u, 1.72, v), .26)
    for x, z in poles: k.lights((x, 1.72, z), (.1, 2.05, .55), .2)
    for x, z, ry in ((-1.55, 2.75, .3), (1.75, 2.7, -.4)):
        with k.put(x, 0, z, ry): k.box(.7, .035, .36, 'wood', 0, .3, 0, '#b98850'); [k.beam((s * .28, 0, -.15 * t), (s * .28, .3, .15 * t), .03, 'wood', '#b98850') for s in (-1, 1) for t in (-1, 1)]; [k.box(.7, .03, .13, 'wood', 0, .17, t * .34, '#b98850') for t in (-1, 1)]
    for x, z, tint in ((-.9, 2.2, RED), (-1.05, 2.05, TEAL), (1, 2.35, AMBER)): k.turned([(.08, 0), (.11, .08), (.1, .24), (.05, .31), (0, .32)], 'cloth', x, .02, z, tint, 10).turned([(0, 0), (.05, .01), (.05, .05), (0, .06)], 'cloth', x, .31, z, '#e8e2d6', 8)
    with k.put(0, 0, 3.25): k.box(1.5, .34, .05, 'wood', 0, .82, 0, '#b98850').text('CAMPGROUND', .19, 'paint', 0, .92, .035, '#f4f1ea', .015); [k.cyl(.035, 1.2, 'darkwood', s * .62, 0, -.05, sides=7) for s in (-1, 1)]
    return {}


def gate(k):
    k.box(7.2, .06, 3.4, 'paving', 0, 0, .1)
    for s in (-1, 1):
        with k.put(s * 2.35, 0, 0):
            k.box(1.95, .3, 1.95, 'stacked', 0, 0, 0).courses(1.6, 1.6, 2.45, 8, y=.3)
            with k.put(0, .3, .84): k.box(.5, .95, .07, 'darkwood').box(.36, .8, .05, 'planks', 0, .04, .03).box(.62, .08, .12, 'darkwood', 0, .95, .02)
            for t in (-1, 1): k.box(.05, .3, .04, 'glow', 0, 1.75, t * .81)
            # A carved gallery leans out under the roof.
            k.box(2.3, .09, 2.3, 'darkwood', 0, 2.75, 0); [k.beam((a * .78, 2.3, b * .78), (a * 1.1, 2.75, b * 1.1), .07, 'darkwood') for a in (-1, 1) for b in (-1, 1)]
            with k.put(0, 2.84, 0): k.house(1.5, .95, 1.5, 'planks', *([row(1.5, 3, .32, .3, .44, 'lit')] * 4), deep=.07)
            c = 1.08; k.rail([(-c, 2.84, c), (c, 2.84, c), (c, 2.84, -c), (-c, 2.84, -c), (-c, 2.84, c)], .36, gap=.13, panel=True); [k.box(.07, .95, .07, 'darkwood', a * c, 2.84, b * c) for a in (-1, 1) for b in (-1, 1)]
            k.hip(2.3, 2.3, .72, 'slate', .32, y=3.8, top=.8).box(.78, .3, .78, 'darkwood', 0, 4.42, 0).hip(.8, .8, .62, 'slate', .3, y=4.72); k.turned([(.07, 0), (.04, .08), (.09, .17), (.03, .3), (0, .5)], 'gold', 0, 5.32, 0, sides=10)
        lantern(k, s * 1.3, 2.32, .75, 1.6); brazier(k, s * 1.28, 1.55, .6)
    # The bridge between the towers carries the name.
    for z in (-.55, .55): k.box(3.3, .16, .14, 'darkwood', 0, 2.42, z)
    for i in range(12): k.box(.24, .05, 1.3, 'planks', -1.44 + i * .262, 2.58, 0)
    for s in (-1, 1): k.rail([(-1.5, 2.63, s * .6), (1.5, 2.63, s * .6)], .4, gap=.14, panel=True); [k.beam((t * 1.55, 1.75, s * .5), (t * .85, 2.42, s * .55), .08, 'darkwood') for t in (-1, 1)]
    for x in (-1.45, -.5, .5, 1.45): [k.box(.07, 1.02, .07, 'darkwood', x, 2.63, z) for z in (-.6, .6)]
    with k.put(0, 3.64, 0, pi / 2): k.gable(1.35, 3.05, .55, 'slate', .22, wall='planks')
    with k.put(0, 0, .72):
        k.box(2.5, .62, .07, 'darkwood', 0, 2.72, 0).box(2.38, .5, .02, 'paint', 0, 2.78, .035, '#1c2c44').text('XPECTO 2027', .36, 'glow', 0, 2.9, .06, '#ffdf9a', .03)
    # Check-in desks with a code on a screen.
    code = ['1110111', '1010101', '1110111', '0001000', '1110101', '1010010', '1110111']
    for s in (-1, 1):
        with k.put(s * .82, .06, .9, -s * .25):
            k.box(.42, .52, .24, 'wood', 0, 0, 0, '#b98850').box(.48, .03, .3, 'paint', 0, .52, 0, '#23292f').box(.4, .46, .04, 'paint', 0, .6, -.02, '#17191d').box(.36, .36, .01, 'screen', 0, .66, .002, '#eef3f8')
            for r, line in enumerate(code): [k.box(.04, .04, .006, 'paint', -.135 + c * .045, .965 - r * .045 - .02, .01, '#10141a') for c, on in enumerate(line) if on == '1']
    return {}


def treasury(k):
    k.turned([(3.5, 0), (3.5, .14), (3.2, .14), (3.2, .28), (2.9, .28), (2.9, .42), (0, .42)], 'stone', sides=8)
    k.turned([(2.55, 0), (2.55, .1), (2.4, .16), (0, .16)], 'concrete', 0, .42, 0, '#e0c190', 8); y = .58; r = 1.95
    k.disc(2.38, 'paving', 0, y + .005, 0, sides=8)
    tint = '#e8caa0'; corners = [(sin(a) * r, cos(a) * r) for a in around(8, pi / 8)]
    for i, (x, z) in enumerate(corners):
        k.turned([(.2, 0), (.2, .1), (.14, .16), (.17, .24), (.115, .34), (.105, 1.25), (.15, 1.32), (.12, 1.4), (.2, 1.52), (.2, 1.6)], 'concrete', x, y, z, tint, 12)
    for (x, z), (u, v) in zip(corners, corners[1:] + corners[:1]):
        long = math.dist((x, z), (u, v)); turn = math.atan2(z - v, u - x) ; h = .85; pts = [(-long / 2, 0), (-long / 2 + .1, 0)]
        # A cusped arch between each pair of columns.
        cusps = 7; half = long / 2 - .1
        for i in range(cusps * 4 + 1):
            t = i / (cusps * 4); a = pi - t * pi; scallop = .05 * abs(sin(t * cusps * pi)); q = (cos(a) * (half - scallop), sin(a) ** .8 * (.55 - scallop) + .02); pts.append(q)
        pts += [(long / 2 - .1, 0), (long / 2, 0), (long / 2, h), (-long / 2, h)]
        with k.put((x + u) / 2, y + 1.6, (z + v) / 2, turn):
            half_a = pts[:2 + cusps * 2 + 1] + [(0, h), (-long / 2, h)]; half_b = [(0, h)] + pts[2 + cusps * 2:-2] + [(long / 2, h)]
            k.prism(half_a, .16, 'concrete', tint=tint).prism(half_b, .16, 'concrete', tint=tint)
        out = 1.42; k.add([(x, y + 2.52, z), (u, y + 2.52, v), (u * out, y + 2.3, v * out), (x * out, y + 2.3, z * out), (x, y + 2.45, z), (u, y + 2.45, v), (u * out, y + 2.24, v * out), (x * out, y + 2.24, z * out)], [(3, 2, 1, 0), (4, 5, 6, 7), (2, 3, 7, 6)], 'concrete', tint)
        for t in (.0, .33, .66):
            bx, bz = x + (u - x) * t, z + (v - z) * t; k.beam((bx * 1.05, y + 2.05, bz * 1.05), (bx * 1.3, y + 2.28, bz * 1.3), .07, 'concrete', tint)
    k.turned([(2.05, 0), (2.05, .22), (1.95, .28), (1.8, .28), (1.8, .5), (1.9, .56), (1.9, .62)], 'concrete', 0, y + 2.45, 0, tint, 32)
    top = y + 3.05; dome = [(1.72, 0), (1.86, .16), (1.93, .42), (1.88, .75), (1.7, 1.08), (1.36, 1.42), (.95, 1.68), (.52, 1.86), (.2, 1.98)]
    k.turned(dome, 'gold', 0, top, 0, sides=48)
    for a in around(24): k.pipe([(sin(a) * (r + .012), top + h, cos(a) * (r + .012)) for r, h in dome], .022, 'gold', sides=4)
    for a in around(24, pi / 24): k.sheet(lambda u, v: (sin(a + (u - .5) * .2 * (1 - v)) * (1.78 + .16 * v), top - .02 + .26 * v, cos(a + (u - .5) * .2 * (1 - v)) * (1.78 + .16 * v)), 2, 2, 'gold', both=False)
    k.turned([(.2, 0), (.42, .05), (.3, .14), (.1, .2), (.22, .36), (.24, .46), (.08, .62), (.13, .74), (.05, .9), (0, 1.25)], 'gold', 0, top + 1.96, 0, sides=16)
    for a in around(4, pi / 4):
        with k.put(sin(a) * 2.95, .42, cos(a) * 2.95): k.box(.34, .3, .34, 'concrete', tint=tint); [k.cyl(.035, .5, 'concrete', u * .11, .3, v * .11, tint, 8) for u in (-1, 1) for v in (-1, 1)]; k.box(.42, .05, .42, 'concrete', 0, .8, 0, tint).turned([(.16, 0), (.19, .08), (.12, .2), (.02, .28), (0, .4)], 'gold', 0, .85, 0, sides=14); lantern(k, 0, .8, 0, 1.1)
    # Inside, treasure on a plinth.
    k.turned([(.62, 0), (.62, .08), (.5, .12), (.5, .4), (.58, .46), (0, .46)], 'stone', 0, y, 0, sides=16); rnd = random.Random(2)
    for _ in range(150): a, q = rnd.random() * TAU, rnd.random() ** .6 * .95; k.cyl(.045, .012, 'gold', sin(a) * q, y + (.46 + .2 * (1 - q / .55) if q < .5 else .01), cos(a) * q, '#ffd98a', 8, rx=rnd.random() * .6, rz=rnd.random() * .6)
    lantern(k, 0, y + 2.4, 0, 2.6); k.steps(1.5, 7, .06, .13, 'stone', 0, 0, 2.7)
    return {}


def castle(k):
    k.box(7, .1, 6.6, 'paving', 0, 0, 0)
    # The tower: five floors of stone and deodar under a hanging gallery, after the towers of Chehni and Naggar.
    with k.put(-1.35, .08, -.75):
        k.box(3.1, .55, 3.1, 'stacked', 0, 0, 0).courses(2.6, 2.6, 3.9, 12, y=.55)
        for f in range(3):
            for turn in (0, pi / 2, -pi / 2):
                with k.put(sin(turn) * 1.3, 1.5 + f * 1.0, cos(turn) * 1.3, turn): k.box(.44, .56, .1, 'darkwood').box(.3, .42, .02, 'glow' if (f + (turn > 0)) % 2 else 'glass', 0, .07, .05).box(.03, .42, .03, 'darkwood', 0, .07, .06).box(.56, .07, .16, 'darkwood', 0, .56, .03)
        y = 4.45; g = 1.95
        for a in (-1, -.33, .33, 1):
            for b in (-1, 1): k.beam((a * 1.25, y - .5, b * 1.28), (a * 1.45, y, b * 1.85), .09, 'darkwood').beam((b * 1.28, y - .5, a * 1.25), (b * 1.85, y, a * 1.45), .09, 'darkwood')
        k.box(3.95, .12, 3.95, 'darkwood', 0, y, 0)
        with k.put(0, y + .12, 0): k.house(2.9, 1.2, 2.9, 'planks', *([row(2.9, 5, .35, .38, .62, 'lit')] * 4), deep=.08)
        k.rail([(-g, y + .12, g), (g, y + .12, g), (g, y + .12, -g), (-g, y + .12, -g), (-g, y + .12, g)], .4, gap=.14, panel=True)
        for a in (-1, -.34, .34, 1): [k.box(.08, 1.2, .08, 'darkwood', a * g, y + .12, b * g).box(.08, 1.2, .08, 'darkwood', b * g, y + .12, a * g) for b in (-1, 1)]
        for a in (-.67, 0, .67): [k.prism([(-.6, .28), (-.5, .1), (-.25, .02), (0, 0), (.25, .02), (.5, .1), (.6, .28)][::1], .05, 'darkwood', a * g, y + 1.04, b * g) for b in (-1, 1)]
        k.hip(3.95, 3.95, 1.25, 'slate', .42, y=y + 1.34, top=1.25).box(1.2, .42, 1.2, 'planks', 0, y + 2.5, 0).hip(1.25, 1.25, .95, 'slate', .4, y=y + 2.92); k.turned([(.09, 0), (.05, .1), (.12, .22), (.04, .38), (0, .66)], 'gold', 0, y + 3.85, 0, sides=10)
        k.steps(.8, 8, .07, .14, 'stone', 0, 0, 1.55); k.box(.72, 1.15, .1, 'darkwood', 0, .55, 1.31).box(.52, .98, .06, 'planks', 0, .57, 1.35).box(.9, .1, .18, 'darkwood', 0, 1.7, 1.33)
    # The long hall beside it, with a veranda.
    with k.put(1.65, .08, -.55):
        k.box(3.2, .3, 3.5, 'stacked').courses(2.5, 2.9, 1.15, 4, y=.3); [k.box(.34, .5, .06, 'darkwood', x, .7, 1.46).box(.24, .38, .03, 'glow', x, .76, 1.49) for x in (-.8, .8)]
        k.box(.5, .92, .08, 'darkwood', 0, .3, 1.46).box(.38, .82, .04, 'planks', 0, .32, 1.5).box(3.1, .1, 3.5, 'darkwood', 0, 1.45, 0)
        with k.put(0, 1.55, 0): k.house(2.4, 1.0, 2.8, 'planks', row(2.4, 4, .3, .36, .5, 'lit'), row(2.4, 4, .3, .36, .5), row(2.8, 4, .3, .36, .5, 'lit'), row(2.8, 4, .3, .36, .5, 'lit'), deep=.07)
        k.rail([(-1.5, 1.55, 1.7), (1.5, 1.55, 1.7), (1.5, 1.55, -1.7)], .36, gap=.14, panel=True); [k.box(.075, 1.0, .075, 'darkwood', x, 1.55, 1.7) for x in (-1.5, -.5, .5, 1.5)]; [k.box(.09, 1.15, .09, 'darkwood', x, .3, 1.62) for x in (-1.5, -.5, .5, 1.5)]
        k.gable(3.1, 3.5, 1.05, 'slate', .32, wall='planks', y=2.55); k.steps(.9, 5, .07, .13, 'stone', 0, 0, 1.75)
    for s, x in ((-1, -3.25), (1, 3.25)): k.box(.24, .55, 3.2, 'stacked', x, .1, 1.6).box(.32, .06, 3.3, 'slate', x, .65, 1.6)
    brazier(k, -.55, 2.9); brazier(k, -2.15, 2.9)
    for x, z, tint in ((-2.9, 2.95, BLUE), (.1, 2.95, RED), (1.6, 2.95, AMBER), (2.95, 2.95, TEAL)): k.cyl(.025, 2.2, 'darkwood', x, .1, z, sides=6).sheet(lambda u, v: (x + .03 + u * .34, 2.25 - v * 1.35, z + .03 * sin(v * 7 + x)), 3, 8, 'weave', tint)
    return {}


def signal(k):
    k.disc(3.3, 'grass', 0, .01, 0, sides=28).box(3.4, .1, 3.2, 'paving', 0, 0, .2)
    with k.put(1.05, .08, .75):
        k.box(1.9, .16, 1.6, 'stacked').courses(1.6, 1.3, .95, 4, y=.16).box(.4, .72, .06, 'planks', -.35, .16, .67).box(.42, .4, .06, 'darkwood', .35, .5, .66).box(.32, .3, .03, 'glow', .35, .55, .69); k.gable(1.6, 1.3, .55, 'slate', .24, wall='planks', y=1.11)
    base, neck, h, n = .92, .2, 6.1, 9; z0 = -.55
    side = lambda y: base + (neck - base) * (y / h) ** .72
    with k.put(-.3, .1, z0):
        legs = [(1, 1), (1, -1), (-1, -1), (-1, 1)]; ys = [h * (1 - (1 - i / n) ** 1.35) for i in range(n + 1)]; steel = lambda i: '#d8402f' if i % 2 == 0 else '#eef0f2'
        for a, b in legs: k.box(.36, .22, .36, 'concrete', a * base, 0, b * base, '#c2bdb2')
        for i in range(n):
            y0, y1 = ys[i], ys[i + 1]; s0, s1 = side(y0), side(y1); t = steel(i)
            for j, (a, b) in enumerate(legs):
                c, e = legs[(j + 1) % 4]; k.beam((a * s0, y0, b * s0), (a * s1, y1, b * s1), .055, 'paint', t).beam((a * s0, y0, b * s0), (c * s1, y1, e * s1), .026, 'paint', t).beam((c * s0, y0, e * s0), (a * s1, y1, b * s1), .026, 'paint', t).beam((a * s1, y1, b * s1), (c * s1, y1, e * s1), .03, 'paint', t)
        for y in (3.4, 5.2):
            s = side(y) + .28; k.box(2 * s, .03, 2 * s, 'sheet', 0, y, 0, '#8d949d').rail([(-s, y + .03, s), (s, y + .03, s), (s, y + .03, -s), (-s, y + .03, -s), (-s, y + .03, s)], .3, 'paint', .3, .02, '#eef0f2')
        for j in range(44): k.beam((-.07, .2 + j * .13, side(.2 + j * .13) * .55), (.07, .2 + j * .13, side(.2 + j * .13) * .55), .012, 'sheet', '#8d949d')
        dish = lambda r: [(0, 0), (r * .5, r * .06), (r * .85, r * .2), (r, r * .32), (r * .97, r * .33), (r * .5, r * .1), (0, r * .04)]
        for y, turn, r, tilt in ((3.75, .3, .5, 1.35), (4.3, -.9, .36, 1.45), (5.55, .75, .34, 1.4), (4.75, 2.6, .4, 1.4)):
            with k.put(sin(turn) * (side(y) + .16), y, cos(turn) * (side(y) + .16), turn, tilt): k.turned(dish(r), 'paint', tint='#f1f2f4', sides=24); [k.beam((sin(a) * r * .9, r * .3, cos(a) * r * .9), (0, r * .75, 0), .012, 'paint', '#8d949d') for a in around(3)]; k.cyl(.035, .08, 'paint', 0, r * .7, 0, '#33383f', 8)
        for a in around(3, .4): k.box(.09, .7, .05, 'paint', sin(a) * .34, 5.55, cos(a) * .34, '#eef0f2', a)
        k.pipe([(0, h, 0), (0, h + 1.5, 0)], .022, 'paint', '#d8402f', 6).turned([(0, 0), (.06, .02), (.06, .12), (0, .16)], 'glow', 0, h + 1.5, 0, '#ff6a50', 10); [k.beam((-.24 + .03 * i, h + .4 + .22 * i, 0), (.24 - .03 * i, h + .4 + .22 * i, 0), .014, 'sheet') for i in range(5)]
    k.box(.5, .62, .3, 'paint', -1.35, .1, 1.15, '#7f9b8c').box(.44, .02, .02, 'paint', -1.35, .45, 1.305, '#33383f')
    k.pipe([(-.35, .15, .3), (.2, .12, .5), (.4, 1.2, .4)], .02, 'paint', '#17191d', 5)
    for s in (-1, 1): k.cyl(.03, .5, 'darkwood', s * 1.5, .08, 1.95, sides=6)
    k.beam((-1.5, .5, 1.95), (-.4, .5, 1.95), .04, 'darkwood').beam((.4, .5, 1.95), (1.5, .5, 1.95), .04, 'darkwood')
    return {}


def statue(k, who, clip, seconds, y, size):
    """One of the people of the fest, in full dress: the clothes in dark bronze, the rest gilded."""
    import crowd
    cast = crowd.load(); n = list(cast['cast']).index(who); co, _ = crowd.skin(cast, n, 0, clip, seconds); low = co[:, 2].min(); foot = co[co[:, 2] < low + .12].mean(0); points = [((x - foot[0]) * size, y + (z - low) * size, -(yy - foot[1]) * size) for x, yy, z in co]; tri, part = cast[f'{n}-0-tri'], cast[f'{n}-0-part']
    for worn, material, tint in ((1, 'sheet', '#6e4f2a'), (2, 'sheet', '#4c3820'), (0, 'gold', '#ffffff')):
        faces = [tuple(t) for t in tri if (part[t[0]] == worn if worn else part[t[0]] not in (1, 2))]
        if faces: k.add(points, faces, material, tint)
    k.turned([(.62, 0), (.6, .06), (.5, .1), (0, .1)], 'sheet', 0, y - .09, 0, '#6e4f2a', 24)


def altar(k):
    k.turned([(3.4, 0), (3.4, .1), (2.95, .1), (2.95, .2), (2.5, .2), (2.5, .3), (0, .3)], 'stone', sides=40).turned([(1.45, .302), (2.2, .302)], 'cobble', sides=40)
    k.turned([(1.3, 0), (1.3, .14), (1.12, .2), (1.0, .26), (.92, .95), (1.05, 1.02), (1.1, 1.14), (0, 1.14)], 'concrete', 0, .3, 0, '#d9cdb6', 8)
    for a in around(8): k.box(.42, .42, .02, 'gold', sin(a) * .905, .56, cos(a) * .905, '#a47c48', a)
    k.text('HEROES', .16, 'paint', 0, .7, .99, '#3a2c1c', .02)
    statue(k, 'dancer-m', 'cheer', .6, 1.5, .9)
    for a in around(4, pi / 4): brazier(k, sin(a) * 2.35, cos(a) * 2.35, .85, .3)
    for i, a in enumerate(around(4)):
        if i: k.box(1.2, .24, .34, 'concrete', sin(a) * 2.9, .2, cos(a) * 2.9, '#cfc6b4', a).box(1.08, .16, .24, 'grass', sin(a) * 2.9, .42, cos(a) * 2.9, ry=a)
    k.steps(1.5, 4, .075, .15, 'stone', 0, 0, 2.95)
    return {}


def gallery(k):
    with k.put(0, 0, -.3):
        w, d = 5.8, 3.5; k.box(w + .9, .26, d + 1, 'wood', 0, 0, .15, '#a77b4c', along=0).box(w - .2, .24, d - .2, 'stacked', 0, -.02, 0)
        y = .26; h = 1.5; n = 8
        for i in range(n):
            x = -w / 2 + (i + .5) * w / n
            if i not in (3, 4): k.add([(x - w / n / 2, y, d / 2), (x + w / n / 2, y, d / 2), (x + w / n / 2, y + h, d / 2), (x - w / n / 2, y + h, d / 2)], [(0, 1, 2, 3)], 'glass')
        for i in range(n + 1): k.box(.05, h, .09, 'paint', -w / 2 + i * w / n, y, d / 2, '#1f242b')
        k.box(w, .06, .1, 'paint', 0, y + h * .72, d / 2, '#1f242b'); k.box(w, h, .1, 'plaster', 0, y, -d / 2, WHITE); [k.box(.12, h, d, 'stacked', s * w / 2, y, 0) for s in (-1, 1)]
        # A thin flat roof reaches out over the deck.
        k.box(w + 1.5, .06, d + 1.7, 'wood', 0, y + h, .25, '#b98850', along=0).box(w + 1.56, .16, d + 1.76, 'paint', 0, y + h + .06, .25, '#262b33').box(w + 1.3, .03, d + 1.5, 'corrugated', 0, y + h + .21, .25)
        for x in (-w / 2 - .45, w / 2 + .45): k.cyl(.035, h, 'paint', x, y, d / 2 + .85, '#1f242b', 8)
        for x in (-2, -.7, .7, 2): k.box(.5, .02, .1, 'glow', x, y + h - .025, .1)
        # On the roof: skylights, and a camera as large as a van.
        top = y + h + .24
        for x in (-2.75, -1.95, 1.95, 2.75): k.box(.56, .12, 2.6, 'paint', x, top, .3, '#262b33').box(.46, .04, 2.48, 'glass', x, top + .11, .3); [k.box(.46, .03, .03, 'paint', x, top + .14, .3 + s * .62, '#262b33') for s in (-1, 0, 1)]
        with k.put(0, top, .35, .12):
            black, grey = '#1b1d21', '#33373d'; k.box(1.9, .1, 1.1, 'concrete', 0, 0, 0).box(1.55, .98, .5, 'paint', 0, .1, -.1, black).box(.34, .9, .22, 'paint', -.62, .14, .2, grey).box(1.57, .16, .52, 'paint', 0, .74, -.1, '#7c1f22')
            k.box(.62, .3, .5, 'paint', .08, 1.06, -.08, black, taper=.72).box(.3, .05, .3, 'sheet', .08, 1.36, -.08).cyl(.12, .1, 'sheet', -.5, 1.08, -.1, sides=20).cyl(.09, .07, 'paint', .58, 1.08, -.1, '#7c1f22', 20)
            with k.put(.12, .58, .14, rx=pi / 2):
                k.turned([(.47, 0), (.47, .2), (.44, .22), (.44, .42), (.49, .46), (.49, .7), (.44, .74), (.38, .7), (.34, .5), (0, .5)], 'paint', tint=black, sides=36).turned([(.475, .26), (.475, .32)], 'paint', tint='#c9a227', sides=36).turned([(.33, .56), (.2, .63), (0, .66)], 'glass', sides=30)
                for a in around(36): k.box(.03, .2, .02, 'paint', sin(a) * .49, .48, cos(a) * .49, grey, a)
        # Framed prints, inside and on a line of stands outside.
        prints = Kit(); spots = [(x, y + .5, -d / 2 + .08, .8, .56, 0) for x in (-2.3, -1.38, -.46, .46, 1.38, 2.3)]
        for i, (x, yy, z, a, b, ry) in enumerate(spots): k.box(a + .08, b + .08, .04, 'darkwood', x, yy - .04, z - .025); u, v = (i % 4) / 4, 1 - (i // 4 + 1) / 4; prints.add([(x - a / 2, yy, z), (x + a / 2, yy, z), (x + a / 2, yy + b, z), (x - a / 2, yy + b, z)], [(0, 1, 2, 3)], 'screen', '#ffffff', [[(u, v), (u + .25, v), (u + .25, v + .25), (u, v + .25)]])
        k.box(1.2, .9, .08, 'plaster', -.9, y, .35, WHITE, ry=.0); prints.add([(-1.42, y + .2, .4), (-.38, y + .2, .4), (-.38, y + .82, .4), (-1.42, y + .82, .4)], [(0, 1, 2, 3)], 'screen', '#ffffff', [[(.5, .5), (.75, .5), (.75, .75), (.5, .75)]])
        k.steps(2.2, 3, .087, .16, 'wood', 0, 0, d / 2 + .65, tint='#a77b4c')
    for i, (x, ry) in enumerate(((-2.7, .45), (-1.75, .22), (1.75, -.22), (2.7, -.45))):
        with k.put(x, 0, 2.75, ry):
            [k.beam((s * .3, 0, .08), (s * .22, .95, -.04), .035, 'darkwood') for s in (-1, 1)]; k.beam((0, 0, -.3), (0, .9, -.05), .03, 'darkwood').box(.78, .56, .03, 'darkwood', 0, .36, .02, rx=-.09)
            c, s = cos(-.09), sin(-.09)
            u, v = ((i + 2) % 4) / 4, .5 if i < 2 else .25; place = lambda a, b: (x + cos(ry) * a + sin(ry) * (.045 - s * b), .39 + b * c, 2.75 - sin(ry) * a + cos(ry) * (.045 + s * b) + .3)
            prints.add([place(-.35, 0), place(.35, 0), place(.35, .49), place(-.35, .49)], [(0, 1, 2, 3)], 'screen', '#ffffff', [[(u, v), (u + .25, v), (u + .25, v + .25), (u, v + .25)]])
    return {'prints': (prints, (0, 0, -.3))}


def stall(k, w, tint, goods, seed, d=1.15):
    """One market stall: posts, a striped awning with a scalloped edge, a counter and what it sells."""
    rnd = random.Random(seed); h, low = 1.42, 1.12
    for x in (-w / 2, w / 2): k.box(.06, h, .06, 'darkwood', x, 0, -d / 2).box(.06, low, .06, 'darkwood', x, 0, d / 2)
    stripe = lambda u, v: tint if int(u * round(w / .16)) % 2 else '#f3ecdc'; n = round(w / .16)
    k.sheet(lambda u, v: ((u - .5) * (w + .24), h + .02 - (h - low) * v * 1.12 - .035 * sin(pi * v), -d / 2 - .08 + (d + .34) * v), n, 5, 'cloth', stripe)
    k.sheet(lambda u, v: ((u - .5) * (w + .24), low - .035 - .15 * v * (.6 + .4 * abs(sin(u * n * pi))), d / 2 + .262), n * 4, 1, 'cloth', stripe)
    k.box(w - .06, .42, .42, 'planks', 0, 0, d / 2 - .26, along=0).box(w + .04, .04, .52, 'wood', 0, .42, d / 2 - .24, '#b98850', along=0); k.box(w - .06, .75, .03, 'planks', 0, .4, -d / 2) if goods != 'food' else None
    k.beam((-w / 2, 1.05, -d / 2 + .1), (w / 2, 1.05, -d / 2 + .1), .03, 'darkwood'); lantern(k, 0, low, d / 2 - .1, 1.1)
    paint = [RED, BLUE, AMBER, TEAL, PLUM, '#23292f', '#e8e2d6']
    if goods == 'shirts':
        for i in range(int(w / .2)): c = rnd.choice(paint); x = -w / 2 + .14 + i * .2; k.prism([(-.075, 0), (.075, 0), (.075, .17), (.13, .13), (.15, .19), (.06, .27), (-.06, .27), (-.15, .19), (-.13, .13), (-.075, .17)], .025, 'cloth', x, .76, -d / 2 + .1, c, ry=.35)
        for i in range(int(w / .24)): [k.box(.17, .025, .2, 'cloth', -w / 2 + .18 + i * .24, .46 + j * .025, d / 2 - .22, rnd.choice(paint)) for j in range(rnd.randint(2, 6))]
    elif goods == 'caps':
        for i in range(int(w / .17)):
            for z in (.12, .32): c = rnd.choice(paint); x = -w / 2 + .13 + i * .17; k.turned([(.06, 0), (.06, .055), (0, .06)], 'cloth', x, .46, d / 2 - z, '#a9a59b', 10).turned([(.062, .005), (.062, .035)], 'weave', x, .46, d / 2 - z, c, 10)
        for i in range(int(w / .3)): k.sheet(lambda u, v, x=-w / 2 + .2 + i * .3: (x + (u - .5) * .22, 1.03 - v * .5, -d / 2 + .13 + .015 * sin(u * 12)), 5, 5, 'weave', rnd.choice(paint))
    elif goods == 'fruit':
        for i in range(int(w / .3)):
            x = -w / 2 + .2 + i * .3; k.turned([(.09, 0), (.13, .08), (.12, .08), (.08, .02), (0, .02)], 'thatch', x, .46, d / 2 - .22, sides=12); c = ['#c23a30', '#e2881d', '#e2c22d', '#5f9a35'][i % 4]
            for j in range(11): a = j * 2.4; q = .028 * math.sqrt(j); k.turned([(0, -.03), (.026, -.015), (.03, .005), (.02, .025), (0, .03)], 'paint', x + sin(a) * q, .56 - q * .3, d / 2 - .22 + cos(a) * q, c, 7)
    else:
        for i in range(int(w / .16)): k.turned([(.035, 0), (.04, .09), (.036, .09), (.03, .01), (0, .01)], 'paint', -w / 2 + .12 + i * .16, .46, d / 2 - .15 - .1 * (i % 2), rnd.choice(paint[:5] + ['#f4f1ea'] * 3), 10)
        for i in range(int(w / .4)): k.box(.24, .3, .02, 'paint', -w / 2 + .3 + i * .4, .72, -d / 2 + .03, rnd.choice(paint))


def market(k):
    k.box(7, .06, 6.4, 'cobble', 0, 0, .1)
    for x, z, ry, w, tint, goods, seed in ((-1.55, -1.95, 0, 2.5, '#1f7f58', 'shirts', 1), (1.55, -1.95, 0, 2.5, '#b5312a', 'mugs', 2), (-2.75, .55, pi / 2, 2.1, '#d08a1e', 'caps', 3), (2.75, .55, -pi / 2, 2.1, '#2c5fa8', 'fruit', 4)):
        with k.put(x, .06, z, ry): stall(k, w, tint, goods, seed)
    # The big stall in the middle has a slate roof.
    with k.put(0, .06, .35):
        k.box(2.1, .1, 1.5, 'stacked'); [k.box(.09, 1.45, .09, 'darkwood', a * .92, .1, b * .62) for a in (-1, 1) for b in (-1, 1)]; [k.box(2.0, .1, .08, 'darkwood', 0, 1.5, b * .62) for b in (-1, 1)]
        with k.put(0, 1.6, 0, pi / 2): k.gable(1.35, 1.95, .58, 'slate', .24, wall='planks')
        k.box(1.8, .4, .3, 'planks', 0, .1, .5, along=0).box(1.92, .04, .4, 'wood', 0, .5, .5, '#b98850', along=0)
        for i in range(8): [k.box(.16, .022, .18, 'cloth', -.78 + i * .22, .54 + j * .022, .5, [RED, BLUE, AMBER, TEAL][(i + j) % 4]) for j in range(2 + i % 4)]
        k.box(1.5, .3, .04, 'wood', 0, 1.2, .72, '#b98850').text('MARKET', .2, 'paint', 0, 1.28, .75, '#f4f1ea', .015); lantern(k, -.6, 1.5, .5, 1.3); lantern(k, .6, 1.5, .5, 1.3)
    posts = [(-2.9, 2.8), (-2.9, -2.6), (2.9, -2.6), (2.9, 2.8)]
    for x, z in posts: k.cyl(.035, 2.1, 'darkwood', x, 0, z, sides=7)
    for (x, z), (u, v) in zip(posts, posts[1:] + posts[:1]): k.lights((x, 2.05, z), (u, 2.05, v), .32)
    for x, z in posts: k.lights((x, 2.05, z), (0, 2.35, .35), .2)
    for i, (x, z, s) in enumerate(((-1.7, 2.6, .34), (-1.35, 2.75, .28), (1.8, 2.7, .34), (3.1, -1.3, .36), (-3.1, -1.25, .34), (1.8, 2.7, .22))): k.box(s, s * .8, s, 'planks', x, .06 + (.27 if i == 5 else 0), z, ry=i * .4)
    for x, z in ((-1.95, 2.85), (2.15, 2.85), (2.25, 2.55)): k.turned([(.12, 0), (.16, .1), (.15, .26), (.08, .33), (0, .33)], 'cloth', x, .06, z, '#c9b48a', 10)
    return {}


def kitchen(k):
    k.box(7, .1, 6.4, 'cobble', 0, 0, .1)
    with k.put(0, .1, -1.15):
        w, d = 5, 2.7; k.box(w + .4, .14, d + .4, 'stacked')
        for x in (-w / 2, -w / 6, w / 6, w / 2): k.box(.1, 1.5, .1, 'darkwood', x, .14, d / 2)
        with k.put(0, .14, -d / 2 + .1): k.box(w, 1.5, .2, 'stacked'); [k.box(w + .1, .08, .26, 'darkwood', 0, .3 + i * .42, 0) for i in range(3)]
        for s in (-1, 1): k.box(.2, .75, d, 'stacked', s * w / 2, .14, 0).box(.28, .06, d + .1, 'slate', s * w / 2, .89, 0); [k.box(.09, .75, .09, 'darkwood', s * w / 2, .9, z) for z in (-.9, 0, .9)]
        for z in (-d / 2, d / 2): k.box(w + .3, .12, .12, 'darkwood', 0, 1.64, z)
        for x in (-w / 2, 0, w / 2): k.box(.1, .12, d, 'darkwood', x, 1.64, 0)
        with k.put(0, 1.76, 0, pi / 2): k.gable(d + .3, w + .2, 1.0, 'slate', .36, wall='planks')
        # The chimney over the bread ovens.
        k.box(.8, 2.1, .62, 'stacked', 1.5, .14, -1.02).box(.52, 1.35, .46, 'stacked', 1.5, 2.2, -1.02).box(.66, .08, .6, 'slate', 1.5, 3.55, -1.02); [k.box(.05, .16, .05, 'stone', 1.5 + a * .18, 3.63, -1.02 + b * .16) for a in (-1, 1) for b in (-1, 1)]; k.box(.84, .05, .76, 'slate', 1.5, 3.79, -1.02).mark('smoke', 1.5, 3.95, -1.02, 1); k.box(.44, .4, .04, 'glow', 1.5, .4, -.7, '#ff8a3c')
        for x in (.2, .75): k.turned([(.3, 0), (.34, .3), (.24, .52), (.18, .54), (.16, .4)], 'plaster', x, .14, -.6, '#a8683f', 18).disc(.16, 'glow', x, .56, -.6, '#ff8a3c', 16)
        k.box(2.6, .5, .44, 'planks', -1.05, .14, .95, along=0).box(2.7, .05, .54, 'wood', -1.05, .64, .95, '#b98850', along=0)
        for i in range(7): k.turned([(.05, 0), (.1, .05), (.09, .055), (.045, .01), (0, .01)], 'sheet' if i % 2 else 'gold', -2.2 + i * .36, .69, .95, '#d8dbe0' if i % 2 else '#c98a4a', 14)
        for x in (-1.6, 0, 1.6): lantern(k, x, 1.62, .4, 1.5)
        k.box(1.7, .34, .05, 'wood', -1.0, 1.28, d / 2 + .1, '#b98850').text('KITCHEN', .22, 'paint', -1.0, 1.37, d / 2 + .135, '#f4f1ea', .015)
    # Brass cauldrons over wood fires, as a village feast is cooked.
    for x, z, s in ((-2.3, 1.25, 1), (-1.2, 1.55, 1.12), (-.1, 1.3, 1)):
        with k.put(x, .1, z, s=s):
            for a in around(3, .5): k.box(.16, .24, .12, 'stone', sin(a) * .3, 0, cos(a) * .3, ry=a)
            k.turned([(0, .2), (.22, .22), (.4, .36), (.42, .5), (.3, .64), (.34, .7), (.3, .69), (.28, .62)], 'gold', tint='#d59a55', sides=26).disc(.29, 'paint', 0, .63, 0, '#c9862f', 20).mark('flame', 0, .06, .1, .4).mark('steam', 0, .8, 0, .5); [k.pipe([(sin(a) * .08, .05, cos(a) * .08), (sin(a) * .42, .06, cos(a) * .42)], .03, 'darkwood', sides=5) for a in around(5, .2)]
    for x, z, ry in ((1.5, 1.35, .1), (2.6, 2.4, -.15), (.75, 2.65, .05), (-1.9, 2.75, -.1)):
        with k.put(x, .1, z, ry):
            k.box(.95, .035, .4, 'wood', 0, .3, 0, '#b98850'); [k.beam((s * .36, 0, -.18 * t), (s * .36, .3, .18 * t), .035, 'wood', '#b98850') for s in (-1, 1) for t in (-1, 1)]; [k.box(.95, .03, .14, 'wood', 0, .17, t * .4, '#b98850').beam((-.36, .16, t * .4), (-.36, .16, 0), .03, 'wood', '#b98850').beam((.36, .16, t * .4), (.36, .16, 0), .03, 'wood', '#b98850') for t in (-1, 1)]
            for i in range(4): k.cyl(.06, .012, 'sheet', -.33 + i * .22, .336, .1 * (-1) ** i, '#d8dbe0', 12)
    posts = [(-3.2, 3.05), (0, 3.15), (3.2, 3.05)]; [k.cyl(.035, 1.8, 'darkwood', x, .1, z, sides=7) for x, z in posts]
    for (x, z), (u, v) in zip(posts, posts[1:]): k.lights((x, 1.86, z), (u, 1.86, v), .25)
    for x, z in posts: k.lights((x, 1.86, z), (x * .8, 1.95, .35), .22)
    return {}


def lookout(k):
    k.turned([(2.3, 0), (2.25, .28), (2.0, .34), (0, .34)], 'stone', sides=8); y0 = .34; h = 3.5; r = 1.2
    feet = [(sin(a), cos(a)) for a in around(8, pi / 8)]; at = lambda i, y: (feet[i % 8][0] * (r + .35 * (1 - y / h)), y0 + y, feet[i % 8][1] * (r + .35 * (1 - y / h)))
    for i in range(8):
        k.beam(at(i, 0), at(i, h), .11, 'darkwood')
        for a, b in ((0, 1.15), (1.15, 2.3), (2.3, h)): k.beam(at(i, b), at(i + 1, b), .08, 'darkwood'); k.beam(at(i, a), at(i + 1, b), .05, 'darkwood') if i % 2 else k.beam(at(i + 1, a), at(i, b), .05, 'darkwood')
    # Stairs wind up inside to a wide deck.
    for i in range(30): a = i * .36; k.box(.62, .035, .2, 'planks', sin(a) * .62, y0 + .1 + i * .113, cos(a) * .62, ry=a - pi / 2)
    k.cyl(.07, h, 'darkwood', 0, y0, 0, sides=8); R = 1.85; k.cyl(R, .09, 'planks', 0, y0 + h, 0, sides=8); ring = [(sin(a) * (R - .08), y0 + h + .09, cos(a) * (R - .08)) for a in around(9, pi / 8 * 0, TAU * 9 / 8)]
    k.rail(ring, .4, gap=.15); top = y0 + h + 1.25
    for x, _, z in ring[:8]: k.box(.075, 1.18, .075, 'darkwood', x, y0 + h + .09, z)
    k.turned([(R + .32, 0), (R + .3, .06), (R * .62, .5), (.3, 1.0), (0, 1.12)], 'slate', 0, top, 0, sides=8).turned([(0, .02), (R + .3, .02)], 'planks', 0, top - .03, 0, sides=8); [k.beam((sin(a) * (R + .31), top + .05, cos(a) * (R + .31)), (sin(a) * .1, top + 1.12, cos(a) * .1), .06, 'darkwood') for a in around(8)]; k.turned([(.08, 0), (.04, .1), (.1, .2), (0, .5)], 'gold', 0, top + 1.1, 0, sides=8)
    with k.put(.95, y0 + h + .09, 1.1, .7): k.pipe([(0, 0, 0), (0, .48, 0)], .03, 'gold', sides=7).cyl(.055, .5, 'gold', 0, .46, -.2, '#caa15a', 12, top=.075, rx=pi / 2 - .15)
    # A map table and a signpost at the foot.
    with k.put(-1.35, 0, 2.7, .25):
        [k.beam((a * .55, 0, b * .25), (a * .5, .5 + .1 * (b < 0), b * .22), .06, 'darkwood') for a in (-1, 1) for b in (-1, 1)]; k.box(1.35, .05, .8, 'wood', 0, .52, 0, '#b98850', rx=.22).box(1.22, .012, .68, 'paint', 0, .575, 0, '#e8ddc0', rx=.22)
        for x, z, a, b, c in ((-.2, .02, .5, .3, '#8fae5d'), (.3, -.1, .3, .22, '#8fae5d'), (.1, .15, .9, .05, '#6fa8c4'), (-.35, -.18, .16, .1, '#b5552a'), (.2, .05, .1, .1, RED)): k.box(a, .006, b, 'paint', x, .588 - z * .22, z, c, rx=.22)
    with k.put(1.75, 0, 2.6):
        k.cyl(.05, 1.75, 'darkwood', sides=8)
        for i, (turn, tint) in enumerate(((.35, '#b5312a'), (-.5, '#2c5fa8'), (.15, '#e2a32d'), (-.2, '#1f7f78'))): s = -1 if i % 2 else 1; k.prism([(s * a, b) for a, b in ((-.12, -.09), (.62, -.09), (.76, 0), (.62, .09), (-.12, .09))][::s], .035, 'wood', 0, 1.6 - i * .24, .06, tint, ry=turn)
    k.steps(1.1, 4, .085, .14, 'stone', 0, 0, 2.05)
    return {}


def keeper(k):
    k.turned([(2.0, 0), (1.95, .3), (1.6, .36), (0, .36)], 'stone', sides=20); h = 4.3
    k.turned([(1.12, 0), (1.05, .5), (.82, 2.4), (.72, h)], 'stone', 0, .36, 0, sides=26).turned([(1.2, 0), (1.2, .14), (1.08, .2)], 'concrete', 0, .36, 0, '#d9cdb6', 26)
    for i, (y, a) in enumerate(((1.0, .5), (1.9, -.6), (2.8, .7), (3.6, -.3))):
        r = 1.12 - .4 * (y / h) ** .8 + .005
        with k.put(sin(a) * r, .36 + y, cos(a) * r, a): k.box(.32, .5, .1, 'darkwood').box(.22, .38, .03, 'glow', 0, .06, .045).box(.4, .06, .14, 'concrete', 0, -.05, .02, '#d9cdb6')
    y = h + .36; k.turned([(.72, 0), (1.05, .16), (1.12, .24), (1.12, .3), (0, .3)], 'concrete', 0, y, 0, '#d9cdb6', 26); ring = [(sin(a) * 1.05, y + .3, cos(a) * 1.05) for a in around(17, 0, TAU * 17 / 16)]; k.rail(ring, .36, 'paint', .2, .022, '#23292f')
    k.turned([(.56, .3), (.56, .55)], 'paint', 0, y, 0, '#8e2b25', 12).turned([(.52, .55), (.52, 1.3)], 'glow', 0, y, 0, '#fff0cf', 12); [k.beam((sin(a) * .54, y + .55, cos(a) * .54), (sin(a) * .54, y + 1.32, cos(a) * .54), .03, 'paint', '#23292f') for a in around(12)]
    k.turned([(.72, 1.28), (.7, 1.36), (.5, 1.62), (.2, 1.82), (.1, 1.86), (.1, 1.96), (.16, 2.02), (.1, 2.1), (0, 2.12)], 'paint', 0, y, 0, '#8e2b25', 20).pipe([(0, y + 2.1, 0), (0, y + 2.6, 0)], .014, 'sheet', sides=5)
    with k.put(1.75, 0, .7, -.35):
        k.box(2, .3, 1.7, 'stacked').courses(1.7, 1.35, .9, 4, y=.3).box(.4, .74, .06, 'planks', -.35, .3, .69).box(.42, .38, .05, 'darkwood', .35, .6, .69).box(.32, .28, .03, 'glow', .35, .65, .71); k.gable(1.7, 1.35, .62, 'slate', .24, wall='planks', y=1.2); k.box(.24, .8, .24, 'stacked', .55, 1.35, -.2)
        k.steps(.6, 4, .075, .12, 'stone', -.35, 0, .85)
    k.steps(.8, 4, .09, .14, 'stone', -.55, 0, 1.75, -.3); k.box(.46, .9, .08, 'darkwood', -.32, .36, 1.05, ry=-.3).box(.34, .8, .05, 'planks', -.33, .38, 1.09, ry=-.3)
    return {}


def great_lamp(k):
    """The Lamp of Kamand, on a knoll straight behind the hall: a kath-kuni tower with a brass lantern the size of a room."""
    foot, glass = 1.05, 5.35
    k.turned([(2.55, .55), (2.45, foot), (0, foot)], 'stone', sides=28).box(2.7, .22, 2.7, 'stone', 0, foot, 0).box(2.35, .2, 2.35, 'stacked', 0, foot + .22, 0)
    k.courses(1.85, 1.85, glass - foot - 2.35, 6, y=foot + .42)
    for turn in around(4):
        with k.put(sin(turn) * .93, foot + .42, cos(turn) * .93, turn): k.box(.62, 1.25, .08, 'darkwood').box(.44, 1.1, .05, 'planks', 0, .02, .04).box(.8, .1, .18, 'darkwood', 0, 1.25, .03)
    y = glass - 1.95; k.box(2.9, .14, 2.9, 'darkwood', 0, y, 0); [k.beam((a * .9, y - .55, b * .9), (a * 1.35, y, b * 1.35), .1, 'darkwood') for a in (-1, 0, 1) for b in (-1, 0, 1) if a or b]
    g = 1.36; k.rail([(-g, y + .14, g), (g, y + .14, g), (g, y + .14, -g), (-g, y + .14, -g), (-g, y + .14, g)], .42, gap=.13, panel=True)
    # The lantern: eight brass ribs round the glass, with the wick's bowl inside.
    k.turned([(1.12, 0), (1.12, .1), (1.0, .18), (.96, .34), (0, .34)], 'gold', 0, y + .14, 0, sides=8); base = y + .48; top = glass + .95
    for a in around(8, pi / 8): k.beam((sin(a) * .95, base, cos(a) * .95), (sin(a) * .95, top, cos(a) * .95), .09, 'gold')
    for yy in (base + .62, base + 1.25, base + 1.85): k.pipe([(sin(a) * .95, yy, cos(a) * .95) for a in around(8, pi / 8)], .022, 'gold', sides=5, closed=True)
    k.turned([(.5, 0), (.62, .16), (.7, .34), (.62, .36), (.5, .24), (0, .2)], 'gold', 0, base, 0, sides=20).turned([(1.0, 0), (1.18, .08), (1.18, .2), (1.02, .24), (0, .24)], 'gold', 0, top, 0, sides=8)
    k.hip(2.1, 2.1, .85, 'slate', .62, y=top + .3, top=.9).box(.86, .34, .86, 'darkwood', 0, top + 1.05, 0).hip(.9, .9, .85, 'slate', .42, y=top + 1.4); k.turned([(.12, 0), (.06, .12), (.17, .28), (.18, .36), (.06, .52), (.1, .62), (.03, .78), (0, 1.05)], 'gold', 0, top + 2.24, 0, sides=14)
    for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)): k.box(.09, 2.55, .09, 'darkwood', a * g, y + .14, b * g)
    k.steps(1.1, 11, .1, .17, 'stone', 0, -.02, 2.2); [brazier(k, s * .95, 3.6, .7) for s in (-1, 1)]
    return {}


BUILDINGS = {'home': campus_hall, 'events': arena, 'workshops': workshop, 'pronites': stage, 'qrs': gate, 'accommodations': camp, 'sponsors': treasury, 'team': castle,
             'ambassadors': signal, 'account': altar, 'gallery': gallery, 'merchandise': market, 'mess': kitchen, 'map': lookout, 'admin': keeper, 'lamp': great_lamp}
