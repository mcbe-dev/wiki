// Single-player disposable flat worlds, with commands enabled.
import { EntityTypes, Player, system, world } from '@minecraft/server';

const send = (...row) => world.sendMessage('FI ' + JSON.stringify([system.currentTick, ...row]));
const wait = n => new Promise(resolve => system.runTimeout(() => resolve(undefined), n));
const cases = ['free', 'axis', 'body', 'held', 'fixed', 'latch', 'legacy', 'alternate'];
const round = n => Math.round(n * 10000) / 10000;
function sample(e) {
  const r = e.getRotation(), v = e.location;
  return [e.typeId.slice(7), ...[v.x, v.y, v.z, r.x, r.y].map(round)];
}
const list = d => d.getEntities({ families: ['finial_ornament'] });
function mark(d, key) {
  const rows = list(d).map(sample).sort((a, b) => a[3] - b[3] || a[1] - b[1]);
  for (let i = 0; i < rows.length; i += 5) send(key, ...rows.slice(i, i + 5));
  send('count', key, rows.length);
}
let active = false;
world.afterEvents.playerSpawn.subscribe(({ player, initialSpawn }) => {
  if (initialSpawn) system.runTimeout(() => player.sendMessage('FI_SURVEY'), 16);
});
world.afterEvents.playerInteractWithBlock.subscribe(e => {
  const v = e.beforeItemStack;
  if (v?.typeId.startsWith('finial:')) {
    const b = e.block;
    send('use', v.typeId.slice(7), round(e.player.getRotation().y), [b.x, b.y, b.z], e.blockFace, v.amount);
  }
});
world.afterEvents.entitySpawn.subscribe(({ entity: e }) => {
  if (!active && e.typeId.startsWith('finial:')) send('spawn', sample(e));
});
system.afterEvents.scriptEventReceive.subscribe(async e => {
  const p = e.sourceEntity;
  if (e.id !== 'finial:survey' || !(p instanceof Player) || world.getAllPlayers().length !== 1 || active) return;
  const d = p.dimension, key = e.message;
  const registered = cases.filter(k => EntityTypes.get('finial:' + k));
  active = true;
  try {
    if (key === 'setup') {
      for (const c of ['difficulty peaceful', 'time set noon', 'weather clear', 'gamerule dodaylightcycle false',
        'gamerule sendcommandfeedback false', 'tp @s 0.5 -60 0.5 0 20']) p.runCommand(c);
      send('registered', ...registered);
      for (const id of registered) p.runCommand('give @s finial:' + id + ' 8');
    } else if (key === 'grid') {
      if (list(d).length) return;
      for (const [i, id] of registered.entries()) {
        const a = d.spawnEntity('finial:' + id, { x: 1.5 + (i % 4) * 2, y: -60, z: 5.5 + Math.floor(i / 4) * 2 });
        a.setRotation({ x: 0, y: 32 });
      }
      send('order', ...registered);
      mark(d, 'immediate');
      await wait(35);
      mark(d, 'stable');
    } else if (key === 'clear') {
      for (const a of list(d)) a.remove();
    } else if (key.startsWith('yaw ')) {
      const yaw = Number(key.slice(4));
      if (!Number.isFinite(yaw) || Math.abs(yaw) > 180) return;
      for (const a of list(d)) a.setRotation({ x: 0, y: yaw });
      await wait(30);
      mark(d, key);
    } else if (key === 'read') mark(d, 'read');
    else return;
    send('done', key);
  } catch (err) { send('error', key, String(err).slice(0, 120)); }
  finally { active = false; }
});
