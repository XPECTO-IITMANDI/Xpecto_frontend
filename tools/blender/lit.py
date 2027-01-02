"""Notes in crowd.json how much sun each person who stays in one place gets, and what the lamps give them at night: lit.py"""
import json, math, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import bpy
from mathutils import Vector
import land, scene

scene.fresh(); made = scene.village(scene.group('buildings')); scene.after_dark(made); bpy.context.view_layer.update(); deps = bpy.context.evaluated_depsgraph_get(); s = bpy.context.scene; sun = scene.bl(*scene.SUN).normalized(); people = json.loads((scene.WORK / 'crowd.json').read_text())
lamps = [(o.location.copy(), o.data.energy, Vector(o.data.color), o.data.type == 'SPOT', o.matrix_world.to_quaternion() @ Vector((0, 0, -1)), math.cos(o.data.spot_size / 2) if o.data.type == 'SPOT' else -1) for o in bpy.data.objects if o.type == 'LIGHT']
free = lambda a, way, far: not s.ray_cast(deps, a, way, distance=far)[0]
for p in people:
    if 'path' in p or 'ring' in p: continue
    x, y, z = p['at']; size = p['size']; spots = [scene.bl(x + dx, y + h * size, z + dz) for h, dx, dz in ((.5, 0, 0), (1.1, .06, 0), (1.1, -.06, .05), (1.6, 0, 0))]; p['sun'] = round(sum(free(a + sun * .12, sun, 90) for a in spots) / len(spots), 2); total = Vector((0, 0, 0)); a = scene.bl(x, y + 1.2 * size, z)
    for at, watts, colour, narrow, way, cone in lamps:
        to = at - a; d = to.length
        if d > 16 or d < .15: continue
        to /= d; share = 1 if not narrow else max(0, min(1, (-to.dot(way) - cone) / (1 - cone) * 2.5))
        if share and free(a + to * .12, to, d - .3): total += colour * (watts * share / (4 * math.pi ** 2 * max(.3, d) ** 2))
    # Some of it comes back from the ground and the walls.
    p['lamps'] = [round(v * .75 + .012, 3) for v in total]
(scene.WORK / 'crowd.json').write_text(json.dumps(people)); some = [p for p in people if 'sun' in p]; print(len(people), 'people,', len(some), 'stay; sun', round(sum(p['sun'] for p in some) / len(some), 2), 'lamps', [round(sum(p['lamps'][c] for p in some) / len(some), 3) for c in range(3)], 'most', max(max(p['lamps']) for p in some))
