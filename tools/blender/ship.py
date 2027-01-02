"""Makes the sailing ship light enough for the website: ship.py. Writes ship.npz and ship.png to ~/.cache/xpecto-3d/work."""
import pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import bpy
import numpy as np
import scene

HERE = pathlib.Path.home() / '.cache/xpecto-3d/model/dutch_ship_medium'; KEEP = dict(hull=.16, rigging=.14, sails=.18); PLACE = dict(hull=(0, 0, 1024), rigging=(1024, 0, 512), sails=(1024, 512, 512)); WIDE, HIGH = 1536, 1024

bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene
with bpy.data.libraries.load(str(HERE / 'dutch_ship_medium.blend')) as (a, b): b.objects = a.objects
sheet = np.zeros((HIGH, WIDE, 4), np.float32); at, no, uv, tri, seen = [], [], [], [], 0
for o in [o for o in b.objects if o and o.type == 'MESH']:
    part = o.name.rsplit('_', 1)[1]; s.collection.objects.link(o); m = o.modifiers.new('fewer', 'DECIMATE'); m.ratio = KEEP[part]; bpy.context.view_layer.update(); mesh = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); mesh.transform(o.matrix_world); mesh.calc_loop_triangles(); n = len(mesh.loop_triangles)
    get = lambda source, key, count, kind=np.float32: (lambda v: (source.foreach_get(key, v), v)[1])(np.empty(count, kind)); v, l = get(mesh.loop_triangles, 'vertices', n * 3, np.int32), get(mesh.loop_triangles, 'loops', n * 3, np.int32); co = get(mesh.vertices, 'co', len(mesh.vertices) * 3).reshape(-1, 3)[v]; normal = get(mesh.corner_normals, 'vector', len(mesh.loops) * 3).reshape(-1, 3)[l]; q = get(mesh.uv_layers[0].data, 'uv', len(mesh.loops) * 2).reshape(-1, 2)[l] % 1.0001
    x, y, size = PLACE[part]; q = (q * size + (x, HIGH - y - size)) / (WIDE, HIGH); at.append(co); no.append(normal); uv.append(q); seen += n
    for which in ('diff', 'alpha'):
        file = HERE / f'textures/dutch_ship_medium_{part}_{which}_1k.png'
        if not file.exists(): box = np.s_[HIGH - y - size:HIGH - y, x:x + size]; sheet[box][..., 3] = 1; continue
        im = bpy.data.images.load(str(file)); im.scale(size, size); p = np.empty(size * size * 4, np.float32); im.pixels.foreach_get(p); p = p.reshape(size, size, 4); box = np.s_[HIGH - y - size:HIGH - y, x:x + size]
        if which == 'diff': sheet[box][..., :3] = p[..., :3]
        else: sheet[box][..., 3] = p[..., 0]
im = bpy.data.images.new('ship', WIDE, HIGH, alpha=True); im.alpha_mode = 'CHANNEL_PACKED'; im.pixels.foreach_set(sheet.ravel()); im.filepath_raw = str(scene.WORK / 'ship.png'); im.file_format = 'PNG'; im.save()
at, no, uv = map(np.concatenate, (at, no, uv)); print('ship', seen, 'triangles', at.min(0).round(2), at.max(0).round(2)); np.savez_compressed(scene.WORK / 'ship.npz', at=at, no=no, uv=uv)
