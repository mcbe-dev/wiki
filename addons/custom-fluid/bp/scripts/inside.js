// What happens to those who are in a fluid. The game takes the block for air, so sinking, rising, the current and the fog are done here.
// FonnyFofo's Custom Fluid (WanMine) showed that this works with knockback and the jump button; this is another take on that idea.
import { ButtonState, EntityDamageCause, GameMode, InputButton, system, world } from "@minecraft/server";
import { FLUIDS } from "./fluids.js";
import { readCorners, readPlacement } from "./look.js";

// Blocks per tick. The values for players were set by comparing with vanilla water in the game
const SINK = -0.03, RISE = 0.15, LEAP = 0.42, PLAYER_CURRENT = 0.1, FASTEST = 0.1;
const FLOAT = 0.11, CURRENT = 0.02;   // items and mobs
const GRAVITY = 0.08, DRAG = 0.98;
const KEPT = 0.4;    // the part of a player's own motion that is handed back, as a knockback halves it
const LATE = 0.04;   // how much faster players sink because the push reaches them a little late
const SEARCH_EVERY = 5, NEAR = 24;
const byId = new Map(FLUIDS.map((fluid, index) => [fluid.id, index]));

/** The fluid at a point: { fluid, above: how far the surface is above the point, corners }. */
export function findFluid(dimension, { x, y, z }) {
  const at = { x: Math.floor(x), y: Math.floor(y), z: Math.floor(z) };
  let block;
  try { block = dimension.getBlock(at); } catch { /* not loaded */ }
  const fluid = byId.get(block?.typeId);
  if (fluid === undefined) return undefined;
  const corners = readCorners(fluid, readPlacement(fluid, block.permutation)), [nw, ne, se, sw] = corners, u = x - at.x, v = z - at.z;
  const height = ((nw * (1 - u) + ne * u) * (1 - v) + (sw * (1 - u) + se * u) * v) / 9, above = at.y + height - y;
  // Under a covered cell comes at least one more
  if (corners.every((corner) => corner === 9)) return { fluid, above: above + 1, corners };
  return above > 0 ? { fluid, above, corners } : undefined;
}

/** The push downhill. */
function findCurrent({ fluid, corners: [nw, ne, se, sw] }, strength = CURRENT) {
  const x = nw + sw - ne - se, z = nw + ne - sw - se, length = Math.hypot(x, z), speed = strength * FLUIDS[fluid].inside.current;
  return length === 0 ? { x: 0, z: 0 } : { x: x / length * speed, z: z / length * speed };
}

/** Whether a wall that one can climb is right in front. */
function isAtLedge(player) {
  const { x, z } = player.getViewDirection(), length = Math.hypot(x, z), { x: px, y, z: pz } = player.location;
  if (length === 0) return false;
  const isSolid = (dy) => {
    const block = player.dimension.getBlock({ x: Math.floor(px + x / length * 0.8), y: Math.floor(y) + dy, z: Math.floor(pz + z / length * 0.8) });
    return block !== undefined && !block.isAir && !block.isLiquid && block.isSolid;
  };
  return isSolid(0) && !isSolid(1);
}

/** A knockback first halves the motion there was, so it takes a stronger one to hold a falling player at a speed. */
const holdAt = (speed) => speed - (speed - GRAVITY) * DRAG / 2;

export function movePlayer(player, found) {
  const { x, y, z } = player.getVelocity(), inside = FLUIDS[found.fluid].inside, sink = SINK * inside.sink;
  let current = findCurrent(found, PLAYER_CURRENT);
  // Off the ground nothing slows players down, so the push stops once the current carries them
  if (x * current.x + z * current.z > FASTEST * inside.current * Math.hypot(current.x, current.z)) current = { x: 0, z: 0 };
  let next;
  if (player.inputInfo.getButtonState(InputButton.Jump) === ButtonState.Pressed) next = found.above < 0.6 && isAtLedge(player) ? LEAP : Math.max(y, RISE);
  else if (y < sink) next = holdAt(sink + LATE);
  else if (current.x !== 0 || current.z !== 0) next = y;
  else return;
  player.applyKnockback({ x: x * KEPT + current.x, z: z * KEPT + current.z }, next);
}
/** Items and mobs come up to the surface, as in water. */
export function moveOther(entity, found) {
  const { y } = entity.getVelocity(), current = findCurrent(found);
  const next = Math.max(y, found.above > 0.3 ? FLOAT : SINK);
  if (next !== y || current.x !== 0 || current.z !== 0) entity.applyImpulse({ x: current.x, y: next - y, z: current.z });
}
function touch(entity, { fluid }) {
  const { damage, isExtinguishing } = FLUIDS[fluid].inside;
  if (isExtinguishing && entity.getComponent("minecraft:onfire")) entity.extinguishFire(true);
  if (damage > 0) entity.applyDamage(damage, { cause: EntityDamageCause.contact });
}

const FOG = "fluid_inside", fogs = new Map();
function setFog(player, fluid) {
  const fog = fluid === undefined ? undefined : FLUIDS[fluid].inside.fog;
  if (fogs.get(player.id) === fog) return;
  if (fogs.get(player.id) !== undefined) player.runCommand(`fog @s remove ${FOG}`);
  if (fog !== undefined) player.runCommand(`fog @s push ${fog} ${FOG}`);
  if (fog === undefined) fogs.delete(player.id); else fogs.set(player.id, fog);
}

/** Items and mobs in a fluid near a player. The search is slow, but once found they are moved in every tick. */
let others = new Map();
function search(players) {
  others = new Map();
  for (const { dimension, location } of players) {
    for (const entity of dimension.getEntities({ location, maxDistance: NEAR, excludeTypes: ["minecraft:player"] })) if (findFluid(dimension, entity.location)) others.set(entity.id, entity);
  }
}

function tick() {
  const now = system.currentTick, players = world.getAllPlayers().filter((player) => player.isValid);
  if (now % SEARCH_EVERY === 0) search(players);
  for (const player of players) {
    setFog(player, findFluid(player.dimension, player.getHeadLocation())?.fluid);
    const found = findFluid(player.dimension, player.location);
    if (!found || player.isFlying || player.getGameMode() === GameMode.Spectator) continue;
    if (now % 20 === 0) touch(player, found);
    movePlayer(player, found);
  }
  for (const entity of others.values()) {
    const found = entity.isValid ? findFluid(entity.dimension, entity.location) : undefined;
    if (!found) continue;
    // Some entities take no pushes or no damage
    try { moveOther(entity, found); if (now % 20 === 0) touch(entity, found); } catch { /* leave it */ }
  }
}

export function startInside() {
  system.runInterval(tick, 1);
  world.beforeEvents.entityHurt.subscribe((event) => {
    if (event.hurtEntity.isValid && findFluid(event.hurtEntity.dimension, event.hurtEntity.location)) event.cancel = true;
  }, { allowedDamageCauses: [EntityDamageCause.fall] });
  world.afterEvents.playerSpawn.subscribe(({ player }) => { fogs.delete(player.id); player.runCommand(`fog @s remove ${FOG}`); });
  world.afterEvents.playerLeave.subscribe(({ playerId }) => fogs.delete(playerId));
}
