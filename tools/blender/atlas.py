"""Everything that stands still, as one mesh with a second set of texture coordinates in which no two faces overlap: the place where its light is baked."""
import hashlib, math, pathlib, sys, time
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import bpy
import numpy as np
import buildings, dressing, kit, land, scene
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

WORK = scene.WORK


def read(o):
    """A kit object's faces as triangles, in its own axes: corners, normals, tile coordinates, tints and layers."""
    m = o.data; m.calc_loop_triangles(); t = len(m.loop_triangles); vi, li, mi = np.empty(t * 3, np.int32), np.empty(t * 3, np.int32), np.empty(t, np.int32); m.loop_triangles.foreach_get('vertices', vi); m.loop_triangles.foreach_get('loops', li); m.loop_triangles.foreach_get('material_index', mi)
    co = np.empty(len(m.vertices) * 3, np.float32); m.vertices.foreach_get('co', co); no = np.empty(len(m.loops) * 3, np.float32); m.corner_normals.foreach_get('vector', no); uv = np.empty(len(m.loops) * 2, np.float32); m.uv_layers['tile'].data.foreach_get('uv', uv); a = m.attributes['tint']; tint = np.empty(len(a.data) * 4, np.float32); a.data.foreach_get('color', tint); tint = tint.reshape(-1, 4)[:, :3]; tint = tint[li] if a.domain == 'CORNER' else tint[vi] if a.domain == 'POINT' else np.repeat(tint[np.array([q.polygon_index for q in m.loop_triangles])], 3, 0)
    layers = np.array([kit.MATERIALS[s.name][0] for s in m.materials], np.uint8); return dict(co=co.reshape(-1, 3)[vi], no=no.reshape(-1, 3)[li], uv=uv.reshape(-1, 2)[li], tint=tint, layer=np.repeat(layers[mi], 3))


def inside_out(world):
    """Which triangles face into what they are the skin of: light would be baked on their hidden side. Found with rays from both sides."""
    file = WORK / f'turned-{hashlib.md5(world.tobytes() + pathlib.Path(__file__).read_bytes()).hexdigest()[:12]}.npy'
    if file.exists(): return np.load(file)
    corner = world.reshape(-1, 3, 3); n = len(corner); _, index = np.unique(np.round(world * 4000).astype(np.int64), axis=0, return_inverse=True); group, _ = charts(corner, index.reshape(-1, 3), np.ones(n)); no = np.cross(corner[:, 1] - corner[:, 0], corner[:, 2] - corner[:, 0]); area = np.linalg.norm(no, axis=1) / 2; no /= 2 * area[:, None] + 1e-12
    tree = BVHTree.FromPolygons(world.tolist(), np.arange(n * 3).reshape(-1, 3).tolist()); rng = np.random.default_rng(1); ways = rng.normal(size=(9, 3)); ways /= np.linalg.norm(ways, axis=1, keepdims=True); order = np.lexsort((-area, group)); start = np.r_[0, np.nonzero(np.diff(group[order]))[0] + 1, n]; whole = np.bincount(group, area); wrong = np.zeros(start.size - 1, bool)
    for g in range(len(start) - 1):
        if whole[g] < .0015: continue
        mine = order[start[g]:start[g + 1]]; rise = no[mine[0]][2]
        # A floor that faces up is right, whatever stands on it. A sheet lying on something faces away from it.
        if rise > .5: continue
        if rise < -.5:
            some = mine[np.linspace(0, len(mine) - 1, min(9, len(mine))).astype(int)]; under = [tree.ray_cast(Vector(corner[t].mean(0) + (0, 0, -.0008)), Vector((0, 0, -1)), .06)[3] is not None for t in some]; above = [tree.ray_cast(Vector(corner[t].mean(0) + (0, 0, .004)), Vector((0, 0, 1)), 1.)[3] is None for t in some]
            if np.mean(under) > .6 and np.mean(above) > .3: wrong[g] = True; continue
        score = 0.
        for t in mine[:3]:
            m, up = corner[t].mean(0), no[t]
            for side in (1, -1):
                a = Vector(m + up * side * .004)
                for w in ways: d = w + up * side * 1.15; hit = tree.ray_cast(a, Vector(d), 5.); score += side * (5. if hit[3] is None else hit[3])
        wrong[g] = score < -20 * min(3, start[g + 1] - start[g])
    [old.unlink() for old in WORK.glob('turned-*.npy')]; np.save(file, wrong[group]); print('turned round', int(wrong[group].sum()), 'of', n, 'triangles'); return wrong[group]


