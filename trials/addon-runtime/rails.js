import { BlockPermutation, system, world } from '@minecraft/server';

const sides = { east: [1, 0], north: [0, -1], west: [-1, 0], south: [0, 1] };
system.afterEvents.scriptEventReceive.subscribe(({ id, message }) => {
  if (id !== 'aw:rails') return;
  const dim = world.getDimension('overworld');
  const block = (x, z) => dim.getBlock({ x, y: -52, z });
  if (message === 'height') {
    const stands = dim.getEntities({ type: 'minecraft:armor_stand', location: { x: -2.5, y: -51, z: 0.5 }, maxDistance: 4 });
    console.warn('[rails] ' + JSON.stringify(stands.map(s => s.location)));
    return;
  }
  if (!['open', 'other', 'off', ...Object.keys(sides)].includes(message)) return;
  for (const [i, x] of [-6, -3, 0, 3, 6].entries()) {
    const type = i === 0 ? 'aw:single' : 'aw:pair';
    for (const [dx, dz] of Object.values(sides)) block(x + dx, dz).setType('minecraft:air');
    if (message === 'off') {
      block(x, 0).setType('minecraft:air');
      continue;
    }
    block(x, 0).setPermutation(BlockPermutation.resolve(type, { 'aw:turn': Math.max(0, i - 1) }));
    if (message === 'other') block(x + 1, 0).setType(i ? 'aw:single' : 'aw:pair');
    else if (sides[message]) {
      const [dx, dz] = sides[message];
      block(x + dx, dz).setType(type);
    }
  }
  console.warn('[rails] ' + message);
});
