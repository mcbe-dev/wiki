import { system, world } from '@minecraft/server';
import { rows, stage } from './cases.js';

// Lab only. One player starts a short interval. Results stay on the screen
// until the next run or the cleanup command.
const cast = new Map();
const demo = stage === 'use';
const tag = 'cooldown';
let run, slot;
const tick = () => system.currentTick - run.start;
const note = (kind, data) =>
  console.warn('AW chime ' + JSON.stringify({ stage, label: run.label, kind, ...data }));

world.afterEvents.dataDrivenEntityTrigger.subscribe(({ entity, eventId }) => {
  if (slot === undefined || !eventId.startsWith('chime:')) return;
  const row = cast.get(entity.id);
  if (!row) return;
  const id = eventId.slice(6);
  row.events.push([tick(), id, entity.hasTag(tag)]);
  if (id === 'a' || id === 'b' || id === 'release') row.hits++;
});

function purge() {
  for (const r of cast.values()) if (r.actor.isValid) r.actor.remove();
  cast.clear();
}
function spawn(p, spec, i) {
  const { id } = spec;
  const col = demo ? i - 0.5 : (i % 6) - 2.5;
  const row = demo ? 0 : 1.5 - Math.floor(i / 6);
  const pos = { x: 0.5 + col * (demo ? 3 : 2.45), y: 94 + row * 1.85, z: 0.5 };
  try {
    const actor = p.dimension.spawnEntity('chime:' + id, pos);
    if (!demo) actor.addTag(tag);
    const r = {
      actor,
      spec,
      hits: 0,
      events: [],
      requests: [],
      tags: [[0, actor.hasTag(tag)]],
      drops: [],
      lamp: [],
    };
    cast.set(actor.id, r);
  } catch (e) {
    note('missing', { id, error: String(e).split('\n')[0] });
  }
}
function read(r, dt) {
  const e = r.actor;
  const state = e.hasTag(tag);
  if (r.tags.at(-1)[1] !== state) r.tags.push([dt, state]);
  if (!demo && !state) {
    r.drops.push(dt);
    e.addTag(tag);
  } else if (demo) {
    const busy = e.getProperty('chime:busy');
    if (!r.lamp.length || r.lamp.at(-1)[1] !== busy) r.lamp.push([dt, busy]);
  }
  for (const [at, name] of r.spec.plan ?? []) {
    if (dt !== at) continue;
    r.requests.push([dt, name]);
    e.triggerEvent('chime:' + name);
  }
}
function stop(ok) {
  system.clearRun(slot);
  slot = undefined;
  for (const r of cast.values()) {
    const { spec, actor, requests, hits, events, tags, drops, lamp } = r;
    if (!demo && actor.isValid) actor.setProperty('chime:n', Math.min(hits, 9));
    note('row', { id: spec.id, requests, hits, events, drops, ...(demo && { tags, lamp }) });
  }
  note('end', { ok, count: cast.size, elapsed: tick(), samples: run.samples, gaps: run.gaps });
}
function step() {
  const dt = tick();
  if (run.last + 1 !== dt) run.gaps.push([run.last, dt]);
  run.last = dt;
  run.samples++;
  try {
    for (const r of cast.values()) read(r, dt);
    if (dt >= 170) stop(true);
  } catch (e) {
    note('failure', { tick: dt, error: String(e) });
    stop(false);
  }
}
system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: p }) => {
  if (id !== 'chime:run' || p?.typeId !== 'minecraft:player' || slot !== undefined) return;
  if (!['first', 'again', 'clear'].includes(message)) return;
  purge();
  if (message === 'clear') return;
  run = { label: message, start: system.currentTick, samples: 0, last: 0, gaps: [] };
  note('begin', { start: run.start, total: rows.length });
  rows.forEach((s, i) => spawn(p, s, i));
  slot = system.runInterval(step, 1);
});
