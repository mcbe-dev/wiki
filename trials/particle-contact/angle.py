"""Compare perpendicular and oblique incidence on two orthogonal faces."""
from pathlib import Path
import json
import sys
import generate


def build(root):
    generate.build(root)
    rp = "a34700b8-347a-4cba-9c52-ce3d2e35f75a"
    for folder, uid, module in [
        ("rp", rp, "24f79db9-fc20-4e44-825d-1ccf509e53b2"),
        ("bp", "90473aa7-6353-4da3-9473-9dd95de3a180", "079a1aa5-f774-46da-a53f-bb7987eabec7")
    ]:
        path = root/folder/"manifest.json"
        m = json.loads(path.read_text())
        m["header"].update(name="Incidence "+folder+" v1.0.0",uuid=uid)
        m["modules"][0]["uuid"] = module
        if folder == "bp":
            m["dependencies"][0]["uuid"] = rp
            m["modules"][1]["uuid"] = "cb46062b-af97-45c4-9642-fb5058a7d508"
        path.write_text(json.dumps(m, indent=2))
    (root/"bp/scripts/main.js").write_bytes(Path(__file__).with_name("angle.js").read_bytes())
    for i, threshold in enumerate([2.9, 3, 3.1, 4.9, 5, 5.1]):
        path = root/f"rp/particles/drop{i}.json"
        d = json.loads(path.read_text())
        obj = d["particle_effect"]
        c = obj["components"]
        c["minecraft:particle_motion_collision"].update(
            expire_on_contact=True, events=dict(event="impact", min_speed=threshold))
        for mode, direction, speed in [
            ("floor", [0,-1,0], 3), ("slide", [0,-0.6,0.8], 5),
            ("wall", [0,0,1], 3), ("glide", [0,-0.8,0.6], 5),
            ("fast", [0,-1,0], 5)
        ]:
            obj["description"]["identifier"] = f"bwiki:{mode}{i}"
            c["minecraft:emitter_shape_point"]["direction"] = direction
            c["minecraft:particle_initial_speed"] = speed
            path.with_name(f"{mode}{i}.json").write_text(json.dumps(d, indent=2))
        path.unlink()


if __name__ == "__main__":
    build(Path(sys.argv[1]))
