"""Generate items, attachables, and entities that show which equipment slots the client draws.

usage: generate.py [MAP_ID]
"""
from pathlib import Path
from struct import pack
import json
import sys
import zlib

ROOT = Path(__file__).resolve().parent
BP, RP = ROOT / "bp", ROOT / "rp"
MAP_ID = sys.argv[1] if len(sys.argv) > 1 else "-30064771071"
VERSION = [1, 0, 0]
COLORS = {"red": (255, 0, 0), "orange": (255, 140, 0), "yellow": (255, 255, 0), "green": (0, 200, 0),
          "cyan": (0, 255, 255), "blue": (0, 0, 255), "magenta": (255, 0, 255), "white": (255, 255, 255),
          "gray": (90, 90, 90)}
MARKERS = list(COLORS)[:8]
WEARABLE = {"red": "slot.armor.head", "orange": "slot.armor.chest", "yellow": "slot.armor.legs",
            "green": "slot.armor.feet", "cyan": "slot.armor.body"}
ACCESSORIES = {"crown": ("red", [("head", [-5, 32, -5], [10, 3, 10])]),
               "pack": ("orange", [("body", [-4, 13, 2], [8, 10, 5])]),
               "pads": ("green", [("rightArm", [-9, 21, -3], [5, 4, 6]), ("leftArm", [4, 21, -3], [5, 4, 6])]),
               "belt": ("yellow", [("body", [-5, 11, -3], [10, 2, 6])]),
               "cuffs": ("magenta", [("rightLeg", [-5, 2, -3], [5, 3, 6]), ("leftLeg", [0, 2, -3], [5, 3, 6])])}

PIVOTS = {"body": [0, 24, 0], "head": [0, 24, 0], "rightArm": [-5, 22, 0], "leftArm": [5, 22, 0],
          "rightLeg": [-1.9, 12, 0], "leftLeg": [1.9, 12, 0]}


def dump(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, indent=2) + "\n", encoding="utf8", newline="\n")


def png(name, color, size=16):
    def chunk(kind, data):
        return pack(">I", len(data)) + kind + data + pack(">I", zlib.crc32(kind + data))
    rows = (b"\0" + bytes((*color, 255)) * size) * size
    path = RP / "textures" / "wa" / f"{name}.png"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0))
                     + chunk(b"IDAT", zlib.compress(rows)) + chunk(b"IEND", b""))


def cube(origin, size):
    face = {"uv": [0, 0], "uv_size": [16, 16]}
    return {"origin": origin, "size": size,
            "uv": {name: face for name in ("north", "south", "east", "west", "up", "down")}}


def geometries(file, shapes, size=16):
    dump(RP / "models" / "entity" / f"{file}.geo.json", {"format_version": "1.16.0", "minecraft:geometry": [{
        "description": {"identifier": f"geometry.wa.{name}", "texture_width": size, "texture_height": size,
                        "visible_bounds_width": 8, "visible_bounds_height": 8, "visible_bounds_offset": [0, 1, 0]},
        "bones": bones} for name, bones in shapes.items()]})


def geometry(name, bones, size=16):
    geometries(name, {name: bones}, size)


def controller(name, texture="default", visibility=None, shape="default"):
    value = {"geometry": f"Geometry.{shape}", "materials": [{"*": "Material.default"}], "textures": [f"Texture.{texture}"]}
    if visibility:
        value["part_visibility"] = visibility
    dump(RP / "render_controllers" / f"{name}.json", {"format_version": "1.8.0", "render_controllers": {
        f"controller.render.wa_{name}": value}})
    return f"controller.render.wa_{name}"


def attachable(identifier, name, textures, controllers, shapes=None):
    dump(RP / "attachables" / f"{name}.json", {"format_version": "1.10.0", "minecraft:attachable": {"description": {
        "identifier": identifier, "materials": {"default": "entity_alphatest"}, "textures": textures,
        "geometry": shapes or {"default": f"geometry.wa.{name}"}, "render_controllers": controllers}}})


