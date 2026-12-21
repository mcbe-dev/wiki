"""Second independent rig. Reuse the chart geometry with an alpha staircase."""
from pathlib import Path
import json
import sys
from PIL import Image
import generate as g

root = Path(sys.argv[1])
controllers = g.build(root)


def write(name, obj):
    (root/name).write_text(json.dumps(obj, indent=2))


uid = "bcfdf8a8-79ef-4df2-90d3-bfdac67404a1"
for kind, pack, module in [
    ("rp", uid, "1479a69d-4523-41c2-8642-33cb8fcc5b61"),
    ("bp", "92884afa-e389-4d06-87a1-16b359c5eefa", "1bed97b6-d7aa-4529-b666-bb409ec92676"),
]:
    f = kind+"/manifest.json"
    d = json.loads((root/f).read_text())
    d["header"].update(name="Alpha Gauge "+kind+" v1.0.0",uuid=pack,description="Alpha and emission")
    d["modules"][0]["uuid"] = module
    if kind == "bp":
        d["dependencies"][0]["uuid"] = uid
    write(f,d)
for i, material in enumerate(["entity_alphatest", "entity_alphablend", "entity_emissive_alpha", "entity_emissive"]):
    f = "rp/entity/gauge"+str(i)+".json"
    d = json.loads((root/f).read_text())
    d["minecraft:client_entity"]["description"]["materials"]["default"] = material
    write(f,d)
for r in controllers.values():
    r.pop("filter_lighting", None)
    r.pop("ignore_lighting", None)
write("rp/render_controllers/gauge.json", dict(format_version="1.8.0",render_controllers=controllers))
img = Image.new("RGBA",(16,16))
for y in range(16):
    for x in range(16):
        img.putpixel((x,y),(250,125,50,[255,192,128,127,64,38,1,0][y//2]))
img.save(root/"rp/textures/entity/gauge.png")
