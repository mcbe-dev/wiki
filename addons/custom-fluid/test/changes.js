// At rest nothing but the states is left. Then commands change both waters, and each time the result has to be the same again.
import { BlockPermutation, system, world } from "@minecraft/server";
import { flowOf } from "./engine.js";
import { FLUIDS } from "./fluids.js";
import { corner, readCorners, readPlacement } from "./look.js";
const say = (t) => console.warn("[cmp] " + t), Y = -60, AWAY = 48, COUNT = 9, H = 9;
let seed = globalThis.SEED ?? 7; const random = (n) => Math.floor((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648 * n);
async function run() {
  const dim = world.getDimension("overworld"), flow = flowOf(dim), id = FLUIDS[0].id;
  dim.runCommand("gamerule domobspawning false"); dim.runCommand(`tickingarea add -16 ${Y} -16 111 ${Y} 63 t true`); await system.waitTicks(100);
  const scenes = Array.from({ length: COUNT }, (_, i) => ({ x: (i % 3) * 16, z: Math.floor(i / 3) * 16, pour: [] }));
  const both = (s, a, b, c, d, e, f, block) => { for (const away of [0, AWAY]) dim.runCommand(`fill ${s.x + away + a} ${Y + b} ${s.z + c} ${s.x + away + d} ${Y + e} ${s.z + f} ${block}`); };
  const pour = (s, x, y, z) => { s.pour.push([x, y, z]); dim.runCommand(`setblock ${s.x + x} ${Y + y} ${s.z + z} flowing_water`); dim.runCommand(`setblock ${s.x + AWAY + x} ${Y + y} ${s.z + z} ${id}`); };
  for (const s of scenes) {
    both(s, 0, 0, 0, 15, H, 15, "stone"); both(s, 1, 1, 1, 14, H, 14, "air");
    for (let n = 10; n--;) { const x = 1 + random(14), z = 1 + random(14), y = 1 + random(5); both(s, x, y, z, Math.min(14, x + random(6)), y, Math.min(14, z + random(6)), "stone"); }
  }
  await system.waitTicks(40);
  const compare = (label) => {
    let cells = 0, wrong = 0, wrongShape = 0; const list = [];
    flow.cells.clear();
    for (const s of scenes) for (let y = 1; y < H; y++) for (let x = 1; x < 15; x++) for (let z = 1; z < 15; z++) {
      const real = dim.getBlock({ x: s.x + x, y: Y + y, z: s.z + z }), [ox, oy, oz] = [s.x + AWAY + x, Y + y, s.z + z];
      const a = real.isLiquid ? real.permutation.getState("liquid_depth") : -1, b = flow.depthOf(0, ox, oy, oz);
      if (a >= 0 || b >= 0) cells++;
      if (a !== b) { wrong++; list.push(`${x},${y},${z}: ${a}/${b}`); }
      if (b >= 0) {
        const at = (dx, dz) => flow.heightAt(0, ox + dx, oy, oz + dz), own = at(0, 0), [n, e, so, w] = [at(0, -1), at(1, 0), at(0, 1), at(-1, 0)];
        const want = own === 9 ? [9, 9, 9, 9] : [corner(own, n, w, at(-1, -1)), corner(own, n, e, at(1, -1)), corner(own, so, e, at(1, 1)), corner(own, so, w, at(-1, 1))];
        if (String(want) !== String(readCorners(0, readPlacement(0, dim.getBlock({ x: ox, y: oy, z: oz }).permutation)))) wrongShape++;
      }
    }
    say(`${label}: ${cells} cells, wrong ${wrong}, wrong shape ${wrongShape} ${list.slice(0, 5).join("  ")}`);
  };
  const rest = async (label) => { await system.waitTicks(330); say(`   remembered at rest: ${flow.known.size}, waiting ${[...flow.chunks.values()].reduce((n, c) => n + c.waiting.length, 0)}`); compare(label); await system.waitTicks(80); };
  for (const s of scenes) for (let n = 1 + random(3); n--;) pour(s, 2 + random(12), 7, 2 + random(12));
  await rest("poured by command");
  for (const s of scenes) { const [x, y, z] = s.pour[0]; both(s, x, y, z, x, y, z, "air"); }
  await rest("one source gone");
  for (const s of scenes) for (let n = 2; n--;) pour(s, 2 + random(12), 1 + random(6), 2 + random(12));
  await rest("two more sources");
  for (const s of scenes) { const x = 1 + random(10), z = 1 + random(10); both(s, x, 1, z, x + 4, 3, z + 4, "stone"); }
  await rest("filled with stone");
  for (const s of scenes) { const x = 1 + random(10), z = 1 + random(10); both(s, x, 1, z, x + 4, 5, z + 4, "air"); }
  await rest("filled with air");
  say("END");
}
world.afterEvents.worldLoad.subscribe(() => system.runTimeout(() => run().catch((e) => { say("ERR " + e + e.stack); say("END"); }), 20));
