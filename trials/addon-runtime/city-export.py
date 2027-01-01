"""Copy saved city tiles from a closed world into a fresh BP namespace.

Run with Python 3.14 and amulet-leveldb==1.1.1. The native library opens a
temporary database copy only. The source can be a world folder or an exported
.mcworld with db/ at the root. Use your own trusted world backup.
"""

import argparse
import re
import shutil
import tempfile
import zipfile
from pathlib import Path


def copy_database(source, temp):
    # Never use archive paths as output paths. Keep only ordinary LevelDB files.
    database = temp / "db"
    database.mkdir()
    allowed = re.compile(r"CURRENT|MANIFEST-[0-9]+|[0-9]+\.(?:ldb|log|sst)")
    if source.is_dir():
        for f in (source / "db").iterdir():
            if allowed.fullmatch(f.name) and f.is_file() and not f.is_symlink():
                shutil.copyfile(f, database / f.name)
    else:
        with zipfile.ZipFile(source) as archive:
            for entry in archive.infolist():
                key = entry.filename.removeprefix("db/")
                if key != entry.filename and allowed.fullmatch(key):
                    with archive.open(entry) as src, (database / key).open("xb") as dst:
                        shutil.copyfileobj(src, dst)
    if not (database / "CURRENT").is_file():
        raise ValueError("Missing db/CURRENT")
    return database


def export(source, bp, namespace, width, depth):
    if not re.fullmatch(r"[a-z][a-z0-9_]*", namespace) or min(width, depth) < 1:
        raise ValueError("Invalid namespace or dimensions")
    if not (bp / "manifest.json").is_file():
        raise ValueError("Expected a behavior pack folder")
    dest = bp / "structures" / namespace
    if dest.exists() or dest.is_symlink():
        raise FileExistsError(dest)
    from leveldb import LevelDB

    count = 0
    with tempfile.TemporaryDirectory() as temp, tempfile.TemporaryDirectory(dir=bp) as staging:
        files = Path(staging) / namespace
        files.mkdir()
        db = LevelDB(str(copy_database(source, Path(temp))), False)
        try:
            for col in range((width + 63) // 64):
                for row in range((depth + 63) // 64):
                    stem = f"p{col}_{row}"
                    key = f"structuretemplate_{namespace}:{stem}".encode("ascii")
                    raw = db.get(key)
                    if not raw.startswith(b"\x0a"):
                        raise ValueError(f"Unexpected value for {stem}")
                    (files / (stem + ".mcstructure")).write_bytes(raw)
                    count += 1
        finally:
            db.close()
        dest.parent.mkdir(exist_ok=True)
        files.rename(dest)
    return count


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("world", type=Path)
    parser.add_argument("behavior_pack", type=Path)
    parser.add_argument("namespace")
    parser.add_argument("width", type=int, help="X block count")
    parser.add_argument("depth", type=int, help="Z block count")
    args = parser.parse_args()
    print("Exported", export(args.world, args.behavior_pack, args.namespace, args.width, args.depth), "tiles")
