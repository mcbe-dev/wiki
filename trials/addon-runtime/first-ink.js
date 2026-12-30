import { system, world } from '@minecraft/server';
import { ModalFormData } from '@minecraft/server-ui';

const diagnostic = false;
// The only reply we display is from this player's own explicitly opened practice form.
const captions = new Map([
  ['open', 'First Ink'], ['pair', 'Two lines'], ['stock', 'Stock card'],
  ['toggle', 'Plain switch'], ['same', 'First Ink'],
]);
/** @type {Map<string, object>} */
const pending = new Map();

/** @param {unknown} values @param {number} count */
export function read(values, count) {
  if (!Array.isArray(values) || values.length !== count) return;
  if (values.some(v => typeof v !== 'string' || !/^[a-zA-Z]{0,12}$/.test(v))) return;
  return values.map(v => v || '(empty)').join(' | ');
}

/** @param {import('@minecraft/server').Player} player @param {string} mode */
async function open(player, mode) {
  const key = player.id;
  const title = captions.get(mode);
  if (!title || pending.has(key)) return;
  const token = {};
  pending.set(key, token);
  try {
    const form = new ModalFormData().title(title);
    if (mode === 'toggle') form.toggle('Light', { defaultValue: false });
    else form.textField('Ink', 'Type a sample');
    if (mode === 'pair') form.textField('Paper', 'Second line');
    const answer = await form.submitButton(mode === 'same' ? 'Done' : 'Check ink').show(player);
    if (!player.isValid || pending.get(key) !== token) return;
    const values = answer.formValues;
    if (diagnostic) {
      // The diagnostic world only logs fixed test tokens. Other words are suppressed.
      const sample = values?.map(v => {
        if (typeof v === 'boolean') return v;
        if (typeof v === 'string' && /^(Ink|Blue|Red|Mint|Sun|Rain|Echo|Sky|InkBlue|InkRed|Inkx|InkSun|BlueRed)?$/.test(v)) return v;
        return '(redacted)';
      });
      console.warn('AW-INK ' + JSON.stringify({
        tick: system.currentTick, mode, canceled: answer.canceled, reason: answer.cancelationReason, values: sample,
      }));
    }
    if (answer.canceled) {
      player.sendMessage('Card closed');
      return;
    }
    if (mode === 'toggle') {
      if (values?.length === 1 && typeof values[0] === 'boolean') player.sendMessage('Light | ' + values[0]);
      return;
    }
    const line = read(values, mode === 'pair' ? 2 : 1);
    player.sendMessage(line ? 'Ink | ' + line : 'Use up to 12 letters per line.');
  } catch {
    if (player.isValid) player.sendMessage('Card unavailable');
  } finally {
    if (pending.get(key) === token) pending.delete(key);
  }
}

world.afterEvents.playerLeave.subscribe(({ playerId }) => {
  pending.delete(playerId);
});

system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity }) => {
  if (id !== 'aw:ink' || sourceEntity?.typeId !== 'minecraft:player') return;
  const player = /** @type {import('@minecraft/server').Player} */ (sourceEntity);
  const mode = message.trim();
  system.runTimeout(() => {
    if (player.isValid) void open(player, mode);
  }, 6);
});
