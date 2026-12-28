import { system, world } from '@minecraft/server';

const cfg = /*CONFIG*/{};
const log = x => console.warn('[ricofmt] ' + JSON.stringify(x));
const wait = n => new Promise(resolve => system.runTimeout(() => resolve(undefined), n));
let probe;
world.afterEvents.projectileHitEntity.subscribe(e => {
  if (probe && e.getEntityHit().entity?.id === probe.target.id) probe.result.contacts++;
});
world.afterEvents.entityHurt.subscribe(e => {
  if (probe && e.hurtEntity.id === probe.target.id) probe.result.hurt.push(e.damage);
});

async function tryShot(d, owner, fmt, type) {
  const name = type + '_' + fmt.replaceAll('.', '_');
  const result = { fmt, type, contacts: 0, hurt: [] };
  const target = d.spawnEntity('aw:fmt_target', { x: 0.5, y: 69, z: 3.5 });
  let shot;
  probe = { target, result };
  try {
    try {
      shot = d.spawnEntity('aw:' + name, { x: 0.5, y: 69.8, z: 0.5 });
    } catch (err) {
      result.spawn = err.name;
      return;
    }
    const c = shot.getComponent('minecraft:projectile');
    result.spawn = !!c;
    if (!c) return;
    c.owner = owner;
    c.shoot({ x: 0, y: 0, z: 1 }, { uncertainty: 0 });
    await wait(7);
    result.health = target.getComponent('minecraft:health').currentValue;
  } finally {
    probe = undefined;
    if (target.isValid) target.remove();
    if (shot?.isValid) shot.remove();
    log(result);
  }
}
system.afterEvents.scriptEventReceive.subscribe(async e => {
  if (e.id !== 'aw:ricofmt' || e.message !== 'start') return;
  if (e.sourceType !== 'Server' && e.sourceEntity?.typeId !== 'minecraft:player') return;
  const d = world.getDimension('overworld');
  const server = e.sourceType === 'Server';
  if (server && !d.runCommand('tickingarea add circle 0 69 0 1 aw_ric_fmt true').successCount) return;
  if (!server) {
    d.runCommand('fill -2 68 -6 2 68 -4 stone');
    e.sourceEntity.teleport({ x: 0.5, y: 69, z: -5.5 });
  }
  let owner;
  try {
    await wait(40);
    d.runCommand('fill -2 68 -2 2 68 8 stone');
    owner = d.spawnEntity('minecraft:armor_stand', { x: -1.5, y: 69, z: -1.5 });
    for (const fmt of cfg.formats) for (const type of cfg.variants) await tryShot(d, owner, fmt, type);
    log({ fmtDone: true });
  } catch (err) {
    log({ failure: String(err), stack: err.stack });
  } finally {
    if (owner?.isValid) owner.remove();
    if (server) d.runCommand('tickingarea remove aw_ric_fmt');
  }
});
