import { system, world, ItemStack } from '@minecraft/server';
const names = [
  'plain',
  'original',
  'private',
  'privatepull',
  'owner',
  'ownerpull',
  'bothdry',
  'both',
];
const log = (op, data = {}) =>
  console.warn('[caddy] ' + JSON.stringify({ op, t: system.currentTick, ...data }));
const pad = () => {
  for (let i = 0; i < 24; i++) log('pad', { s: '-'.repeat(185) });
};
const loc = (i, z, y = -60) => ({ x: -10 + i * 3, y, z });
const center = (p) => ({ x: p.x + 0.5, y: p.y, z: p.z + 0.5 });
function box(v) {
  return v.getComponent('minecraft:inventory').container;
}
function count(container) {
  let c = 0;
  for (let i = 0; i < container.size; i++) {
    const t = container.getItem(i);
    if (!t) continue;
    if (t.typeId !== 'minecraft:iron_ingot' || t.nameTag !== 'Caddy probe')
      throw Error('Unexpected item');
    c += t.amount;
  }
  return c;
}
let busy = false;
function run(p) {
  if (busy) return;
  const d = p.dimension;
  const at = { x: 0, y: -60, z: 0 };
  if (
    d.id !== 'minecraft:overworld' ||
    d
      .getEntities({ location: at, maxDistance: 22 })
      .some(
        (a) => a.id !== p.id && (a.typeId === 'minecraft:item' || a.typeId.startsWith('aw:caddy_')),
      )
  )
    throw Error('Use an empty test world');
  busy = true;
  for (const cmd of [
    'gamerule sendcommandfeedback false',
    'gamerule domobspawning false',
    'gamerule dodaylightcycle false',
    'gamerule doentitydrops true',
    'time set noon',
    'weather clear',
    'fill -13 -61 -9 14 -61 9 smooth_stone',
  ])
    d.runCommand(cmd);
  p.teleport({ x: 0.5, y: -60, z: 8.5 }, { rotation: { x: 8, y: 180 } });
  const pack = () => {
    let it = new ItemStack('minecraft:iron_ingot', 5);
    it.nameTag = 'Caddy probe';
    return it;
  };
  const rows = names.map((k, i) => {
    let a = loc(i, -3),
      b = loc(i, 3);
    d.getBlock(a).setType('minecraft:hopper');
    const h = d.spawnEntity('aw:caddy_' + k, center({ ...a, y: -59 })),
      kill = d.spawnEntity('aw:caddy_' + k, center(b));
    let inv = h.getComponent('minecraft:inventory');
    box(h).setItem(13, pack());
    box(kill).setItem(13, pack());
    return { k, a, b, h, kill, flags: [inv.private, inv.restrictToOwner, inv.canBeSiphonedFrom] };
  });
  log('fixtures', { labels: names, flags: rows.map((e) => e.flags) });
  const start = system.currentTick;
  const handle = system.runInterval(() => {
    try {
      const dt = system.currentTick - start;
      if (dt === 10) {
        log('kill', {
          dt,
          initial: rows.map((e) => count(box(e.kill))),
          ok: rows.map((e) => e.kill.kill()),
        });
      }
      if ([1, 5, 10, 11, 20, 30, 50, 90, 130, 180].includes(dt)) {
        let items = d
          .getEntities({ type: 'minecraft:item', location: at, maxDistance: 24 })
          .map((e) => ({ v: e.location, it: e.getComponent('minecraft:item')?.itemStack }))
          .filter(({ it }) => it?.nameTag === 'Caddy probe');
        let samples = rows.map(({ h, a, b, kill }) => {
          let found = items.filter(
            ({ v }) => Math.abs(v.x - b.x - 0.5) < 1.5 && Math.abs(v.z - b.z - 0.5) < 1.5,
          );
          return [
            count(box(h)),
            count(box(d.getBlock(a))),
            Math.round(h.location.y * 1000) / 1000,
            +kill.isValid,
            found.reduce((s, { it }) => s + it.amount, 0),
          ];
        });
        log('bench', { dt, samples, dropped: items.reduce((s, { it }) => s + it.amount, 0) });
      }
      if (dt >= 180) {
        system.clearRun(handle);
        log('done');
        pad();
      }
    } catch (e) {
      system.clearRun(handle);
      log('error', { msg: String(e) });
      pad();
    }
  }, 1);
}
system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: p }) => {
  if (id !== 'aw:caddy' || p?.typeId !== 'minecraft:player') return;
  try {
    if (message.trim() === 'bench') run(p);
    if (message.trim() === 'pad') pad();
  } catch (e) {
    log('error', { msg: String(e) });
    pad();
  }
});
system.run(() => log('boot'));
