// How long a tick takes while much flows at once, and whether the speed setting holds.
import { BlockPermutation, system, world } from "@minecraft/server";
import { flowOf } from "./engine.js";
import { FLUIDS } from "./fluids.js";
const say = (t) => console.warn("[cmp] " + t), Y = -60;
async function run() {
  const dim = world.getDimension("overworld"), flow = flowOf(dim), S = 95;
  dim.runCommand(`tickingarea add 0 ${Y} 0 ${S} ${Y} ${S} t true`); await system.waitTicks(100);
  const prof = {}; for (const name of ["takeReports", "show", "look", "findWays", "findShown"]) { const f = flow[name].bind(flow); prof[name] = [0, 0]; flow[name] = (...a) => { const at = Date.now(); const v = f(...a); prof[name][0] += Date.now() - at; prof[name][1]++; return v; }; }
  { const d = flow.dimension, f = d.setBlockPermutation.bind(d); prof.write = [0, 0]; flow.dimension = { heightRange: d.heightRange, getBlock: (p) => d.getBlock(p), runCommand: (c) => d.runCommand(c), setBlockPermutation: (p, q) => { const at = Date.now(); f(p, q); prof.write[0] += Date.now() - at; prof.write[1]++; } }; }
  const clear = () => { for (let x = 0; x <= S; x += 32) for (let z = 0; z <= S; z += 32) { dim.runCommand(`fill ${x} ${Y} ${z} ${x + 31} ${Y} ${z + 31} stone`); dim.runCommand(`fill ${x} ${Y + 1} ${z} ${x + 31} ${Y + 12} ${z + 31} air`); } };
  let spent = []; const tick = flow.tick.bind(flow); flow.tick = (now) => { const at = Date.now(); tick(now); spent.push(Date.now() - at); };
  for (const [label, count] of [["1 source", 1], ["9 sources", 3]]) {
    clear(); await system.waitTicks(60); spent = []; for (const k in prof) prof[k] = [0, 0];
    for (let i = 0; i < count; i++) for (let j = 0; j < count; j++) dim.setBlockPermutation({ x: 10 + i * 15, y: Y + 8, z: 10 + j * 15 }, BlockPermutation.resolve(FLUIDS[0].id));
    await system.waitTicks(100); const busy = spent.filter((ms) => ms > 0), cells = [...dim.getBlocks(new (await import("@minecraft/server")).BlockVolume({ x: 0, y: Y + 1, z: 0 }, { x: S, y: Y + 10, z: S }), { includeTypes: [FLUIDS[0].id] }).getBlockLocationIterator()].length;
    say(`${label}: ${cells} cells, longest tick ${Math.max(...spent)} ms, all ${spent.reduce((a, b) => a + b, 0)} ms in 100 ticks ${JSON.stringify(prof)}`); await system.waitTicks(20); spent = []; await system.waitTicks(40); say(`   at rest ${Math.max(...spent)} ms`);
  }
  for (const ticks of globalThis.SPEED ?? []) { clear(); FLUIDS[0].ticks = ticks; await system.waitTicks(80); const t0 = system.currentTick; dim.setBlockPermutation({ x: 40, y: Y + 1, z: 40 }, BlockPermutation.resolve(FLUIDS[0].id)); let t = 0; while (flow.depthOf(0, 45, Y + 1, 40) < 0 && t++ < 200) { flow.cells.clear(); await system.waitTicks(1); } say(`ticks ${ticks}: fifth cell after ${system.currentTick - t0} ticks`); }
  say("END");
}
world.afterEvents.worldLoad.subscribe(() => system.runTimeout(() => run().catch((e) => { say("ERR " + e + e.stack); say("END"); }), 20));