def item(name, slot=None, **components):
    if slot:
        components["minecraft:wearable"] = {"slot": slot}
    dump(BP / "items" / f"{name}.json", {"format_version": "1.21.60", "minecraft:item": {
        "description": {"identifier": f"wa:{name}", "menu_category": {"category": "items"}},
        "components": {"minecraft:icon": "stick", "minecraft:max_stack_size": 1,
                       "minecraft:allow_off_hand": True, **components}}})


def markers():
    for name, color in COLORS.items():
        png(name, color)
    for index, name in enumerate(MARKERS):
        item(name, WEARABLE.get(name))
        geometry(name, [{"name": "marker", "pivot": [0, 0, 0], "binding": "'body'",
                         "cubes": [cube([index * 5 - 20, 37, 0], [4, 4, 4])]}])
        attachable(f"wa:{name}", name, {"default": f"textures/wa/{name}"}, [controller(name)])


def worn_bones(parts):
    return [{"name": bone, "pivot": pivot, "cubes": cubes} for bone, pivot in PIVOTS.items()
            if (cubes := [cube(origin, size) for part, origin, size in parts if part == bone])]


def accessories():
    item("outfit", "slot.armor.chest", **{"minecraft:dyeable": {"default_color": "#000000"}})
    models, shapes, controllers, textures = {}, {}, [], {}
    for index, (name, (color, parts)) in enumerate(ACCESSORIES.items()):
        models[f"outfit_{name}"] = worn_bones(parts)
        bit = f"math.mod(math.floor(math.round(q.armor_color_slot(1, 2) * 255) / {2 ** index}), 2)"
        shapes[name], textures[color] = f"geometry.wa.outfit_{name}", f"textures/wa/{color}"
        controllers.append(controller(f"outfit_{name}", color, [{"*": bit}], name))
    geometries("outfit", models)
    attachable("wa:outfit", "outfit", textures, controllers, {"default": shapes["crown"], **shapes})


def limbs():
    item("limbs", "slot.armor.chest")
    geometry("limbs", worn_bones([part for color, parts in ACCESSORIES.values() for part in parts]))
    attachable("wa:limbs", "limbs", {"default": "textures/wa/white"}, [controller("limbs")])


def holster():
    item("holster", "slot.armor.legs")
    bones, visibility = [], [{"*": False}]
    for slot in range(9):
        name = f"slot{slot}"
        bones.append({"name": name, "pivot": [0, 0, 0], "binding": "'body'",
                      "cubes": [cube([slot * 4 - 18, 44, 0], [3, 3, 3])]})
        visibility.append({name: f"q.is_item_name_any('slot.hotbar', {slot}, 'wa:blue')"})
    geometry("holster", bones)
    attachable("wa:holster", "holster", {"default": "textures/wa/white"}, [controller("holster", visibility=visibility)])


def board(name):
    face = {"uv": [0, 0], "uv_size": [128, 128]}
    return {"name": name, "pivot": [0, 0, 0],
            "cubes": [{"origin": [-12, 34, 0], "size": [24, 24, 0], "uv": {"north": face, "south": face}}]}


def maps():
    item("maphat", "slot.armor.head")
    geometry("maphat", [{**board("board"), "binding": "'body'"}], 128)
    attachable("wa:maphat", "maphat", {"default": f"map/{MAP_ID}_0"}, [controller("maphat")])
    geometry("panel", [board("board")], 128)
    entity("panel", "panel", {"default": f"map/{MAP_ID}_0"}, [controller("panel")])


