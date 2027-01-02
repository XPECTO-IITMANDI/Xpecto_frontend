"""Writes the shapes the website draws to ~/.cache/xpecto-3d/work/still.npz, for pack.py: shapes.py"""
import json, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import bpy
import numpy as np
import atlas, dressing, kit, land, scene


def main():
    scene.fresh(); made = scene.village(scene.group('buildings')); marks = scene.marks(made); o, parts, span, uv = atlas.still(made); out = {}
    for name, p in parts.items():
        a, n = span[name]; web = lambda v: np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1); row = np.concatenate([web(p['co']).round(4), web(p['no']).round(2), p['uv'].round(4), uv[a:a + n], p['tint'].round(3), p['layer'][:, None]], 1).astype(np.float32); rows, first, index = np.unique(row, axis=0, return_index=True, return_inverse=True)
        # Keep the corners in the order they were made: neighbours stay close, which packs better.
        order = np.argsort(first); back = np.empty_like(order); back[order] = np.arange(len(order)); out[f'{name}/v'] = rows[order]; out[f'{name}/i'] = back[index.ravel()].astype(np.uint32)
        q = made[name]; host = q.parent; out[f'{name}/at'] = np.array(json.dumps(dict(at=[round(q.location.x, 3), round(q.location.z, 3), round(-q.location.y, 3)], turn=round(q.rotation_euler.z, 4), size=round(q.scale.x, 3), parent=host.name if host else None)))
    np.savez_compressed(scene.WORK / 'still.npz', marks=np.array(json.dumps(marks)), **out); print(len(marks), 'marks,', sum(len(v) for k, v in out.items() if k.endswith('/v')), 'corners,', sum(len(v) for k, v in out.items() if k.endswith('/i')) // 3, 'triangles')


if __name__ == '__main__': main()
