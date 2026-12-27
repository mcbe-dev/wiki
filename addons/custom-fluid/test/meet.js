// Where fluids and the game's liquids meet, the speed settings, and what is saved.
import { BlockPermutation, system, world } from "@minecraft/server";
import { flowOf } from "./engine.js";
import { FLUIDS } from "./fluids.js";
const say = (t) => console.warn("[cmp] " + t), Y = -60;
async function run() {
  const dim = world.getDimension("overworld");
  dim.runCommand(`tickingarea add 0 ${Y} 0 79 ${Y} 31 t true`); await system.waitTicks(100);
  const room = (i) => { const X = (i % 5) * 16, Z = Math.floor(i / 5) * 16; dim.runCommand(`fill ${X} ${Y} ${Z} ${X + 15} ${Y + 5} ${Z + 15} stone`); dim.runCommand(`fill ${X + 2} ${Y + 1} ${Z + 5} ${X + 12} ${Y + 4} ${Z + 5} air`); return (x, y) => ({ x: X + x, y: Y + y, z: Z + 5 }); };
  const put = (p, id) => dim.setBlockPermutation(p, BlockPermutation.resolve(id));
  const show = (at, y = 1) => Array.from({ length: 11 }, (_, i) => { const b = dim.getBlock(at(i + 2, y)), id = b.typeId.split(":")[1]; const f = FLUIDS.findIndex((q) => q.id === b.typeId); return f >= 0 ? id[0] + flowOf(dim).depthOf(f, b.x, b.y, b.z) : b.isLiquid ? "~" + b.permutation.getState("liquid_depth") : id; }).join(" ");
  const cases = [["fluid:magma", "minecraft:flowing_water", 1, 1], ["fluid:magma", "fluid:acid", 1, 1], ["fluid:acid", "minecraft:flowing_lava", 1, 1], ["fluid:acid", "minecraft:flowing_water", 1, 1], ["fluid:magma", "minecraft:flowing_water", 4, 1], ["minecraft:flowing_water", "fluid:magma", 4, 1], ["fluid:magma", "fluid:acid", 4, 1], ["fluid:acid", "fluid:magma", 4, 1]];
  const rooms = cases.map(([a, b, ya, yb], i) => { const at = room(i); return { a, b, ya, yb, at }; });
  await system.waitTicks(5);
  for (const { a, b, ya, yb, at } of rooms) { if (ya === 1) { put(at(3, 1), a); put(at(10, 1), b); } else { put(at(5, yb), b); put(at(4, ya), a); } }
  for (const t of [20, 40, 160]) { await system.waitTicks(t); say("after " + t); for (const { a, b, ya, at } of rooms) { say(`  ${a} + ${b}${ya > 1 ? " from above" : ""}: ${show(at)}`); if (ya > 1) say(`      above: ${show(at, 2)}`); } }
  say("END");
}
world.afterEvents.worldLoad.subscribe(() => system.runTimeout(() => run().catch((e) => { say("ERR " + e + e.stack); say("END"); }), 20));
