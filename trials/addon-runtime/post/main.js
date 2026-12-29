import { system } from '@minecraft/server';
import { names } from './cases.js';

const wait = n => new Promise(resolve => system.runTimeout(resolve, n));
const log = (kind, fields) => console.warn('AW post ' + JSON.stringify({ kind, ...fields }));
const round = n => +n.toFixed(5);
const read = e => e.getComponent('minecraft:push_through')?.value ?? null;
const size = e => {
  const { x, y, z } = e.getAABB().extent;
  return [x, y, z].map(v => round(v * 2));
};
const actors = [];
let lane, busy = false, blocked = false;

function build(p) {
  if (lane) throw Error('Lane already built.');
  const { x, y, z } = p.location;
  const d = p.dimension;
  const at = (dx, dy, dz) => ({ x: Math.floor(x) + dx, y: Math.floor(y) + dy + 8, z: Math.floor(z) + dz });
  const center = dz => ({ x: at(0, 0, 0).x + 0.5, y: at(0, 0, 0).y, z: at(0, 0, dz).z + 0.5 });
  const set = [];
  for (let i = -1; i <= 1; i++) for (let j = -2; j <= 9; j++) for (let h = -1; h <= 2; h++) {
    const b = d.getBlock(at(i, h, j));
    if (!b?.isAir) throw Error('Need clear space above a fresh flat world.');
    const id = h === -1 ? (j === 4 ? 'yellow_concrete' : i ? 'dark_prismarine' : 'quartz_block') :
      h === 2 ? null : (j === -2 || j === 9) ? 'cyan_concrete' : i ? 'glass' : null;
    if (id) set.push([b, 'minecraft:' + id]);
  }
  for (const [b, id] of set) b.setType(id);
  lane = { d, center, at, owner: p.id };
  reset(p);
  p.sendMessage('Checkpoint lane ready. Use /scriptevent post:walk plain');
}

function clearTarget() {
  for (const e of actors.splice(0)) if (e.isValid) e.remove();
  const blocks = [0, 1].map(h => lane.d.getBlock(lane.at(0, h, 4)));
  if (!blocks.every(b => b?.typeId === (blocked ? 'post:stop' : 'minecraft:air'))) {
    throw Error('Checkpoint changed. Use a fresh test world.');
  }
  if (blocked) for (const b of blocks) b.setType('minecraft:air');
  blocked = false;
  return blocks;
}

function reset(p) {
  p.runCommand('camera @s clear');
  p.teleport(lane.center(0), { rotation: { x: 0, y: 0 }, keepVelocity: false });
  p.clearVelocity();
}

function spawn(name, dz) {
  if (!names.includes(name)) throw Error('Unknown actor ' + name);
  const e = lane.d.spawnEntity('post:' + name, lane.center(dz));
  actors.push(e);
  return e;
}

async function pair(p) {
  reset(p);
  for (const name of names) {
    clearTarget();
    const a = spawn(name, 4), b = spawn('plain', 4.5);
    const path = [];
    for (let i = 0; i < 7; i++) {
      const delta = e => round(e.location.z - lane.center(4).z);
      path.push([delta(a), delta(b), round(a.getVelocity().z), round(b.getVelocity().z)]);
      await wait(1);
    }
    log('pair', { name, value: read(a), path });
  }
  clearTarget();
  p.sendMessage('Actor pairs complete.');
}

async function walk(p, name) {
  if (![...names, 'air', 'block'].includes(name)) throw Error('Choose air, block, or a test actor.');
  reset(p);
  const blocks = clearTarget();
  if (name === 'block') {
    for (const b of blocks) b.setType('post:stop');
    blocked = true;
  }
  const a = names.includes(name) ? spawn(name, 4) : undefined;
  await wait(6);
  const start = lane.center(0);
  const extent = p.getAABB().extent.z + (a?.getAABB().extent.z ?? 0.5);
  const mode = p.getGameMode();
  const base = { name, mode, player: read(p), playerSize: size(p), value: a ? read(a) : null,
    actorSize: a ? size(a) : null, blocks: blocks.map(b => b.typeId) };
  const path = [];
  let sprint = 0, jumping = 0, flying = 0, misses = 0, maxX = 0, maxY = 0;
  let overlap = 0, crossed = null, cleared = null;
  p.onScreenDisplay.setActionBar(name + ' | Hold forward for three seconds');
  const ready = system.currentTick;
  while (Math.abs(p.inputInfo.getMovementVector().y) < 0.9) {
    if (system.currentTick - ready >= 800) throw Error('Timed out waiting for forward input.');
    await wait(1);
  }
  const tick = system.currentTick;
  const input = p.inputInfo.getMovementVector();
  for (let i = 0; i < 48; i++) {
    if (i) await wait(1);
    const vector = p.inputInfo.getMovementVector();
    if (Math.abs(vector.y - input.y) > 0.01 || Math.abs(vector.x) > 0.01) misses++;
    if (p.isSprinting) sprint++;
    if (p.isFlying) flying++;
    if (p.isJumping) jumping++;
    const pos = p.location;
    const z = pos.z - start.z;
    const target = a ? a.location.z - start.z : 4;
    const diff = z - target;
    if (Math.abs(diff) < extent - 0.0001) overlap++;
    if (diff > 0 && crossed === null) crossed = i;
    if (diff >= extent && cleared === null) cleared = i;
    maxX = Math.max(maxX, Math.abs(pos.x - start.x), a ? Math.abs(a.location.x - start.x) : 0);
    maxY = Math.max(maxY, Math.abs(pos.y - start.y), a ? Math.abs(a.location.y - start.y) : 0);
    path.push([round(z), round(target)]);
  }
  const elapsed = system.currentTick - tick;
  log('walk', { ...base, elapsed, input, misses, sprint, jumping, flying, maxX: round(maxX), maxY: round(maxY),
    overlap, crossed, cleared, path });
  p.onScreenDisplay.setActionBar(name + ' | player ' + path[47][0] + ' | marker ' + path[47][1]);
}

system.afterEvents.scriptEventReceive.subscribe(async ({ id, message, sourceEntity: p }) => {
  if (!id.startsWith('post:') || p?.typeId !== 'minecraft:player' || busy) return;
  busy = true;
  try {
    if (id === 'post:build') return build(p);
    if (lane?.owner !== p.id || p.dimension.id !== lane.d.id) throw Error('Run /scriptevent post:build lane first.');
    if (id === 'post:pair') await pair(p);
    if (id === 'post:walk') await walk(p, message.trim());
    if (id === 'post:view') {
      const { x, y, z } = lane.center(4);
      const camera = [x + 7, y + 4, z - 1.8].join(' ');
      p.runCommand('camera @s set minecraft:free pos ' + camera + ' facing ' + [x, y + 0.8, z].join(' '));
    }
    if (id === 'post:reset') {
      reset(p);
      clearTarget();
    }
  } catch (error) {
    p.sendMessage(String(error));
    log('error', { error: String(error) });
  } finally {
    busy = false;
  }
});
