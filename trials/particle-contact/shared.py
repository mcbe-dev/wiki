"""Use transparent overlays to distinguish one and two visible contributions."""
from pathlib import Path
import json
import sys
import generate


def build(root):
    generate.build(root)
    rp = "61840c09-265c-43e2-b930-b142beced38e"
    for folder, uid, module in [
        ("rp", rp, "ab7ed8af-59ad-4eb1-8854-357354963ea2"),
        ("bp", "d4b5c1ef-66a4-49b4-981a-86097e2f22f2", "c5328108-17ba-4e77-8422-e66950729322")
    ]:
        path = root/folder/"manifest.json"
        m = json.loads(path.read_text())
        m["header"].update(name="Shared event "+folder+" v1.0.0",uuid=uid)
        m["modules"][0]["uuid"] = module
        if folder == "bp":
            m["dependencies"][0]["uuid"] = rp
            m["modules"][1]["uuid"] = "a1c64ae1-4419-4847-b123-f7da9510e02d"
        path.write_text(json.dumps(m,indent=2))
    for path in (root/"rp/particles").glob("*.json"):
        d = json.loads(path.read_text())
        obj = d["particle_effect"]
        c = obj["components"]
        if path.stem in ("impact","expiry"):
            obj["description"]["basic_render_parameters"]["material"] = "particles_blend"
            c["minecraft:particle_appearance_tinting"]["color"] = [0,1,1,0.5]
            c["minecraft:emitter_shape_point"]["offset"] = [0,0.45,0]
            if path.stem == "expiry":
                c["minecraft:emitter_rate_instant"]["num_particles"] = 2
        else:
            i = int(path.stem[-1])
            hit = c["minecraft:particle_motion_collision"]
            hit.update(expire_on_contact=True,events=[dict(event="impact", min_speed=2.1 if i==4 else 0)])
            end = c["minecraft:particle_lifetime_events"]
            end["expiration_event"] = "impact"
            if i == 0:
                del c["minecraft:particle_lifetime_events"]
            if i in (1,5):
                del hit["events"]
            if i == 2:
                obj["events"]["other"] = obj["events"]["impact"]
                end["expiration_event"] = "other"
            if i == 5:
                end["expiration_event"] = "expiry"
        path.write_text(json.dumps(d,indent=2))


if __name__ == "__main__":
    build(Path(sys.argv[1]))
