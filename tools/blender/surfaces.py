"""Blender materials for the kit's layers, made from Poly Haven's photographed surfaces."""
import pathlib
import bpy
import numpy as np

HOME = pathlib.Path.home() / '.cache/xpecto-3d'
# Layer: roughness and metalness where there is no photograph to say.
PLAIN = {'paint': (.42, 0), 'glass': (.06, 0), 'glow': (.5, 0), 'gold': (.22, 1), 'screen': (.3, 0), 'pane': (.08, 0), 'sheet': (.36, .35)}
NIGHT = {'on': 0.}


def grey(path):
    """The picture's light and dark alone, evened out to near white, so that a tint decides the colour."""
    name = f'{path.parent.name}-grey'
    if name in bpy.data.images: return bpy.data.images[name]
    source = bpy.data.images.load(str(path), check_existing=True); w, h = source.size
    a = np.empty(w * h * 4, np.float32); source.pixels.foreach_get(a); a = a.reshape(-1, 4); light = a[:, :3] @ np.array([.3, .59, .11], np.float32)
    colour = a[:, :3] / np.maximum(.02, light[:, None]); colour /= colour.mean(0); value = (.82 * light / light.mean()).clip(0, 1)
    a[:, :3] = (value[:, None] * (1 + (colour - 1) * .35)).clip(0, 1)
    made = bpy.data.images.new(name, w, h); made.pixels.foreach_set(a.ravel()); made.pack(); return made


def build(name, spec):
    layer, source, _, tinted, *wash = spec
    m = bpy.data.materials.new(name); m.use_nodes = True; tree, n, l = m.node_tree, m.node_tree.nodes, m.node_tree.links; skin = n['Principled BSDF']
    tint = n.new('ShaderNodeAttribute'); tint.attribute_name = 'tint'
    if source:
        uv = n.new('ShaderNodeUVMap'); uv.uv_map = 'tile'; folder = HOME / 'tex' / source
        def picture(which, colour=False):
            t = n.new('ShaderNodeTexImage'); t.image = grey(folder / 'Diffuse.jpg') if which == 'Diffuse' and tinted else bpy.data.images.load(str(folder / f'{which}.jpg'), check_existing=True)
            if not colour: t.image.colorspace_settings.name = 'Non-Color'
            l.new(uv.outputs[0], t.inputs[0]); return t
        mix = n.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 1
        l.new(picture('Diffuse', True).outputs[0], mix.inputs['A']); l.new(tint.outputs[0], mix.inputs['B']); done = mix.outputs['Result']
        if wash: over = n.new('ShaderNodeMix'); over.data_type = 'RGBA'; over.blend_type = 'MULTIPLY'; over.inputs['Factor'].default_value = 1; over.inputs['B'].default_value = (*wash[0], 1); l.new(done, over.inputs['A']); done = over.outputs['Result']
        l.new(done, skin.inputs['Base Color'])
        l.new(picture('Rough').outputs[0], skin.inputs['Roughness'])
        bump = n.new('ShaderNodeNormalMap'); bump.uv_map = 'tile'; bump.inputs['Strength'].default_value = .8; l.new(picture('nor_gl').outputs[0], bump.inputs['Color'])
        soft = n.new('ShaderNodeBevel'); soft.samples = 4; soft.inputs['Radius'].default_value = .008; l.new(bump.outputs[0], soft.inputs['Normal']); l.new(soft.outputs[0], skin.inputs['Normal'])
        if name == 'corrugated': skin.inputs['Metallic'].default_value = .55
    else:
        rough, metal = PLAIN[name]; skin.inputs['Roughness'].default_value = rough; skin.inputs['Metallic'].default_value = metal
        if name == 'gold': skin.inputs['Base Color'].default_value = (.83, .52, .14, 1)
        elif name in ('glass', 'pane'): skin.inputs['Base Color'].default_value = (.03, .045, .055, 1); skin.inputs['Specular IOR Level'].default_value = .9
        else: l.new(tint.outputs[0], skin.inputs['Base Color'])
        if name in ('glow', 'screen', 'pane'):
            lamp = n.new('ShaderNodeValue'); lamp.name = lamp.label = 'lamp'; lamp.outputs[0].default_value = 0; l.new(lamp.outputs[0], skin.inputs['Emission Strength'])
            if name == 'screen': l.new(tint.outputs[0], skin.inputs['Emission Color'])
            else:
                warm = n.new('ShaderNodeMix'); warm.data_type = 'RGBA'; warm.blend_type = 'MULTIPLY'; warm.inputs['Factor'].default_value = 1; warm.inputs['B'].default_value = (1, .62, .26, 1); l.new(tint.outputs[0], warm.inputs['A']); l.new(warm.outputs['Result'], skin.inputs['Emission Color'])
        if name != 'gold':
            soft = n.new('ShaderNodeBevel'); soft.samples = 4; soft.inputs['Radius'].default_value = .006; l.new(soft.outputs[0], skin.inputs['Normal'])
    return m


def lamps(glow, screen):
    """How brightly windows, bulbs and screens shine."""
    for name, value in (('glow', glow), ('screen', screen), ('pane', glow * .32)):
        m = bpy.data.materials.get(name)
        if m: m.node_tree.nodes['lamp'].outputs[0].default_value = value
