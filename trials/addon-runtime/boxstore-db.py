"""Read two boxstore keys from a temporary copy of a closed test world."""
import json
import runpy
import sys
import tempfile
from pathlib import Path

from leveldb import LevelDB

copy = runpy.run_path(str(Path(__file__).with_name("city-export.py")))["copy_database"]


NEEDLES = [
    "minecraft:barrel", "minecraft:diamond_pickaxe", "Survey 17", "pick-17",
    "minecraft:written_book", "page one", "minecraft:bundle", "minecraft:amethyst_shard",
    "minecraft:undyed_shulker_box", "minecraft:emerald", "Hidden", "minecraft:stick",
]


def details(path):
    with tempfile.TemporaryDirectory() as root:
        db = LevelDB(str(copy(path, Path(root))), False)
        try:
            result = {}
            for name in ("disk", "ram"):
                try:
                    blob = db.get(b"structuretemplate_aw:archive_" + name.encode("ascii"))
                except KeyError:
                    result[name] = None
                    continue
                if not blob:
                    result[name] = None
                    continue
                found = {s: blob.count(s.encode("ascii")) for s in NEEDLES}
                result[name] = [len(blob), found]
            return result
        finally:
            db.close()


if __name__ == "__main__":
    for f in sys.argv[1:]:
        print(json.dumps(details(Path(f))))
