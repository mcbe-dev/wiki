// Whether a stream that crosses a chunk border stays as it is while the chunks on one side are not loaded.
import { BlockPermutation, system, world } from "@minecraft/server";
const say = (t) => console.warn("[cmp] " + t), Y = -60;
async function run() {
  const dim = world.getDimension("overworld"), c = (t) => dim.runCommand(t).successCount;
  const O = 320; // away from spawn
  c(`tickingarea add ${O-32} ${Y} 0 ${O+15} ${Y} 31 L true`); c(`tickingarea add ${O+16} ${Y} 0 ${O+63} ${Y} 31 R true`); await system.waitTicks(150);
  const fill = (a, b, d, e, f, g, id) => c(`fill ${O + a} ${Y + b} ${d} ${O + e} ${Y + f} ${g} ${id}`);
  // flat channels, sources at x=17, 18..; and falls whose row of sources crosses the border
  const ids = ["acid", "magma", "mercury"];
  fill(0, -1, 0, 31, -1, 31, "smooth_stone");
  ids.forEach((id, i) => { const z = i * 4 + 1; fill(4, 0, z - 1, 28, 0, z - 1, "stone"); fill(4, 0, z + 1, 28, 0, z + 1, "stone"); dim.setBlockPermutation({ x: O + 17, y: Y, z }, BlockPermutation.resolve("fluid:" + id)); });
  fill(10, 0, 24, 22, 1, 30, "stone"); fill(12, 0, 12, 12, 0, 12, "stone");
  fill(14, 2, 28, 18, 2, 28, "fluid:mercury");
  await system.waitTicks(700);
  const snap = () => { const m = new Map(); for (let x = 0; x < 16; x++) for (let z = 0; z < 32; z++) for (let y = 0; y < 4; y++) { const b = dim.getBlock({ x: O + x, y: Y + y, z }); if (b) m.set(`${x},${y},${z}`, JSON.stringify([b.typeId, b.permutation.getAllStates()])); } return m; };
  const diff = (a, b) => { let n = 0, gone = 0, first = ""; for (const [k, v] of a) if (b.get(k) !== v) { n++; if (v.includes("fluid:") && !b.get(k)?.includes("fluid:")) gone++; first ||= k + " " + v + " -> " + b.get(k); } return `${n} differ, ${gone} gone ${first}`; };
  const a = snap(); say("fluid cells " + [...a.values()].filter((v) => v.includes("fluid:")).length);
  c("tickingarea remove R"); let t = 0; const loaded = () => { try { return !!dim.getBlock({ x: O + 17, y: Y, z: 1 }); } catch { return false; } };
  while (loaded() && t++ < 60) await system.waitTicks(20);
  say("right side loaded: " + loaded() + " after " + t); c("gamerule randomtickspeed 400");
  for (let i = 0; i < 3; i++) { await system.waitTicks(150); say("while away: " + diff(a, snap())); }
  c(`tickingarea add ${O+16} ${Y} 0 ${O+63} ${Y} 31 R true`); await system.waitTicks(40); say("40 ticks after coming back: " + diff(a, snap()));
  await system.waitTicks(500); say("at rest again: " + diff(a, snap()));
  say("END");
}
world.afterEvents.worldLoad.subscribe(() => system.runTimeout(() => run().catch((e) => { say("ERR " + e + e.stack); say("END"); }), 20));
