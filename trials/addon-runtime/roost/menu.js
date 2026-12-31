import { Player, system } from '@minecraft/server';
import { ActionFormData } from '@minecraft/server-ui';
import { choices, moveStack } from './cargo.js';

export const riding = (p) => (p?.isValid ? p.getComponent('minecraft:riding')?.entityRidingOn : undefined);
export const inventory = (e) => (e?.isValid ? e.getComponent('minecraft:inventory')?.container : undefined);
const msg = (key) => ({ translate: 'roost.' + key });
const active = new Set();

export function register(observe = (..._args) => {}) {
  async function open(player, via) {
    if (!player?.isValid || active.has(player.id)) return;
    const id = player.id;
    active.add(id);
    const finish = (status, details = {}) => {
      observe(player, status, details);
      if (player.isValid) player.sendMessage(msg(status));
    };
    try {
      const mount = riding(player);
      if (mount?.typeId !== 'roost:fixed') return finish('mount');
      const mountId = mount.id;
      const rows = choices(inventory(mount), inventory(player));
      if (!rows.length) return finish('empty');
      const form = new ActionFormData().title(msg('title')).body(msg('help'));
      for (const row of rows) {
        const item = row.item.typeId.slice(10);
        form.button(
          {
            rawtext: [
              msg(row.direction),
              { text: '   ' },
              { translate: 'item.' + item + '.name' },
              { text: ' × ' + row.item.amount + '   #' + (row.slot + 1) },
            ],
          },
          'textures/items/' + item,
        );
      }
      observe(player, 'offered', { via, count: rows.length });
      const result = await form.show(player);
      if (result.canceled || result.selection === undefined)
        return observe(player, 'cancel', { reason: result.cancelationReason });
      const row = rows[result.selection];
      const same = riding(player);
      if (!row || !same?.isValid || same.id !== mountId || same.typeId !== 'roost:fixed')
        return finish('changed');
      const cargo = inventory(same),
        bag = inventory(player);
      if (!cargo?.isValid || !bag?.isValid) return finish('changed');
      const status = moveStack(row, cargo, bag);
      finish(status, {
        direction: row.direction,
        slot: row.slot,
        item: row.item.typeId,
        amount: row.item.amount,
      });
    } catch {
      finish('error');
    } finally {
      active.delete(id);
    }
  }
  system.beforeEvents.startup.subscribe(({ itemComponentRegistry }) => {
    itemComponentRegistry.registerCustomComponent('roost:access', {
      onUse({ source }) {
        system.run(() => open(source, 'key'));
      },
    });
  });
  system.afterEvents.scriptEventReceive.subscribe((e) => {
    if (e.id === 'roost:open' && e.sourceEntity instanceof Player) {
      const player = e.sourceEntity;
      system.run(() => open(player, 'command'));
    }
  });
}
