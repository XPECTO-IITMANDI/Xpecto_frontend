"""
Everyone who comes to the fest. Makes the people once and keeps them in ~/.cache/xpecto-3d/work/cast.npz: bodies in two levels of
detail, one sheet with all their clothes, and the recorded movements. The website and the film both use this file.
Run: blender -b -P cast.py
"""
import math, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import bpy, bmesh
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import motion, people

OUT = pathlib.Path.home() / '.cache/xpecto-3d/work'
TOP, BOTTOM, SKIN, HAIR = 1, 2, 3, 4
F, M = 'cutoff3d_indian_female_skin', 'young_caucasian_male'
TEE, SWEATER, SKIRT, HAREM, WOOL, CARGO = 'toigo_basic_tucked_t-shirt', 'toigo_fisherman_sweater', 'toigo_long_full_skirt', 'toigo_harem_pants', 'toigo_wool_pants', 'cortu_cargo_pants'
# Who there is: sex, hair, clothes, and which part of the outfit takes each person's own colours.
CAST = [
    dict(id='dancer-f', g='f', hair='rehmanpolanski_hair_bun_brown', wear=[SWEATER, SKIRT, 'toigo_ballet_flats'], dye={SWEATER: TOP, SKIRT: BOTTOM}, scarf=True, height=.5),
    dict(id='dancer-m', g='m', hair='short02', wear=[SWEATER, WOOL, 'toigo_ankle_boots_male'], dye={SWEATER: TOP, WOOL: BOTTOM}, cap=True, height=.52),
    dict(id='salwar', g='f', hair='long01', wear=[TEE, HAREM, 'toigo_ballet_flats'], dye={TEE: TOP, HAREM: BOTTOM}, height=.5),
    dict(id='jumper', g='f', hair='ponytail01', wear=[SWEATER, WOOL, 'shoes03'], dye={SWEATER: TOP, WOOL: BOTTOM}, height=.48),
    dict(id='tee', g='f', hair='long01', wear=[TEE, CARGO, 'shoes05'], dye={TEE: TOP, CARGO: BOTTOM}, height=.55),
    dict(id='skirt', g='f', hair='braid01', wear=[TEE, SKIRT, 'toigo_ballet_flats'], dye={TEE: TOP, SKIRT: BOTTOM}, height=.52),
    dict(id='polo', g='m', hair='short01', wear=['namuhekam_male_polo_shirt', CARGO, 'shoes04'], dye={'namuhekam_male_polo_shirt': TOP, CARGO: BOTTOM}, height=.55),
    dict(id='overalls', g='m', hair='short02', wear=['male_worksuit01', 'shoes05'], dye={}, height=.52),
    dict(id='stripes', g='m', hair='short04', wear=['male_casualsuit03', 'shoes06'], dye={}, height=.56),
    dict(id='jacket', g='m', hair='short03', wear=['male_casualsuit05', 'shoes01'], dye={}, height=.58),
    dict(id='pullover', g='m', hair='cortu_short_messy_hair', wear=[SWEATER, CARGO, 'shoes02'], dye={SWEATER: TOP, CARGO: BOTTOM}, height=.54),
    dict(id='capped', g='m', hair='short04', wear=['namuhekam_male_polo_shirt', WOOL, 'shoes06'], dye={'namuhekam_male_polo_shirt': TOP, WOOL: BOTTOM}, cap=True, height=.5),
]
# Movements: recording, the frames to look in, how long the loop may be.
CLIPS = dict(
    walk1=('07_01', 0, 79, 24, 40), walk2=('08_01', 0, 70, 22, 38), walk3=('35_01', 0, 90, 24, 40), walk4=('82_12', 0, 101, 26, 44),
    talk=('19_08', 60, 500, 110, 170), listen=('18_08', 40, 330, 110, 160), wait=('40_11', 380, 900, 110, 170), look=('111_28', 60, 460, 110, 170), chat=('14_24', 500, 900, 100, 150),
    sit1=('14_30', 350, 640, 90, 150), sit2=('13_04', 1000, 1185, 80, 140), sit3=('13_04', 330, 560, 80, 130), ground=('82_05', 20, 540, 100, 160),
    dance1=('94_03', 60, 880, 90, 150), dance2=('94_08', 30, 660, 90, 150), dance3=('94_05', 60, 1250, 90, 150), dance4=('94_01', 60, 860, 90, 150),
    wave=('13_26', 0, 330, 80, 130), cheer=('13_14', 150, 480, 80, 140), clap=('80_43', 50, 220, 60, 110), photo=('80_16', 70, 280, 80, 140), stir=('79_85', 40, 230, 60, 120), drum=('79_30', 60, 190, 40, 80))