def joined(made):
    """One mesh of all the kit objects in `made`, where they stand, and which of its corners belong to whom."""
    parts, span, at = {}, {}, 0; bpy.context.view_layer.update()
    for name, o in made.items(): p = read(o); parts[name] = p; n = len(p['co']); span[name] = (at, n); at += n
    world = np.concatenate([(p['co'] @ np.array(made[name].matrix_world.to_3x3()).T + np.array(made[name].matrix_world.translation)) for name, p in parts.items()]).astype(np.float32); normals = np.concatenate([p['no'] @ np.array(made[name].matrix_world.to_3x3().normalized()).T for name, p in parts.items()]); layer = np.concatenate([p['layer'] for p in parts.values()])[::3]
    wrong = np.nonzero(inside_out(world))[0]; one, two = wrong * 3 + 1, wrong * 3 + 2; world[np.r_[one, two]] = world[np.r_[two, one]]; mine = np.repeat(wrong * 3, 3) + np.tile([0, 1, 2], len(wrong)); normals[np.r_[one, two]] = normals[np.r_[two, one]]; normals[mine] *= -1
    for name, (a, n) in span.items():
        q = wrong[(wrong * 3 >= a) & (wrong * 3 < a + n)] * 3 - a; p = parts[name]
        for key in ('co', 'no', 'uv', 'tint', 'layer'): v = p[key]; v[np.r_[q + 1, q + 2]] = v[np.r_[q + 2, q + 1]]
        p['no'][np.r_[q, q + 1, q + 2]] *= -1
    # Corners in the same place are one corner, so that neighbouring faces share an island.
    _, first, index = np.unique(np.round(world * 4000).astype(np.int64), axis=0, return_index=True, return_inverse=True); mesh = bpy.data.meshes.new('still'); verts = world[first]; index = index.ravel(); mesh.vertices.add(len(verts)); mesh.vertices.foreach_set('co', verts.ravel()); mesh.loops.add(len(index)); mesh.loops.foreach_set('vertex_index', index.astype(np.int32)); t = len(index) // 3; mesh.polygons.add(t); mesh.polygons.foreach_set('loop_start', np.arange(t, dtype=np.int32) * 3)
    names = [n for n, _ in sorted(kit.MATERIALS.items(), key=lambda kv: kv[1][0])]; [mesh.materials.append(kit.material(n)) for n in names]; mesh.polygons.foreach_set('material_index', layer.astype(np.int32)); mesh.uv_layers.new(name='tile').data.foreach_set('uv', np.concatenate([p['uv'] for p in parts.values()]).ravel()); mesh.attributes.new('tint', 'FLOAT_COLOR', 'CORNER').data.foreach_set('color', np.concatenate([np.concatenate([p['tint'], np.ones((len(p['tint']), 1), np.float32)], 1) for p in parts.values()]).astype(np.float32).ravel()); mesh.update(); mesh.normals_split_custom_set(normals.astype(np.float32)); o = bpy.data.objects.new('still', mesh); return o, parts, span


SIDE = 4096


def charts(corner, index, density):
    """Groups triangles that touch and face about the same way. Returns each triangle's group and its corners laid flat, in pixels."""
    a, b, c = corner[:, 0], corner[:, 1], corner[:, 2]; no = np.cross(b - a, c - a); no /= np.linalg.norm(no, axis=1, keepdims=True) + 1e-12; ways = np.array([(x, y, z) for x in (-1, 0, 1) for y in (-1, 0, 1) for z in (-1, 0, 1) if x or y or z], float); ways /= np.linalg.norm(ways, axis=1, keepdims=True); way = (no @ ways.T + np.arange(26) * 1e-6).argmax(1)
    # Two triangles are joined if they share an edge and look the same way.
    n = len(index); edges = np.sort(np.stack([index[:, [0, 1]], index[:, [1, 2]], index[:, [2, 0]]], 1).reshape(-1, 2), 1); key = (edges[:, 0].astype(np.int64) << 32 | edges[:, 1]) * 26 + np.repeat(way, 3); owner = np.repeat(np.arange(n), 3); order = np.argsort(key, kind='stable'); same = key[order][1:] == key[order][:-1]; p, q = owner[order][:-1][same], owner[order][1:][same]; label = np.arange(n)
    while True:
        low = np.minimum(label[p], label[q]); new = label.copy(); np.minimum.at(new, p, low); np.minimum.at(new, q, low); np.minimum.at(new, label[p], low); np.minimum.at(new, label[q], low); new = new[new]
        if (new == label).all(): break
        label = new
    _, group = np.unique(label, return_inverse=True); up = ways[way]; side = np.cross(np.where(np.abs(up[:, 2:]) > .9, [[0, 1., 0]], [[0, 0, 1.]]), up); side /= np.linalg.norm(side, axis=1, keepdims=True); high = np.cross(up, side); flat = np.stack([np.einsum('nij,nj->ni', corner, side), np.einsum('nij,nj->ni', corner, high)], -1) * density[:, None, None]; return group, flat


