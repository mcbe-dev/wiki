// Read-only observer for a fresh Creative calibration world.
import { Player, system, world } from '@minecraft/server';
import { install, partner } from './wickline.js';

function report(kind, data) {
  console.warn('AW-WICKLINE ' + JSON.stringify({ tick: system.currentTick, kind, ...data }));
}
install(report);

system.afterEvents.scriptEventReceive.subscribe(({ id, sourceEntity: p, message }) => {
  if (id !== 'aw:wickline' || !(p instanceof Player) || p.dimension.id !== 'minecraft:overworld') return;
  if (!/^[a-z0-9-]{1,24}$/.test(message)) return;
  const dim = p.dimension;
  const cell = (x, y = -47, z = 3) => dim.getBlock({ x, y, z });
  if (message === 'check') {
    for (let x = -6; x <= 15; x++) for (let y = -48; y <= -41; y++) {
      for (let z = -6; z <= 8; z++) if (!cell(x, y, z)?.isAir) {
        report('occupied-cell', { x, y, z });
        return;
      }
    }
    report('air', { volume: 22 * 8 * 15 });
    return;
  }
  const state = x => {
    const block = cell(x);
    if (!block) return null;
    return { type: block.typeId, states: block.permutation.getAllStates(), link: partner(block) ?? null };
  };
  const light = x => {
    const block = cell(x, -47, 2);
    return [block.getLightLevel(), block.getSkyLightLevel()];
  };
  report('sample', { case: message, source: state(0), lamp: state(8), other: state(12),
    lever: state(-1), power: cell(0)?.getRedstonePower() ?? null, light: [light(8),light(9),light(10)],
    links: world.getDynamicPropertyIds().filter(key => key.startsWith('aw:wickline_')).length });
});
