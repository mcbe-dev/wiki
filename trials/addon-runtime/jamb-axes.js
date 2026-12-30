import { system, world } from '@minecraft/server';
import './jamb-bench.js';
import { doorPair } from './jamb-pair.js';

// Use in the same empty fixture as the bench. Intentionally give the
// two halves different directions and hinges, then re-use its ray reader.
let busy = false;
const log = (op, v) =>
  console.warn('[jamb] ' + JSON.stringify({ op, t: system.currentTick, ...v }));
const sides = ['north', 'east', 'south', 'west'];
const cases = [];
for (const lower of sides)
  for (const upper of sides)
    for (const left of [false, true])
      for (const right of [false, true])
        for (const open of [false, true]) cases.push([lower, upper, left, right, open]);
system.afterEvents.scriptEventReceive.subscribe(({ id, sourceEntity: p, message }) => {
  if (
    id !== 'aw:axes' ||
    p?.typeId !== 'minecraft:player' ||
    p.dimension.id !== 'minecraft:overworld' ||
    busy
  )
    return;
  const input = message.trim();
  if (!['normal', 'reverse'].includes(input)) return;
  const work = cases.slice();
  if (input === 'reverse') work.reverse();
  const low = p.dimension.getBlock({ x: 0, y: -60, z: 0 }),
    high = low.above();
  if (low.typeId !== 'minecraft:wooden_door' || !doorPair(low)) return;
  let index = 0;
  busy = true;
  function next() {
    try {
      if (!work.length) {
        log('series', { input, count: index });
        busy = false;
        return;
      }
      const [a, b, c, d, open] = work.shift();
      for (const [block, dir, h] of [
        [low, a, c],
        [high, b, d],
      ]) {
        block.setPermutation(
          block.permutation
            .withState('minecraft:cardinal_direction', dir)
            .withState('door_hinge_bit', h)
            .withState('open_bit', open),
        );
      }
      log('axes', { input, index: ++index, wanted: [a, b, c, d, open] });
      system.runTimeout(() => p.runCommand('scriptevent aw:jamb read'), 3);
      system.runTimeout(next, 6);
    } catch (e) {
      busy = false;
      log('error', { error: String(e) });
    }
  }
  next();
});
