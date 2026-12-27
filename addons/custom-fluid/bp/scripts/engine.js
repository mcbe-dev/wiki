// Lets the fluids flow by the rules of the game's water. See README.md for what was compared.
import { BlockPermutation, LiquidType, system, world } from "@minecraft/server";
import { FLUIDS } from "./fluids.js";
import { FALLING, SOLID, SOURCE, corner, findPlacement, readDepths, readPlacement, readRole, toPermutation, toSteps } from "./look.js";

// What a cell holds: fluid * 16 + depth, or one of these. Depth 0 is a source, 1 to 7 flows, 8 and more falls.
const AIR = -1, BLOCKED = -2, SOFT = -3, OTHER_LIQUID = -4, UNLOADED = -5;
const PER_CHUNK_AND_TICK = 100;
/** How many cells flow in one tick, all dimensions together. More have to wait, so that a flood slows down and not the server. */
const PER_TICK = 64;
let budget = PER_TICK;
/** How long an exact depth is remembered at least, and how many are looked through in one tick. */
const REMEMBER = 40, FORGET_PER_TICK = 32;
const SAVE_EVERY = 40;
/** How long a cell waits before it looks again whether the chunks beside it are loaded. */
const LOOK_AGAIN = 20;
const WEST = [-1, 0, 0], EAST = [1, 0, 0], NORTH = [0, 0, -1], SOUTH = [0, 0, 1], UP = [0, 1, 0], DOWN = [0, -1, 0];
const BY_NAME = { West: WEST, East: EAST, North: NORTH, South: SOUTH, Up: UP, Down: DOWN };
const SIDES = [WEST, EAST, NORTH, SOUTH];
/** The order in which water wakes its neighbours. */
const NOTIFIED = [WEST, EAST, SOUTH, NORTH, UP, DOWN];
const byId = new Map(FLUIDS.map((fluid, index) => [fluid.id, index]));
const kinds = new Map();  // AIR, BLOCKED, SOFT or OTHER_LIQUID by block type
const MASK = 0x1fffff;
const toKey = (x, y, z) => ((x & MASK) * 0x200000 + (z & MASK)) * 512 + ((y + 64) & 511);

class Flow {
  constructor(dimension) {
    this.dimension = dimension;
    this.range = dimension.heightRange;
    this.cells = new Map();      // what was read or written in this tick
    // Exact depths: key -> [x, y, z, depth, shown state, tick, fluid], the oldest first. The state only tells the role of a cell. What is
    // not in here follows from the cells around, so a cell has to be read before one beside it changes, and stays until it follows again.
    this.known = new Map();
    this.before = undefined;     // while reading what was there before others changed something: key -> [fluid, placement] or null
    this.chunks = new Map();     // waiting cells by chunk
    this.changed = new Map();    // cells whose surroundings have to be shown again
    this.placed = new Map();     // solid blocks and air to write: key -> [x, y, z, block]
    this.written = new Map();    // own writes, to tell them from those of others: key -> [tick, block, shown state]
    this.shown = new Map();      // the shown state of the fluid cells that were read in this tick
    this.unsure = new Set();     // cells whose depth could not be told in this tick, as the way to the source leaves the loaded chunks
    this.flowed = new Set();     // cells that got a new depth in this tick
    this.unfinished = new Map(); // cells that wait for the chunks beside them to show their shape: key -> [x, y, z]
    this.reported = new Map();   // changes that blocks reported since the last tick: key -> [x, y, z]
    this.poured = [];            // blocks that others placed since the last tick
    this.placedNow = new Set();  // blocks of others that were already handled in this tick
    this.now = system.currentTick;
  }

