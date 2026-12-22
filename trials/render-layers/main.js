import { system } from "@minecraft/server";

let actors = [];
let scene = "";
function spawn(dim, name, x, y) {
  actors.push(dim.spawnEntity("bwiki:" + name, { x, y, z: 8.5 }));
}
system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity }) => {
  if (id !== "bwiki:layers" || sourceEntity?.typeId !== "minecraft:player") return;
  const dim = sourceEntity.dimension;
  if (["clear","weights","local","tiles"].includes(message)) {
    for (const actor of actors) if (actor.isValid) actor.remove();
    actors = [];
    scene = message;
    if (scene === "weights") {
      for (let i=0; i<8; i++) spawn(dim, "weight"+i, 6.8-1.8*i, 71);
    } else if (scene === "local") {
      for (let i=0; i<3; i++) spawn(dim, "carrier"+i, 4.5-4*i, 71);
    } else if (scene === "tiles") {
      for (let y=0; y<8; y++) for (let x=0; x<16; x++) spawn(dim, "tiles", x-7, 68+y);
    }
  } else if (scene === "local" && ["lift","turn","home"].includes(message)) {
    actors.forEach((a,i) => a.teleport({x:4.5-4*i, y:message==="home"?71:72.5, z:8.5},
      {rotation:{x:0,y:message==="turn"?180:0}}));
  } else if (scene === "tiles" && ["1","2","4"].includes(message)) {
    for (const a of actors) a.setProperty("bwiki:passes", Number(message));
  }
});
