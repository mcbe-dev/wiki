import { system, world } from "@minecraft/server";

const flag = active => active ? "§aON" : "§7OFF";

system.runInterval(() => {
  for (const p of world.getAllPlayers()) {
    const jump = flag(p.hasTag("aw_jump"));
    const sneak = flag(p.hasTag("aw_sneak"));
    p.onScreenDisplay.setActionBar(`§fJump ${jump}   §8|   §fSneak ${sneak}`);
  }
}, 2);
