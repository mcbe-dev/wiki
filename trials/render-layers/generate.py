"""Generate original Bedrock test assets with Python and Pillow."""
from pathlib import Path
import json
import sys
from PIL import Image


def build(root):
    root.mkdir()

    def save(name, obj):
        p = root/name
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(json.dumps(obj, indent=2))

    rp = "4caa2f87-e526-4cee-8d2c-49cda1a2036b"
    v = [1,0,0]
    for kind, pack, module in [
        ("rp",rp,"9dd9bc29-b9da-465b-992c-6d2aa3c6ce94"),
        ("bp","a7af2102-5cc4-460c-ba69-cd6dc03babd1","21db82c9-a28e-4f78-8af8-b4d6911959ce")
    ]:
        manifest = dict(format_version=2,header=dict(name="Layer Lab "+kind+" v1.0.0",
            description="Locator, animation and pass controls",uuid=pack,version=v,min_engine_version=[1,21,90]),
            modules=[dict(type="data" if kind=="bp" else "resources",uuid=module,version=v)])
        if kind=="bp":
            manifest["dependencies"]=[dict(uuid=rp,version=v),dict(module_name="@minecraft/server",version="2.0.0")]
            manifest["modules"].append(dict(type="script",language="javascript",entry="scripts/main.js",
                uuid="428d7f37-a2dc-4a08-9206-782eaa64f574",version=v))
        save(kind+"/manifest.json",manifest)
    (root/"bp/scripts").mkdir()
    (root/"bp/scripts/main.js").write_bytes(Path(__file__).with_name("main.js").read_bytes())
    tex = root/"rp/textures/entity"
    tex.mkdir(parents=True)
    for name, color in [("tile",(40,220,255,72)),("white",(255,255,255,255)),
                        ("gold",(255,180,25,255)),("blue",(42,180,255,255))]:
        Image.new("RGBA",(16,16),color).save(tex/(name+".png"))

    controllers = {}
    for n in range(4):
        controllers["controller.render.bwiki.layer"+str(n)] = dict(geometry="Geometry.layer"+str(n) if n else "Geometry.default",
            textures=["Texture.default"],materials=[{"*":"Material.default"}],ignore_lighting=True)
    save("rp/render_controllers/lab.json",dict(format_version="1.8.0",render_controllers=controllers))

    def entity(name, geo, texture="white", **params):
        ident = "bwiki:"+name
        desc = dict(identifier=ident,is_spawnable=False,is_summonable=True)
        if name=="tiles":
            desc["properties"]={"bwiki:passes":dict(type="int",range=[1,4],default=1,client_sync=True)}
        save("bp/entities/"+name+".json",{"format_version":"1.21.90","minecraft:entity":{
            "description":desc,"components":{"minecraft:physics":dict(has_gravity=False,has_collision=False),
            "minecraft:collision_box":dict(width=0.1,height=0.1),"minecraft:persistent":{}}}})
        client = dict(identifier=ident,materials=dict(default="entity_alphablend" if name=="tiles" else "entity_alphatest"),
            textures=dict(default="textures/entity/"+texture),geometry=dict(default="geometry.bwiki."+geo),
            render_controllers=[next(iter(controllers))])
        if name=="tiles":
            for n in range(1,4):
                client["geometry"]["layer"+str(n)]="geometry.bwiki.tiles"+str(n)
        client.update(params)
        save("rp/entity/"+name+".json",{"format_version":"1.10.0","minecraft:client_entity":{"description":client}})

    def box(x,y,w,h,layer=None):
        z = 0.1*layer if layer is not None else 0
        return dict(origin=[x,y,-z],size=[w,h,1+2*z],uv={side:dict(uv=[0,0],uv_size=[16,16]) for side in ["north","south"]})

    def geometry(name,bones):
        desc = dict(identifier="geometry.bwiki."+name,texture_width=16,texture_height=16,
                    visible_bounds_width=4,visible_bounds_height=6,visible_bounds_offset=[0,1,0])
        save("rp/models/entity/"+name+".geo.json",{"format_version":"1.16.0",
             "minecraft:geometry":[dict(description=desc,bones=bones)]})

    for n in range(4):
        geometry("tiles"+str(n),[dict(name="grid",pivot=[0,0,0],cubes=[
            box(-7.5+3.75*x,3.75*y,3.5,3.5,n) for x in range(4) for y in range(4)])])
    entity("tiles","tiles0","tile",render_controllers=[
        {key:f"q.property('bwiki:passes') >= {i+1}"} for i,key in enumerate(controllers)])

    geometry("weights",[dict(name="base",pivot=[0,0,0],cubes=[box(-8,0,16,1)]),
        dict(name="shared",pivot=[0,0,0],cubes=[box(-2,3,4,4)]),
        dict(name="other",pivot=[0,0,0],cubes=[box(4,3,2,2)])])
    animations = {}
    for key, dy, weight, override in [("a",8,1,False),("b",16,1,False),("half",16,0.5,False),
                                      ("reset",16,1,True),("mix",16,0.5,True)]:
        bones = dict(shared=dict(position=[0,dy,0]))
        if key=="a":
            bones["other"]=dict(position=[0,8,0])
        animations["animation.bwiki."+key]=dict(loop=True,animation_length=1,blend_weight=weight,
            override_previous_animation=override,bones=bones)
    for i, order in enumerate([["a"],["b"],["a","b"],["a","half"],["a","reset"],
                               ["a","mix"],["mix","a"],["a",{"half":"0.5"}]]):
        entity("weight"+str(i),"weights","gold",animations={k:"animation.bwiki."+k for k in ("a","b","half","reset","mix")},
               scripts=dict(animate=order))

    geometry("carrier",[dict(name="root",pivot=[0,0,0],locators={"tip":[0,12,0]},
                              cubes=[box(-2,0,4,4),box(3,0,2,2)])])
    for i, flags in enumerate([None,dict(position=True),dict(position=True,rotation=True)]):
        key = "spark"+str(i)
        c = dict(emitter_rate_instant=dict(num_particles=1),emitter_lifetime_once=dict(active_time=50),
            emitter_shape_point=dict(offset=[0.65,0,0],direction=[0,1,0]),particle_initial_speed=0,
            particle_lifetime_expression=dict(max_lifetime=45),
            particle_motion_dynamic=dict(linear_acceleration=[0,0,0]),
            particle_appearance_billboard=dict(size=[0.13,0.13],facing_camera_mode="rotate_xyz",
                uv=dict(texture_width=16,texture_height=16,uv=[0,0],uv_size=[16,16])))
        if flags:
            c["emitter_local_space"]=flags
        save("rp/particles/"+key+".json",dict(format_version="1.10.0",particle_effect=dict(
            description=dict(identifier="bwiki:"+key,basic_render_parameters=dict(material="particles_alpha",
                texture="textures/entity/gold")),components={"minecraft:"+k:v for k,v in c.items()})))
        entity("carrier"+str(i),"carrier","blue",animations=dict(emit="animation.bwiki.emit"),
               particle_effects=dict(spark="bwiki:"+key),scripts=dict(animate=["emit"]))
    save("rp/animations/emit.json",dict(format_version="1.8.0",animations={"animation.bwiki.emit":dict(animation_length=55,particle_effects={
        "0.5":dict(effect="spark",locator="tip")})}))
    save("rp/animations/lab.json",dict(format_version="1.8.0",animations=animations))


if __name__ == "__main__":
    build(Path(sys.argv[1]))
