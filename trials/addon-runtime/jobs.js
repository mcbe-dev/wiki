import { system, world } from '@minecraft/server';
import { makeQueue } from './queue.js';

const lengths = [2048, 512, 384, 128];
const main = { x: 0, y: 64, z: 2 };
const pos = i => ({ x: i % 16 - 8, y: 64 + Math.floor(i / 256), z: 6 + Math.floor(i / 16) % 16 });
const starts = [0, 2048, 2560, 2944];
const colors = [
  ['stone', 'iron_block', 'gold_block', 'emerald_block'],
  ['andesite', 'copper_block', 'diamond_block', 'lapis_block']
];
const marker = i => ({ x: i % 8 - 4, y: 64 + Math.floor(i / 8), z: 4 });
const tick = () => system.currentTick;
const log = row => console.warn('[jobs] ' + JSON.stringify({ t: tick(), ...row }));
let active, round = 0;

function record(a) {
  const dt = tick() - a.start;
  const last = a.steps[a.steps.length - 1];
  if (last?.dt === dt) return last;
  const row = { dt, writes: [0, 0, 0, 0, 0, 0] };
  a.steps.push(row);
  return row;
}

function block(a, lane) {
  const i = a.count[lane];
  a.dim.getBlock(pos(starts[lane] + i)).setType(a.types[lane]);
  a.count[lane]++;
  record(a).writes[lane]++;
  return a.count[lane] === lengths[lane];
}

function input(a, manual) {
  const queued = tick() - a.start;
  const index = a.inputCount++;
  const handle = () => {
    a.dim.getBlock(marker(index)).setType(manual ? 'minecraft:emerald_block' : 'minecraft:iron_block');
    record(a).writes[manual ? 5 : 4]++;
    const applied = tick() - a.start;
    a.inputs.push({ index, manual, queued, applied, wait: applied - queued });
    return true;
  };
  a.queue.enqueue(0, handle);
}

world.beforeEvents.playerInteractWithBlock.subscribe(e => {
  const b = e.block;
  if (b.x !== main.x || b.y !== main.y || b.z !== main.z || b.typeId !== 'minecraft:gold_block') return;
  e.cancel = true;
  if (e.isFirstEvent && active?.queue && active.accept && active.inputCount < 48) input(active, true);
});

function* verify(a) {
  let errors = 0;
  for (let lane = 0; lane < 4; lane++) {
    for (let i = 0; i < lengths[lane]; i++) {
      if (a.dim.getBlock(pos(starts[lane] + i)).typeId !== a.types[lane]) errors++;
      if (i % 64 === 63) yield;
    }
  }
  for (const r of a.inputs) {
    if (a.dim.getBlock(marker(r.index)).typeId !== (r.manual ? 'minecraft:emerald_block' : 'minecraft:iron_block')) errors++;
  }
  for (const row of a.steps) log({ round: a.round, ...row });
  log({ round: a.round, done: a.policy, start: a.start, end: a.end, count: a.count, errors, inputs: a.inputs });
  active = undefined;
}

function finish(a) {
  a.accept = false;
  a.end = tick() - a.start;
  system.runJob(verify(a));
}

function* nativeLane(a, lane) {
  while (a.count[lane] < lengths[lane]) {
    block(a, lane);
    yield;
  }
  a.lanes++;
  if (a.lanes === 4) finish(a);
}

function start(dim, policy) {
  const native = policy.startsWith('native');
  const a = {
    dim, policy, round: ++round, start: tick(), types: colors[round % 2].map(c => 'minecraft:' + c),
    steps: [], count: [0, 0, 0, 0], inputs: [], inputCount: 0, accept: !native, lanes: 0,
    queue: native ? null : makeQueue(policy)
  };
  active = a;
  log({ round: a.round, begin: policy, types: a.types });
  const order = policy === 'nativeback' ? [3, 2, 1, 0] : [0, 1, 2, 3];
  if (native) {
    for (const lane of order) system.runJob(nativeLane(a, lane));
    return;
  }
  for (const lane of order) a.queue.enqueue(lane, () => block(a, lane));
  let turns = 0;
  const run = system.runInterval(() => {
    try {
      if (turns % 12 === 0 && turns < 144) input(a, false);
      turns++;
      a.queue.drain(16);
      if (a.queue.pending === 0) {
        system.clearRun(run);
        finish(a);
      }
    } catch (error) {
      log({ error: String(error), round: a.round });
      active = undefined;
      system.clearRun(run);
    }
  }, 1);
}

