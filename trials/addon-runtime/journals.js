import { system, world } from '@minecraft/server';
import { snapshots, partition } from './snapshots.js';

const pause = () => new Promise(resolve => system.run(() => resolve()));
const log = item => console.warn('[journals] ' + JSON.stringify(item));
const sample = ['ok', 'missing', 'same', 'meta', 'both'];
const store = name => snapshots(world, 'awjournal_' + name, name === 'big' ? 24000 : 128);
const totals = label => log({ label, keys: world.getDynamicPropertyIds().length, bytes: world.getDynamicPropertyTotalByteCount() });
let busy = false;

function accounts(next) {
  const rows = new Map();
  for (let i = 0; i < 2000; i++) rows.set('u' + i, { xp: 10 * i, label: '광부⛏️', team: i % 5 });
  if (next) {
    rows.delete('u23');
    rows.set('u11', { xp: 9999 });
    rows.set('notes', '연구🌋'.repeat(7000));
  }
  return rows;
}
function tiny(rev) {
  return new Map([['sample', 'x'.repeat(340)], ['rev', rev]]);
}
function expect(yes, message) {
  if (!yes) throw Error(message);
}
async function commit(name, map, cut = false) {
  const job = store(name).write(map);
  const steps = [];
  for (const step of job) {
    steps.push(step);
    if (cut && step === 'part') break;
    await pause();
  }
  log({ write: name, cut, parts: steps.filter(s => s === 'part').length, removed: steps.filter(s => s === 'remove').length });
}

function observe(name, phase) {
  const r = store(name).read(), map = r.map;
  const match = map && (name === 'big' ? accounts(map.has('notes')) : tiny(map.get('rev')));
  const exact = !!map && JSON.stringify([...map]) === JSON.stringify([...match]);
  const record = { phase, name, status: r.status, issues: r.issues, generation: r.generation,
    slot: r.slot, pages: r.count, bytes: r.bytes, records: map?.size, exact,
    rev: map?.get('rev'), removed: name === 'big' && !map?.has('u23'),
    extra: map?.get('notes') === '연구🌋'.repeat(7000) };
  log(record);
  if (map) expect(exact, 'unexpected data ' + name);
  return record;
}

async function seed() {
  totals('empty');
  expect(!world.getDynamicPropertyIds().length, 'new trial world required');
  for (const [kind, value] of [['blank', ''], ['emoji', '별🌋'], ['flag', true], ['numeric', 23.5],
    ['vector', { x: 1, y: 2, z: 3 }], ['deleted', undefined]]) {
    world.setDynamicProperty('one', value);
    totals(kind);
  }
  world.setDynamicProperty('자료', '별🌋');
  totals('korean');
  world.setDynamicProperty('자료', undefined);
  totals('reset');
  const data = accounts(false), raw = JSON.stringify([...data]);
  let error;
  try { world.setDynamicProperty('flat', raw); } catch (err) { error = String(err).slice(0, 128); }
  log({ flat: partition(raw).bytes, error, present: world.getDynamicProperty('flat') !== undefined });
  expect(error, 'expected over-length rejection');
  const entries = [...data];
  for (const clear of [false, true]) {
    for (let n = 0; n < entries.length; n += 100) {
      world.setDynamicProperties(Object.fromEntries(entries.slice(n, n + 100).map(([k, v]) =>
        [k, clear ? undefined : JSON.stringify(v)])));
      await pause();
    }
    totals(clear ? 'cleared' : 'separate');
  }
  await commit('big', data);
  const first = observe('big', 'packed');
  totals('packed');
  expect(first.exact && first.generation === 1, 'first snapshot');
  await commit('big', accounts(true), true);
  observe('big', 'partial');
  for (const name of sample) {
    await commit(name, tiny(1));
    await commit(name, tiny(2));
    const prefix = 'awjournal_' + name + ':';
    if (name === 'missing' || name === 'both') world.setDynamicProperty(prefix + 'b:1', undefined);
    if (name === 'same') {
      const value = world.getDynamicProperty(prefix + 'b:1');
      const changed = value.replace('x', 'y');
      expect(changed !== value && changed.length === value.length, 'mutation');
      world.setDynamicProperty(prefix + 'b:1', changed);
    }
    if (name === 'meta') world.setDynamicProperty(prefix + 'b:head', '{');
    if (name === 'both') world.setDynamicProperty(prefix + 'a:0', undefined);
    observe(name, 'damaged');
  }
  return ['Packed ' + first.records, first.pages + ' pages + 1 header / ' + first.bytes + ' B'];
}
async function recover() {
  const before = observe('big', 'reopen');
  expect(before.generation === 1 && before.exact && !before.extra, 'initial fallback');
  const rows = sample.map(k => observe(k, 'reopen'));
  let refused = false;
  try { store('both').write(tiny(3)).next(); } catch (err) { refused = String(err).includes('no valid snapshot'); }
  log({ refused });
  expect(refused, 'overwrite refused');
  await commit('big', accounts(true));
  observe('big', 'repaired');
  totals('repaired');
  return ['Fallback ' + rows.filter(r => r.status === 'fallback').length + ' / 5',
    'rev ' + rows.map(r => r.rev ?? '-').join('   ') + '   |   blocked ' + Number(refused)];
}

function verify() {
  const last = observe('big', 'final');
  expect(last.generation === 2 && last.exact && last.extra && last.removed, 'second reopen');
  return ['Restored ' + last.records, partition(store('big').read().map.get('notes')).bytes + ' B note / ' + last.pages + ' pages / ' + last.bytes + ' bytes'];
}

system.afterEvents.scriptEventReceive.subscribe(async e => {
  if (e.id !== 'aw:ledger' || busy || !['run', 'read', 'verify'].includes(e.message)) return;
  const p = e.sourceEntity;
  if (e.sourceType !== 'Server' && p?.typeId !== 'minecraft:player') return;
  busy = true;
  try {
    const [title, subtitle] = await ({ run: seed, read: recover, verify })[e.message]();
    if (p) p.onScreenDisplay.setTitle(title, { subtitle, fadeInDuration: 0, stayDuration: 200, fadeOutDuration: 10 });
  } catch (err) { log({ failure: String(err), stack: err.stack }); }
  finally { busy = false; log({ done: true, mode: e.message }); }
});
