// Disposable flat worlds. No inventory or environment change until the setup command.
import { EntityTypes, Player, system, world } from '@minecraft/server';

const send = (...row) => world.sendMessage('FI ' + JSON.stringify([system.currentTick, ...row]));
const versions = ['90', '99', '100', '110', 'now'];
const snap = x => Math.round(x * 10000) / 10000;
function sample(e) {
  const v = e.location;
  return [v.x, v.y, v.z, e.getRotation().y].map(snap);
}
world.afterEvents.playerSpawn.subscribe(({ player, initialSpawn }) => {
  if (initialSpawn) system.runTimeout(() => player.sendMessage('FI_LAB'), 16);
});
world.afterEvents.playerInteractWithBlock.subscribe(e => {
  if (e.beforeItemStack?.typeId !== 'finial:owl') return;
  send('use', e.player.getRotation().y, [e.block.x, e.block.y, e.block.z], e.beforeItemStack.amount);
});
world.afterEvents.entitySpawn.subscribe(({ entity: a }) => {
  if (a.typeId === 'finial:owl') send('spawn', sample(a));
});
function read(p) {
  const d = p.dimension;
  const all = d.getEntities({ type: 'finial:owl' }).map(sample).sort((a,b) => a[2] - b[2] || a[0] - b[0]);
  const bag = p.getComponent('minecraft:inventory').container;
  let count = 0;
  for (let i = 0; i < bag.size; i++) {
    const it = bag.getItem(i);
    if (it?.typeId === 'finial:owl') count += it.amount;
  }
  const drops = d.getEntities({ type: 'minecraft:item' })
    .map(e => e.getComponent('minecraft:item').itemStack)
    .filter(it => it.typeId === 'finial:owl').reduce((sum, it) => sum + it.amount, 0);
  for (let i = 0; i < all.length; i += 6) send('owl', ...all.slice(i, i + 6));
  send('counts', all.length, count, drops);
}
system.afterEvents.scriptEventReceive.subscribe(e => {
  const p = e.sourceEntity;
  if (e.id !== 'finial:lab' || !(p instanceof Player) || world.getAllPlayers().length !== 1) return;
  if (e.message === 'setup') {
    for (const c of ['difficulty peaceful', 'time set noon', 'weather clear', 'gamerule dodaylightcycle false',
      'gamerule sendcommandfeedback false', 'tp @s 0.5 -60 0.5 0 20', 'give @s finial:owl 16']) p.runCommand(c);
    for (const key of ['axis', 'body']) {
      send('versions', key, ...versions.map(v => !!EntityTypes.get('finial:' + key + v)));
    }
  } else if (e.message === 'read') read(p);
  else return;
  send('done', e.message);
});
