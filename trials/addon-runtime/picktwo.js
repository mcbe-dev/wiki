import { system, world } from '@minecraft/server';
import { ChestFormData } from './extensions/forms.js';
import { confirmPick } from './confirm-flow.js';

const held = new Set();
const options = new Map([[10, 'diamond'], [12, 'gold_ingot'], [14, 'emerald'], [16, 'iron_ingot']]);
const log = data => console.warn('[picktwo] ' + JSON.stringify({ tick: system.currentTick, ...data }));
const pause = ticks => new Promise(resume => system.runTimeout(() => resume(), ticks));
let attempt = 0;

function menu(page, picked) {
  const main = page === 'choose', form = new ChestFormData(main ? 'large' : 'small');
  const button = (index, text, item) => form.button(index, text, [], 'minecraft:' + item, 1, 0, false);
  if (main) {
    form.title('Select a sample');
    for (const [slot, key] of options) button(slot, 'Sample ' + slot, key);
    button(49, 'Exit', 'barrier');
    const frame = Array.from({ length: 6 }, (_, row) => Array.from({ length: 9 }, (_, col) => {
      const slot = 9 * row + col;
      return options.has(slot) || slot === 49 ? '_' : 'x';
    }).join(''));
    form.pattern(frame, { x: { itemName: '', texture: 'minecraft:gray_stained_glass_pane' } });
  } else {
    form.title('Confirm sample ' + picked);
    button(11, 'Confirm ' + picked, 'lime_wool');
    button(15, 'Back', 'red_wool');
  }
  return form;
}

async function open(p, mode) {
  const id = p.id, run = ++attempt;
  if (held.has(id)) { log({ run, mode, outcome: 'locked' }); return; }
  held.add(id);
  const valid = () => typeof p.isValid === 'function' ? p.isValid() : p.isValid;
  try {
    const policy = mode === 'safe' ? { delay: 1, retries: 3 } : { delay: Number(mode), retries: 0 };
    const result = await confirmPick({ ...policy, pause, valid, show: async (page, picked, index) => {
      log({ run, mode, page, picked, index, step: 'show' });
      const response = await menu(page, picked).show(p);
      log({ run, mode, page, index, step: 'answer', canceled: response.canceled,
        reason: response.cancelationReason ?? null, selection: response.selection ?? null });
      return response;
    } });
    log({ run, mode, ...result, done: true });
  } catch (err) { log({ run, mode, failure: String(err), stack: err.stack }); }
  finally { held.delete(id); }
}

system.afterEvents.scriptEventReceive.subscribe(e => {
  if (e.id !== 'aw:pick' || e.sourceEntity?.typeId !== 'minecraft:player') return;
  if (['0', '1', '10', 'safe'].includes(e.message)) open(e.sourceEntity, e.message);
  if (e.message === 'twice') {
    open(e.sourceEntity, 'safe');
    open(e.sourceEntity, 'safe');
  }
});

world.afterEvents.itemUse.subscribe(e => {
  if (e.itemStack?.typeId === 'minecraft:diamond_sword') open(e.source, 'safe');
});
