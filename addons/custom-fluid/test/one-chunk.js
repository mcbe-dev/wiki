// Many random places at once, each inside one chunk: real water beside the fluid, compared cell by cell in every tick.
import { BlockPermutation, BlockVolume, system, world } from "@minecraft/server";
import { flowOf } from "./engine.js";
import { FLUIDS } from "./fluids.js";
import { corner, readPlacement } from "./look.js";
import { SHAPES } from "./shapes.js";
const LAVA = globalThis.TEST_LAVA, FLUID = LAVA ? 1 : 0, REAL = LAVA ? "lava" : "water", LONG = globalThis.LONG ?? (LAVA ? 400 : 170);
const Y = -60, H = 9, COUNT = globalThis.CUSTOM?.length ?? globalThis.COUNT ?? 12, AWAY = 48, SLOW = globalThis.EVERY ?? (LAVA ? 5 : 1);
let seed = globalThis.SEED ?? 7; const random = (n) => Math.floor((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648 * n);
const say = (t) => console.warn("[cmp] " + t);
const KINDS = ["bare", "pillars", "holes", "hills", "shelves", "pool"];
function makeScene(i) {
  if (globalThis.CUSTOM) return { ...globalThis.CUSTOM[i], real: [], ours: [] };
  const kind = KINDS[i % KINDS.length], boxes = [], pour = [];
  const put = (n, y0, y1, id, size = 3) => { while (n--) { const x = 1 + random(14), z = 1 + random(14); boxes.push([x, y0, z, Math.min(14, x + random(size)), y1 ?? y0 + random(3), Math.min(14, z + random(size)), id]); } };
  if (kind === "pillars") put(14, 1, 2, "stone", 2);
  if (kind === "holes") { boxes.push([1, 1, 1, 14, 2, 14, "stone"]); put(7, 2, 2, "air", 2); put(3, 1, 2, "air", 1); }
  if (kind === "hills") for (let y = 1; y < 6; y++) put(12 - y * 2, 1, y, "stone", 6);
  if (kind === "shelves") for (const y of [2, 4, 6]) put(5, y, y, "stone", 7);
  if (kind === "pool") { boxes.push([3, 1, 3, 12, 2, 12, "stone"], [4, 1, 4, 11, 2, 11, "air"]); put(4, 1, 1, "stone", 2); }
  for (let n = kind === "pool" ? 5 : 1 + random(3); n--;) pour.push([3 + random(10), kind === "bare" || kind === "pillars" ? 1 : kind === "holes" ? 3 : kind === "pool" ? 1 + random(2) : 7, 3 + random(10), random(4) * 7]);
  return { kind, boxes, pour, real: [], ours: [] };
}
/** Whether a cell shows exactly the corners that the rule of the game gives. */
function isExact(dim, flow, x, y, z) {
  const own = flow.heightAt(FLUID, x, y, z), placement = readPlacement(FLUID, dim.getBlock({ x, y, z }).permutation), shape = SHAPES[FLUIDS[FLUID].looks.find(([look]) => look === placement >> 2)?.[1]];
  if (own === 9) return !shape;
  const at = (dx, dz) => flow.heightAt(FLUID, x + dx, y, z + dz), [n, e, s, w] = [at(0, -1), at(1, 0), at(0, 1), at(-1, 0)];
  const corners = [corner(own, n, w, at(-1, -1)), corner(own, n, e, at(1, -1)), corner(own, s, e, at(1, 1)), corner(own, s, w, at(-1, 1))];
  return shape !== undefined && corners.every((height, i) => height === shape[(i - (placement & 3) + 4) % 4]);
}
async function run() {
  const dim = world.getDimension("overworld");
  for (const rule of ["randomtickspeed 0", "domobspawning false"]) dim.runCommand("gamerule " + rule);
  dim.runCommand(`tickingarea add 0 ${Y} 0 ${AWAY + 47} ${Y} ${Math.ceil(COUNT / 3) * 16 - 1} t true`); await system.waitTicks(100);
  const scenes = Array.from({ length: COUNT }, (_, i) => ({ ...makeScene(i + (globalThis.FIRST ?? 0)), i: i + (globalThis.FIRST ?? 0), x: (i % 3) * 16, z: Math.floor(i / 3) * 16 }));
  for (const s of scenes) for (const away of [0, AWAY]) {
    const X = s.x + away, fill = (a, b, c, d, e, f, id) => dim.runCommand(`fill ${X + a} ${Y + b} ${s.z + c} ${X + d} ${Y + e} ${s.z + f} ${id}`);
    fill(0, 0, 0, 15, H, 15, "stone"); fill(1, 1, 1, 14, H, 14, "air"); for (const b of s.boxes) fill(...b);
  }
  await system.waitTicks(60);
  const flow = flowOf(dim), real = BlockPermutation.resolve(`minecraft:flowing_${REAL}`), ours = BlockPermutation.resolve(FLUIDS[FLUID].id), air = BlockPermutation.resolve("minecraft:air");
  const exact = [["spreading", 0, 0], ["at rest", 0, 0], ["draining", 0, 0]]; let restDepths = 0;
  for (let t = 0; t < LONG * 2; t++) {
    for (const s of scenes) {
      for (const [x, y, z, delay] of s.pour) for (const [at, a, b] of [[delay * SLOW, real, ours], [LONG + delay * SLOW, air, air]]) if (t === at) {
        const place = { x: s.x + x, y: Y + y, z: s.z + z }; if (b === air) { flow.cells.clear(); flow.readAround(place.x + AWAY, place.y, place.z); }
        dim.setBlockPermutation(place, a); dim.setBlockPermutation({ ...place, x: place.x + AWAY }, b);
        // The game reports a removal one tick later than a placement
        if (b === air) { flow.cells.clear(); flow.touch(place.x + AWAY, place.y, place.z); flow.notify(place.x + AWAY, place.y, place.z); }
      }
    }
    if (t % SLOW === 0) for (const s of scenes) {
      const a = new Map(), b = new Map();
      for (const [away, id, map] of [[0, null, a], [AWAY, FLUIDS[FLUID].id, b]]) {
        const volume = new BlockVolume({ x: s.x + away + 1, y: Y + 1, z: s.z + 1 }, { x: s.x + away + 14, y: Y + H - 1, z: s.z + 14 });
        for (const { x, y, z } of dim.getBlocks(volume, { includeTypes: id ? [id] : [`minecraft:${REAL}`, `minecraft:flowing_${REAL}`] }).getBlockLocationIterator())
          map.set(`${x - s.x - away},${y - Y},${z - s.z}`, id ? flow.depthOf(FLUID, x, y, z) : dim.getBlock({ x, y, z }).permutation.getState("liquid_depth"));
      }
      s.real.push(a); s.ours.push(b);
      const count = exact[t >= LONG ? 2 : t >= LONG - SLOW ? 1 : 0];
      for (const k of b.keys()) { const [x, y, z] = k.split(",").map(Number); count[2]++; if (isExact(dim, flow, s.x + AWAY + x, Y + y, s.z + z)) count[1]++; }
    }
    if (t === LONG - 1) restDepths = flow.known.size;
    flow.cells.clear();
    await system.waitTicks(1);
  }
  const differs = (a, b) => { let n = 0; for (const [k, v] of a) if (b.get(k) !== v) n++; for (const k of b.keys()) if (!a.has(k)) n++; return n; };
  let cellTicks = 0, wrong = 0;
  say(`SHAPES ${exact.map(([label, right, all]) => `${label} ${right}/${all}`).join(", ")} exact, ${restDepths} depths remembered at rest`);
  for (const s of scenes) {
    const half = Math.floor(LONG / SLOW) - 1; let n = 0, first = -1;
    s.real.forEach((a, t) => { const d = differs(a, s.ours[t]); n += d; cellTicks += a.size; if (d && first < 0) first = t; }); wrong += n;
    say(`${s.i} ${s.kind}: ${s.real[half].size} cells, settled wrong ${differs(s.real[half], s.ours[half])}, at the end ${s.real.at(-1).size}/${s.ours.at(-1).size}, first ${first}, wrong cell-ticks ${n}`);
    if (first >= 0) { const list = []; for (const k of new Set([...s.real[first].keys(), ...s.ours[first].keys()])) { const p = s.real[first].get(k), q = s.ours[first].get(k); if (p !== q) list.push(`${k}: ${p}/${q}(was ${s.real[first - 1]?.get(k)}/${s.ours[first - 1]?.get(k)})`); } say("   pour " + JSON.stringify(s.pour) + " " + list.slice(0, 6).join("  ")); }
  }
  const kinds = {}; for (const s of scenes) for (let y = 1; y < H; y++) for (let x = 1; x < 15; x++) for (let z = 1; z < 15; z++) for (const away of [0, AWAY]) { const type = dim.getBlock({ x: s.x + away + x, y: Y + y, z: s.z + z }).typeId; if (type !== "minecraft:air" && type !== "minecraft:stone") (kinds[type + (away ? " ours" : " real")] ??= []).push([x, y, z].join()); }
  say("LEFT " + JSON.stringify(Object.entries(kinds).map(([k, v]) => [k, v.length, v.slice(0, 5)])));
  if (globalThis.RECORD) for (const s of scenes) {
    const steps = s.real.map((a, t) => { const before = s.real[t - 1] ?? new Map(), list = []; for (const [k, v] of a) if (before.get(k) !== v) list.push([k, v]); for (const k of before.keys()) if (!a.has(k)) list.push([k, -1]); return list; });
    const text = JSON.stringify({ i: s.i, kind: s.kind, boxes: s.boxes, pour: s.pour, long: LONG, steps });
    for (let at = 0; at < text.length; at += 3000) say("REC " + s.i + "|" + text.slice(at, at + 3000));
  }
  say(`TOTAL ${cellTicks} cell-ticks, ${wrong} wrong`); say("END");
}
world.afterEvents.worldLoad.subscribe(() => system.runTimeout(() => run().catch((e) => { say("ERR " + e + e.stack); say("END"); }), 20));
