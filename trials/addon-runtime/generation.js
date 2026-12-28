import { system, world } from '@minecraft/server';

const pack = 'generation';
const marker = 'minecraft:diamond_block';
const sites = {
  east: [16384, 8192], west: [-16384, -8192],
  north: [8192, -16384], south: [-8192, 16384]
};
const y = 286;
let busy = false;

function log(op, data = {}) {
  const line = 'AW ' + JSON.stringify({ pack, tick: system.currentTick, op, ...data });
  console.warn(line);
  world.sendMessage(line);
}
function* scan(dim, site, run, op) {
  const [x, z] = sites[site];
  let read = 0;
  const found = [];
  const emerald = [];
  try {
    for (let i = -16; i < 32; i++) {
      for (let j = -16; j < 32; j++) {
        const b = dim.getBlock({ x: x + i, y, z: z + j });
        if (!b) continue;
        read++;
        if (op === 'survey' && b.typeId === 'minecraft:emerald_block') emerald.push([i, j]);
        if (b.typeId !== marker) continue;
        found.push([i, j]);
        if (op === 'clear') b.setType('minecraft:air');
      }
      if (i % 4 === 3 || i % 4 === -1) yield;
    }
    log(op, { site, run, read, found, ...(op === 'survey' ? { emerald } : {}) });
  } catch (e) {
    log('error', { site, error: String(e), read });
  } finally {
    busy = false;
  }
}
world.afterEvents.playerSpawn.subscribe(({ initialSpawn }) => {
  if (initialSpawn) log('ready');
});
system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: p }) => {
  if (id !== 'aw:gen' || p?.typeId !== 'minecraft:player' || busy) return;
  const [op, site, run] = message.split(' ');
  if (!Object.hasOwn(sites, site)) return;
  const [x, z] = sites[site];
  if (op === 'move') {
    p.teleport({ x: x + 8.5, y: 252, z: z + 8.5 });
    log(op, { site, x, z });
  }
  if (op === 'scan' || op === 'clear' || op === 'survey') {
    busy = true;
    system.runJob(scan(p.dimension, site, run, op));
  }
});
