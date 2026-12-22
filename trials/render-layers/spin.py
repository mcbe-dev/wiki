"""Generate a separate control with explicit rotation false and a root-only turn."""
import json
from pathlib import Path
import sys
from uuid import UUID, uuid5
from generate import build


def variant(root):
    build(root)

    def edit(path):
        p = root/path
        return json.loads(p.read_text()), lambda data: p.write_text(json.dumps(data, indent=2))

    for pack in ("rp","bp"):
        manifest, save = edit(pack+"/manifest.json")
        manifest["header"]["name"] += " Spin"
        for item in [manifest["header"], *manifest["modules"], *manifest.get("dependencies",[])]:
            if "uuid" in item:
                item["uuid"] = str(uuid5(UUID(item["uuid"]), "spin"))
        save(manifest)
    lab, save = edit("rp/animations/lab.json")
    lab["animations"]["animation.bwiki.spin"] = {
        "loop":True, "animation_length":1,
        "bones":{"root":{"rotation":[0,"180 * q.property('bwiki:spin')",0]}}}
    save(lab)
    for i, flags in enumerate([dict(position=True,rotation=False),dict(position=True),
                               dict(position=True,rotation=True)]):
        spark, save = edit(f"rp/particles/spark{i}.json")
        spark["particle_effect"]["components"]["minecraft:emitter_local_space"] = flags
        save(spark)
        actor, save = edit(f"bp/entities/carrier{i}.json")
        actor["minecraft:entity"]["description"]["properties"] = {
            "bwiki:spin":dict(type="int",range=[0,1],default=0,client_sync=True)}
        save(actor)
        client, save = edit(f"rp/entity/carrier{i}.json")
        desc = client["minecraft:client_entity"]["description"]
        desc["animations"]["spin"] = "animation.bwiki.spin"
        desc["scripts"]["animate"].append("spin")
        save(client)
    with (root/"bp/scripts/main.js").open("a") as js:
        js.write("""
system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity }) => {
  if (id === "bwiki:layers" && sourceEntity?.typeId === "minecraft:player" &&
      scene === "local" && ["spin","reset"].includes(message)) {
    for (const a of actors) a.setProperty("bwiki:spin", Number(message === "spin"));
  }
});
""")


if __name__ == "__main__":
    variant(Path(sys.argv[1]))
