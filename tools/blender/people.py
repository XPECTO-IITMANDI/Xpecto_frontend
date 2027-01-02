"""The people of the village: bodies from MakeHuman, dressed, with photographed skin and recorded movement."""
import importlib, math, pathlib, random, sys
import bpy
import numpy as np
from mathutils import Color, Quaternion, Vector
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import motion

DATA = pathlib.Path.home() / '.config/blender/5.2/extensions/.user/user_default/mpfb/data'
_service = lambda name: getattr(importlib.import_module(f'bl_ext.user_default.mpfb.services.{name.lower()}'), name)


def _file(kind, name, end):
    found = sorted((DATA / kind / name).glob(f'*{end}'))
    if not found: raise FileNotFoundError(f'{kind}/{name} has no {end}')
    return str(found[0])


def tone(obj, multiply=(1, 1, 1), saturation=1, value=1, where=None):
    """Recolours an object's photographed colour, for darker skin or another shirt."""
    for slot in obj.material_slots:
        tree = slot.material.node_tree
        for node in [n for n in tree.nodes if n.type == 'TEX_IMAGE' and n.image and n.outputs['Color'].is_linked]:
            if any(w in node.image.name.lower() for w in ('norm', 'bump', 'spec', 'rough', '_nm', 'disp')): continue
            targets = [link.to_socket for link in node.outputs['Color'].links if link.to_socket.type == 'RGBA']
            if not targets: continue
            hue = tree.nodes.new('ShaderNodeHueSaturation'); hue.inputs['Saturation'].default_value = saturation; hue.inputs['Value'].default_value = value
            mix = tree.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 1; mix.inputs['B'].default_value = (*multiply, 1)
            tree.links.new(node.outputs['Color'], hue.inputs['Color']); tree.links.new(hue.outputs['Color'], mix.inputs['A'])
            for socket in targets: tree.links.new(mix.outputs['Result'], socket)


def person(name, *, gender, age=.42, height=.55, weight=.5, muscle=.5, skin, wear=(), hair=None, hair_tone=(.05, .035, .025), brows='eyebrow001', skin_tone=(1, 1, 1), tones={}, proportions=.6, detail='body', subdiv=0):
    """Makes one person, dressed and with a skeleton. Returns (skeleton, body, [everything worn])."""
    # Look everything up first: a missing garment must stop here, before there is a body without it.
    for kind, name_, end in [('skins', skin, '.mhmat'), *(('hair', h, '.mhclo') for h in [hair] if h), *(('clothes', piece, '.mhclo') for piece in wear)]: _file(kind, name_, end)
    human, targets, assets = _service('HumanService'), _service('TargetService'), []
    macro = targets.get_default_macro_info_dict(); macro.update(gender=gender, age=age, height=height, weight=weight, muscle=muscle, proportions=proportions, race={'asian': .3, 'caucasian': .65, 'african': .05})
    body = human.create_human(macro_detail_dict=macro, feet_on_ground=True, scale=.1); body.name = name
    rig = human.add_builtin_rig(body, 'cmu_mb'); rig.name = f'{name}-rig'
    human.set_character_skin(_file('skins', skin, '.mhmat'), body, skin_type='MAKESKIN'); tone(body, skin_tone)
    def add(kind, piece, label):
        made = human.add_mhclo_asset(_file(kind, piece, '.mhclo'), body, asset_type=label, subdiv_levels=subdiv, material_type='MAKESKIN'); assets.append(made); made['piece'] = piece; return made
    add('eyes', 'low-poly', 'Eyes')
    if brows: tone(add('eyebrows', brows, 'Eyebrows'), hair_tone)
    if hair: tone(add('hair', hair, 'Hair'), tuple(c * 6 for c in hair_tone), saturation=.35)
    for piece in wear:
        made = add('clothes', piece, 'Clothes')
        if piece in tones: tone(made, **tones[piece])
    return rig, body, assets


def pose(rig, turns, hips, frame, lift=None):
    """Puts a skeleton in one frame of a recording."""
    for b in rig.pose.bones:
        b.rotation_mode = 'QUATERNION'
        if b.name in turns: b.rotation_quaternion = turns[b.name][frame]
    root = rig.pose.bones['Hips']; rest = root.bone.matrix_local.to_3x3()
    where = Vector(hips[frame]) if lift is None else Vector((0, 0, lift))
    root.location = rest.inverted() @ (where - Vector(root.bone.head_local) if lift is None else where)
