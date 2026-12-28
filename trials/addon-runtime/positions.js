import { MolangVariableMap, system } from '@minecraft/server';

function emitAt(dimension, pos) {
  const vars = new MolangVariableMap();
  vars.setFloat('variable.wx', pos.x);
  vars.setFloat('variable.wy', pos.y);
  vars.setFloat('variable.wz', pos.z);
  dimension.spawnParticle('aw:mapped', pos, vars);
}

system.afterEvents.scriptEventReceive.subscribe(e => {
  if (e.id !== 'aw:position' || e.sourceEntity?.typeId !== 'minecraft:player') return;
  const dim = e.sourceEntity.dimension;
  const pos = e.message === 'zero' ? { x: 0, y: 0, z: 0 } : { x: 8, y: -48, z: 8 };
  dim.spawnParticle('aw:script', pos);
  emitAt(dim, pos);
});
