import { world, system, BlockPermutation } from '@minecraft/server';
let job,
  active = [],
  queue = [],
  owner;
const cases = [
  'wagon 0.28',
  'loose 0.28',
  'light 0.28',
  'regular 0.28',
  'vanilla 0.28',
  'low 0.28',
  'tall 0.28',
  'sensor 0.28',
  'paint 0.28',
  'runner 0.28',
  'wagon 0.28 0 lower',
  'wagon 0.28 0.0299',
  'wagon 0.28 0.03',
  'wagon 0.28 0.0301',
  'wagon 0.28 -0.0299',
  'wagon 0.28 -0.03',
  'wagon 0.28 -0.0301',
  'wagon 0.28 0.3',
  'wagon 0.5 0.1',
  'light 0.5 0.1',
  'regular 0.5 0.1',
  'vanilla 0.5 0.1',
  'runner 0.5 0.1',
  'wagon 0.5 0.1 level',
  'wagon 0.5 0.1 clear',
  'runner 0.5 0 cut',
];

const rayHeights = [0.08, 0.18, 0.28, 0.37, 0.46, 0.55, 0.66, 0.78, 0.9, 1, 1.1, 1.18, 1.28];
function rays(e) {
  if (!e?.isValid) return null;
  const { x, y, z } = e.location;
  return rayHeights
    .map(
      (h) =>
        +e.dimension
          .getEntitiesFromRay(
            { x, y: base + h, z: z + 2.75 },
            { x: 0, y: 0, z: -1 },
            { maxDistance: 3.75 },
          )
          .some((r) => r.entity.id === e.id),
    )
    .join('');
}
const base = -60;
const lines = [
  'rail',
  'golden_rail',
  'golden_rail',
  'activator_rail',
  'activator_rail',
  'detector_rail',
  'air',
];
const xs = [-9, -6, -3, 0, 3, 6, 9];
const at = (i, y = 0, z = 0.5) => ({ x: xs[i] + 0.5, y: base + y, z });
const out = (op, more = {}) =>
  console.warn('[sill] ' + JSON.stringify({ op, t: system.currentTick, ...more }));
const round = (x) => Math.round(x * 1000000) / 1000000;
function tracks(p) {
  const d = p.dimension;
  p.teleport({ x: 12.5, y: base, z: 10.5 });
  for (const cmd of [
    'gamerule dodaylightcycle false',
    'time set noon',
    'weather clear',
    'gamerule domobspawning false',
    'fill -11 -61 -11 11 -61 11 smooth_stone',
    'fill -11 -60 -11 11 -57 11 air',
  ])
    d.runCommand(cmd);
  for (const [i, k] of lines.entries()) {
    const on = i === 2 || i === 4;
    for (let z = -9; z <= 9; z++) {
      if (on) d.getBlock(at(i, -1, z)).setType('minecraft:redstone_block');
      if (k !== 'air')
        d.getBlock(at(i, 0, z)).setPermutation(
          BlockPermutation.resolve('minecraft:' + k, { rail_direction: 0 }),
        );
    }
  }
  d.runCommand('camera @a set minecraft:free pos -5.5 -58.7 4.5 rot 10 180');
  d.runCommand('hud @a hide all');
  d.runCommand('gamerule sendcommandfeedback false');
}
function clear(d) {
  for (const e of active) if (e.isValid) e.remove();
  active = [];
}
function read(e) {
  if (!e?.isValid) return null;
  const a = e.getAABB(),
    v = e.getVelocity(),
    l = e.location;
  return [
    l.y - base,
    a.center.y - a.extent.y - base,
    a.extent.y * 2,
    l.z,
    v.y,
    v.z,
    Number(e.isOnGround),
    Number(e.getProperty('aw:latched') ?? -1),
  ].map(round);
}
function states(d) {
  return lines.map((k, i) => {
    let b = d.getBlock(at(i));
    return [
      b.typeId.slice(10),
      b.permutation.getState('rail_direction'),
      b.permutation.getState('rail_data_bit'),
    ];
  });
}
function run(p, m) {
  const d = p.dimension;
  if (d.id !== 'minecraft:overworld') return;
  if (m === 'stop') {
    job = undefined;
    queue = [];
    clear(d);
    d.runCommand('camera @a clear');
    d.runCommand('hud @a reset');
    return;
  }
  if (m === 'pad') {
    for (let i = 0; i < 30; i++) out('pad', { s: '-'.repeat(156) });
    return;
  }
  if (job || (queue.length && !m.startsWith('next:'))) return;
  if (m.startsWith('next:')) m = m.slice(5);
  if (m === 'clear') {
    clear(d);
    return;
  }
  if (m === 'setup') {
    clear(d);
    tracks(p);
    out('tracks', { s: states(d) });
    return;
  }
  if (m === 'sweep') {
    owner = p;
    queue = cases.slice();
    out('series', { size: queue.length });
    return;
  }
  if (!cases.includes(m)) return;
  const [kind, h = '0.28', speed = '0', option = 'none'] = m.split(' ');
  clear(d);
  const all = lines.map((k, i) =>
    d.spawnEntity(kind === 'vanilla' ? 'minecraft:minecart' : 'aw:sill_' + kind, at(i, Number(h))),
  );
  active = all;
  if (Number(speed)) for (const e of all) e.applyImpulse({ x: 0, y: 0, z: Number(speed) });
  out('start', { m, s: states(d), rows: all.map(read) });
  job = { all, m, option, d, t: system.currentTick };
}
system.runInterval(() => {
  if (!job) {
    if (owner?.isValid && queue.length) run(owner, 'next:' + queue.shift());
    return;
  }
  const { d, all, m, option, t } = job,
    dt = system.currentTick - t;
  try {
    if (dt === 10 || (dt === 22 && option === 'cut'))
      out('rays', { m, dt, rayHeights, rays: all.map(rays) });
    if (dt <= 16 || [19, 20, 22, 30, 40].includes(dt)) out('read', { m, dt, rows: all.map(read) });
    if ((option === 'lower' && dt === 10) || (['level', 'clear'].includes(option) && dt >= 10)) {
      const ok = all.map(
        (e) =>
          e.isValid &&
          e.tryTeleport(
            { ...e.location, y: base + (option === 'lower' ? 0.05 : 0.5) },
            { keepVelocity: option !== 'clear' },
          ),
      );
      if (dt === 10) out('reset', { m, ok, rows: all.map(read) });
    }
    if (dt === 12 && option === 'cut') {
      for (let i = 0; i < 6; i++) d.getBlock(at(i)).setType('minecraft:air');
      out('cut', { m, s: states(d) });
    }
    if (dt === 40) {
      out('end', { m, s: states(d) });
      job = undefined;
      if (owner && !queue.length) {
        out('finished', { n: cases.length });
        run(owner, 'pad');
        owner = undefined;
      }
    }
  } catch (e) {
    out('error', { msg: String(e), stack: e.stack });
    job = undefined;
  }
}, 1);
system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: p }) => {
  if (id !== 'aw:sill' || p?.typeId !== 'minecraft:player') return;
  try {
    run(p, message.trim());
  } catch (e) {
    out('error', { msg: String(e), stack: e.stack });
  }
});
system.run(() => out('boot'));
