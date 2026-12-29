import { system } from '@minecraft/server';

system.afterEvents.scriptEventReceive.subscribe(e => {
  const p = e.sourceEntity, mode = e.message;
  if (e.id !== 'aw:nozzle' || p?.typeId !== 'minecraft:player' || !['grid', 'caps', 'motion', 'flow', '999', '1000', '1001', '1500', '1999', '2000', '2001', '2400'].includes(mode)) return;
  const origin = p.location;
  const start = system.currentTick;
  const requests = [];
  function fire(name, x, y) {
    const loc = { x: origin.x + x, y: origin.y + 1.5 + y, z: origin.z + 7 };
    p.dimension.spawnParticle('aw:' + name, loc);
    requests.push([name, x, y]);
  }
  if (mode === 'grid') {
    for (const row of [0, 1]) {
      for (let col = 0; col < 5; col++) {
        const name = 'noz_' + row + '_' + col, x = 5 - 2.5 * col, y = 1 - 2.5 * row;
        if (!col) fire('noz_pin', x, y);
        fire(name + (col ? '_parent' : ''), x, y);
      }
    }
  } else if (mode === 'caps') {
    for (const row of [0, 1]) {
      for (const [i, limit] of [1, 2, 4, 8].entries()) {
        const x = 4.5 - 3 * i, y = 1 - 2.5 * row;
        fire('noz_pin', x, y);
        fire('noz_limit_' + row + '_' + limit + '_source', x, y);
      }
    }
  } else if (mode === 'flow') {
    for (const row of [0, 1]) {
      for (let col = 0; col < 4; col++) {
        const x = 4.5 - col * 3, y = row ? -3 : 0;
        fire('noz_pin', x - 0.46, y + 0.34);
        fire('noz_flow_' + row + '_' + col + '_source', x, y);
      }
    }
  } else if (mode === 'motion') {
    for (const i of [0, 1]) {
      const x = i ? -2 : 2;
      fire('noz_pin', x + 0.45, -1.16);
      fire('noz_move_' + i + '_source', x, -2);
    }
  } else {
    fire('noz_many_' + mode + '_source', 0, 0);
  }
  console.warn('[nozzle] ' + JSON.stringify({ mode, start, origin, requests, done: true }));
});
