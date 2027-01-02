"""
Photographs every tree, bush and boulder from fifteen sides in daylight, for the website, which draws them as flat pictures
that turn to the viewer: sprites.py. Writes sprites.png and sprites.json to ~/.cache/xpecto-3d/work.
"""
import json, math, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import bpy
import numpy as np
from mathutils import Matrix, Vector
import land, scene

TURNS, TILTS = [-40, -20, 0, 20, 40], [5, 24, 42]
# What each picture shows: how wide, from how far below the foot, to how high (the plant is 1 tall), and its height in pixels.
FRAME = dict(deodar=(.62, -.22, 1.03, 256), oak=(1.12, -.36, 1.02, 224), bloom=(1.16, -.38, 1.02, 224), bush=(2.3, -.85, 1.05, 104), flowers=(2.5, -.95, 1.05, 104), grass=(2.6, -1.0, 1.05, 64), rock=(1.25, -.5, .75, 64))
WIDE, GAP = 4096, 2.6


def main():
    s = scene.fresh(); models = scene.growth(); scene.sky(True); s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'; s.view_settings.exposure = 0; s.render.film_transparent = True; s.cycles.samples = 96; s.render.image_settings.color_mode = 'RGBA'; s.render.image_settings.color_depth = '16'; row = []
    for kind in FRAME:
        for n, (mesh, tall) in enumerate(models[kind]): o = bpy.data.objects.new(f'{kind}{n}', mesh); o.scale = [1 / tall] * 3; s.collection.objects.link(o); row.append((kind, n, o))
    c = bpy.data.cameras.new('camera'); eye = bpy.data.objects.new('camera', c); s.collection.objects.link(eye); s.camera = eye; c.type = 'ORTHO'; c.clip_end = 400; shots = {}; density = 224; long = GAP * len(row); low, high = -1.05, 1.1
    s.render.resolution_x = int(long * density); s.render.resolution_y = int((high - low) * density); c.sensor_fit = 'HORIZONTAL'; c.ortho_scale = long
    for a in TURNS:
        for b in TILTS:
            ta, tb = math.radians(a), math.radians(b); right = Vector((math.cos(ta), math.sin(ta), 0)); back = Vector((math.sin(ta) * math.cos(tb), -math.cos(ta) * math.cos(tb), math.sin(tb))); up = back.cross(right)
            for i, (_, _, o) in enumerate(row): o.location = right * ((i + .5) * GAP - long / 2)
            m = Matrix((right, up, back)).transposed().to_4x4(); m.translation = back * 120 + up * (low + high) / 2; eye.matrix_world = m; file = scene.WORK / 'shot.png'; s.render.filepath = str(file); bpy.ops.render.render(write_still=True); im = bpy.data.images.load(str(file)); im.colorspace_settings.name = 'Non-Color'; p = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(p); shots[a, b] = p.reshape(im.size[1], im.size[0], 4); bpy.data.images.remove(im)
    # Set the pictures out on one sheet, tallest first.
    sheet, table, x, y, shelf = np.zeros((4096, WIDE, 4), np.float32), {}, 0, 0, 0
    for kind, n, _ in sorted(row, key=lambda r: -FRAME[r[0]][3]):
        i = next(j for j, r in enumerate(row) if r[:2] == (kind, n)); wide, down, top, tall = FRAME[kind]; size = tall / (top - down); w = round(wide * size); places = []
        for a in TURNS:
            for b in TILTS:
                if x + w + 2 > WIDE: x = 0; y += shelf; shelf = 0
                cx = (i + .5) * GAP * density; u = (np.arange(w) + .5) / w * wide - wide / 2; v = down + (np.arange(tall) + .5) / tall * (top - down); from_ = shots[a, b]; k = max(1, round(density / size)); cut = np.zeros((tall, w, 4), np.float32)
                for p in range(k):
                    for q in range(k): cols = (cx + (u + (q + .5) / k * wide / w - wide / w / 2) * density).astype(int).clip(0, from_.shape[1] - 1); rows = ((v + (p + .5) / k * (top - down) / tall - (top - down) / tall / 2 - low) * density).astype(int); ok = (rows >= 0) & (rows < from_.shape[0]); cut += from_[rows.clip(0, from_.shape[0] - 1)][:, cols] * ok[:, None, None]
                sheet[y + 1:y + 1 + tall, x + 1:x + 1 + w] = cut / k / k; places.append([x + 1, y + 1]); x += w + 2; shelf = max(shelf, tall + 2)
        table.setdefault(kind, []).append(dict(size=[w, tall], frame=[wide, down, top], at=places))
    high = math.ceil((y + shelf) / 64) * 64; sheet = sheet[:high]
    # Let the leaves' colour run on under the clear parts, so that edges don't turn dark when the picture is made smaller.
    colour, solid = sheet[..., :3].copy(), sheet[..., 3] > .5; colour = np.where(sheet[..., 3:] > .02, colour, 0); known = sheet[..., 3] > .3
    for _ in range(10):
        total, many = np.zeros_like(colour), np.zeros(known.shape, np.float32)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)): total += np.roll(colour * known[..., None], (dy, dx), (0, 1)); many += np.roll(known, (dy, dx), (0, 1))
        new = ~known & (many > 0); colour[new] = total[new] / many[new][:, None]; known |= new
    sheet[..., :3] = colour; im = bpy.data.images.new('sprites', WIDE, high, alpha=True); im.alpha_mode = 'CHANNEL_PACKED'; im.pixels.foreach_set(sheet.clip(0, 1).ravel()); im.filepath_raw = str(scene.WORK / 'sprites.png'); im.file_format = 'PNG'; im.save(); grown = [[kind, *(round(float(v), 3) for v in rest)] for kind, *rest in land.growth()] + [['rock', *(round(float(v), 3) for v in (x, y, z, size * 1.6, i))] for i, x, y, z, size, turn in land.rocks()]
    (scene.WORK / 'sprites.json').write_text(json.dumps(dict(size=[WIDE, high], turns=TURNS, tilts=TILTS, kinds=table, grown=grown))); print('sheet', WIDE, high, len(row), 'plants', {k: sum(g[0] == k for g in grown) for k in table})


if __name__ == '__main__': main()
