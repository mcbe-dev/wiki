// Lets real water and a fluid flow through the same places and compares every cell in every tick.
import { BlockPermutation, system, world } from "@minecraft/server";
import { flowOf } from "./engine.js";
import { FLUIDS } from "./fluids.js";
const LAVA = globalThis.TEST_LAVA, FLUID = LAVA ? 1 : 0, REAL = LAVA ? "lava" : "water";
const Y = -60, SIZE = 30, H = 9, AWAY = 64, LONG = LAVA ? 330 : 150;
const box = (x0, y0, z0, x1, y1, z1, id) => [x0, y0, z0, x1, y1, z1, id];
const SCENES = {
  flat: { build: [], pour: [[15, 1, 15]] },
  walls: { build: [box(10, 1, 10, 10, 2, 18, "stone"), box(10, 1, 18, 17, 2, 18, "stone"), box(18, 1, 12, 18, 2, 16, "stone")], pour: [[14, 1, 14]] },
  pits: { build: [box(0, 1, 0, 29, 1, 29, "stone"), box(18, 1, 15, 18, 1, 15, "air"), box(12, 1, 11, 13, 1, 11, "air"), box(15, 1, 20, 15, 1, 20, "air")], pour: [[15, 2, 15]] },
  steps: { build: [box(0, 1, 0, 12, 4, 29, "stone"), box(13, 1, 0, 17, 2, 29, "stone"), box(18, 1, 0, 20, 1, 20, "stone"), box(8, 5, 4, 8, 5, 12, "stone")], pour: [[10, 5, 10], [6, 5, 20]] },
  tower: { build: [box(15, 1, 15, 15, 6, 15, "stone"), box(8, 3, 8, 22, 3, 12, "stone")], pour: [[15, 7, 15]] },
  pool: { build: [box(8, 1, 8, 16, 2, 16, "stone"), box(9, 1, 9, 15, 2, 15, "air")], pour: [[9, 1, 9], [11, 1, 9], [9, 1, 11], [15, 2, 15]] },
};
let seed = 7; const random = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
SCENES.rough = { build: Array.from({ length: 170 }, () => { const x = Math.floor(random() * 28), z = Math.floor(random() * 28), h = 1 + Math.floor(random() * 3); return box(x, 1, z, x + Math.floor(random() * 3), h, z + Math.floor(random() * 3), "stone"); }), pour: [[15, 6, 15], [7, 6, 9]] };
const say = (t) => console.warn("[cmp] " + t);
async function run() {
  const dim = world.getDimension("overworld");
  for (const rule of ["randomtickspeed 0", "domobspawning false"]) dim.runCommand("gamerule " + rule);
  dim.runCommand(`tickingarea add 0 ${Y} 0 ${AWAY + SIZE} ${Y} ${SIZE} t true`); await system.waitTicks(globalThis.WARM ?? 100);
  for (const name of globalThis.ONLY ?? Object.keys(SCENES)) {
    const scene = SCENES[name];
    for (const x of [0, AWAY]) {
      dim.runCommand(`fill ${x} ${Y} 0 ${x + SIZE} ${Y + H} ${SIZE} air`); dim.runCommand(`fill ${x} ${Y} 0 ${x + SIZE} ${Y} ${SIZE} stone`);
      dim.runCommand(`fill ${x + SIZE - 1} ${Y} 0 ${x + SIZE - 1} ${Y + H} ${SIZE} stone`); dim.runCommand(`fill ${x} ${Y} ${SIZE - 1} ${x + SIZE} ${Y + H} ${SIZE - 1} stone`);
      dim.runCommand(`fill ${x} ${Y} 0 ${x} ${Y + H} ${SIZE} stone`); dim.runCommand(`fill ${x} ${Y} 0 ${x + SIZE} ${Y + H} 0 stone`);
      for (const [a, b, c, d, e, f, id] of scene.build) dim.runCommand(`fill ${x + a} ${Y + b} ${c} ${x + Math.min(d, 29)} ${Y + e} ${Math.min(f, 29)} ${id}`);
    }
    await system.waitTicks(45);
    const flow = flowOf(dim), real = [], ours = []; let spent = 0;
    const snap = () => {
      const a = new Map(), b = new Map();
      for (let y = 1; y < H; y++) for (let x = 1; x < SIZE - 1; x++) for (let z = 1; z < SIZE - 1; z++) {
        const k = x + "," + y + "," + z, r = dim.getBlock({ x, y: Y + y, z });
        if (r.isLiquid) a.set(k, r.permutation.getState("liquid_depth"));
        if (globalThis.BASE) { const q = dim.getBlock({ x: AWAY + x, y: Y + y, z }); if (q.isLiquid) b.set(k, q.permutation.getState("liquid_depth")); continue; }
        const d = flow.depthOf(FLUID, AWAY + x, Y + y, z); if (d >= 0) b.set(k, d);
      }
      flow.cells.clear(); real.push(a); ours.push(b);
    };
    const set = (x, y, z, isOn) => {
      dim.runCommand(`setblock ${x} ${Y + y} ${z} ${isOn ? "flowing_" + REAL : "air"}`);
      if (globalThis.BASE) dim.runCommand(`setblock ${AWAY + x} ${Y + y} ${z} ${isOn ? "flowing_" + REAL : "air"}`);
      else dim.setBlockPermutation({ x: AWAY + x, y: Y + y, z }, BlockPermutation.resolve(isOn ? FLUIDS[FLUID].id : "minecraft:air"));
    };
    for (const p of scene.pour) set(...p, true);
    for (let t = 0; t < LONG; t++) { snap(); await system.waitTicks(1); }
    for (const p of scene.pour) set(...p, false);
    for (let t = 0; t < LONG + 30; t++) { snap(); await system.waitTicks(1); }
    const differs = (a, b) => { let n = 0; for (const [k, v] of a) if (b.get(k) !== v) n++; for (const k of b.keys()) if (!a.has(k)) n++; return n; };
    let best;
    for (let shift = -3; shift <= 3; shift++) { let n = 0, off = 0; for (let t = 5; t < real.length - 5; t++) { const d = differs(real[t], ours[t + shift]); n += d; if (d) off++; } if (!best || n < best.n) best = { shift, n, off }; }
    const bad = real.findIndex((a, t) => t > 5 && t < real.length - 5 && differs(a, ours[t + best.shift]));
    say(`${name}: ${real[LONG - 1].size} cells, settled wrong ${differs(real[LONG - 1], ours[LONG - 1])}, left at the end ${real.at(-1).size}/${ours.at(-1).size}, shift ${best.shift}, ticks that differ ${best.off} of ${real.length - 10}, first ${bad}, wrong cell-ticks ${best.n}`);
    if (globalThis.MAP) for (const [who, list] of [["real", real], ["ours", ours]]) for (let z = 6; z < 25; z++) say(who + " z" + String(z).padStart(2) + " " + Array.from({ length: 19 }, (_, i) => { const t = list.findIndex((m) => m.has(`${i + 6},1,${z}`)); return String(t < 0 ? "." : t).padStart(3); }).join(""));
    if (bad >= 0) { const a = real[bad], b = ours[bad + best.shift], list = []; for (const k of new Set([...a.keys(), ...b.keys()])) if (a.get(k) !== b.get(k)) list.push(`${k}: ${a.get(k)}/${b.get(k)}`); say("   " + list.slice(0, 8).join("  ")); }
  }
  say("END");
}
world.afterEvents.worldLoad.subscribe(() => system.runTimeout(() => run().catch((e) => { say("ERR " + e + e.stack); say("END"); }), 20));
