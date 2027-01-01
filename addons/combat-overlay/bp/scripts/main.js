import { system, world } from "@minecraft/server";

const PACK_VERSION = "v1.0.0";
const TYPES = new Set(["minecraft:cow", "minecraft:zombie", "minecraft:player"]);

function describe(entity, eye) {
  const box = entity.getAABB();
  const gap = ["x", "y", "z"].map((axis) => Math.max(Math.abs(eye[axis] - box.center[axis]) - box.extent[axis], 0));
  const health = entity.getComponent("minecraft:health")?.currentValue ?? 0;
  const size = `${(box.extent.x * 2).toFixed(2)}x${(box.extent.y * 2).toFixed(2)}`;
  return `${entity.typeId.slice(10)}  hp ${health.toFixed(1)}  distance ${Math.hypot(...gap).toFixed(2)}  box ${size}`;
}

system.runInterval(() => {
  for (const player of world.getAllPlayers()) {
    const eye = player.getHeadLocation();
    const rows = player.dimension
      .getEntities({ location: player.location, maxDistance: 40 })
      .filter((entity) => TYPES.has(entity.typeId))
      .slice(0, 5)
      .map((entity) => describe(entity, eye));
    player.onScreenDisplay.setActionBar([`combat-overlay ${PACK_VERSION}`, ...rows].join("\n"));
  }
}, 2);
