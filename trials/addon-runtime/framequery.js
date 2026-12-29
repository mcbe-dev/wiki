import { BlockVolume, system, world } from '@minecraft/server';
import { findDoorMarker } from './find-marker.js';

const point = (x, y, z) => ({ x, y, z });
const array = p => [p.x, p.y, p.z];
const delta = (p, b) => [p.x - b.x, p.y - b.y, p.z - b.z];
const wait = ticks => new Promise(resolve => system.runTimeout(() => resolve(), ticks));
const log = row => console.warn('[framequery] ' + JSON.stringify(row));
let busy = false;
const tests = [
  ['origin', 0.5, 0, 0.5], ['top', 0.5, 1, 0.5], ['above', 0.5, 2, 0.5],
  ['east', 1.5, 0, 0.5], ['south', 0.5, 0, 1.5], ['corner', 1.5, 1, 1.5],
  ['west', -0.5, 0, 0.5], ['north', 0.5, 0, -0.5], ['below', 0.5, -1, 0.5],
  ['lowTouch', -0.125, 0, 0.5], ['lowCross', -0.0625, 0, 0.5], ['highCross', 1.0625, 0, 0.5],
  ['highTouch', 1.125, 0, 0.5], ['highEdge', 1, 0, 0.5], ['lowEdge', 0, 0, 0.5],
  ['downTouch', 0.5, -0.25, 0.5], ['downCross', 0.5, -0.125, 0.5],
  ['lowGap', -0.12890625, 0, 0.5], ['highGap', 1.12890625, 0, 0.5],
  ['farHalf', 1.625, 0, 0.5], ['pastHalf', 1.62890625, 0, 0.5],
  ['upGap', 0.5, 2.00390625, 0.5], ['downGap', 0.5, -0.25390625, 0.5],
  ['last', 0.5, 1.875, 0.5], ['far', 2.5, 0, 0.5], ['over', 0.5, 3, 0.5]
];
const posts = [['front', 0.5, 0, 0.5], ['neighbor', 1.5, 0, 0.5], ['lean', 1.25, 0, 0.5],
  ['under', 0.5, -1, 0.5], ['stacked', 0.5, 2, 0.5]];
const views = [
  ['zero', 0, 0, 0], ['delta', 0, 1, 0], ['size', 1, 2, 1], ['up', 1, 2, 1, 0, 1, 0],
  ['back', 0, -1, 0, 0, 1, 0], ['neg', -1, -2, -1], ['half', 0.5, 0.5, 0.5],
  ['tiny', 0.125, 0.125, 0.125], ['shift', 0, 1, 0, 0.5, 0, 0.5],
  ['left', -0.5, 1, 0], ['unit', 1, 1, 1], ['above', 0, 1, 0, 0, 1, 0]
];

async function measure(d, b, type, cases, scenario, reverse, player) {
  const at = (x, y, z) => point(x + b.x, y + b.y, z + b.z);
  const ids = new Map(), actors = [];
  const key = actor => actor && ids.get(actor.id);
  const names = list => list.map(key).filter(Boolean).sort();
  const snapshot = (query, data) => log({ scenario, reverse, query, ...data });
  try {
    for (const [tag, x, y, z] of reverse ? [...cases].reverse() : cases) {
      const actor = d.spawnEntity(type, at(x, y, z));
      ids.set(actor.id, tag);
      actors.push(actor);
    }
    await wait(5);
    const box = new BlockVolume(b, at(0, 1, 0));
    snapshot('shape', { base: array(b), type, span: array(box.getSpan()),
      actors: actors.map(a => {
        const bounds = a.getAABB();
        return [key(a), delta(a.location, b), delta(bounds.center, b), array(bounds.extent)];
      }) });
    for (const [name, x, y, z, dx = 0, dy = 0, dz = 0] of views) {
      const found = d.getEntities({ location: at(dx, dy, dz), volume: point(x, y, z), type });
      snapshot(name, { offset: [dx, dy, dz], volume: [x, y, z], hits: names(found), first: key(found[0]) ?? null });
    }
    for (const [name, x] of [['fraction', 0.5], ['belowZero', -0.25]]) {
      snapshot(name, { offset: [x, 0, 0], hits: names(d.getEntitiesAtBlockLocation(at(x, 0, 0))) });
    }
    for (const y of [0, 1]) snapshot('block' + y, { hits: names(d.getEntitiesAtBlockLocation(at(0, y, 0))),
      unique: key(findDoorMarker(d, at(0, y, 0), y, type)) ?? null });
    if (scenario === 'door' && player) {
      const hit = v => names(d.getEntities({ location: b, volume: point(...v), type })).length;
      const chosen = findDoorMarker(d, b, 0, type);
      const caption = 'volume 1,2,1 = ' + hit([1, 2, 1]) + '    0,1,0 = ' + hit([0, 1, 0]);
      player.onScreenDisplay.setActionBar(caption);
      await wait(65);
      if (chosen) {
        chosen.nameTag = 'Only anchor';
        player.onScreenDisplay.setActionBar('Block queries + anchor filter = 1');
      }
      await wait(75);
    }
  } finally {
    for (const a of actors) if (a.isValid) a.remove();
    await wait(2);
  }
}

system.afterEvents.scriptEventReceive.subscribe(async e => {
  if (e.id !== 'aw:frame' || e.message !== 'run' || busy) return;
  const server = e.sourceType === 'Server', player = e.sourceEntity;
  if (!server && player?.typeId !== 'minecraft:player') return;
  const d = world.getDimension('overworld');
  let area = false;
  busy = true;
  try {
    if (server) {
      area = !!d.runCommand('tickingarea add circle 0 64 0 2 aw_frame true').successCount;
      if (!area) throw Error('ticking area');
    } else player.teleport(point(5.5, 66.5, -2.5), { rotation: { x: 1, y: 22 } });
    await wait(36);
    const b = point(2, 65, 3);
    for (const reverse of [false, true]) {
      for (const [name, base] of [['positive', b], ['negative', point(-5, 65, -7)]]) {
        await measure(d, base, 'aw:frame_pin', tests, name, reverse);
      }
      await measure(d, b, 'aw:frame_post', posts, 'wide', reverse);
      await measure(d, b, 'aw:frame_post', posts.filter(c => c[0] !== 'front'), 'absent', reverse);
      await measure(d, b, 'aw:frame_post', [...posts, ['double', 0.5, 1, 0.5]], 'double', reverse);
    }
    await measure(d, b, 'aw:frame_post', posts.filter(c => ['front', 'neighbor', 'stacked'].includes(c[0])),
      'door', false, player);
    log({ done: true });
  } catch (err) {
    log({ failure: String(err), stack: err.stack });
  } finally {
    if (area) d.runCommand('tickingarea remove aw_frame');
    busy = false;
  }
});
