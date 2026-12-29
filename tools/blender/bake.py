"""
Bakes the light of day or of night into pictures, for the website: bake.py <day|night> <still|near|far>
  still  light on everything built, in the layout made by atlas.py
  near   light on the island's ground, seen from above
  far    the hills behind it, colours and all
"""
import pathlib, sys, time
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import bpy
import numpy as np
import atlas, crowd, scene

SIZE = {'still': (4096, 4096), 'near': (4096, 2829), 'far': (3072, 1748)}
SAMPLES = {'still': 640, 'near': 256, 'far': 160}


def flat(m):
    """For baking: no metal, which has no light of its own to keep, and no small bumps, which the website adds itself."""
    skin = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if not skin: return
    for name in ('Metallic', 'Normal'):
        for link in list(skin.inputs[name].links): m.node_tree.links.remove(link)
    skin.inputs['Metallic'].default_value = 0


def bake(o, name, day, colour):
    s = bpy.context.scene; w, h = SIZE[name]; im = bpy.data.images.new(f'{name}-light', w, h, float_buffer=True, alpha=True); im.colorspace_settings.name = 'Non-Color'
    for m in o.data.materials:
        if name == 'still': flat(m)
        n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = im; n.select = True; m.node_tree.nodes.active = n; uv = m.node_tree.nodes.new('ShaderNodeUVMap'); uv.uv_map = 'light'; m.node_tree.links.new(uv.outputs[0], n.inputs[0])
    o.data.uv_layers.active = o.data.uv_layers['light']; [q.select_set(False) for q in bpy.context.selected_objects]; o.select_set(True); bpy.context.view_layer.objects.active = o
    s.cycles.samples = SAMPLES[name] * (1 if day else 2); s.cycles.use_denoising = False; s.cycles.sample_clamp_indirect = 6 if day else 3; b = s.render.bake; b.margin = 3; b.margin_type = 'EXTEND'; b.use_pass_direct = b.use_pass_indirect = True; b.use_pass_color = colour; b.use_clear = True
    if name != 'still': b.margin = 0
    bpy.ops.object.bake(type='DIFFUSE'); a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(h, w, 4)[..., :3]; np.save(scene.WORK / f'{name}-{"day" if day else "night"}.npy', a.astype(np.float16)); return a


def main(when, name):
    t = time.time(); day = when == 'day'; s = scene.fresh(); ground = scene.lay_land(); made = scene.village(scene.group('buildings')); scene.plant(scene.group('growth'), kinds=('deodar', 'oak', 'bloom', 'bush', 'flowers', 'rock')); scene.sky(day)
    if not day: scene.after_dark(made)
    if name == 'still':
        o, _, _, _ = atlas.still(made); s.collection.objects.link(o)
        for q in made.values(): bpy.data.objects.remove(q)
    else: o = bpy.data.objects[name]
    print('built', round(time.time() - t, 1), flush=True); a = bake(o, name, day, name == 'far'); print(when, name, 'baked', round(time.time() - t, 1), 'mean', a.mean((0, 1)).round(3), 'high', np.quantile(a, .999).round(2))


if __name__ == '__main__': main(*sys.argv[sys.argv.index('--') + 1:][:2])
