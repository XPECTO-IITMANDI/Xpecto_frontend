"""Reads motion-capture recordings and puts them on the people's skeletons."""
import math, pathlib
import numpy as np
from mathutils import Matrix, Quaternion, Vector

HOME = pathlib.Path.home() / '.cache/xpecto-3d/motion'
# From the recording's axes (y up) to Blender's (z up).
TURN = np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]], float)


class Recording:
    """One BVH file: for every frame at 30 a second, how each joint is turned in the world, and where the hips are."""
    def __init__(self, name):
        lines = (HOME / f'{name}.bvh').read_text().split('\n'); joints, stack, order = {}, [], []; i = 0
        while not lines[i].startswith('MOTION'):
            words = lines[i].split()
            if words and words[0] in ('ROOT', 'JOINT'): joints[words[1]] = {'parent': stack[-1] if stack else None, 'children': []}; stack.append(words[1]); order.append(words[1])
            elif words and words[0] == 'End': stack.append(None)
            elif words and words[0] == '}': stack.pop()
            elif words and words[0] == 'OFFSET':
                if stack[-1]: joints[stack[-1]]['offset'] = np.array(words[1:4], float)
                else: joints[stack[-2]]['end'] = np.array(words[1:4], float)
            i += 1
        rows = np.array([line.split() for line in lines[i + 3:] if line.strip()], float); step = max(1, round(1 / 30 / float(lines[i + 2].split()[-1]))); rows = rows[1::step]
        self.frames = len(rows); self.turns, at = {}, 6
        root = order[0]; self.hips = rows[:, :3] @ TURN.T; places = {root: np.zeros((len(rows), 3))}
        for n, joint in enumerate(order):
            c = rows[:, 3:6] if not n else rows[:, at:at + 3]; at += 3 if n else 0
            z, y, x = np.radians(c.T); local = _spin(z, 2) @ _spin(y, 1) @ _spin(x, 0); parent = joints[joint]['parent']
            joints[joint]['world'] = joints[parent]['world'] @ local if parent else local
            if parent: places[joint] = places[parent] + np.einsum('nij,j->ni', joints[parent]['world'], joints[joint]['offset'])
            self.turns[joint] = TURN @ joints[joint]['world'] @ TURN.T
        self.places = {joint: (p @ TURN.T) for joint, p in places.items()}
        self.rest = {}
        for joint in order:
            child = next((o for o in order if joints[o]['parent'] == joint and np.linalg.norm(joints[o]['offset']) > .1), None)
            way = joints[child]['offset'] if child else joints[joint].get('end', np.array([0, 1., 0])); self.rest[joint] = TURN @ way
        self.leg = sum(np.linalg.norm(joints[j]['offset']) for j in ('LeftLeg', 'LeftFoot'))


def _spin(a, axis):
    c, s, o, z = np.cos(a), np.sin(a), np.ones_like(a), np.zeros_like(a)
    rows = {0: [[o, z, z], [z, c, -s], [z, s, c]], 1: [[c, z, s], [z, o, z], [-s, z, c]], 2: [[c, -s, z], [s, c, z], [z, z, o]]}[axis]
    return np.stack([np.stack(r, -1) for r in rows], 1)


# These bones stand the same way in both skeletons, so they are not swung to match.
UPRIGHT = {'Hips', 'LHipJoint', 'RHipJoint', 'LowerBack', 'Spine', 'Spine1', 'Neck', 'Neck1', 'Head', 'LeftShoulder', 'RightShoulder', 'LeftFoot', 'RightFoot', 'LeftToeBase', 'RightToeBase'}


