// The early and menu cases install this reader before the tag reconciler.
import { system, world } from "@minecraft/server";

const first = system.runInterval(() => {
  const player = world.getAllPlayers()[0];
  if (!player) return;
  system.clearRun(first);
  const tags = ["aw_jump", "aw_sneak"].map(t => Number(player.hasTag(t))).join("");
  console.warn("AW-HOLD " + JSON.stringify({ tick: system.currentTick, kind: "before", tags }));
}, 1);
