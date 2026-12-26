// Run twice on the same world: the first time it stops in the middle of flowing, the second time it checks the result.
import { BlockPermutation, system, world } from "@minecraft/server";
import { flowOf } from "./engine.js";
import { FLUIDS } from "./fluids.js";
const say = (t) => console.warn("[cmp] " + t), Y = -60;
async function run() {
  const dim = world.getDimension("overworld"), isSecond = world.getDynamicProperty("test:phase") === 1;
  const compare = (label) => { const flow = flowOf(dim); let wrong = 0, real = 0, ours = 0, stale = 0; for (let y = 1; y < 6; y++) for (let x = 0; x < 30; x++) for (let z = 0; z < 30; z++) { const r = dim.getBlock({ x, y: Y + y, z }), b = dim.getBlock({ x: x + 32, y: Y + y, z }), a = r.isLiquid ? r.permutation.getState("liquid_depth") : -1, d = flow.depthOf(0, x + 32, Y + y, z); if (a >= 0) real++; if (d >= 0) ours++; if (a !== d) wrong++; } say(`${label}: real ${real}, ours ${ours}, wrong ${wrong}, moving ${flow.depths.size}`); };
  if (!isSecond) {
    dim.runCommand(`tickingarea add 0 ${Y} 0 79 ${Y} 31 t true`); await system.waitTicks(100);
    for (const X of [0, 32]) { dim.runCommand(`fill ${X} ${Y} 0 ${X + 29} ${Y + 6} 29 stone`); dim.runCommand(`fill ${X + 1} ${Y + 1} 1 ${X + 28} ${Y + 6} 28 air`); dim.runCommand(`fill ${X + 10} ${Y + 1} 8 ${X + 16} ${Y + 2} 14 stone`); }
    await system.waitTicks(20);
    dim.setBlockPermutation({ x: 13, y: Y + 3, z: 11 }, BlockPermutation.resolve("minecraft:flowing_water")); dim.setBlockPermutation({ x: 45, y: Y + 3, z: 11 }, BlockPermutation.resolve(FLUIDS[0].id));
    await system.waitTicks(27); world.setDynamicProperty("test:phase", 1); compare("before closing");
  } else { await system.waitTicks(30); compare("soon after opening"); await system.waitTicks(200); compare("later"); }
  say("END");
}
world.afterEvents.worldLoad.subscribe(() => system.runTimeout(() => run().catch((e) => { say("ERR " + e + e.stack); say("END"); }), 20));