  read(x, y, z) {
    const key = toKey(x, y, z);
    let cell = this.cells.get(key);
    if (cell === undefined) this.cells.set(key, (cell = this.look(x, y, z, key)));
    return cell;
  }
  look(x, y, z, key) {
    if (y < this.range.min || y >= this.range.max) return y < this.range.min ? BLOCKED : AIR;
    let block;
    try { block = this.dimension.getBlock({ x, y, z }); } catch { /* not loaded */ }
    if (!block) return UNLOADED;
    const old = this.before?.get(key);
    if (old === null) return AIR;
    const type = block.typeId, fluid = old ? old[0] : byId.get(type);
    if (fluid !== undefined) {
      const known = this.known.get(key), placement = old ? old[1] : readPlacement(fluid, block.permutation);
      this.shown.set(key, placement);
      if (known && known[4] === placement) return fluid * 16 + known[3];
      const [depth, isSure] = this.derive(fluid, placement, x, y, z);
      if (!isSure) this.unsure.add(key);
      else if (!this.isForgetting) this.remember(key, x, y, z, fluid, depth, placement);
      return fluid * 16 + depth;
    }
    let kind = kinds.get(type);
    if (kind === undefined) kinds.set(type, (kind = block.isAir ? AIR : block.isLiquid ? OTHER_LIQUID : block.isLiquidBlocking(LiquidType.Water) ? BLOCKED : SOFT));
    return kind;
  }
  depthOf(fluid, x, y, z) {
    const cell = this.read(x, y, z);
    return cell >= 0 && cell >> 4 === fluid ? cell & 15 : -1;
  }

  // ---- exact depths
  remember(key, x, y, z, fluid, depth, placement) {
    this.known.delete(key);
    this.known.set(key, [x, y, z, depth, placement, this.now, fluid]);
  }
  /** The role of a cell and its depth if it is remembered or follows from the role; undefined if it is not this fluid. */
  peek(fluid, x, y, z) {
    const key = toKey(x, y, z), cell = this.cells.get(key);
    if (cell !== undefined) return cell === UNLOADED ? UNLOADED : cell >= 0 && cell >> 4 === fluid ? cell & 15 : undefined;
    const old = this.before?.get(key);
    if (old === null) return undefined;
    let block;
    try { block = this.dimension.getBlock({ x, y, z }); } catch { /* not loaded */ }
    if (!block) return UNLOADED;
    if ((old ? old[0] : byId.get(block.typeId)) !== fluid) return undefined;
    const placement = old ? old[1] : readPlacement(fluid, block.permutation), known = this.known.get(key);
    if (known && known[4] === placement) return known[3];
    const role = readRole(fluid, placement);
    return role === SOURCE ? 0 : role === FALLING ? 8 : AIR;
  }
  /** Water at rest is one step lower than its highest neighbour, so the way to the nearest source or fall tells the depth. */
  derive(fluid, placement, x, y, z) {
    const role = readRole(fluid, placement), { decay } = FLUIDS[fluid];
    if (role === SOURCE) return [0, true];
    if (role === FALLING) {
      const above = this.read(x, y + 1, z);
      return [above >= 0 && above >> 4 === fluid ? (above & 15) | 8 : 8, above !== UNLOADED];
    }
    let ring = [[x, z]], least = 99, isSure = true;
    const seen = new Set([toKey(x, y, z)]);
    for (let lost = decay; lost < 8 && lost < least && ring.length > 0; lost += decay) {
      const next = [];
      for (const [cx, cz] of ring) for (const [dx, , dz] of SIDES) {
        const key = toKey(cx + dx, y, cz + dz);
        if (seen.has(key)) continue;
        seen.add(key);
        const depth = this.peek(fluid, cx + dx, y, cz + dz);
        if (depth === UNLOADED) isSure = false;
        else if (depth === AIR) next.push([cx + dx, cz + dz]);
        else if (depth !== undefined) least = Math.min(least, lost + (depth >= 8 ? 0 : depth));
      }
      ring = next;
    }
    // Not everything that others removed was reported, but the shape still narrows the depth down
    const fits = this.before || least > 7 ? readDepths(fluid, placement) : 0;
    if (fits && !(fits & (1 << least))) {
      let best = 0;
      for (let depth = 1; depth < 8; depth++) if (fits & (1 << depth) && (!best || Math.abs(depth - least) < Math.abs(best - least))) best = depth;
      least = best;
    }
    return [Math.min(least, 7), isSure];
  }
  /** Whether the depth of a cell follows from the cells around it. */
  follows(fluid, depth, x, y, z) {
    if (depth === 0) return true;
    if (depth >= 8) { const above = this.depthOf(fluid, x, y + 1, z); return above < 0 ? depth === 8 : (above | 8) === depth; }
    let highest = 99;
    for (const [dx, , dz] of SIDES) {
      const cell = this.read(x + dx, y, z + dz);
      if (cell === UNLOADED) return false;
      if (cell >= 0 && cell >> 4 === fluid) highest = Math.min(highest, (cell & 15) >= 8 ? 0 : cell & 15);
    }
    return highest + FLUIDS[fluid].decay === depth;
  }
  /** A cell beside a change keeps the depth that it had before. */
  readAround(x, y, z) {
    for (const [dx, , dz] of SIDES) this.read(x + dx, y, z + dz);
    this.read(x, y - 1, z);
  }
  forget() {
    let count = 0;
    this.isForgetting = true;
    for (const [key, entry] of this.known) {
      if (count++ >= FORGET_PER_TICK || this.now - entry[5] < REMEMBER) break;
      const [x, y, z, depth, placement] = entry, cell = this.read(x, y, z);
      if (cell === UNLOADED || (cell >= 0 && !this.follows(cell >> 4, cell & 15, x, y, z))) this.remember(key, x, y, z, cell === UNLOADED ? entry[6] : cell >> 4, cell === UNLOADED ? depth : cell & 15, this.shown.get(key) ?? placement);
      else this.known.delete(key);
    }
    this.isForgetting = false;
  }

