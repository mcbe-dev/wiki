import { system, world } from '@minecraft/server';
import { ActionFormData } from '@minecraft/server-ui';
import { charge, direction, windowAt, pan } from './logic.mjs';
import { trace } from './trace.js';

const id = 'dial:reader', key = 'dial:power', busy = new Set();
function state(p) {
  const raw = p.getDynamicProperty(key);
  if (typeof raw !== 'string') return { clip: 3, spare: 9 };
  return JSON.parse(raw);
}
function selected(p, slot) {
  return p.isValid && p.selectedSlotIndex === slot &&
    p.getComponent('minecraft:inventory')?.container?.getItem(slot)?.typeId === id;
}
function position(p) {
  return { x:Math.floor(p.location.x), z:Math.floor(p.location.z) };
}
async function show(p, form, slot, mode) {
  trace(p,'open',mode,slot);
  const r = await form.show(p);
  if (!p.isValid) return;
  trace(p,'response',mode,r.selection ?? r.cancelationReason ?? 'closed', p.selectedSlotIndex);
  if (!r.canceled && selected(p, slot)) return r.selection;
}
function status(p, text) {
  p.onScreenDisplay.setActionBar(text);
  p.sendMessage(text);
}
async function menu(p, slot) {
  if (!selected(p, slot) || busy.has(p.id)) return;
  const owner = p.id;
  busy.add(owner);
  try {
    const label = a => 'Cell ' + a.clip + '/8    Reserve ' + a.spare;
    const select = await show(p, new ActionFormData().title('Field dial').body(label(state(p)))
      .button('Inspect').button('Reload').button('Map   /   1 charge').button('Close'), slot, 'main');
    if (select === undefined || select > 2 || !selected(p,slot)) return;
    const activity = ['inspect','load','scan'][select];
    const st = charge(state(p), activity);
    if (select === 2 && !st.cost) { status(p,'Empty   /   Reload'); return; }
    if (st.amount || st.cost) p.setDynamicProperty(key, JSON.stringify({ clip:st.clip, spare:st.spare }));
    trace(p,activity,slot,st.clip,st.spare,st.amount);
    if (select !== 2) {
      status(p,(select === 0 ? 'Inspect' : 'Reload +' + st.amount) + '   /   ' + label(st));
      return;
    }
    const dim = p.dimension;
    let center = position(p);
    for (let i = 0; i < 12; i++) {
      if (!selected(p,slot) || p.dimension.id !== dim.id) return;
      const here = position(p), facing = direction(p.getRotation().y);
      const rows = windowAt(center,here,(x,z) => {
        try {
          return dim.isChunkLoaded({ x, y:Math.floor(p.location.y), z }) ? dim.getTopmostBlock({x,z})?.typeId : undefined;
        } catch { return undefined; }
      });
      trace(p,'frame',center.x,center.z,here.x,here.z,facing,rows);
      const body = rows.map(r => [...r].map(c => '§' + c + '█').join('') + '§r').join('\n');
      const form = new ActionFormData().title('N up   /   ' + center.x + ', ' + center.z + '   /   Face ' + facing)
        .body(body).button('East +4').button('West -4').button('North -4').button('South +4').button('Close');
      const next = await show(p,form,slot,'map');
      if (next === undefined || next > 3) return;
      center = pan(center,next);
    }
  } catch (error) {
    if (p.isValid) status(p,'Field dial unavailable');
    console.warn(String(error));
  } finally {
    busy.delete(owner);
  }
}
system.beforeEvents.startup.subscribe(({ itemComponentRegistry }) => {
  itemComponentRegistry.registerCustomComponent('dial:open', {
    onUse({ source:p }) {
      const slot = p.selectedSlotIndex;
      trace(p,'use',slot);
      system.run(() => menu(p,slot));
    }
  });
});
