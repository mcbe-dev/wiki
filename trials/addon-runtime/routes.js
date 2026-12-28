import { system, world } from '@minecraft/server';

const signal = system.afterEvents.scriptEventReceive;
const log = fields => console.warn('[routes] ' + JSON.stringify({ tick: system.currentTick, ...fields }));
const a = { namespaces: ['coop'] };
const b = { namespaces: ['bee'] };
const hits = [];
let active = false;
function note(label) {
  return e => {
    if (active && ['coop:test', 'bee:test'].includes(e.id)) hits.push([e.message, label, e.id]);
  };
}
const inside = note('inside');
const outside = note('outside');
const combined = note('combined');
signal.subscribe(inside, a);
signal.subscribe(outside, a);
signal.subscribe(combined, { namespaces: ['coop', 'bee'] });
function ping(message) {
  for (const id of ['coop:test', 'bee:test']) system.sendScriptEvent(id, message);
}

signal.subscribe(e => {
  if (!active || !e.id.startsWith('awlength:')) return;
  log({ receive: e.id, chars: e.message.length, end: e.message.slice(-2), source: e.sourceType });
});
function send(id, message) {
  try {
    const result = world.getDimension('overworld').runCommand('scriptevent ' + id + ' ' + message);
    log({ command: id, success: result.successCount });
  } catch (err) { log({ command: id, error: err.name }); }
}
signal.subscribe(e => {
  if (e.id !== 'aw:routes' || e.message !== 'go' || active) return;
  active = true;
  ping('before');
  system.runTimeout(() => system.sendScriptEvent('aw:filter', 'change'), 3);
  system.runTimeout(() => {
    signal.unsubscribe(outside);
    signal.subscribe(outside, b);
  }, 5);
  system.runTimeout(() => ping('after'), 8);
  system.runTimeout(() => {
    for (const hit of hits) log({ hit });
    for (const id of ['coop:sub:test', 'coop:sub.test', 'coop:']) send(id, 'ok');
    for (const n of [2047, 2048, 2049]) {
      send('awlength:a' + n, 'a'.repeat(n));
      send('awlength:k' + n, '가'.repeat(Math.floor(n / 3)) + 'a'.repeat(n % 3));
    }
  }, 13);
  system.runTimeout(() => log({ done: true }), 26);
});
signal.subscribe(e => {
  if (e.id !== 'aw:filter' || !active) return;
  signal.unsubscribe(inside);
  signal.subscribe(inside, b);
  log({ changed: true });
});
