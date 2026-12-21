"""Compare literal UI inputs with one installed Windows client, without launching it."""
import argparse
from functools import reduce
import hashlib
import importlib
import json
import mmap
from pathlib import Path
import re

scan = importlib.import_module("inspect-server-packs")


def ui_key(name):
    return reduce(lambda a, b: ((a ^ b) * 16777619) & 0xffffffff, name.encode(), 2166136261)


def compare(report, install):
    tags = json.loads(report.read_text(encoding="utf-8-sig"))["features"]
    names = {key.split(":", 1)[1]: counts for key, counts in tags.items()
             if re.fullmatch(r"binding_name:#[A-Za-z0-9_]+", key)}
    archive = install / "data/resource_packs/vanilla/__brarchive/ui.brarchive"
    vanilla = set()
    for _, body in scan.members(archive.read_bytes()):
        if body:
            for obj in scan.sample.objects(scan.sample.parse_document(body)):
                if isinstance(obj.get("binding_name"), str):
                    vanilla.add(obj["binding_name"])
    with (install / "Minecraft.Windows.exe").open("rb") as stream:
        with mmap.mmap(stream.fileno(), 0, access=mmap.ACCESS_READ) as exe:
            rows = {}
            for name, counts in names.items():
                # A byte match can be unrelated data. Never label it a provider.
                offset = exe.find(ui_key(name).to_bytes(4, "little"))
                rows[name] = [counts, name in vanilla, offset]
            return dict(sha256=hashlib.sha256(exe).hexdigest(), rows=rows)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("report", type=Path)
    parser.add_argument("install", type=Path)
    args = parser.parse_args()
    print(json.dumps(compare(args.report, args.install), indent=2))
