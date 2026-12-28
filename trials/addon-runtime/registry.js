import { system, world } from '@minecraft/server';

const role = /** @type {{role?: string}} */ (/*CONFIG*/{}).role;
const events = system.afterEvents.scriptEventReceive;
const log = fields => console.warn('[registry] ' + JSON.stringify({ role, tick: system.currentTick, ...fields }));
const send = (action, obj) => system.sendScriptEvent('awbus:' + action, JSON.stringify(obj));
function decode(message) {
  try { return JSON.parse(message); } catch { return null; }
}

if (role === 'offer') {
  events.subscribe(e => {
    if (e.id !== 'awbus:query') return;
    const req = decode(e.message);
    if (req?.v !== 1 || typeof req.nonce !== 'string') return;
    log({ query: req.nonce, source: e.sourceType });
    const reply = { v: 1, nonce: req.nonce, pack: 'mill', revision: 2, feature: 'grind' };
    if (req.delay) {
      system.runTimeout(() => send('reply', reply), 12);
    } else {
      send('reply', { ...reply, v: 2 });
      send('reply', { ...reply, nonce: 'stale' });
      send('reply', reply);
      send('reply', reply);
    }
  }, { namespaces: ['awbus'] });
}

if (role === 'ask') {
  const pending = new Map();
  events.subscribe(e => {
    if (e.id !== 'awbus:reply') return;
    const r = decode(e.message);
    const found = pending.get(r?.nonce);
    let result;
    if (r?.v !== 1 || typeof r.pack !== 'string' || !Number.isInteger(r.revision) ||
        typeof r.feature !== 'string') result = 'invalid';
    else if (!found) result = 'unknown';
    else if (found.has(r.pack)) result = 'duplicate';
    else {
      found.set(r.pack, [r.revision, r.feature]);
      result = 'accepted';
    }
    log({ reply: r?.nonce, result, source: e.sourceType,
      entity: !!e.sourceEntity, block: !!e.sourceBlock, initiator: !!e.initiator });
  }, { namespaces: ['awbus'] });

  function ask(nonce, delay) {
    const found = new Map();
    pending.set(nonce, found);
    log({ sent: nonce });
    send('query', { v: 1, nonce, delay });
    system.runTimeout(() => {
      pending.delete(nonce);
      log({ closed: nonce, found: [...found] });
    }, 8);
  }

  const counts = {};
  const track = name => e => {
    if (!['coop:test', 'Coop:test', 'coop:sub:test', 'coop:sub.test', 'bee:test', 'coop:'].includes(e.id)) return;
    const key = e.message + '/' + e.id;
    (counts[key] ??= []).push(name);
  };
  for (const ns of ['coop', 'Coop', 'coop:sub', 'bee']) events.subscribe(track(ns), { namespaces: [ns] });
  events.subscribe(track('all'));
  events.subscribe(track('empty'), { namespaces: [] });
  for (const [first, last] of [['coop', 'bee'], ['bee', 'coop']]) {
    const fn = track('first-' + first);
    events.subscribe(fn, { namespaces: [first] });
    events.subscribe(fn, { namespaces: [last] });
  }
  function routes() {
    const dim = world.getDimension('overworld');
    for (const id of ['coop:test', 'Coop:test', 'coop:sub:test', 'coop:sub.test', 'bee:test', 'coop:']) {
      for (const via of ['api', 'cmd']) {
        try {
          if (via === 'api') system.sendScriptEvent(id, via);
          else dim.runCommand('scriptevent ' + id + ' ' + via);
          log({ via, id, sent: true });
        } catch (err) { log({ via, id, error: err.name }); }
      }
    }
    system.runTimeout(() => {
      for (const [key, labels] of Object.entries(counts)) log({ key, labels });
    }, 16);
  }

  events.subscribe(e => {
    if (!e.id.startsWith('awsize:')) return;
    log({ received: e.id, chars: e.message.length, end: e.message.slice(-2) });
  });
  function sizes() {
    const dim = world.getDimension('overworld');
    const tests = { a2048: 'a'.repeat(2048), a2049: 'a'.repeat(2049),
      k2048: '가'.repeat(682) + 'aa', k2049: '가'.repeat(683) };
    for (const [key, msg] of Object.entries(tests)) {
      for (const via of ['api', 'cmd']) {
        const id = 'awsize:' + via + key;
        try {
          if (via === 'api') system.sendScriptEvent(id, msg);
          else dim.runCommand('scriptevent ' + id + ' ' + msg);
          log({ size: id, sent: true });
        } catch (err) { log({ size: id, error: err.name }); }
      }
    }
  }

  let started = false;
  events.subscribe(e => {
    if (e.id !== 'aw:registry' || e.message !== 'start' || started) return;
    started = true;
    log({ start: true, source: e.sourceType, entity: !!e.sourceEntity });
    ask('now', false);
    ask('late', true);
    system.runTimeout(routes, 20);
    system.runTimeout(sizes, 42);
    system.runTimeout(() => log({ done: true }), 60);
  });
}
