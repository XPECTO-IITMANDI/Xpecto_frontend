"""
Downloads the free source material that the 3D village is made from into ~/.cache/xpecto-3d:
  python3 tools/blender/fetch.py
Poly Haven's materials, skies and models are CC0, and so is the grass from ambientCG. The people's bodies, clothes and hair are MakeHuman packs under CC0.
Their movement is from the CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu), which is free for all uses.
Files that are there already are kept, so it can be run again after a failure.
"""
import concurrent.futures, io, json, os, pathlib, urllib.request, zipfile

OUT = pathlib.Path.home() / '.cache/xpecto-3d'
MATERIALS = '''roof_slates_02 castle_wall_slates grey_roof_01 clay_roof_tiles_02 leafy_grass sparse_grass aerial_grass_rock coast_sand_01 coast_sand_04 snow_02
  cobblestone_floor_08 patterned_cobblestone_02 grey_stone_path rustic_stone_wall stacked_stone_wall rock_wall_08 weathered_planks dark_wooden_planks
  brown_planks_03 wood_plank_wall clay_plaster concrete_wall_001 brushed_concrete corrugated_iron_02 metal_plate rusty_metal_02 rough_linen denim_fabric
  gravel_road dirt river_small_rocks ganges_river_pebbles rock_face_03 mossy_rock cliff_side forest_ground_04 quatrefoil_jacquard_fabric reed_roof_03'''.split()
GRASS = {'lawn': 'Grass004', 'turf': 'Grass001', 'moss': 'Ground037'}
SKIES = 'kloofendal_48d_partly_cloudy_puresky qwantani_late_afternoon_puresky qwantani_night_puresky qwantani_dusk_2_puresky'.split()
MODELS = '''fir_tree_01 pine_tree_01 jacaranda_tree tree_small_02 island_tree_02 fir_sapling_medium shrub_02 shrub_03 shrub_04 grass_medium_01 fern_02
  boulder_01 rock_moss_set_01 rock_moss_set_02 namaqualand_boulders_01 dutch_ship_medium ship_pinnace modular_wooden_pier stone_fire_pit treasure_chest
  wooden_crate_01 Barrel_01 wine_barrel_01 wooden_lantern_01 brass_diya_lantern Lantern_01 street_lamp_01 wooden_picnic_table painted_wooden_bench
  outdoor_table_chair_set_01 flood_lights portable_generator drill_press_01 metal_tool_chest vintage_video_camera Camera_01 brass_pot_01 brass_pot_02
  wicker_basket_01 planter_box_01 potted_plant_04 horse_statue_01 lion_head flower_gazania celandine_01 covered_car old_military_crate cardboard_box_01
  wooden_barrels_01 bench_vice_01 chess_set circuit_board classic_laptop gamepad football magnifying_glass_01 CashRegister_01 rubber_duck_toy lightbulb_01
  book_encyclopedia_set_01'''.split()
PEOPLE = '''makehuman_system_assets shirts01 pants01 shoes01 skins01 skins02 hair01 skirts01 dress01 suits01 hats01 bodyparts05 eyebrows01 eyelashes01
  system_clothes_materials01'''.split()
MOTIONS = '''07_01 08_01 16_15 35_01 82_11 82_12 69_01 111_05 111_20 55_02 60_01 94_01 94_02 94_03 94_05 94_08 94_12 94_16 18_15 40_10 40_11 82_08 111_28
  18_08 19_08 79_69 80_43 13_26 14_24 13_14 80_13 79_18 13_04 14_30 82_05 79_78 80_16 79_10 79_85 79_30 111_04 79_70 05_02'''.split()


def get(url):
    for left in range(5, -1, -1):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 asset-fetch'}), timeout=60) as answer:
                return answer.read()
        except OSError:
            if not left: raise


def save(job):
    url, path = job
    if path.exists(): return 0
    path.parent.mkdir(parents=True, exist_ok=True)
    part = path.with_name(path.name + '.part')
    part.write_bytes(get(url)); part.rename(path)
    return path.stat().st_size


def haven(kind, name):
    """What to download for one Poly Haven asset, as (address, file) pairs."""
    where = OUT / kind / name
    if (where / 'done').exists(): return []
    files = json.loads(get(f'https://api.polyhaven.com/files/{name}'))
    if kind == 'hdri': return [(files['hdri']['4k']['hdr']['url'], where / 'sky.hdr')]
    if kind == 'tex': return [((files[m]['1k'].get('jpg') or files[m]['1k']['png'])['url'], where / f'{m}.jpg') for m in ('Diffuse', 'nor_gl', 'Rough', 'AO') if m in files]
    blend = files['blend']['1k']['blend']
    return [(blend['url'], where / f'{name}.blend'), *((part['url'], where / path) for path, part in blend.get('include', {}).items())]


if __name__ == '__main__':
    wanted = [('tex', name) for name in MATERIALS] + [('hdri', name) for name in SKIES] + [('model', name) for name in MODELS]
    with concurrent.futures.ThreadPoolExecutor(12) as pool:
        jobs = [job for jobs in pool.map(lambda one: haven(*one), wanted) for job in jobs]
        jobs += [(f'https://files.makehumancommunity.org/asset_packs/{name}/{name}_cc0.zip', OUT / 'people' / f'{name}.zip') for name in PEOPLE]
        jobs += [(f'https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/master/data/{int(name.split("_")[0]):03}/{name}.bvh', OUT / 'motion' / f'{name}.bvh') for name in MOTIONS]
        size = sum(pool.map(save, jobs))
    for kind, name in wanted: (OUT / kind / name / 'done').touch()
    # The human generator looks for its clothes here.
    shelf = pathlib.Path.home() / '.config/blender/5.2/extensions/.user/user_default/mpfb/data'
    if shelf.parent.exists():
        for name in PEOPLE:
            with zipfile.ZipFile(OUT / 'people' / f'{name}.zip') as pack: pack.extractall(shelf)
    for name, asset in GRASS.items():
        if (OUT / 'tex' / name / 'done').exists(): continue
        with zipfile.ZipFile(io.BytesIO(get(f'https://ambientcg.com/get?file={asset}_1K-JPG.zip'))) as pack:
            for ours, theirs in (('Diffuse', 'Color'), ('nor_gl', 'NormalGL'), ('Rough', 'Roughness'), ('AO', 'AmbientOcclusion')):
                save_to = OUT / 'tex' / name / f'{ours}.jpg'; save_to.parent.mkdir(parents=True, exist_ok=True); save_to.write_bytes(pack.read(f'{asset}_1K-JPG_{theirs}.jpg'))
        (OUT / 'tex' / name / 'done').touch()
    print(len(jobs), 'files,', round(size / 1e6), 'MB new')
