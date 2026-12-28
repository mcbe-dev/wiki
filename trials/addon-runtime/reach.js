import { system, world } from '@minecraft/server';

const cases = [[5, 0, 0], [3, 0, 4], [4, 0, 3], [-3, 0, -4], [4, 0, 4], [6, 0, 8], [4, 4, 4], [0, 5, 0], [3, 4, 0]];
const origin = { x: 0.5, y: 70.5, z: 0.5 };
function log(data) {
  console.warn('AW ' + JSON.stringify({ pack: 'reach', tick: system.currentTick, ...data }));
}
system.afterEvents.scriptEventReceive.subscribe(({ id, message: run }) => {
  if (id !== 'aw:reach' || !['1', '2'].includes(run)) return;
  const dim = world.getDimension('overworld');
  for (const [x, y, z] of run === '1' ? cases : [...cases].reverse()) {
    const pos = { x, y: 70 + y, z };
    const block = dim.getBlock(pos);
    if (!block?.isAir) throw Error('Expected air in a fresh flat world');
    const prev = block.permutation;
    try {
      block.setType('minecraft:stone');
      for (const scale of [1, 2]) {
        const k = scale / Math.hypot(x, y, z);
        const direction = { x: k * x, y: k * y, z: k * z };
        let hits = '', first;
        for (let i = 1; i <= 64; i++) {
          const hit = dim.getBlockFromRay(origin, direction, { maxDistance: i / 4 });
          if (hit && (hit.block.x !== x || hit.block.y !== pos.y || hit.block.z !== z)) throw Error('Unexpected obstacle');
          hits += hit ? '1' : '0';
          if (hit && !first) first = [i / 4, hit.face, hit.faceLocation];
        }
        log({ run, delta: [x, y, z], scale, hits, first });
      }
    } finally { block.setPermutation(prev); }
  }
  log({ run, done: true });
  world.sendMessage('AW reach done ' + run);
});