TILE, ACROSS = 256, 8
BUDGET = {'body': (2300, 430), 'hair': (900, 230), 'clothes': (1500, 270), 'shoes': (420, 70), 'eyes': (80, 0), 'cap': (200, 60)}


def pixels(image, size):
    """A picture at `size`, from its bottom row up, averaged down."""
    w, h = image.size; a = np.empty(w * h * 4, np.float32); image.pixels.foreach_get(a); a = a.reshape(h, w, 4); fy, fx = h / size, w / size
    if fy >= 1 and fx >= 1:
        n = max(1, int(fy)); rows = (np.arange(size)[:, None] * fy + np.arange(n)[None] * fy / n).astype(int).clip(0, h - 1); a = a[rows].mean(1); m = max(1, int(fx)); cols = (np.arange(size)[:, None] * fx + np.arange(m)[None] * fx / m).astype(int).clip(0, w - 1); return a[:, cols].mean(2)
    return a[(np.arange(size) * fy).astype(int)][:, (np.arange(size) * fx).astype(int)]


def bleached(a):
    """Cloth without its colour, near white, so that a dye decides it."""
    light = a[..., :3] @ np.array([.3, .59, .11], np.float32); solid = a[..., 3] > .5; mean = light[solid].mean() if solid.any() else .5; a = a.copy(); a[..., :3] = (.72 * light / max(mean, .02)).clip(0, 1)[..., None]; return a


def plaid(size):
    """The checked wool that Himachali shawls and pattus are woven in, as light and dark with a bright border."""
    v, u = np.mgrid[0:size, 0:size] / size; a = np.ones((size, size, 4), np.float32); base = .62 + .1 * (np.sin(u * math.tau * 16) > 0) + .1 * (np.sin(v * math.tau * 16) > 0); a[..., :3] = base[..., None]
    for t, c in ((.0, (1, .92, .6)), (.031, (1.0, .45, .3)), (.0625, (.3, .8, .5))):
        for w in (u, v): a[np.abs((w * 8 + t * 8) % 1 - .5) < .07, :3] = c
    hem = v < .14; a[hem, :3] = np.where((np.floor(u[hem] * 48) + np.floor(v[hem] * 60)) % 2, 1., .35)[:, None] * np.array([1, .75, .25]); return a


def cap_cloth(size):
    """Grey wool below, and the bright woven band of a Kullu cap across the front."""
    v, u = np.mgrid[0:size, 0:size] / size; a = np.ones((size, size, 4), np.float32); a[..., :3] = (.5 + .05 * np.sin(u * 400) * np.sin(v * 400))[..., None]; band = (v > .12) & (v < .55); zig = np.abs((u * 14) % 1 - .5) * .3 + .2; a[band, :3] = (.55, .05, .09)
    a[band & (np.abs(v - .33) < zig * .5), :3] = (.95, .68, .1); a[band & (np.abs(v - .33) < zig * .28), :3] = (.06, .42, .3); a[band & (np.abs(v - .33) < zig * .1), :3] = (.95, .93, .85); a[(np.abs(v - .12) < .02) | (np.abs(v - .55) < .02), :3] = (.93, .9, .8); return a


