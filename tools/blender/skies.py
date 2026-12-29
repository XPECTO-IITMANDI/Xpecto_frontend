"""Saves the upper half of both skies, without their suns, for pack.py: skies.py"""
import pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import bpy
import numpy as np
import scene
for day in (True, False):
    scene.fresh(); scene.sky(day); im = next(i for i in bpy.data.images if i.name.startswith('sky-')); w, h = im.size; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(h, w, 4)[h // 2 - h // 32:, :, :3]; k = max(1, w // 2048); a = a[:a.shape[0] // k * k].reshape(a.shape[0] // k, k, w // k, k, 3).mean((1, 3)); np.save(scene.WORK / f'sky-{"day" if day else "night"}.npy', a); print(a.shape, a.mean(), a.max())
