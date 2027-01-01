// Disposable worlds only. Coordinates deliberately separated by four blocks.
import { BlockPermutation, Player, system } from '@minecraft/server';
import { faces, readPolicy, readLinks } from './ports.js';

const centers = ['free', 'none', 'all', 'wood', 'north', 'sides', 'blind'];
const pages = {
  plain: ['minecraft:air', 'minecraft:stone'],
  fences: ['minecraft:oak_fence', 'minecraft:nether_brick_fence'],
  panes: ['minecraft:glass_pane', 'minecraft:iron_bars'],
  walls: ['minecraft:cobblestone_wall', 'joint:free'],
  custom: ['joint:all', 'same'],
};
const steps = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
const log = (type, info) =>
  console.warn('AW joint ' + JSON.stringify({ stage: 'survey', type, tick: system.currentTick, ...info }));
const api = (read) => {
  try {
    const v = read();
    return v === undefined ? 'undefined' : v;
  } catch (e) {
    return String(e).split('\n')[0];
  }
};
const fields = (b) =>
  Object.fromEntries(
    ['minecraft:connection_rule', 'minecraft:connection', 'minecraft:map_color', 'joint:ports'].map((k) => [
      k,
      [api(() => b.hasComponent(k)), api(() => b.getComponent(k)?.typeId)],
    ]),
  );
function inspect(block) {
  const p = block.permutation;
  const base = BlockPermutation.resolve(block.typeId);
  return {
    block: block.typeId,
    placedStates: p.getAllStates(),
    north: api(() => p.getState('minecraft:connection_north')),
    ruleState: api(() => p.getState('minecraft:connection_rule')),
    tags: p.getTags().sort(),
    baseTags: base.getTags().sort(),
    viaTags: readPolicy(p) ?? null,
    viaBase: readPolicy(base) ?? null,
    fields: fields(block),
    components: api(() =>
      block
        .getComponents()
        .map((c) => c.typeId)
        .sort(),
    ),
    ports: api(() => block.getComponent('joint:ports')?.customComponentParameters.params),
  };
}
const bits = (values) =>
  values
    .map((v) =>
      v === true
        ? '1'
        : v === false
          ? '0'
          : v === 'short'
            ? 's'
            : v === 'tall'
              ? 't'
              : v === 'none'
                ? 'n'
                : '?',
    )
    .join('');
const held = new Map();
function at(dim, x, z) {
  const b = dim.getBlock({ x, y: 90, z });
  if (!b) throw Error('Not loaded');
  return b;
}
function key(b) {
  return b.x + ',' + b.z;
}
function pair(dim, row, index, neighbor) {
  const x = (index - 3) * 4,
    z = row ? 2 : -2;
  const id = 'joint:' + centers[index];
  const type = neighbor === 'same' ? id : neighbor;
  return {
    row,
    index,
    id,
    type,
    center: at(dim, x, z),
    peers: steps.map(([dx, dz]) => at(dim, x + dx, z + dz)),
  };
}
function set(b, id) {
  b.setType(id);
  if (b.typeId !== id) throw Error('Type changed ' + id);
  if (id !== 'minecraft:air') held.set(key(b), id);
}
function clear(pairs) {
  const all = pairs.flatMap((q) => [q.center, ...q.peers]);
  for (const b of all) if (!b.isAir && held.get(key(b)) !== b.typeId) throw Error('Area occupied');
  for (const b of all) if (!b.isAir) set(b, 'minecraft:air');
  held.clear();
}
function place(pairs, reverse) {
  const inner = () => {
    for (const p of pairs) set(p.center, p.id);
  };
  const outer = () => {
    for (const p of pairs) for (const b of p.peers) set(b, p.type);
  };
  if (reverse) {
    outer();
    inner();
  } else {
    inner();
    outer();
  }
}
function survey(pairs, page, reverse, tick) {
  const delay = system.currentTick - tick;
  for (const row of [0, 1]) {
    const group = pairs.filter((p) => p.row === row);
    const rows = group.map(({ id, type, center, peers }) => {
      if (center.typeId !== id || peers.some((p) => p.typeId !== type)) throw Error('Missing pair');
      const own = bits(readLinks(center.permutation));
      const back = bits(
        peers.map((b, i) => {
          const s = b.permutation.getAllStates(),
            face = faces[(i + 2) % 4];
          return s['minecraft:connection_' + face] ?? s['wall_connection_type_' + face];
        }),
      );
      return [own, back];
    });
    log('states', { page, reverse, row, delay, neighbor: pages[page][row], rows });
    if (delay === 5 && !reverse) {
      const sample = group[0].peers.map((p) => p.permutation.getAllStates());
      log('peer', { page, row, neighbor: group[0].type, sample });
      if (page === 'plain' && row === 0) for (const g of group) log('access', inspect(g.center));
      if (page === 'fences' && row === 0) log('access', inspect(group[2].peers[0]));
    }
  }
}
let current;
system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: p }) => {
  if (id !== 'joint:run' || !(p instanceof Player) || p.dimension.id !== 'minecraft:overworld' || current)
    return;
  const [page, mode] = message.trim().split(' ');
  if (!Object.prototype.hasOwnProperty.call(pages, page)) return;
  try {
    const pairs = pages[page].flatMap((neighbor, row) =>
      centers.map((_, i) => pair(p.dimension, row, i, neighbor)),
    );
    clear(pairs);
    current = { pairs, page, reverse: mode === 'reverse', start: system.currentTick };
  } catch (e) {
    log('error', { page, detail: String(e) });
  }
});
system.runInterval(() => {
  if (!current) return;
  const { pairs, page, reverse, start } = current;
  const delta = system.currentTick - start;
  if (delta < 3) return;
  try {
    if (!current.placed) {
      place(pairs, reverse);
      current.placed = system.currentTick;
    }
    const delay = system.currentTick - current.placed;
    if ([0, 1, 5, 20].includes(delay)) survey(pairs, page, reverse, current.placed);
    if (delay >= 20) {
      log('end', { page, reverse });
      current = null;
    }
  } catch (e) {
    log('error', { page, reverse, detail: String(e) });
    current = null;
  }
}, 1);
