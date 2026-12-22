"""Read-only survey. Run with Python 3.10+ and a folder of server directories."""
import argparse
import hashlib
import importlib
import json
import os
from pathlib import Path
import re
import struct
import zipfile
from collections import Counter, defaultdict

sample = importlib.import_module("inspect-pack-sample")
LIMIT = 128 * 1024**2
SUFFIXES = (".json", ".material", ".attachable")


def members(data):
    """Only the observed v1 layout. Reject gaps, overlaps and truncated bodies."""
    if len(data) < 16:
        raise ValueError("short header")
    magic, count, version = struct.unpack_from("<8sII", data)
    base = 16 + 256 * count
    if magic != bytes.fromhex("7d2725b1a0527026") or version != 1 or base > len(data):
        raise ValueError("unknown layout")
    cursor = 0
    for i in range(count):
        pos = 16 + 256 * i
        n = data[pos]
        offset, size = struct.unpack_from("<II", data, pos + 248)
        if not 0 < n <= 247 or offset != cursor or base + offset + size > len(data):
            raise ValueError("bad record")
        cursor += size
        yield data[pos+1:pos+1+n].decode(), data[base+offset:base+cursor]
    if base + cursor != len(data):
        raise ValueError("unaccounted bytes")


def scan_files(root, counts):
    def fail(error):
        raise error

    for folder, _, files in os.walk(root, onerror=fail):
        for name in files:
            path = Path(folder) / name
            rel = path.relative_to(root).as_posix()
            ext = path.suffix.lower()
            counts["files"] += 1
            counts["disk" + ext] += 1
            if ext not in (*SUFFIXES, ".brarchive", ".mcpack"):
                continue
            if path.stat().st_size > LIMIT:
                raise ValueError(f"oversize: {rel}")
            if ext == ".mcpack":
                with zipfile.ZipFile(path) as z:
                    if sum(i.file_size for i in z.infolist()) > LIMIT:
                        raise ValueError("oversize ZIP")
                    for i in z.infolist():
                        if i.filename.lower().endswith(SUFFIXES):
                            yield rel + "!/" + i.filename, z.read(i)
            elif ext == ".brarchive":
                data = path.read_bytes()
                counts["empty_index"] += len(data) == 16
                for key, body in members(data):
                    counts["archive" + Path(key).suffix.lower()] += 1
                    if key.lower().endswith(SUFFIXES):
                        yield rel + "!/" + key, body
            else:
                yield rel, path.read_bytes()


def routes(o):
    bindings = [b for b in o.get("bindings", []) if isinstance(b, dict)] if isinstance(o.get("bindings"), list) else []
    factory = o.get("factory")
    ids = factory.get("control_ids") if isinstance(factory, dict) else None
    if isinstance(ids, dict):
        bag = o.get("property_bag")
        initial = bag.get("#collection_length") if isinstance(bag, dict) else None
        for b in bindings:
            if b.get("binding_name_override") != "#collection_length":
                continue
            if (b.get("binding_name") == "#menu_slot_poll" and b.get("binding_type") == "global"
                    and isinstance(initial, list) and initial and all(x in ids for x in initial)):
                yield "route.poll"
                if {"#visible", "#enabled"} <= {v.get("target_property_name") for v in bindings}:
                    yield "route.poll_both"
            if (b.get("binding_name") == "#form_button_contents" and o.get("collection_name") == "form_buttons"
                    and b.get("binding_condition") == "visible" and "divider" in ids):
                yield "route.divider"
                if (ids.get("button") == ids.get("header") == ids.get("label") != ids["divider"]
                        and {"button", "header", "label"} <= ids.keys() and any(v.get("target_property_name") == "#visible"
                                                   and "#title_text" in str(v.get("source_property_name")) for v in bindings)):
                    yield "route.divider_title"
    if o.get("renderer") == "actor_portrait_renderer":
        for b in bindings:
            if b.get("target_property_name") == "actor_id":
                yield "route.actor"
                for source in bindings:
                    name = source.get("binding_name_override")
                    if (source.get("binding_name") == "#hud_title_text_string" and name
                            and name in str(b.get("source_property_name"))):
                        yield "route.actor_title"
    if o.get("renderer") == "3d_structure_renderer":
        bag = o.get("property_bag", {})
        if bag.get("#include_entities") is True:
            yield "route.structure_players_" + str(bag.get("#include_players"))
    if bindings:
        names = {b.get("binding_name") for b in bindings if isinstance(b.get("binding_name"), str)}
        if {"#form_button_texture", "#form_button_texture_file_system"} <= names:
            yield "route.texture_pair"


