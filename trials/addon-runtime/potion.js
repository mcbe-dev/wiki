import { system } from '@minecraft/server';

let test;
system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: player }) => {
  if (id !== 'aw:potion' || player?.typeId !== 'minecraft:player') return;
  const bag = player.getComponent('minecraft:inventory').container;
  if (message !== 'read') {
    if (!/^(pair|stick|sugar|coal|feather) (12|13|21|s12|l12|0) (12|13|21|s12|l12|0)$/.test(message)) return;
    test = message;
    const [kind, a, b] = test.split(' ');
    bag.clearAll();
    for (const code of [a, b]) {
      const prefix = code.startsWith('s') ? 'splash_' : code.startsWith('l') ? 'lingering_' : '';
      player.runCommand('give @s minecraft:' + prefix + 'potion 1 ' + code.replace(/^[sl]/, ''));
    }
    if (kind !== 'pair') player.runCommand('give @s minecraft:' + kind + ' 1');
  }
  const items = [];
  for (let i = 0; i < bag.size; i++) {
    const item = bag.getItem(i);
    if (!item) continue;
    const potion = item.getComponent('minecraft:potion');
    const effect = potion?.potionEffectType;
    items.push([i, item.typeId, item.amount, effect?.id, effect?.durationTicks, potion?.potionDeliveryType.id]);
  }
  console.warn('AW ' + JSON.stringify({ pack: 'potion', tick: system.currentTick, test,
    op: message === 'read' ? 'after' : 'before', items }));
});
