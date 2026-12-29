"""Grows clouds as real volumes and photographs them, for the sky and for the change from page to page: clouds.py [picture ...]"""
import math, pathlib, random, sys
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import bpy
import numpy as np
from mathutils import Vector
import land, scene

OUT = land.SITE / 'public/village/clouds'; WIDTH, HEIGHT = 704, 376
# [seed, how long, how tall, balls]
SHAPES = {'1': (4, 1.5, .78, 17), '2': (11, 1.15, .95, 15), '3': (23, 1.62, .5, 18), '4': (37, 1.0, .7, 12), 'drift': (52, 1.7, .62, 22)}


def cloud(seed, long, tall, balls):
    """A box full of vapour, dense where a heap of balls with a flat foot says, and frayed by noise."""
    rnd = random.Random(seed); bpy.ops.mesh.primitive_cube_add(size=2); box = bpy.context.object; box.scale = (2.5, 1.35, 1.35); box.location = (0, 0, .55); m = bpy.data.materials.new('vapour'); m.use_nodes = True; t = m.node_tree; n, l = t.nodes, t.links; n.clear(); out = n.new('ShaderNodeOutputMaterial'); v = n.new('ShaderNodeVolumePrincipled'); l.new(v.outputs[0], out.inputs['Volume']); where = n.new('ShaderNodeNewGeometry')
    def math_(op, a, b=None, c=None, clamp=False):
        q = n.new('ShaderNodeMath'); q.operation = op; q.use_clamp = clamp
        for i, x in enumerate((a, b, c)):
            if x is None: continue
            if isinstance(x, (int, float)): q.inputs[i].default_value = x
            else: l.new(x, q.inputs[i])
        return q.outputs[0]
    def noise(scale, detail, rough=.55):
        q = n.new('ShaderNodeTexNoise'); q.noise_dimensions = '4D'; q.inputs['W'].default_value = seed * 1.7; q.inputs['Scale'].default_value = scale; q.inputs['Detail'].default_value = detail; q.inputs['Roughness'].default_value = rough; l.new(where.outputs['Position'], q.inputs['Vector']); return q.outputs[0]
    body = None
    for i in range(balls):
        x = (i / (balls - 1) * 2 - 1) * long + rnd.uniform(-.16, .16); share = max(.12, 1 - abs(x / long) ** 1.7); r = rnd.uniform(.3, .46) * (.55 + .6 * share); z = rnd.uniform(0, tall * share); y = rnd.uniform(-.34, .34); q = n.new('ShaderNodeVectorMath'); q.operation = 'DISTANCE'; q.inputs[1].default_value = (x, y, z + .1); l.new(where.outputs['Position'], q.inputs[0]); d = math_('SUBTRACT', q.outputs['Value'], r); body = d if body is None else math_('SMOOTH_MIN', body, d, .22)
    # Big billows first, then curls, then threads.
    edge = math_('ADD', body, math_('MULTIPLY', math_('SUBTRACT', noise(1.9, 3.), .5), .95)); edge = math_('ADD', edge, math_('MULTIPLY', math_('SUBTRACT', noise(5.2, 9., .62), .5), .5)); split = n.new('ShaderNodeSeparateXYZ'); l.new(where.outputs['Position'], split.inputs[0]); foot = math_('MULTIPLY', math_('SUBTRACT', split.outputs[2], -.13), 5.5, clamp=True)
    l.new(math_('MULTIPLY', math_('MULTIPLY', math_('MULTIPLY', edge, -7.5, clamp=True), foot), 26.), v.inputs['Density']); v.inputs['Color'].default_value = (.995, .995, 1, 1); v.inputs['Anisotropy'].default_value = .3; box.data.materials.append(m)


for name in sys.argv[sys.argv.index('--') + 1:] or SHAPES:
    s = scene.fresh(); cloud(*SHAPES[name]); scene.sky(True); s.render.film_transparent = True; s.cycles.samples = 144; s.cycles.volume_bounces = 9; s.cycles.max_bounces = 10; s.cycles.volume_step_rate = 1.; s.cycles.volume_max_steps = 384; s.cycles.use_denoising = True; s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'; s.view_settings.exposure = -.08; s.render.image_settings.color_mode = 'RGBA'; s.render.resolution_x, s.render.resolution_y = WIDTH, HEIGHT; s.render.resolution_percentage = 150
    c = bpy.data.cameras.new('camera'); o = bpy.data.objects.new('camera', c); s.collection.objects.link(o); s.camera = o; c.type = 'ORTHO'; c.ortho_scale = 4.5; look = Vector((0, 0, .5)); way = Vector((0, -math.cos(.3), math.sin(.3))); o.location = look + way * 20; o.rotation_euler = (-way).to_track_quat('-Z', 'Y').to_euler(); s.render.filepath = str(scene.WORK / f'cloud-{name}-day.png'); bpy.ops.render.render(write_still=True); print(name, flush=True)
