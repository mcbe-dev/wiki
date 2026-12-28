import * as mc from '@minecraft/server';

const { api, cancel, dual } = /*CONFIG*/{};
const { world, system } = mc;
const log = row => console.warn('[levels] ' + JSON.stringify({ api, ...row }));
const xyz = p => [p.x, p.y, p.z].map(v => +v.toFixed(5));
const hit = r => r ? [r.face, ...xyz(r.faceLocation)] : null;
const has = name => typeof world.beforeEvents?.[name]?.subscribe === 'function';
const leader = api === '2.12.0';
const seen = new Set();

function probe(e) {
  if (e.block.typeId !== 'aw:tile' || e.isFirstEvent === false) return;
  if (cancel) e.cancel = true;
  const t = system.currentTick;
  if (seen.has(t)) return;
  seen.add(t);
  const p = e.player;
  const row = { t, pos: xyz(e.block.location), first: e.isFirstEvent ?? null, face: e.blockFace,
    point: xyz(e.faceLocation), valid: typeof p.isValid, component: null };
  try {
    const props = e.block.getComponent('minecraft:dynamic_properties');
    row.component = typeof props?.get;
    if (props) row.own = props.get('aw:note') ?? null;
  } catch (error) {
    row.component = error.name;
  }
  if (api === '1.15.0' || api === '1.19.0' || api === '2.0.0' || leader) {
    const head = p.getHeadLocation();
    const eye = { ...p.location, y: p.location.y + 1.62 };
    const v = p.getViewDirection();
    const options = { maxDistance: 6 };
    row.head = xyz(head);
    row.eye = xyz(eye);
    row.dir = xyz(v);
    row.view = hit(p.getBlockFromViewDirection(options));
    row.ray = hit(p.dimension.getBlockFromRay(eye, v, options));
  }
  log(row);
}
try {
  const before = has('playerInteractWithBlock');
  if (before) world.beforeEvents.playerInteractWithBlock.subscribe(probe);
  log({ load: true, before, old: has('itemUseOn'), props: typeof mc.BlockDynamicPropertiesComponent });
} catch (error) {
  log({ load: false, error: String(error) });
}

if (dual) world.afterEvents.playerInteractWithBlock.subscribe(e => {
  if (e.block.typeId !== 'aw:tile') return;
  log({ after: system.currentTick, pos: xyz(e.block.location), face: e.blockFace,
    first: e.isFirstEvent, point: xyz(e.faceLocation), item: e.beforeItemStack?.typeId ?? null });
});

if (leader) system.afterEvents.scriptEventReceive.subscribe(e => {
  if (e.id !== 'aw:levels' || e.sourceEntity?.typeId !== 'minecraft:player') return;
  const player = /** @type {import('@minecraft/server').Player} */ (e.sourceEntity);
  const dim = player.dimension;
  if (e.message === 'start') {
    if (world.getDynamicProperty('aw:station')) return;
    const sites = [];
    for (const y of [64, -40]) for (const x of [3, -4]) for (const z of [3, -4]) sites.push({ x, y, z });
    if (!sites.every(pos => dim.getBlock(pos)?.isAir)) return;
    world.gameRules.sendCommandFeedback = false;
    world.setDynamicProperty('aw:station', true);
    for (const y of [63, -41]) dim.runCommand('fill -7 ' + y + ' -7 7 ' + y + ' 7 stone');
    for (const pos of sites) dim.getBlock(pos).setType('aw:tile');
    system.runTimeout(() => {
      for (const pos of sites) dim.getBlock(pos).getComponent('minecraft:dynamic_properties').set('aw:note', 42);
      log({ ready: sites.length });
    }, 4);
    return;
  }
  if (!world.getDynamicProperty('aw:station')) return;
  if (e.message === 'under') {
    for (const y of [64, -40]) {
      dim.runCommand('fill -7 ' + (y - 4) + ' -7 7 ' + (y - 4) + ' 7 stone');
      dim.runCommand('fill -7 ' + (y - 1) + ' -7 7 ' + (y - 1) + ' 7 air');
    }
    return;
  }
  const m = /^([0-7])([0-3])([udnsew])$/.exec(e.message);
  if (!m) return;
  const site = Number(m[1]), index = Number(m[2]), face = m[3];
  const x = site & 2 ? -4 : 3, z = site & 1 ? -4 : 3, y = site & 4 ? -40 : 64;
  const fx = index & 1 ? 0.75 : 0.25;
  const fz = index & 2 ? 0.75 : 0.25;
  const target = { x: x + (face === 'w' ? 0 : face === 'e' ? 1 : fx),
    y: y + (face === 'u' ? 1 : fz), z: z + (face === 'n' ? 0 : face === 's' ? 1 : fx) };
  if (face === 'u') target.z = z + fz;
  const from = { x: x + (face === 'w' ? -1.5 : face === 'e' ? 2.5 : 0.5), y,
    z: z + (face === 's' ? 2.5 : face === 'n' || face === 'u' ? -1.5 : 0.5) };
  if (face === 'd') {
    target.y = y;
    target.z = z + fz;
    from.y = y - 3;
  }
  const dx = target.x - from.x, dz = target.z - from.z;
  player.teleport(from, { rotation: {
    x: Math.atan2(from.y + 1.62 - target.y, Math.hypot(dx, dz)) * 180 / Math.PI,
    y: Math.atan2(-dx, dz) * 180 / Math.PI
  } });
  log({ aim: e.message, offset: [target.x - x, target.y - y, target.z - z] });
});
