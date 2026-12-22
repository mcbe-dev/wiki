"""Build a six-lane particle contact experiment with two independent event markers."""
import json
from pathlib import Path
import sys
from PIL import Image


def build(root):
    root.mkdir()

    def save(name, value):
        p = root/name
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(json.dumps(value, indent=2))

    rp = "9b53bde9-4ac3-4340-b127-1c2674179db9"
    for folder, kind, uid, module in [
        ("rp", "resources", rp, "b00d536d-4d92-41b1-b19c-d8b4a9ca5d8b"),
        ("bp", "data", "67a25931-dd83-40f1-87e2-971ff0eb217f", "bc20bc7e-2f2d-4d66-beb5-87e96531a978")
    ]:
        v = [1,0,0]
        manifest = dict(format_version=2, header=dict(name="Contact "+folder+" v1.0.0",
            description="Collision and expiration markers", uuid=uid, version=v,
            min_engine_version=[1,21,90]), modules=[dict(type=kind, uuid=module, version=v)])
        if folder == "bp":
            manifest["modules"].append(dict(type="script", language="javascript", entry="scripts/main.js",
                uuid="2a189850-4f69-433b-a534-d367bba828da", version=v))
            manifest["dependencies"] = [dict(uuid=rp,version=v),
                                        dict(module_name="@minecraft/server",version="2.0.0")]
        save(folder+"/manifest.json", manifest)
    scripts = root/"bp/scripts"
    scripts.mkdir()
    (scripts/"main.js").write_bytes(Path(__file__).with_name("main.js").read_bytes())
    tex = root/"rp/textures/particle"
    tex.mkdir(parents=True)
    Image.new("RGBA", (8,8), "white").save(tex/"contact.png")

    def effect(name, rgb, offset, life, collision=None):
        desc = dict(identifier="bwiki:"+name, basic_render_parameters=dict(
            material="particles_alpha",texture="textures/particle/contact"))
        c = dict(emitter_rate_instant=dict(num_particles=1),
                 emitter_lifetime_once=dict(active_time=0.1),
                 emitter_shape_point=dict(offset=[offset,0,0],direction=[0,-1,0]),
                 particle_initial_speed=0 if collision is None else 2,
                 particle_lifetime_expression=dict(max_lifetime=life),
                 particle_motion_dynamic=dict(linear_acceleration=[0,0,0]),
                 particle_appearance_billboard=dict(size=[0.16,0.16],facing_camera_mode="rotate_xyz",
                     uv=dict(texture_width=8,texture_height=8,uv=[0,0],uv_size=[8,8])),
                 particle_appearance_tinting=dict(color=rgb+[1]))
        obj = dict(description=desc)
        if collision is not None:
            c["particle_motion_collision"] = collision
            c["particle_lifetime_events"] = dict(expiration_event="expiry")
            obj["events"] = {key:dict(particle_effect=dict(effect="bwiki:"+key,type="emitter"))
                             for key in ("impact","expiry")}
        obj["components"] = {"minecraft:"+k:v for k,v in c.items()}
        save("rp/particles/"+name+".json", dict(format_version="1.10.0",particle_effect=obj))

    effect("impact",[0,1,1],0.32,7)
    effect("expiry",[1,0.35,0],-0.32,7)
    for i, threshold in enumerate([0,0,0,1.9,2,2.1]):
        effect("drop"+str(i),[1,1,1],0,2,dict(collision_radius=0.1,
            coefficient_of_restitution=0,expire_on_contact=i!=1,
            events=dict(event="impact",min_speed=threshold)))


if __name__ == "__main__":
    build(Path(sys.argv[1]))