  // ---- waiting cells
  chunkAt(x, z) {
    const key = (x >> 4) * 0x4000000 + (z >> 4);
    let chunk = this.chunks.get(key);
    if (!chunk) this.chunks.set(key, (chunk = { x: x >> 4, z: z >> 4, last: this.now - (this.isRunning && !this.isBefore(x >> 4, z >> 4) ? 1 : 0), waiting: [], keys: new Map() }));
    return chunk;
  }
  /** Whether a chunk has already had its turn in this tick. */
  isBefore(cx, cz) { return !this.current || cx < this.current.x || (cx === this.current.x && cz <= this.current.z); }
  schedule(x, y, z, fluid, isForced = false, delay = FLUIDS[fluid].ticks) {
    const chunk = this.chunkAt(x, z), key = toKey(x, y, z), count = chunk.keys.get(key) ?? 0;
    if (count > 0 && !isForced) return;
    chunk.keys.set(key, count + 1);
    const entry = { at: chunk.last + delay, x, y, z, key };
    let index = chunk.waiting.length;
    while (index > 0 && chunk.waiting[index - 1].at > entry.at) index--;
    chunk.waiting.splice(index, 0, entry);
  }

  // ---- changes
  set(x, y, z, fluid, depth) {
    const key = toKey(x, y, z);
    if (this.read(x, y, z) === SOFT) this.breakBlock(x, y, z);
    this.readAround(x, y, z);
    this.placed.delete(key);
    this.cells.set(key, depth < 0 ? AIR : fluid * 16 + depth);
    if (depth < 0) { this.known.delete(key); this.placed.set(key, [x, y, z, "minecraft:air"]); }
    else this.remember(key, x, y, z, fluid, depth);
    this.unsure.delete(key);
    this.flowed.add(key);
    this.touch(x, y, z);
    // Seen in the game: a cell of lava comes before the neighbours that it wakes, a cell of water after them
    const isFirst = depth >= 0 && FLUIDS[fluid].decay > 1;
    if (isFirst) this.schedule(x, y, z, fluid, true);
    this.notify(x, y, z);
    if (depth >= 0 && !isFirst) this.schedule(x, y, z, fluid, true);
  }
  notify(x, y, z) {
    for (const [dx, dy, dz] of NOTIFIED) {
      const cell = this.read(x + dx, y + dy, z + dz);
      if (cell >= 0 && !this.react(x + dx, y + dy, z + dz, cell >> 4, cell & 15, true)) this.schedule(x + dx, y + dy, z + dz, cell >> 4);
    }
  }
  /** A cell shows in the corners of the cells around it, and covers the one below. */
  touch(x, y, z) {
    for (let dy = 0; dy >= -1; dy--) for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      this.changed.set(toKey(x + dx, y + dy, z + dz), [x + dx, y + dy, z + dz]);
    }
  }
  breakBlock(x, y, z) {
    try { this.dimension.runCommand(`setblock ${x} ${y} ${z} air destroy`); } catch { /* nothing to drop */ }
  }
  turnInto(x, y, z, block) {
    const key = toKey(x, y, z);
    this.readAround(x, y, z);
    this.placed.set(key, [x, y, z, block]);
    this.known.delete(key);
    this.cells.set(key, block === "minecraft:air" ? AIR : byId.has(block) ? byId.get(block) * 16 : BLOCKED);
    this.touch(x, y, z);
    this.notify(x, y, z);
  }

  // ---- what happens where two fluids meet
  /** Returns true if the cell itself is gone. Touching is enough from the side and from above; below it has to flow there. */
  react(x, y, z, fluid, depth, isTouchOnly = false) {
    for (const { others, from, self, other, sound } of FLUIDS[fluid].reactions) {
      for (const side of from) {
        if (isTouchOnly && side === "below") continue;
        for (const [dx, dy, dz] of side === "above" ? [UP] : side === "below" ? [DOWN] : SIDES) {
          const [ox, oy, oz] = [x + dx, y + dy, z + dz], cell = this.read(ox, oy, oz);
          if (cell === AIR || cell === UNLOADED) continue;
          const block = cell >= 0 ? undefined : this.dimension.getBlock({ x: ox, y: oy, z: oz });
          if (!others.includes(cell >= 0 ? FLUIDS[cell >> 4].id : block.typeId)) continue;
          const otherDepth = cell >= 0 ? cell & 15 : block.isLiquid ? block.permutation.getState("liquid_depth") ?? 0 : 0;
          const otherResult = other?.[otherDepth === 0 ? "source" : "flowing"], result = self?.[depth === 0 ? "source" : "flowing"];
          if (!otherResult && !result) continue;
          if (otherResult) this.turnInto(ox, oy, oz, otherResult);
          if (result) this.turnInto(x, y, z, result);
          if (sound) this.dimension.playSound(sound, { x: x + 0.5, y: y + 0.5, z: z + 0.5 });
          if (result) return true;
        }
      }
    }
    return false;
  }

  // ---- the rules of flowing
  isOpen(x, y, z) { const cell = this.read(x, y, z); return cell === AIR || cell === SOFT; }
  isBlocking(x, y, z) { const cell = this.read(x, y, z); return cell === BLOCKED || cell === UNLOADED; }

  /** Whether the depth of a cell, or of one beside it, depends on chunks that are not loaded. */
  isUnsure(x, y, z) {
    return this.unsure.has(toKey(x, y, z)) || SIDES.some(([dx, , dz]) => this.read(x + dx, y, z + dz) === UNLOADED || this.unsure.has(toKey(x + dx, y, z + dz)));
  }

  run(x, y, z) {
    const cell = this.read(x, y, z);
    if (cell < 0) return;
    const fluid = cell >> 4, { decay, isRenewable } = FLUIDS[fluid];
    let depth = cell & 15;
    // Beyond the loaded chunks may be what feeds this cell
    if (depth > 0 && this.isUnsure(x, y, z)) { this.schedule(x, y, z, fluid, false, Math.max(LOOK_AGAIN, FLUIDS[fluid].ticks)); return; }
    if (this.react(x, y, z, fluid, depth)) return;
    if (depth > 0) {
      let highest = -1, sources = 0;
      for (const [dx, , dz] of SIDES) {
        let side = this.depthOf(fluid, x + dx, y, z + dz);
        if (side < 0) continue;
        if (side === 0) sources++;
        if (side >= 8) side = 0;
        if (highest < 0 || side < highest) highest = side;
      }
      let next = highest + decay;
      if (highest < 0 || next >= 8) next = -1;
      const above = this.depthOf(fluid, x, y + 1, z);
      if (above >= 0) next = above >= 8 ? above : above + 8;
      if (sources >= 2 && isRenewable && (this.isBlocking(x, y - 1, z) || this.depthOf(fluid, x, y - 1, z) === 0)) next = 0;
      if (next !== depth) {
        depth = next;
        this.set(x, y, z, fluid, depth);
      }
    }
    if (this.isOpen(x, y - 1, z)) {
      this.spreadTo(x, y - 1, z, fluid, depth >= 8 ? depth : depth + 8);
    } else if (depth === 0 || (depth > 0 && this.isBlocking(x, y - 1, z))) {
      const next = depth >= 8 ? 1 : depth + decay;
      if (next >= 8 || !SIDES.some(([dx, , dz]) => this.isOpen(x + dx, y, z + dz))) return;
      const ways = this.findWays(fluid, x, y, z);
      SIDES.forEach(([dx, , dz], side) => { if (ways & (1 << side)) this.spreadTo(x + dx, y, z + dz, fluid, next); });
    }
  }
  spreadTo(x, y, z, fluid, depth) {
    if (!this.isOpen(x, y, z)) return;
    this.set(x, y, z, fluid, depth);
    this.react(x, y, z, fluid, depth);
  }

  /** The sides from where the way to a drop is the shortest; all open ones if there is none near. */
  findWays(fluid, x, y, z) {
    // Goes outwards step by step; every place remembers by which sides (bits) it can be reached that fast
    let ring = new Map(), open = 0;
    const seen = new Set([toKey(x, y, z)]);
    SIDES.forEach(([dx, , dz], side) => {
      if (!this.isPassable(fluid, x + dx, y, z + dz)) return;
      open |= 1 << side;
      ring.set(toKey(x + dx, y, z + dz), [x + dx, z + dz, 1 << side]);
    });
    for (let distance = 0; ring.size > 0; distance++) {
      let ways = 0;
      for (const [cx, cz, sides] of ring.values()) if (!this.isBlocking(cx, y - 1, cz)) ways |= sides;
      if (ways !== 0) return ways;
      if (distance >= FLUIDS[fluid].slopeSearch) break;
      for (const key of ring.keys()) seen.add(key);
      const next = new Map();
      for (const [cx, cz, sides] of ring.values()) {
        for (const [dx, , dz] of SIDES) {
          const key = toKey(cx + dx, y, cz + dz), known = next.get(key);
          if (known) known[2] |= sides;
          else if (!seen.has(key) && this.isPassable(fluid, cx + dx, y, cz + dz)) next.set(key, [cx + dx, cz + dz, sides]);
        }
      }
      ring = next;
    }
    return open;
  }
  isPassable(fluid, x, y, z) { return !this.isBlocking(x, y, z) && this.depthOf(fluid, x, y, z) !== 0; }

  // ---- each tick
  tick(now) {
    this.takePoured();
    this.now = now;
    this.takeReports();
    this.isRunning = true;
    this.current = undefined;
    const chunks = [...this.chunks.values()].sort((a, b) => a.x - b.x || a.z - b.z);
    // Where the last tick had to stop, this one goes on
    const start = this.stopped ? Math.max(0, chunks.indexOf(this.stopped)) : 0;
    this.stopped = undefined;
    for (const chunk of [...chunks.slice(start), ...chunks.slice(0, start)]) {
      this.current = chunk;
      chunk.last = now;
      for (let count = 0; count < PER_CHUNK_AND_TICK && chunk.waiting[0]?.at <= now; count++) {
        if (budget <= 0) { this.stopped ??= chunk; break; }
        budget--;
        const { x, y, z, key } = chunk.waiting.shift();
        const left = chunk.keys.get(key) - 1;
        if (left > 0) chunk.keys.set(key, left); else chunk.keys.delete(key);
        this.run(x, y, z);
      }
      if (chunk.waiting.length === 0 && now - (chunk.idleSince ??= now) > 100) this.chunks.delete((chunk.x) * 0x4000000 + chunk.z);
      if (chunk.waiting.length > 0) chunk.idleSince = undefined;
    }
    this.isRunning = false;
    this.placedNow.clear();
    this.show();
    this.forget();
    this.cells.clear();
    this.shown.clear();
    this.unsure.clear();
    this.flowed.clear();
    for (const [key, [tick]] of this.written) if (now - tick > 2) this.written.delete(key);
  }

  heightAt(fluid, x, y, z) {
    const cell = this.read(x, y, z);
    if (cell >= 0 && cell >> 4 === fluid) return this.depthOf(fluid, x, y + 1, z) >= 0 ? 9 : toSteps(cell & 15);
    return cell === BLOCKED ? SOLID : 0;
  }
  show() {
    const write = (key, x, y, z, permutation, placement) => {
      this.written.set(key, [this.now, permutation.type.id, placement]);
      try { this.dimension.setBlockPermutation({ x, y, z }, permutation); } catch { /* not loaded */ }
    };
    for (const [key, [x, y, z, block]] of this.placed) write(key, x, y, z, BlockPermutation.resolve(block));
    this.placed.clear();
    for (const [key, [x, y, z]] of this.changed) {
      const cell = this.read(x, y, z);
      if (cell < 0) continue;
      // The corners need all cells around, and a cell that nothing flowed into looks right as it is
      if (!this.flowed.has(key) && this.isShapeUnsure(x, y, z)) { this.unfinished.set(key, [x, y, z]); continue; }
      const fluid = cell >> 4, depth = cell & 15, placement = this.findShown(fluid, depth, x, y, z);
      this.remember(key, x, y, z, fluid, depth, placement);
      if (this.shown.get(key) !== placement) write(key, x, y, z, toPermutation(fluid, placement), placement);
    }
    this.changed.clear();
  }
  isShapeUnsure(x, y, z) {
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      if (this.read(x + dx, y, z + dz) === UNLOADED || this.unsure.has(toKey(x + dx, y, z + dz))) return true;
    }
    return false;
  }
  /** Shows the cells again that had to wait for the chunks beside them. */
  finish() {
    for (const [key, cell] of this.unfinished) this.changed.set(key, cell);
    this.unfinished.clear();
  }
  findShown(fluid, depth, x, y, z) {
    const own = this.heightAt(fluid, x, y, z);
    if (own === 9) return findPlacement(fluid, depth, true);
    const at = (dx, dz) => this.heightAt(fluid, x + dx, y, z + dz);
    const [n, e, s, w] = [at(0, -1), at(1, 0), at(0, 1), at(-1, 0)];
    return findPlacement(fluid, depth, false, corner(own, n, w, at(-1, -1)), corner(own, n, e, at(1, -1)), corner(own, s, e, at(1, 1)), corner(own, s, w, at(-1, 1)));
  }

  // ---- changes by others
  onNeighborChanged(block, changes) {
    const { x, y, z } = block;
    for (const { direction, previousPermutation } of changes) {
      const [dx, dy, dz] = BY_NAME[direction];
      this.reported.set(toKey(x + dx, y + dy, z + dz), [x + dx, y + dy, z + dz, previousPermutation]);
    }
  }
  /** Up to six blocks report the same change, and most changes are our own, so they are looked at once, together. */
  takeReports() {
    const changes = [];
    for (const [x, y, z, previous] of this.reported.values()) {
      let block;
      try { block = this.dimension.getBlock({ x, y, z }); } catch { /* not loaded */ }
      if (block && !this.isOwnWrite(block)) changes.push([block, previous]);
    }
    this.readBefore(changes);
    for (const [block] of changes) {
      const { x, y, z } = block;
      if (byId.has(block.typeId)) { this.onPlaced(block); continue; }
      this.known.delete(toKey(x, y, z));
      this.touch(x, y, z);
      this.notify(x, y, z);
    }
    this.reported.clear();
  }
  /** The cells around a change keep the depths that they had before it. */
  readBefore(changes) {
    if (changes.length === 0) return;
    this.cells.clear();
    this.before = new Map(changes.map(([{ x, y, z }, previous]) => {
      const fluid = byId.get(previous?.type.id);
      return [toKey(x, y, z), fluid === undefined ? null : [fluid, readPlacement(fluid, previous)]];
    }));
    for (const [{ x, y, z }] of changes) this.readAround(x, y, z);
    this.before = undefined;
    this.cells.clear();
    this.shown.clear();
    this.unsure.clear();
  }
  onPoured(block, previous) { if (!this.isOwnWrite(block)) this.poured.push([block, previous]); }
  takePoured() {
    const poured = this.poured.filter(([block]) => block.isValid && byId.has(block.typeId));
    this.poured = [];
    this.readBefore(poured);
    for (const [block] of poured) this.onPlaced(block);
  }
  isOwnWrite(block) {
    const own = block && this.written.get(toKey(block.x, block.y, block.z));
    if (!own || own[1] !== block.typeId) return false;
    return own[2] === undefined || own[2] === readPlacement(byId.get(block.typeId), block.permutation);
  }
  onPlaced(block) {
    const { x, y, z } = block;
    if (this.isOwnWrite(block) || this.placedNow.has(toKey(x, y, z))) return;
    this.placedNow.add(toKey(x, y, z));
    this.known.delete(toKey(x, y, z));
    this.cells.delete(toKey(x, y, z));
    this.touch(x, y, z);
    this.notify(x, y, z);
    const cell = this.read(x, y, z);
    if (cell >= 0) this.schedule(x, y, z, cell >> 4, true);
  }
  wake(x, y, z) {
    const cell = this.read(x, y, z);
    if (cell >= 0 && !this.react(x, y, z, cell >> 4, cell & 15, true)) this.schedule(x, y, z, cell >> 4);
  }
  /** Finds what nobody told: a change while the chunk was not loaded, or by /fill. */
  check(block) {
    const { x, y, z } = block, fluid = byId.get(block.typeId);
    this.wake(x, y, z);
    if (this.depthOf(fluid, x, y, z) < 0) return;
    if (this.findShown(fluid, this.depthOf(fluid, x, y, z), x, y, z) !== readPlacement(fluid, block.permutation)) this.touch(x, y, z);
  }

  // ---- closing and opening the world while something flows
  save() {
    const cells = new Map();
    for (const [key, cell] of this.known) if (!this.isPlain(cell)) cells.set(key, cell.slice(0, 5));
    for (const { waiting } of this.chunks.values()) for (const { x, y, z, key } of waiting) if (!cells.has(key)) cells.set(key, [x, y, z, -1]);
    return [...cells.values()];
  }
  /** The same as follows(), but only by what is remembered, which costs less. */
  isPlain([x, y, z, depth, , , fluid]) {
    if (fluid === undefined) return false;
    if (depth === 0) return true;
    if (depth >= 8) { const above = this.known.get(toKey(x, y + 1, z)); return above !== undefined && above[6] === fluid && (above[3] | 8) === depth; }
    let highest = 99;
    for (const [dx, , dz] of SIDES) {
      const side = this.known.get(toKey(x + dx, y, z + dz));
      if (side && side[6] === fluid) highest = Math.min(highest, side[3] >= 8 ? 0 : side[3]);
    }
    return highest + FLUIDS[fluid].decay === depth;
  }
  load(cells) {
    for (const [x, y, z, depth, placement] of cells) if (depth >= 0) this.remember(toKey(x, y, z), x, y, z, undefined, depth, placement);
    this.unchecked = cells;
  }
  wakeLoaded() {
    this.unchecked = this.unchecked?.filter(([x, y, z]) => {
      const cell = this.read(x, y, z);
      if (cell === UNLOADED) return true;
      if (cell >= 0) this.touch(x, y, z); else this.known.delete(toKey(x, y, z));
      // After a crash the list is up to SAVE_EVERY ticks old: the stream may have moved on a little
      for (let dy = -3; dy <= 1; dy++) for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) this.wake(x + dx, y + dy, z + dz);
      return false;
    });
    if (this.unchecked?.length === 0) this.unchecked = undefined;
  }
}