def entity(name, shape, textures, controllers, client=None, **components):
    dump(BP / "entities" / f"{name}.json", {"format_version": "1.21.60", "minecraft:entity": {
        "description": {"identifier": f"wa:{name}", "is_spawnable": False, "is_summonable": True},
        "components": {"minecraft:type_family": {"family": ["parrot_tame"]},
                       "minecraft:collision_box": {"width": 0.1, "height": 0.1},
                       "minecraft:health": {"value": 20, "max": 20}, "minecraft:physics": {"has_gravity": False},
                       "minecraft:damage_sensor": {"triggers": [{"cause": "all", "deals_damage": "no"}]}, **components}}})
    dump(RP / "entity" / f"{name}.entity.json", {"format_version": "1.10.0", "minecraft:client_entity": {"description": {
        "identifier": f"wa:{name}", "materials": {"default": "entity_alphatest"}, "textures": textures,
        "geometry": {"default": f"geometry.wa.{shape}"}, "enable_attachables": True, "render_controllers": controllers,
        **(client or {})}}})


def entities():
    joints = {**{bone: (pivot, None if bone == "body" else "body") for bone, pivot in PIVOTS.items()},
              "rightItem": ([-6, 15, 1], "rightArm"), "leftItem": ([6, 15, 1], "leftArm")}
    cubes = {"body": [cube([-4, 12, -2], [8, 12, 4])], "head": [cube([-4, 24, -4], [8, 8, 8])],
             "rightArm": [cube([-8, 12, -2], [4, 12, 4])], "leftArm": [cube([4, 12, -2], [4, 12, 4])],
             "rightLeg": [cube([-3.9, 0, -2], [4, 12, 4])], "leftLeg": [cube([-0.1, 0, -2], [4, 12, 4])]}
    swing = "math.cos(v.phase) * math.min(q.ground_speed / 4.3, 1) * 45"
    dump(RP / "animations" / "mirror.animation.json", {"format_version": "1.8.0", "animations": {"animation.wa.mirror": {
        "loop": True, "bones": {"rightArm": {"rotation": [f"-{swing}", 0, 0]}, "leftArm": {"rotation": [swing, 0, 0]},
                                "rightLeg": {"rotation": [swing, 0, 0]}, "leftLeg": {"rotation": [f"-{swing}", 0, 0]}}}}})
    mirror = {"animations": {"mirror": "animation.wa.mirror"}, "scripts": {
        "initialize": ["v.phase = 0;"],
        "pre_animation": ["v.phase = math.mod(v.phase + q.ground_speed * q.delta_time * 150, 360);"],
        "animate": ["mirror"]}}
    for name in ("mannequin", "carrier", "mirror"):
        bones = [{"name": bone, "pivot": pivot, **({"parent": parent} if parent else {}),
                  **({"cubes": cubes[bone]} if name == "mannequin" and bone in cubes else {})}
                 for bone, (pivot, parent) in joints.items()]
        geometry(name, bones)
        entity(name, name, {"default": "textures/wa/gray"}, [controller(name)], mirror if name == "mirror" else None, **{
            "minecraft:equippable": {"slots": [
                {"slot": 0, "item": "saddle", "accepted_items": ["saddle", "wa:white"]},
                {"slot": 1, "item": "wa:white", "accepted_items": ["wa:white"]}]}})


def packs():
    header = {"description": "Which equipment slots draw attachables", "version": VERSION, "min_engine_version": [1, 26, 70]}
    ids = ["3f7b1c62-58de-4c0a-9a54-2d6e8f1097b%d" % index for index in range(1, 6)]
    dump(BP / "manifest.json", {"format_version": 2,
        "header": {"name": "Worn attachable controls BP", "uuid": ids[0], **header},
        "modules": [{"type": "data", "uuid": ids[1], "version": VERSION},
                    {"type": "script", "language": "javascript", "uuid": ids[2], "entry": "scripts/main.js", "version": VERSION}],
        "dependencies": [{"module_name": "@minecraft/server", "version": "2.12.0"}, {"uuid": ids[3], "version": VERSION}]})
    dump(RP / "manifest.json", {"format_version": 2,
        "header": {"name": "Worn attachable controls RP", "uuid": ids[3], **header},
        "modules": [{"type": "resources", "uuid": ids[4], "version": VERSION}]})


markers()
accessories()
limbs()
holster()
maps()
entities()
packs()
