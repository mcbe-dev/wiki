import { system, world } from '@minecraft/server';
import { ActionFormData } from '@minecraft/server-ui';

const cache = new Map();
function log(op, data = {}) {
  const line = 'AW ' + JSON.stringify({ pack: 'forms', tick: system.currentTick, op, ...data });
  console.warn(line);
  world.sendMessage(line);
}
function build(id) {
  const form = new ActionFormData().title('AW grid').body(id);
  if (id === 'mixed') {
    return form.header('H').button('01').label('L').button('02').divider().button('03').button('04');
  }
  for (let i = 1; i <= Number(id); i++) form.button(String(i).padStart(2, '0'));
  return form;
}
world.afterEvents.playerSpawn.subscribe(({ initialSpawn }) => {
  if (initialSpawn) log('ready');
});
system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: player }) => {
  if (id !== 'aw:form' || player?.typeId !== 'minecraft:player') return;
  const [mode, size, run] = message.split(' ');
  if (!['new', 'reuse'].includes(mode) || !['4', '30', '93', 'mixed'].includes(size)) return;
  const cached = mode === 'reuse' && cache.has(size);
  const form = cached ? cache.get(size) : build(size);
  if (mode === 'reuse') cache.set(size, form);
  const sample = { mode, size, run, cached };
  log('open', sample);
  form.show(player).then(r => log('answer', {
    ...sample, canceled: r.canceled, reason: r.cancelationReason, selection: r.selection
  })).catch(e => log('error', { ...sample, error: String(e) }));
});