const flows = new Map();
export function flowOf(dimension) {
  let flow = flows.get(dimension.id);
  if (!flow) flows.set(dimension.id, (flow = new Flow(dimension)));
  return flow;
}

const PROPERTY = "fluid:moving", PART = 30000;
let partCount = 0;
function saveAll() {
  const text = JSON.stringify([...flows].map(([id, flow]) => [id, [...flow.save(), ...(flow.unchecked ?? [])]]).filter(([, cells]) => cells.length > 0));
  const parts = text === "[]" ? [] : text.match(new RegExp(`.{1,${PART}}`, "g"));
  parts.forEach((part, index) => world.setDynamicProperty(`${PROPERTY}${index}`, part));
  for (let index = parts.length; index < partCount; index++) world.setDynamicProperty(`${PROPERTY}${index}`, undefined);
  partCount = parts.length;
}
function loadAll() {
  let text = "";
  for (let part; (part = world.getDynamicProperty(`${PROPERTY}${partCount}`)) !== undefined; partCount++) text += part;
  try { for (const [id, cells] of text ? JSON.parse(text) : []) flowOf(world.getDimension(id)).load(cells); } catch (error) { console.warn(`[fluid] ${error}`); }
}

export const component = {
  onPlace: ({ block, dimension, previousBlock }) => flowOf(dimension).onPoured(block, previousBlock),
  onNeighborChanged: (event) => flowOf(event.dimension).onNeighborChanged(event.block, event.getChanges()),
  onRandomTick: ({ block, dimension }) => flowOf(dimension).check(block),
};

/** For measuring: called after each tick. */
export const watchers = [];
export function start() {
  loadAll();
  system.beforeEvents.shutdown.subscribe(saveAll);
  let savedSize = 0;
  system.runInterval(() => {
    const now = system.currentTick;
    budget = PER_TICK;
    const all = [...flows.values()], first = now % (all.length || 1);
    for (const flow of [...all.slice(first), ...all.slice(0, first)]) {
      if (flow.unchecked && now % 20 === 0) flow.wakeLoaded();
      if (now % LOOK_AGAIN === 0) flow.finish();
      flow.tick(now);
    }
    for (const watcher of watchers) watcher(now);
    if (now % SAVE_EVERY === 0) {
      const size = [...flows.values()].reduce((sum, flow) => sum + flow.known.size + flow.chunks.size, 0);
      if (size > 0 || savedSize > 0) saveAll();
      savedSize = size;
    }
  }, 1);
}