class Sheet:
    """One picture that holds every garment."""
    def __init__(self): self.at = np.zeros((TILE * ACROSS, TILE * ACROSS, 4), np.float32); self.places, self.used = {}, np.zeros((ACROSS, ACROSS), bool)
    def add(self, key, make, big=1):
        if key in self.places: return self.places[key]
        r, c = next((r, c) for r in range(ACROSS - big + 1) for c in range(ACROSS - big + 1) if not self.used[r:r + big, c:c + big].any()); self.used[r:r + big, c:c + big] = True; n = TILE * big; self.at[r * TILE:r * TILE + n, c * TILE:c * TILE + n] = make(n); self.places[key] = (c / ACROSS, r / ACROSS, big / ACROSS); return self.places[key]


def rest(obj):
    """A garment as it hangs before any pose, on its own, with its bones' weights."""
    for m in obj.modifiers:
        if m.type == 'ARMATURE': m.show_viewport = False
    graph = bpy.context.evaluated_depsgraph_get(); graph.update(); mesh = bpy.data.meshes.new_from_object(obj.evaluated_get(graph), preserve_all_data_layers=True, depsgraph=graph); mesh.transform(obj.matrix_world); made = bpy.data.objects.new(f'{obj.name}-rest', mesh); bpy.context.scene.collection.objects.link(made); [made.vertex_groups.new(name=g.name) for g in obj.vertex_groups]
    for m in obj.modifiers:
        if m.type == 'ARMATURE': m.show_viewport = True
    return made


def bare_only(body, clothes, room=.075, face=.23):
    """Takes away the skin that clothes cover, so that it can't show through them."""
    trees = []
    for c in clothes: b = bmesh.new(); b.from_mesh(c.data); trees.append(BVHTree.FromBMesh(b)); b.free()
    b = bmesh.new(); b.from_mesh(body.data); b.normal_update(); hidden = {v for v in b.verts if any(t.ray_cast(v.co - v.normal * .018, v.normal, room)[0] for t in trees)}; head = max(v.co.z for v in b.verts) - (face or -1)
    bmesh.ops.delete(b, geom=[f for f in b.faces if all(v in hidden and v.co.z < head for v in f.verts)], context='FACES'); b.to_mesh(body.data); b.free()


def thin(obj, target):
    """The mesh with about `target` triangles, as arrays."""
    count = sum(len(p.vertices) - 2 for p in obj.data.polygons); m = obj.modifiers.new('thin', 'DECIMATE'); m.ratio = min(1, target / max(1, count)); graph = bpy.context.evaluated_depsgraph_get(); graph.update(); done = obj.evaluated_get(graph); mesh = done.to_mesh(); mesh.calc_loop_triangles(); n = len(mesh.vertices)
    co, no = np.empty(n * 3, np.float32), np.empty(n * 3, np.float32); mesh.vertices.foreach_get('co', co); mesh.vertices.foreach_get('normal', no); t = len(mesh.loop_triangles); vi, li = np.empty(t * 3, np.int32), np.empty(t * 3, np.int32); mesh.loop_triangles.foreach_get('vertices', vi); mesh.loop_triangles.foreach_get('loops', li); uv = np.empty(len(mesh.loops) * 2, np.float32); mesh.uv_layers.active.data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)[li]
    weights = [[(obj.vertex_groups[g.group].name, g.weight) for g in v.groups if g.weight > .01] for v in mesh.vertices]; key = np.concatenate([vi[:, None], (uv * 4096).round().astype(np.int64)], 1); _, first, index = np.unique(key, axis=0, return_index=True, return_inverse=True); done.to_mesh_clear(); obj.modifiers.remove(m); v = vi[first]
    return co.reshape(-1, 3)[v], no.reshape(-1, 3)[v], uv[first], [weights[i] for i in v], index.reshape(-1, 3)


