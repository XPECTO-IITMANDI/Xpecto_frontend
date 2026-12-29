# The island's models, people, light and pictures

Everything three-dimensional on the site is made here with Python and [Blender](https://www.blender.org) 5.2, and packed into `public/village/`. The website doesn't need any of this to run: the finished files are in the repository. Use it to change a building, a tree, a dance or a picture.

## Once
1. Install Blender 5.2 and its free MPFB 2 extension (for the people), then start Blender once.
2. `python3 tools/blender/fetch.py` downloads the source material into `~/.cache/xpecto-3d` (about 3 GB).
3. The packing step needs Python 3 with `numpy` and `Pillow`.

Baking light and rendering pictures needs a graphics card with ray tracing. The scripts ask Cycles for OptiX (NVIDIA).

## After a change
Run a script with `blender -b -P <script> -- <arguments>`, then pack its part with `python3 pack.py <part>`.

| You changed | Run in Blender | Then pack |
|---|---|---|
| A building (`buildings.py`, `dressing.py`), the ground or the river (`land.py`) | `shapes.py`, then `bake.py day still`, `bake.py night still`, and `near` and `far` in place of `still` if the ground changed | `shapes`, `land`, `light` |
| The people, their clothes or movements (`people.py`, `motion.py`, `cast.py`) or where they are (`crowd.py`) | `cast.py`, `lit.py` | `people` |
| Trees and bushes (`trees.py`) | `sprites.py` | `plants` |
| Surfaces (`surfaces.py`) | | `stuff` |
| The skies | `skies.py` | `sky` |
| The ship | `ship.py` | `ship` |
| Clouds | `clouds.py` | `clouds` |
| Barfi | `barfi.py 256` | `stills` |
| Pictures on the pages | `stills.py icons`, `cards`, `valley`, `day` or `night`, with names to make only some | `stills` |
| The photographs in the gallery's frames, which are taken from those pictures | | `prints`, then `stills.py day gallery` and `night gallery` again |

Shapes and their light belong together: after `shapes.py`, always bake `still` again for day and night. The website adds a version made from the files' contents to their addresses, so visitors never mix old and new ones.

The posters and the picture for shared links come from the running website: `npm run dev`, then `/tools/art.html`. After new posters, icons or a new portrait of Barfi, run `pack.py small`, which makes the upright posters for phones and the small icons.

Surfaces are stored as AVIF. The people are in two files: `people.bin` has what is needed at first, and `people-fine.bin` the finer bodies that computers load later.

## How it fits together
`kit.py` has the modelling tools, `scene.py` the whole island as a Blender scene with its sun, moon and fires, `atlas.py` the space each surface gets in the light maps, and `pack.py` the files for the website. The website reads them in `src/village/files.js` and `island.js`.

## Sources
All of it may be used freely, also commercially:
- [Poly Haven](https://polyhaven.com): surfaces, skies and some models (CC0)
- [ambientCG](https://ambientcg.com): grass (CC0)
- [MakeHuman](http://www.makehumancommunity.org) community packs, through MPFB: bodies, clothes and hair (CC0)
- [CMU Graphics Lab Motion Capture Database](http://mocap.cs.cmu.edu): the recorded movements. "The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217."

The buildings, Barfi, the clouds and the land are our own.