def transfer(recording, rig, spread=0., world_turns=False):
    """The recording as local turns for each of `rig`'s bones: {bone: N×4 quaternions}, with the path of the hips. `spread` holds the arms further out."""
    bones = rig.data.bones; world, local = {}, {}; order = []
    def walk(b): order.append(b); [walk(c) for c in b.children]
    for b in bones:
        if not b.parent: walk(b)
    swing = {}
    for b in order:
        rest = np.array(b.matrix_local.to_3x3()); name = b.name
        if name in recording.turns:
            if name in UPRIGHT: swing[name] = np.eye(3)
            elif 'Hand' in name or 'Finger' in name or 'Thumb' in name: swing[name] = swing.get(b.parent.name, np.eye(3))
            else:
                way = Vector(recording.rest[name]).normalized(); now = (b.tail_local - b.head_local).normalized(); swing[name] = np.array(now.rotation_difference(way).to_matrix())
            turns = recording.turns[name]
            if spread and name in ('LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm', 'LeftHand', 'RightHand'):
                turns = np.array(Matrix.Rotation(-spread if 'Left' in name else spread, 3, 'Y')) @ turns
            world[name] = turns @ swing[name] @ rest
        else: world[name] = (world[b.parent.name] @ np.array(b.parent.matrix_local.to_3x3()).T @ rest) if b.parent else np.repeat(rest[None], recording.frames, 0)
        if b.parent: base = world[b.parent.name] @ np.array(b.parent.matrix_local.to_3x3()).T @ rest
        else: base = np.repeat(rest[None], recording.frames, 0)
        local[name] = _quaternions(np.swapaxes(base, 1, 2) @ world[name])
    leg = sum(bones[n].length for n in ('LeftUpLeg', 'LeftLeg')); hips = recording.hips * (leg / recording.leg)
    if world_turns: return {name: turns @ np.array(bones[name].matrix_local.to_3x3()).T for name, turns in world.items()}, hips
    return local, hips


def _quaternions(m):
    q = np.array([Matrix(r).to_quaternion() for r in m])
    for i in range(1, len(q)):
        if np.dot(q[i], q[i - 1]) < 0: q[i] = -q[i]
    return q


def loop(recording, start, shortest, longest, end=None):
    """The stretch between `start` and `end` that best returns to where it began, as (first frame, length)."""
    joints = ['LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg', 'LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm', 'Spine1', 'Head', 'LeftFoot', 'RightFoot']
    face = recording.turns['Hips'][:, :, 1]; yaw = np.unwrap(np.arctan2(face[:, 0], face[:, 1])); level = _spin(yaw, 2)
    pose = np.concatenate([(level @ recording.turns[j]).reshape(recording.frames, 9) for j in joints], 1); speed = np.gradient(pose, axis=0) * 3
    pose = np.concatenate([pose, speed], 1); best = (1e9, start, shortest)
    for s in range(start, (end or recording.frames) - shortest):
        for n in range(shortest, min(longest, (end or recording.frames) - 1 - s) + 1): best = min(best, (float(np.linalg.norm(pose[s] - pose[s + n])), s, n))
    return best[1], best[2], round(best[0], 2)


def cut(turns, hips, start, length, blend=8, still=True):
    """Takes `length` frames from `start` and eases the last few into the beginning, so that they repeat without a jump. `still` removes the way walked."""
    ramp = lambda i: np.clip((i - (length - blend)) / blend, 0, 1); t = np.array([ramp(i) for i in range(length)]); t = t * t * (3 - 2 * t); out = {}
    for name, q in turns.items():
        rows = q[start:start + length].copy()
        for i in range(length - blend, length):
            before = start - (length - i)
            if before >= 0: rows[i] = np.array(Quaternion(rows[i]).slerp(Quaternion(q[before]), t[i]))
        out[name] = rows
    path = hips[start:start + length].copy(); way = (hips[min(len(hips) - 1, start + length)] - hips[start]) / length
    if still: path[:, :2] -= path[0, :2] + np.arange(length)[:, None] * way[:2]
    drift = path[-1] - path[0]; path -= np.linspace(0, 1, length)[:, None] * drift * (np.array([1, 1, 1]) if still else np.array([0, 0, 1]))
    return out, path, float(np.linalg.norm(way[:2]) * 30)