def cap(rig, body):
    """A Kullu cap: a round of wool with a flat top and a woven band, sitting on the head."""
    group = body.vertex_groups['Head'].index; pts = np.array([v.co for v in body.data.vertices if any(g.group == group and g.weight > .6 for g in v.groups)]); top = pts[:, 2].max(); crown = pts[pts[:, 2] > top - .1]; mid = (crown.min(0) + crown.max(0)) / 2; rx, ry = np.ptp(crown[:, 0]) / 2 + .016, np.ptp(crown[:, 1]) / 2 + .016; n = 22; verts, faces, uvs = [], [], []
    rings = [(1.0, top - .098, .06), (1.04, top - .05, .36), (1.02, top + .004, .6), (.92, top + .018, .97), (.0, top + .012, .995)]
    for s, z, v in rings: verts += [(mid[0] + math.sin(i / n * math.tau) * rx * s, mid[1] - math.cos(i / n * math.tau) * ry * s, z - .02 * math.cos(i / n * math.tau) * (-1) * (v < .3)) for i in range(n + 1)]
    for r in range(len(rings) - 1): faces += [(r * (n + 1) + i, r * (n + 1) + i + 1, (r + 1) * (n + 1) + i + 1, (r + 1) * (n + 1) + i) for i in range(n)]
    mesh = bpy.data.meshes.new('cap'); mesh.from_pydata(verts, [], faces); uv = mesh.uv_layers.new(name='uv'); [setattr(uv.data[l], 'uv', ((mesh.loops[l].vertex_index % (n + 1)) / n, rings[mesh.loops[l].vertex_index // (n + 1)][2])) for l in range(len(mesh.loops))]; [setattr(p, 'use_smooth', True) for p in mesh.polygons]; o = bpy.data.objects.new('cap', mesh); bpy.context.scene.collection.objects.link(o); o.vertex_groups.new(name='Head').add(range(len(verts)), 1, 'REPLACE'); return o


def image_of(obj):
    for slot in obj.material_slots:
        for n in slot.material.node_tree.nodes:
            if n.type == 'TEX_IMAGE' and n.image and not any(w in n.image.name.lower() for w in ('norm', 'bump', 'spec', 'rough', '_nm', 'disp', '_ao')): return n.image


def quaternions(m):
    """Turns from matrices to (x, y, z, w), each on the same side as the one before."""
    t = np.stack([1 + m[:, 0, 0] - m[:, 1, 1] - m[:, 2, 2], 1 - m[:, 0, 0] + m[:, 1, 1] - m[:, 2, 2], 1 - m[:, 0, 0] - m[:, 1, 1] + m[:, 2, 2], 1 + m[:, 0, 0] + m[:, 1, 1] + m[:, 2, 2]], 1); k = t.argmax(1); s = lambda a, b: m[:, a, b] + m[:, b, a]; d = lambda a, b: m[:, a, b] - m[:, b, a]
    q = np.stack([np.stack([t[:, 0], s(0, 1), s(0, 2), d(2, 1)], 1), np.stack([s(0, 1), t[:, 1], s(1, 2), d(0, 2)], 1), np.stack([s(0, 2), s(1, 2), t[:, 2], d(1, 0)], 1), np.stack([d(2, 1), d(0, 2), d(1, 0), t[:, 3]], 1)], 1)[np.arange(len(m)), k]; q /= np.linalg.norm(q, axis=1, keepdims=True)
    for i in range(1, len(q)):
        if q[i] @ q[i - 1] < 0: q[i] = -q[i]
    return q


def movements(rig, bones):
    """Every clip as turns of each bone in the world, at 15 a second, facing -y (towards the viewer), beginning where it ends."""
    turns, paths, table = [], [], []; at = 0
    for name, (file, a, b, short, long) in CLIPS.items():
        r = motion.Recording(file); start, n, off = motion.loop(r, max(8, a), short, long, min(b, r.frames)); world, hips = motion.transfer(r, rig, .06, True); ahead = world['Hips'][start:start + n] @ np.array([0, -1., 0]); way = hips[min(len(hips) - 1, start + n)] - hips[start]; walk = name.startswith('walk'); face = way if walk else ahead.mean(0); yaw = -math.pi / 2 - math.atan2(face[1], face[0]); c, s = math.cos(yaw), math.sin(yaw); level = np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
        blend = 10; qs = []
        for bone in bones:
            q = quaternions(level @ world[bone]); rows = q[start:start + n].copy()
            for i in range(n - blend, n):
                before = start - (n - i); t = (i - (n - blend) + 1) / (blend + 1); t = t * t * (3 - 2 * t)
                if before >= 0: other = q[before] * (1 if q[before] @ rows[i] >= 0 else -1); rows[i] = rows[i] * (1 - t) + other * t; rows[i] /= np.linalg.norm(rows[i])
            qs.append(rows[::2])
        path = (level @ hips.T).T; rows = path[start:start + n].copy(); drift = path[start + n] - path[start] if start + n < len(path) else rows[-1] - rows[0]; rows -= np.arange(n)[:, None] / n * drift * np.array([1, 1, 1]); mid = rows.mean(0) if not walk else rows[0]; rows[:, :2] -= mid[:2]; floor = min(np.percentile(r.places['LeftToeBase'][start:start + n, 2] + r.hips[start:start + n, 2], 20), np.percentile(r.places['RightToeBase'][start:start + n, 2] + r.hips[start:start + n, 2], 20)) * (np.linalg.norm(hips[0]) / max(1e-6, np.linalg.norm(r.hips[0]))); rows[:, 2] -= floor; rows = rows[::2]
        k = len(rows); turns.append(np.stack(qs, 1)); paths.append(rows); speed = float(np.linalg.norm(way[:2]) / n * 30) if walk else 0.; table.append((name, at, k, speed)); at += k; print(f'{name:8} {file} from {start:4} {n:3} frames, seam {off:5}, hips {rows[:, 2].mean():.2f}, speed {speed:.2f}', flush=True)
    return np.concatenate(turns), np.concatenate(paths), table


def main():
    import addon_utils; bpy.ops.wm.read_factory_settings(use_empty=True); addon_utils.enable('bl_ext.user_default.mpfb'); sheet, saved, bones, clips = Sheet(), {}, None, None
    for n, who in enumerate(CAST):
        rig, body, assets = people.person(who['id'], gender=0. if who['g'] == 'f' else 1., height=who['height'], weight=.45, skin=F if who['g'] == 'f' else M, wear=who['wear'], hair=who['hair'], brows=None); skin_image = image_of(body); bpy.context.view_layer.update()
        if bones is None:
            bones = [b.name for b in rig.data.bones]; parents = [bones.index(b.parent.name) if b.parent else -1 for b in rig.data.bones]; leg = sum(rig.data.bones[q].length for q in ('LeftUpLeg', 'LeftLeg')); clips = movements(rig, bones)
        joints = np.array([rig.matrix_world @ b.head_local for b in rig.data.bones], np.float32); pieces = {'body': rest(body)}; pieces.update({a['piece']: rest(a) for a in assets}); garments = [o for key, o in pieces.items() if key in who['wear']]; bare_only(pieces['body'], garments); extra = []; upper = [pieces[k] for k in who['wear'] if k in (TEE, SWEATER, 'namuhekam_male_polo_shirt')]
        if upper and SKIRT not in who['wear']: [bare_only(pieces[k], upper, .05, None) for k in who['wear'] if k in (HAREM, WOOL, CARGO)]
        if who.get('cap'): pieces['cap'] = cap(rig, pieces['body'])
        for key, o in pieces.items():
            source = {'body': body}.get(key) or next((a for a in assets if a['piece'] == key), None); image = image_of(source) if source else None; kind = 'body' if key == 'body' else 'eyes' if key == 'low-poly' else 'hair' if key == who['hair'] else 'cap' if key == 'cap' else 'shoes' if any(w in key for w in ('shoe', 'boot', 'flat')) else 'clothes'; part = {'body': SKIN, 'hair': HAIR}.get(kind, who['dye'].get(key, 0))
            if key == 'body':
                def make(size, image=image, g=who['g']): a = pixels(image, size); a[..., :3] *= (.8, .66, .54) if g == 'f' else (.62, .5, .42); a[..., 3] = 1; return a
                place = sheet.add('skin-' + who['g'], make, 2)
            elif key == 'cap': place = sheet.add('cap', cap_cloth)
            elif key == SKIRT: place = sheet.add('plaid', plaid)
            elif kind == 'hair' and who.get('scarf'): part = TOP; place = sheet.add('scarf', lambda size: np.ones((size, size, 4), np.float32) * np.array([.8, .8, .8, 1], np.float32))
            else:
                def make(size, image=image, part=part): a = pixels(image, size); return bleached(a) if part in (TOP, BOTTOM) else np.concatenate([bleached(a)[..., :3] * np.array([.12, .085, .065]), a[..., 3:]], -1) if part == HAIR else a
                place = sheet.add((image.name if image else key) + ('*' if part else ''), make)
            for level, target in enumerate(BUDGET[kind]):
                if target: extra.append((level, part, place, *thin(o, target)))
        for level in (0, 1):
            co, no, uv, joint, weight, parts, tri, base = [], [], [], [], [], [], [], 0
            for lv, part, (u, v, s), c, m, w, g, t in extra:
                if lv != level: continue
                pad = .008; co.append(c); no.append(m); uv.append(np.stack([u + (np.clip(w[:, 0], 0, 1) * (1 - 2 * pad) + pad) * s, v + (np.clip(w[:, 1], 0, 1) * (1 - 2 * pad) + pad) * s], 1)); parts.append(np.full(len(c), part, np.uint8)); tri.append(t + base); base += len(c)
                for groups in g: best = sorted(((wt, bones.index(b)) for b, wt in groups if b in bones), reverse=True)[:4] or [(1, bones.index('Hips'))]; total = sum(q for q, _ in best); best += [(0, 0)] * (4 - len(best)); joint.append([b for _, b in best]); weight.append([q / total for q, _ in best])
            saved.update({f'{n}-{level}-{label}': value for label, value in dict(co=np.concatenate(co), no=np.concatenate(no), uv=np.concatenate(uv).astype(np.float32), joint=np.array(joint, np.uint8), weight=np.array(weight, np.float32), part=np.concatenate(parts), tri=np.concatenate(tri).astype(np.int32)).items()})
        saved[f'{n}-joints'] = joints; saved[f'{n}-leg'] = np.float32(sum(rig.data.bones[q].length for q in ('LeftUpLeg', 'LeftLeg')) / leg); print(who['id'], [len(saved[f'{n}-{v}-tri']) for v in (0, 1)], 'tall', round(float(saved[f'{n}-0-co'][:, 2].max()), 2), flush=True)
        for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
    turns, path, table = clips; np.savez_compressed(OUT / 'cast.npz', parents=np.array(parents, np.int32), bones=np.array(bones), turns=turns.astype(np.float32), path=path.astype(np.float32), clips=np.array([t[0] for t in table]), begin=np.array([t[1] for t in table], np.int32), count=np.array([t[2] for t in table], np.int32), speed=np.array([t[3] for t in table], np.float32), cast=np.array([w['id'] for w in CAST]), **saved)
    im = bpy.data.images.new('cast', TILE * ACROSS, TILE * ACROSS, alpha=True); im.alpha_mode = 'CHANNEL_PACKED'; im.pixels.foreach_set(sheet.at.clip(0, 1).ravel()); im.filepath_raw = str(OUT / 'cast.png'); im.file_format = 'PNG'; im.save(); print('sheet', len(sheet.places), 'garments')


if __name__ == '__main__': main()