def features(doc):
    if not isinstance(doc, dict):
        return
    if "modules" in doc and "header" in doc:
        yield "manifest"
        for m in doc["modules"]:
            yield "module." + m["type"]
        if doc.get("subpacks"):
            yield "subpacks"
        if "pack_optimization_version" in doc["header"]:
            yield "optimized"
    if "namespace" in doc:
        yield "ui"
        for o in sample.objects(doc):
            yield from routes(o)
            for k in ("binding_name", "binding_condition", "renderer", "collection_name",
                      "factory", "modifications", "grid_item_template", "property_bag"):
                if k in o:
                    yield "ui." + k
                    if isinstance(o[k], str):
                        yield k + ":" + o[k]
            if "binding_name" in o and "binding_name_override" in o:
                yield "ui.alias"
            if "source_property_name" in o and "target_property_name" in o:
                yield "ui.view_pair"
    for key in ("minecraft:geometry", "minecraft:item", "minecraft:entity", "minecraft:block",
                "minecraft:texture_set", "animations", "animation_controllers", "render_controllers",
                "minecraft:attachable", "minecraft:client_entity", "particle_effect", "materials"):
        if key not in doc:
            continue
        yield key
        if key in ("minecraft:attachable", "minecraft:client_entity"):
            desc = doc[key]["description"]
            for field in ("scripts", "animations", "particle_effects", "sound_effects", "item",
                          "enable_attachables", "render_controllers", "spawn_egg"):
                if desc.get(field):
                    yield key + "." + field
            if len(desc.get("render_controllers", [])) > 1:
                yield key + ".multi"
        if key == "render_controllers":
            for rc in doc[key].values():
                if isinstance(rc, dict):
                    for part in rc.get("part_visibility", []):
                        if isinstance(part, dict):
                            for expr in part.values():
                                if "distance_from_camera" in str(expr):
                                    yield "rc.part_distance"
                                    if "is_on_screen" in str(expr):
                                        yield "rc.part_distance_screen"
                    if rc.get("ignore_lighting") is True and rc.get("filter_lighting") is True:
                        yield "rc.both_lights"
                    if "uv_anim" in rc and "arrays" in rc:
                        yield "rc.uv_arrays"
                    if "rebuild_animation_matrices" in rc:
                        yield "rebuild." + str(rc["rebuild_animation_matrices"])
                    for field in rc:
                        yield "rc." + field
        if key == "particle_effect":
            components = doc[key].get("components", {})
            collision = components.get("minecraft:particle_motion_collision")
            if isinstance(collision, dict):
                events = collision.get("events", [])
                if isinstance(events, dict):
                    events = [events]
                names = {e["event"] for e in events if isinstance(e, dict) and isinstance(e.get("event"), str)}
                lifetime = components.get("minecraft:particle_lifetime_events", {})
                expiry = lifetime.get("expiration_event") if isinstance(lifetime, dict) else None
                if names:
                    yield "collision.named_event"
                if collision.get("expire_on_contact") is True:
                    yield "collision.expire"
                    if names:
                        yield "collision.expire_with_event"
                    if isinstance(expiry, str) and expiry in names:
                        yield "collision.shared_expiry"
            billboard = components.get("minecraft:particle_appearance_billboard", {})
            if "flipbook" in billboard.get("uv", {}):
                yield "flipbook"
            for k in components:
                yield "fx." + k.removeprefix("minecraft:")
        if key == "minecraft:geometry":
            for geo in doc[key]:
                for bone in geo.get("bones", []):
                    if "binding" in bone:
                        yield "bone.binding"
                        if re.search(r"\b(?:query|q)\.item_slot_to_bone_name\s*\(", str(bone["binding"]), re.I):
                            yield "bone.slot"
    if "namespace" not in doc:
        for token in re.findall(r"\b(?:q|query)\.([a-z_]\w*)", json.dumps(doc).lower()):
            yield "q." + token


def survey(root, trace=None):
    counts = Counter()
    unique = Counter()
    groups = defaultdict(set)
    seen = {}
    servers = defaultdict(Counter)
    for path, payload in scan_files(root, counts):
        group = path.split("/")[0]
        origin = "archive" if ".brarchive!/" in path else "zip" if ".mcpack!/" in path else "loose"
        counts[origin] += 1
        if not payload:
            counts["empty_inputs"] += 1
        if path.lower().endswith("/manifest.json"):
            counts["manifest_paths"] += 1
        digest = hashlib.sha256(payload).digest()
        if digest not in seen:
            try:
                doc = sample.parse_document(payload)
            except (ValueError, RecursionError):
                tags = {"unparsed" if payload else "empty"}
            else:
                tags = set(features(doc))
                for a, b in PAIRS:
                    if a in tags and b in tags:
                        tags.add(a + " & " + b)
            seen[digest] = tags
            unique.update(tags)
        if trace is not None:
            print(json.dumps([path, digest.hex(), sorted(seen[digest])]), file=trace)
        servers[group]["inputs"] += 1
        for tag in seen[digest]:
            groups[tag].add(group)
            servers[group][tag] += 1
    counts["groups"] = len(servers)
    counts["unique"] = len(seen)
    return dict(counts=counts, features={k: [v, len(groups[k])] for k, v in unique.items()},
                servers={s: {k: v for k, v in c.items() if ":" not in k or k.startswith("minecraft:")}
                         for s, c in servers.items()})


PAIRS = [
    ("fx.particle_motion_collision", "fx.particle_lifetime_events"),
    ("fx.emitter_local_space", "fx.particle_motion_parametric"),
    ("fx.emitter_rate_manual", "fx.emitter_lifetime_events"),
    ("q.distance_from_camera", "render_controllers"),
    ("q.distance_from_camera", "particle_effect"),
    ("q.is_in_ui", "minecraft:attachable"),
    ("q.property", "q.has_property"),
    ("minecraft:client_entity.particle_effects", "minecraft:client_entity.sound_effects"),
]

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--trace", type=argparse.FileType("x", encoding="utf-8"),
                        help="new private JSONL file outside input, with paths, hashes and tags")
    args = parser.parse_args()
    print(json.dumps(survey(args.folder, args.trace), sort_keys=True, indent=2))
