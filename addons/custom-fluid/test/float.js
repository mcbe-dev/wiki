// Items and mobs in a pool: they come up and stay near the surface; outside they are left alone. Players have to be checked in the game.
import { BlockPermutation, ItemStack, system, world } from "@minecraft/server";
import { FLUIDS } from "./fluids.js";
import { findFluid, moveOther } from "./inside.js";
const say = (t) => console.warn("[cmp] " + t), Y = -60;
async function run() {
  const dim = world.getDimension("overworld");
  dim.runCommand("gamerule domobspawning false"); dim.runCommand(`tickingarea add 0 ${Y} 0 40 ${Y} 20 t true`); await system.waitTicks(100);
  dim.runCommand(`fill 0 ${Y} 0 36 ${Y + 8} 12 stone`); dim.runCommand(`fill 2 ${Y + 1} 2 8 ${Y + 5} 8 ${FLUIDS[0].id}`); dim.runCommand(`fill 12 ${Y + 1} 2 18 ${Y + 5} 8 water`);
  dim.runCommand(`fill 2 ${Y + 6} 2 34 ${Y + 8} 8 air`); dim.runCommand(`fill 22 ${Y + 1} 4 34 ${Y + 5} 6 air`); dim.setBlockPermutation({ x: 23, y: Y + 1, z: 5 }, BlockPermutation.resolve(FLUIDS[0].id));
  await system.waitTicks(80);
  const all = [];
  for (const [label, x] of [["fluid", 5.5], ["water", 15.5]]) for (const [what, make] of [["item", (p) => dim.spawnItem(new ItemStack("minecraft:stick"), p)], ["pig", (p) => dim.spawnEntity("minecraft:pig", p)]]) all.push([`${what} in ${label}`, make({ x, y: Y + 2, z: what === "pig" ? 4 : 6 })]);
  all.push(["item in the current", dim.spawnItem(new ItemStack("minecraft:stick"), { x: 24.5, y: Y + 1.3, z: 5.5 })]);
  system.runInterval(() => { for (const [, entity] of all) if (entity.isValid) { const found = findFluid(dim, entity.location); if (found) moveOther(entity, found); } }, 1);
  for (let i = 0; i < 8; i++) { for (const [label, e] of all) if (e.isValid) say(`${i * 10}: ${label} x ${e.location.x.toFixed(2)} height ${(e.location.y - Y - 1).toFixed(2)}`); await system.waitTicks(i < 6 ? 10 : 30); }
  say("END");
}
world.afterEvents.worldLoad.subscribe(() => system.runTimeout(() => run().catch((e) => { say("ERR " + e + e.stack); say("END"); }), 20));