function cleanupProbe() {
  const state = [];
  for (const mode of ['ordinary', 'earlyReturn', 'earlyRelease', 'self', 'selfReturn', 'selfRelease', 'cooperate']) {
    const row = { mode, steps: 0, finally: 0, release: 0, held: true };
    state.push(row);
    const release = () => {
      if (!row.held) return;
      row.held = false;
      row.release++;
    };
    function* work() {
      try {
        for (let i = 0; i < 12; i++) {
          row.steps++;
          if (row.steps === 3) {
            if (mode === 'cooperate') return;
            if (mode.startsWith('self')) system.clearJob(job);
            if (mode === 'selfReturn') system.run(() => { row.returned = gen.return(undefined).done; });
            if (mode === 'selfRelease') release();
          }
          yield;
        }
      } finally {
        row.finally++;
        release();
      }
    }
    const gen = work();
    const job = system.runJob(gen);
    if (mode.startsWith('early')) system.clearJob(job);
    if (mode === 'earlyReturn') row.returned = gen.return(undefined).done;
    if (mode === 'earlyRelease') release();
  }
  system.runTimeout(() => {
    for (const cleanup of state) log({ cleanup });
    log({ cleaned: true });
    active = undefined;
  }, 25);
}

function cancelProbe() {
  let early = 0, self = 0, ordinary = 0;
  const finalized = [];
  let selfId;
  function* probe(mode) {
    try {
      for (let i = 0; i < 12; i++) {
        if (mode === 'early') early++;
        else if (mode === 'self') {
          self++;
          if (self === 3) system.clearJob(selfId);
        } else ordinary++;
        yield;
      }
    } finally {
      finalized.push(mode);
    }
  }
  const id = system.runJob(probe('early'));
  system.clearJob(id);
  selfId = system.runJob(probe('self'));
  const normal = system.runJob(probe('ordinary'));
  system.runTimeout(() => {
    log({ done: 'cancel', ids: [id, selfId, normal], early, self, ordinary, finalized });
    active = undefined;
  }, 25);
}

system.afterEvents.scriptEventReceive.subscribe(e => {
  if (active || e.id !== 'aw:jobs') return;
  if (e.message === 'clean') {
    active = {};
    cleanupProbe();
    return;
  }
  if (e.sourceEntity?.typeId !== 'minecraft:player') return;
  const p = e.sourceEntity, dim = p.dimension;
  if (e.message === 'start') {
    if (world.getDynamicProperty('aw:jobs') || !dim.getBlock(main)?.isAir) return;
    if (![pos(0), pos(3071)].every(v => dim.getBlock(v)?.isAir)) return;
    world.gameRules.sendCommandFeedback = false;
    dim.runCommand('fill -5 63 -2 5 63 5 stone');
    dim.getBlock(main).setType('minecraft:gold_block');
    p.teleport({ x: 0.5, y: 64, z: 0.5 }, { rotation: { x: 19, y: 0 } });
    world.setDynamicProperty('aw:jobs', true);
    log({ ready: true });
    return;
  }
  if (!world.getDynamicProperty('aw:jobs')) return;
  if (e.message === 'cancel') {
    active = {};
    cancelProbe();
  } else if (['fifo', 'priority', 'fair', 'native', 'nativeback'].includes(e.message)) {
    dim.runCommand('fill -4 64 4 3 69 4 air');
    start(dim, e.message);
  }
});
