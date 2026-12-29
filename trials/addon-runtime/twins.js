import { system, world } from '@minecraft/server';

const chest = id => id === 'minecraft:chest' || id === 'minecraft:trapped_chest';
const unknown = reason => ({ status: 'unknown', reason });

// Every remaining half with just one neighbor must pair with that neighbor.
// Refuse the entire group if any vertices remain unresolved.
export function forcedPartners(edges) {
  const left = new Set(edges.keys());
  const matches = [];
  while (left.size) {
    let forced;
    for (const i of left) {
      const choices = edges[i].filter(j => left.has(j));
      if (!choices.length) return;
      if (choices.length === 1) {
        forced = [i, choices[0]];
        break;
      }
    }
    if (!forced) return;
    const [a, b] = forced;
    matches[a] = b;
    matches[b] = a;
    left.delete(a);
    left.delete(b);
  }
  return matches;
}

// Assumes every 54-slot half shares storage with one horizontal,
// immediately adjacent 54-slot half of its own type. For display only.
export function tracePair(origin, read) {
  const self = read(origin);
  if (!self || !chest(self.type)) return unknown('missing');
  if (![27, 54].includes(self.size)) return unknown('state');
  const cells = [origin], edges = [];
  const key = pos => pos.x + ',' + pos.z;
  const index = new Map([[key(origin), 0]]);
  const seen = new Map([[key(origin), self]]);
  for (const pos of cells) {
    const adjacent = [];
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const p = { x: pos.x + dx, y: pos.y, z: pos.z + dz };
      const k = key(p);
      if (!seen.has(k)) seen.set(k, read(p));
      const next = seen.get(k);
      if (!next) return unknown('unloaded');
      if (next.type !== self.type || next.size === 27) continue;
      if (next.size !== 54) return unknown('state');
      if (self.size === 27) continue;
      if (!index.has(k)) {
        if (cells.length === 16) return unknown('limit');
        index.set(k, cells.length);
        cells.push(p);
      }
      adjacent.push(index.get(k));
    }
    edges.push(adjacent);
  }
  if (self.size === 27) return { status: 'single', self };
  const pairs = forcedPartners(edges);
  if (!pairs) return unknown('unresolved');
  return { status: 'pair', self, partner: cells[pairs[0]], group: cells.map(key) };
}

export function sample(dimension, position) {
  try {
    if (!dimension.isChunkLoaded(position)) return;
    const block = dimension.getBlock(position);
    if (!block?.isValid) return;
    const type = block.typeId;
    if (!chest(type)) return { type };
    const bag = block.getComponent('minecraft:inventory')?.container;
    if (!bag?.isValid) return;
    return { type, face: block.permutation.getState('minecraft:cardinal_direction'), size: bag.size };
  } catch {
    return;
  }
}

const coords = v => [v.x, v.y, v.z].join(' ');
const pending = new Map();
world.beforeEvents.playerInteractWithBlock.subscribe(event => {
  if (event.itemStack?.typeId !== 'aw:twin_key' || !chest(event.block.typeId)) return;
  event.cancel = true;
  if (!event.isFirstEvent) return;
  const player = event.player, id = player.id;
  const d = event.block.dimension, origin = event.block.location;
  const scan = () => tracePair(origin, pos => sample(d, pos));
  const first = scan();
  const ticket = {};
  pending.set(id, ticket);
  system.runTimeout(() => {
    if (pending.get(id) !== ticket) return;
    pending.delete(id);
    if (!player.isValid || player.dimension.id !== d.id) return;
    const last = scan();
    const status = JSON.stringify(first) === JSON.stringify(last) ? last.status : 'unknown';
    const suffix = status === 'pair' ? '   ' + coords(origin) + '  ↔  ' + coords(last.partner)
      : status === 'single' ? '   ' + coords(origin) : '';
    player.onScreenDisplay.setActionBar({ rawtext: [{ translate: 'aw.twins.' + status }, { text: suffix }] });
  }, 3);
});
