"""Generate an original four-panel calibration pack pair. Run with an empty destination."""
import json
from pathlib import Path
import sys
from PIL import Image




def build(root):
    root.mkdir()
    def write(name, obj):
        p = root/name
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(json.dumps(obj, indent=2))


    version = [1, 0, 0]
    rp = "482dfa10-d3c4-46cd-8e26-038599d0b876"
    for key, kind, pack, module in [
        ("rp", "resources", rp, "2cd71757-b145-4b1e-a136-9aab30323294"),
        ("bp", "data", "6b2a5341-6176-49bc-9d17-af65afea639f", "3e12fc4c-affe-4645-9312-097416bb936d"),
    ]:
        manifest = dict(format_version=2, header=dict(name="Art Gauge "+key+" v1.0.0",
            description="Four light and distance controls", uuid=pack, version=version,
            min_engine_version=[1,21,90]), modules=[dict(type=kind, uuid=module, version=version)])
        if key == "bp":
            manifest["dependencies"] = [dict(uuid=rp, version=version)]
        write(key+"/manifest.json", manifest)

    # An asymmetric chart makes mirrored UVs observable without text.
    texture = Image.new("RGBA", (16,16), "#808080")
    for y in range(16):
        for x in range(16):
            if y < 4:
                texture.putpixel((x,y), (243,92,55,255) if x < 4 else (40,205,223,255))
            if y >= 12:
                texture.putpixel((x,y), (255,209,69,255))
    tex = root/"rp/textures/entity"
    tex.mkdir(parents=True)
    texture.save(tex/"gauge.png")
    bones = []
    for i, x in enumerate([-8,0]):
        uv = [0,0] if i == 0 else [16,0]
        width = 16 if i == 0 else -16
        bones.append(dict(name="card"+str(i), pivot=[0,0,0], cubes=[
            dict(origin=[x,0,0],size=[8,16,1],uv={"north":dict(uv=uv,uv_size=[width,16])})]))
    for name, x, y in [("distance",-8,18),("swing",4,18)]:
        bones.append(dict(name=name,pivot=[x+2,y,0],cubes=[
            dict(origin=[x,y,0],size=[4,4,1],uv={"north":dict(uv=[0,12],uv_size=[4,4])})]))
    geo = dict(description=dict(identifier="geometry.bwiki.gauge", texture_width=16, texture_height=16,
               visible_bounds_width=4, visible_bounds_height=4, visible_bounds_offset=[0,1,0]), bones=bones)
    write("rp/models/entity/gauge.geo.json", {"format_version":"1.16.0","minecraft:geometry":[geo]})
    write("rp/animations/gauge.json", dict(format_version="1.8.0",animations={"animation.bwiki.gauge":
        dict(loop=True,animation_length=2,bones=dict(swing=dict(position={"0.0":[0,0,0],
            "1.0":{"pre":[0,0,0],"post":[0,6,0]},"2.0":[0,6,0]})))}))
    controllers = {}
    for i in range(4):
        name = "gauge"+str(i)
        ident = "bwiki:"+name
        rc = "controller.render.bwiki."+name
        write("bp/entities/"+name+".json", {"format_version":"1.21.90","minecraft:entity":{
            "description":dict(identifier=ident,is_spawnable=False,is_summonable=True),
            "components":{"minecraft:physics":dict(has_gravity=False,has_collision=False),
                          "minecraft:collision_box":dict(width=0.1,height=0.1),"minecraft:persistent":{}}}})
        desc = dict(identifier=ident,materials=dict(default="entity_alphatest"),
            textures=dict(default="textures/entity/gauge"),geometry=dict(default="geometry.bwiki.gauge"),
            animations=dict(pulse="animation.bwiki.gauge"),scripts=dict(animate=["pulse"]),
            render_controllers=[rc])
        write("rp/entity/"+name+".json", {"format_version":"1.10.0","minecraft:client_entity":{"description":desc}})
        r = dict(geometry="Geometry.default",textures=["Texture.default"],materials=[{"*":"Material.default"}],
                 part_visibility=[{"distance":"q.distance_from_camera < 8.0"}])
        if i & 1:
            r["ignore_lighting"] = True
        if i & 2:
            r["filter_lighting"] = True
        controllers[rc] = r
    write("rp/render_controllers/gauge.json", dict(format_version="1.8.0",render_controllers=controllers))
    return controllers


if __name__ == "__main__":
    build(Path(sys.argv[1]))
