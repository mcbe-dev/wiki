"""Survey geometry, animation, material and raster authoring. Requires Pillow."""
import argparse
from collections import Counter, defaultdict
import hashlib
import importlib
import json
import os
from pathlib import Path
import re

from PIL import Image

scan = importlib.import_module("inspect-server-packs")


def art(d):
    if not isinstance(d, dict):
        return
    for geo in d.get("minecraft:geometry", []):
        bones = geo.get("bones", [])
        cubes = [c for b in bones for c in b.get("cubes", [])]
        yield "geometry"
        for bone in bones:
            for k in ("parent", "locators", "binding", "poly_mesh", "rotation", "mirror"):
                if bone.get(k):
                    yield "bone." + k
        boxes = set()
        for c in cubes:
            dims = c.get("size", [])
            if 0 in dims:
                yield "plane"
            if any(isinstance(n, float) and not n.is_integer() for n in dims):
                yield "fraction"
            if any(c.get("rotation", [])):
                yield "rotated"
            if c.get("mirror"):
                yield "mirror"
            if c.get("inflate", 0) > 0:
                yield "inflate"
            uv = c.get("uv")
            if isinstance(uv, dict):
                yield "per_face"
                if 0 < len(uv) < 6:
                    yield "partial"
                for face in uv.values():
                    if not isinstance(face, dict):
                        continue
                    if any(n < 0 for n in face.get("uv_size", [])):
                        yield "negative_uv"
                    if face.get("uv_rotation"):
                        yield "uv_rotation"
            elif isinstance(uv, list):
                yield "box"
            key = str((c.get("origin"), dims, c.get("rotation"), c.get("pivot")))
            if key in boxes and c.get("inflate", 0) > 0:
                yield "repeat_inflated"
            boxes.add(key)
    if "animations" in d and isinstance(d["animations"], dict):
        for a in d["animations"].values():
            if not isinstance(a, dict):
                continue
            yield "animation"
            for k in ("anim_time_update", "blend_weight", "start_delay", "loop_delay",
                      "override_previous_animation", "particle_effects", "sound_effects", "timeline"):
                if k in a:
                    yield "anim." + k
            if a.get("loop") == "hold_on_last_frame":
                yield "hold"
            if a.get("particle_effects") and a.get("sound_effects"):
                yield "av"
                if all(isinstance(a[k], dict) for k in ("particle_effects", "sound_effects")) and a["particle_effects"].keys() & a["sound_effects"].keys():
                    yield "av_same_key"
            for bone in (a["bones"].values() if isinstance(a.get("bones"), dict) else []):
                if not isinstance(bone, dict):
                    continue
                for k in ("scale", "rotation", "position", "relative_to"):
                    if k in bone:
                        yield "track." + k
                for obj in scan.sample.objects(bone):
                    if obj.get("lerp_mode") == "catmullrom":
                        yield "catmull"
                    if "pre" in obj and "post" in obj:
                        yield "pre_post"
                for op in ("sin", "cos", "lerp", "clamp", "random", "mod", "hermite_blend"):
                    if "math." + op + "(" in str(bone).lower():
                        yield "math." + op
    for ac in d.get("animation_controllers", {}).values():
        if isinstance(ac, dict):
            for st in ac.get("states", {}).values():
                yield "state"
                for k in ("blend_transition", "on_entry", "on_exit", "variables", "particle_effects", "sound_effects"):
                    if k in st:
                        yield "state." + k
                if isinstance(st.get("blend_transition"), dict):
                    yield "curve"
                if len(st.get("animations", [])) > 1:
                    yield "layer"
    for key in d.get("minecraft:texture_set", {}):
        yield "set." + key
    for m in d.get("materials", {}).values():
        if isinstance(m, dict):
            for k in ("+states", "states", "+defines", "defines"):
                for flag in m.get(k, []):
                    yield "mat." + str(flag)


def raster(path):
    with Image.open(path) as img:
        if img.width * img.height > 16777216:
            return {"oversized"}
        tags = {"raster"}
        if img.width == img.height:
            tags.add("square")
        if img.height > img.width and img.height % img.width == 0:
            tags.add("vertical_multiple")
        if img.width & (img.width-1) or img.height & (img.height-1):
            tags.add("npot")
        rgba = img.convert("RGBA")
        h = rgba.getchannel("A").histogram()
        if sum(h[1:255]):
            tags.add("intermediate")
        elif h[0] and h[255]:
            tags.add("cutout")
        elif h[255]:
            tags.add("opaque")
        else:
            tags.add("transparent")
        colors = rgba.getcolors(1024)
        if colors:
            palette = {rgb[:3] for _, rgb in colors if rgb[3]}
            if 1 <= len(palette) <= 16:
                tags.add("small_palette")
            if len(palette) == 1 and sum(h[1:255]):
                tags.add("one_rgb_alpha")
        return tags


def run(root):
    groups = defaultdict(set)
    hits = defaultdict(set)
    examples = defaultdict(list)
    seen = {}

    def record(path, digest, tags):
        for tag in tags:
            if digest not in hits[tag] and len(examples[tag]) < 4:
                examples[tag].append(path)
            hits[tag].add(digest)
            groups[tag].add(path.split("/")[0])

    for path, data in scan.scan_files(root, Counter()):
        h = hashlib.sha256(data).digest()
        if h not in seen:
            seen[h] = set(art(scan.sample.parse_document(data))) if data else set()
        record(path, h, seen[h])
    for folder, _, files in os.walk(root):
        for f in files:
            if not f.lower().endswith((".png", ".tga")):
                continue
            p = Path(folder)/f
            path = p.relative_to(root).as_posix()
            h = hashlib.sha256(p.read_bytes()).digest()
            if h not in seen:
                try:
                    seen[h] = raster(p)
                except (ValueError, OSError):
                    seen[h] = {"unreadable"}
            tags = seen[h]
            record(path, h, tags)
            category = re.search(r"/textures/(entity|items|blocks|particle|ui|models)/", path.lower())
            if category:
                record(path, h, [category[1]+"."+tag for tag in tags])
    return {k: [len(v), len(groups[k]), examples[k]] for k,v in hits.items()}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    print(json.dumps(run(parser.parse_args().folder), indent=2, sort_keys=True))