def unwrap(o, coarse=lambda at: 1.):
    """Lays every face flat in one square of SIDE pixels, with a little room round each group."""
    mesh = o.data; n = len(mesh.polygons); index = np.empty(n * 3, np.int32); mesh.loops.foreach_get('vertex_index', index); index = index.reshape(-1, 3); corner = verts_of(mesh).reshape(-1, 3)[index]; group, flat = charts(corner, index, np.full(n, 1.)); count = group.max() + 1
    # Turn each group so that its longest edge runs along the page.
    e = np.stack([flat[:, 1] - flat[:, 0], flat[:, 2] - flat[:, 1], flat[:, 0] - flat[:, 2]], 1).reshape(-1, 2); own = np.repeat(group, 3); long = np.hypot(*e.T); order = np.lexsort((long, own)); last = np.r_[np.nonzero(np.diff(own[order]))[0], len(order) - 1]; angle = np.zeros(count); angle[own[order][last]] = np.arctan2(e[order][last, 1], e[order][last, 0]); c, s = np.cos(-angle)[group][:, None], np.sin(-angle)[group][:, None]; flat = np.stack([flat[..., 0] * c - flat[..., 1] * s, flat[..., 0] * s + flat[..., 1] * c], -1)
    lo, hi = np.full((count, 2), 1e9), np.full((count, 2), -1e9); np.minimum.at(lo, own, flat.reshape(-1, 2)); np.maximum.at(hi, own, flat.reshape(-1, 2)); size = hi - lo; tall = size[:, 1] > size[:, 0]; mid = np.zeros((count, 3)); np.add.at(mid, group, corner.mean(1)); mid /= np.bincount(group)[:, None]; fine = np.array([coarse(p) for p in mid]) * np.minimum(1, 5.5 / np.maximum(size.max(1), 1e-6)) ** .5
    def pack(scale):
        wide = np.ceil(np.where(tall, size[:, 1], size[:, 0]) * scale * fine + .6).astype(int) + 3; high = np.ceil(np.where(tall, size[:, 0], size[:, 1]) * scale * fine + .6).astype(int) + 3; at = np.zeros((count, 2), int); x = y = shelf = 0
        for i in np.lexsort((-wide, -high)):
            if x + wide[i] > SIDE: x = 0; y += shelf; shelf = 0
            if y + high[i] > SIDE: return None
            at[i] = x, y; x += wide[i]; shelf = max(shelf, high[i])
        return at
    a, b = 4., 160.
    for _ in range(11): m = (a + b) / 2; a, b = (m, b) if pack(m) is not None else (a, m)
    at = pack(a); uv = (flat - lo[group][:, None]) * (a * fine[group])[:, None, None]; uv = np.where(tall[group][:, None, None], uv[..., ::-1], uv) + at[group][:, None] + 1.8; print(count, 'groups at', round(a, 1), 'pixels a unit'); uv = (uv / SIDE).astype(np.float32).reshape(-1, 2); mesh.uv_layers.new(name='light').data.foreach_set('uv', uv.ravel()); return uv


def verts_of(mesh): a = np.empty(len(mesh.vertices) * 3, np.float32); mesh.vertices.foreach_get('co', a); return a


def still(made):
    """The joined mesh with its place in the light map. What stands on the hills gets less room."""
    o, parts, span = joined(made); uv = unwrap(o, lambda p: .45 if p[1] > 21.5 else 1.); return o, parts, span, uv


if __name__ == '__main__':
    t = time.time(); scene.fresh(); made = scene.village(scene.group('buildings')); o, parts, span, uv = still(made); print('unwrapped', round(time.time() - t, 1), uv.min(0), uv.max(0))
