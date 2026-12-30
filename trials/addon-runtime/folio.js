import { ItemStack, Player, system } from '@minecraft/server';

// Only used by the opt-in lab. Start in a new world with an empty bag.
const marker = 'aw:folio_test_item';
const samples = new Map([[1,'minecraft:golden_shovel'],[10,'minecraft:leather_helmet']]);

system.afterEvents.scriptEventReceive.subscribe(({id, sourceEntity:player, message}) => {
  if (id !== 'aw:folio' || !(player instanceof Player)) return;
  const [cmd, label = 'base'] = message.trim().split(/\s+/);
  if (!['sample','read','restore'].includes(cmd) || !/^[a-z0-9-]{1,20}$/.test(label)) return;
  const bag = player.getComponent('minecraft:inventory')?.container;
  if (!bag || bag.size !== 36) return;
  const sampleOK = () => [...samples.entries()].every(([slot, type]) => {
    const item = bag.getItem(slot);
    return item?.typeId === type && item.amount === 1 && item.getDynamicProperty(marker) === slot;
  });
  if (cmd === 'sample' && bag.emptySlotsCount === bag.size) {
    const markers = [...samples.entries()].map(([slot,type]) => {
      const item = new ItemStack(type,1);
      item.setDynamicProperty(marker,slot);
      return {slot,item};
    });
    for (const {slot,item} of markers) bag.setItem(slot,item);
  }
  if (cmd === 'restore' && sampleOK()) {
    for (const slot of samples.keys()) bag.setItem(slot);
  }
  const state = {
    tick:system.currentTick,cmd,label,mode:player.getGameMode(),selected:player.selectedSlotIndex,
    size:bag.size,empty:bag.emptySlotsCount,marked:sampleOK(),
  };
  console.warn('AW-FOLIO ' + JSON.stringify(state));
  player.sendMessage('Folio ' + label + ' | ' + state.empty + ' free | ' + (state.marked ? 'pair' : 'no pair'));
});
