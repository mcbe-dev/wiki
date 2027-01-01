import { Player, system } from '@minecraft/server';
import { ModalFormData } from '@minecraft/server-ui';

const lab = false;
const words = new Set(['', 'Mint', 'Clay', 'Red', 'Blue', 'Ink', 'Quay']);
const active = new Set();

system.afterEvents.scriptEventReceive.subscribe(({id, sourceEntity:player, message}) => {
  if (id !== 'aw:linen' || !(player instanceof Player)) return;
  const cmd = message.trim();
  if (!['card', 'same', 'stock'].includes(cmd)) return;
  const key = player.id;
  if (active.has(key)) return;
  const title = cmd === 'stock' ? 'Plain card' : 'Linen';
  const submit = cmd === 'same' ? 'Done' : 'Check card';
  active.add(key);
  system.runTimeout(async () => {
    try {
      if (!player.isValid) return;
      const form = new ModalFormData().title(title)
        .textField('Thread', 'Sample A').textField('Dye', 'Sample B').submitButton(submit);
      const r = await form.show(player);
      if (lab) {
        const values = r.formValues?.map(x => typeof x === 'string' && words.has(x) ? x : '(other)');
        console.warn('AW-LINEN ' + JSON.stringify({ tick:system.currentTick,cmd,values,reason:r.cancelationReason }));
      }
      if (r.canceled || !player.isValid) return;
      const values = r.formValues;
      if (!values || values.length !== 2 || values.some(v => typeof v !== 'string')) return;
      player.sendMessage('Card received. Field lengths ' + String(values[0]).length + ' / ' + String(values[1]).length);
    } catch {
      if (lab) console.warn('AW-LINEN ' + JSON.stringify({ tick:system.currentTick,cmd,error:true }));
    } finally {
      active.delete(key);
    }
  }, 5);
});
