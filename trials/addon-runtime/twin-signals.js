import { system, world } from '@minecraft/server';
import { ModalFormData } from '@minecraft/server-ui';

const diagnostic = false;
// The two channels exist only for this play session. Do not use real names in a diagnostic world.
const defaults = { amber: 'Pine', amberLevel: 2, blue: 'Lake', blueLevel: 8 };
/** @type {Map<string, typeof defaults>} */
const saved = new Map();
/** @type {Map<string, object>} */
const pending = new Map();

/** @param {unknown} rows */
export function decode(rows) {
  if (!Array.isArray(rows) || rows.length !== 7) return;
  const [header, amber, amberLevel, divider, label, blue, blueLevel] = rows;
  if (header != null || divider != null || label != null) return;
  for (const s of [amber, blue]) {
    if (typeof s !== 'string' || !/^[A-Za-z]{1,8}$/.test(s)) return;
  }
  for (const n of [amberLevel, blueLevel]) {
    if (!Number.isInteger(n) || n < 0 || n > 10) return;
  }
  return { amber, amberLevel, blue, blueLevel };
}

/** @param {typeof defaults} state @param {boolean} styled */
function editor(state, styled) {
  return new ModalFormData()
    .title(styled ? 'Twin Signals 7' : 'Signal Check')
    .header('Amber channel')
    .textField('Amber tag', 'A-Z', { defaultValue: state.amber })
    .slider('Amber', 0, 10, { defaultValue: state.amberLevel })
    .divider()
    .label('Blue channel')
    .textField('Blue tag', 'A-Z', { defaultValue: state.blue })
    .slider('Blue', 0, 10, { defaultValue: state.blueLevel })
    .submitButton('Save both');
}

/** @param {typeof defaults} state */
function receipt(state) {
  return 'Amber ' + state.amber + ' ' + state.amberLevel + ' | Blue ' + state.blue + ' ' + state.blueLevel;
}

/** @param {import('@minecraft/server').Player} player @param {string} mode */
async function open(player, mode) {
  const key = player.id;
  if (pending.has(key)) return;
  const before = saved.get(key) ?? defaults;
  if (mode === 'read') {
    player.sendMessage(receipt(before));
    return;
  }
  if (!['open', 'plain', 'solo', 'same'].includes(mode)) return;
  const token = {};
  pending.set(key, token);
  try {
    const form = (mode === 'solo' || mode === 'same')
      ? new ModalFormData().title(mode === 'same' ? 'Twin Signals 7' : 'Single Entry')
        .textField('Token', 'A-Z').submitButton('Done')
      : editor(before, mode === 'open');
    const result = await form.show(player);
    if (pending.get(key) !== token || !player.isValid) return;
    const values = result.formValues;
    if (diagnostic) {
      const sample = values?.map(v => typeof v === 'string' && !/^(Pine|Lake|Echo|Mint|Rose|Rain|Oak|Wave|Sky|Dock|A|B|X|Test|X1)?$/.test(v) ? '(redacted)' : v);
      console.warn('AW-TWIN ' + JSON.stringify({
        tick: system.currentTick, mode, canceled: result.canceled, reason: result.cancelationReason,
        types: values?.map(v => v === null ? 'null' : typeof v), values: sample,
      }));
    }
    if (result.canceled) {
      player.sendMessage('Unchanged | ' + receipt(before));
      return;
    }
    if (mode === 'solo' || mode === 'same') {
      player.sendMessage('Single entry received');
      return;
    }
    const next = decode(values);
    if (!next) {
      player.sendMessage('Use 1-8 letters A-Z per tag. No change.');
      return;
    }
    saved.set(key, next);
    player.sendMessage('Saved | ' + receipt(next));
  } catch {
    if (player.isValid) player.sendMessage('Could not open Twin Signals. Try again.');
  } finally {
    if (pending.get(key) === token) pending.delete(key);
  }
}

world.afterEvents.playerLeave.subscribe(({ playerId }) => {
  saved.delete(playerId);
  pending.delete(playerId);
});

system.afterEvents.scriptEventReceive.subscribe(({ id, sourceEntity, message }) => {
  if (id !== 'aw:twin' || sourceEntity?.typeId !== 'minecraft:player') return;
  const player = /** @type {import('@minecraft/server').Player} */ (sourceEntity);
  const mode = message.trim();
  system.runTimeout(() => {
    if (player.isValid) void open(player, mode);
  }, 6);
});
