"""Sample the same three tracks at four fixed animation times."""
from pathlib import Path
import json
import sys
import generate

root = Path(sys.argv[1])
generate.build(root)


def save(path, obj):
    (root/path).write_text(json.dumps(obj, indent=2))


rp = "e0ca2808-2de0-4023-825f-d04dfcc52e4a"
for kind, uid, mod in [
    ("rp",rp,"e5b65cc9-d99d-40fd-a6d9-ce84a663fea1"),
    ("bp","84de8d75-a16a-45a5-80dd-41d3336f3854","217df50c-eb7f-45f3-872e-ef3cfa1edcd3")
]:
    f = kind+"/manifest.json"
    m = json.loads((root/f).read_text())
    m["header"].update(uuid=uid,name="Track Gauge "+kind+" v1.0.0",description="Animation sampling")
    m["modules"][0]["uuid"] = mod
    if kind == "bp":
        m["dependencies"][0]["uuid"] = rp
    save(f,m)
f = "rp/models/entity/gauge.geo.json"
model = json.loads((root/f).read_text())
geo = model["minecraft:geometry"][0]
geo["bones"] = [dict(name="base",pivot=[0,0,0],cubes=[
    dict(origin=[-10,0,0],size=[20,1,1],uv={"north":dict(uv=[0,5],uv_size=[16,2])})])]
for name,x,uv in [("linear",5,[0,0]),("curve",-2,[6,0]),("step",-9,[0,12])]:
    geo["bones"].append(dict(name=name,pivot=[x,0,0],cubes=[
        dict(origin=[x,3,0],size=[4,4,1],uv={"north":dict(uv=uv,uv_size=[4,4])})]))
save(f,model)
anims = {}
rcs = {}
low, high = [0,0,0], [0,16,0]
keys = {"0.0":low,"1.0":low,"2.0":high,"3.0":high}
tracks = dict(linear=dict(position=keys),
              curve=dict(position={t:dict(post=v,lerp_mode="catmullrom") for t,v in keys.items()}),
              step=dict(position={"0.0":low,"1.5":dict(pre=low,post=high),"3.0":high}))
for i, time in enumerate([1.99,1.75,1.25,1.01]):
    name = "gauge"+str(i)
    f = "rp/entity/"+name+".json"
    entity = json.loads((root/f).read_text())
    clip = "animation.bwiki."+name
    entity["minecraft:client_entity"]["description"]["animations"]["pulse"] = clip
    save(f,entity)
    anims[clip] = dict(loop=True,animation_length=3,anim_time_update=str(time),bones=tracks)
    rcs["controller.render.bwiki."+name] = dict(geometry="Geometry.default",textures=["Texture.default"],
        materials=[{"*":"Material.default"}],ignore_lighting=True)
save("rp/animations/gauge.json",dict(format_version="1.8.0",animations=anims))
save("rp/render_controllers/gauge.json",dict(format_version="1.8.0",render_controllers=rcs))
