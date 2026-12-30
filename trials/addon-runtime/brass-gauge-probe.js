import { BlockComponentTypes, ItemComponentTypes, ItemStack, system } from '@minecraft/server';

// Laboratory fixture for a new flat practice world only. The public RP has no script.
const pos = { x: 0, y: -60, z: 3 };
const forms = new Map([
  ['iron', 'minecraft:iron_sword'], ['gold', 'minecraft:golden_sword'],
  ['bow', 'minecraft:bow'], ['pick', 'minecraft:netherite_pickaxe'],
  ['fixed', 'minecraft:iron_sword'], ['bucket', 'minecraft:water_bucket'], ['gauge', 'aw:caliper'],
]);
const marker = 'aw:brass_sample';
let installed = false;

system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: player }) => {
  if (id !== 'aw:brass' || player?.typeId !== 'minecraft:player') return;
  const dim = player.dimension;
  if (dim.id !== 'minecraft:overworld' || Math.hypot(
    player.location.x - pos.x, player.location.y - pos.y, player.location.z - pos.z,
  ) > 6) return;
  const block = dim.getBlock(pos);
  if (!block) return;
  const [mode, arg, which] = message.trim().split(' ');
  if (mode === 'place') {
    if (installed || !block.isAir || !block.above()?.isAir || block.below()?.isAir !== false) return;
    for (const [dx, dz] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      if (!dim.getBlock({ x: pos.x + dx, y: pos.y, z: pos.z + dz })?.isAir) return;
    }
    block.setType('minecraft:chest');
    installed = true;
    return;
  }
  if (!installed || block.typeId !== 'minecraft:chest') return;
  const bag = block.getComponent(BlockComponentTypes.Inventory)?.container;
  if (!bag || bag.size !== 27) return;
  const slot = which === 'next' ? 1 : 0;
  const prev = bag.getItem(slot);
  if (prev && prev.getDynamicProperty(marker) !== true) return;
  const damage = Number(arg ?? '0');
  const type = forms.get(mode);
  if (mode === 'clear') bag.setItem(slot);
  else if (type) {
    const item = new ItemStack(type, 1);
    item.setDynamicProperty(marker, true);
    const wear = item.getComponent(ItemComponentTypes.Durability);
    if (wear) {
      if (!Number.isInteger(damage) || damage < 0 || damage > wear.maxDurability) return;
      wear.damage = damage;
      if (mode === 'fixed') wear.unbreakable = true;
    } else if (damage !== 0) return;
    bag.setItem(slot, item);
  } else return;
  const item = bag.getItem(slot);
  const wear = item?.getComponent(ItemComponentTypes.Durability);
  console.warn('AW-BRASS ' + JSON.stringify({
    tick: system.currentTick, slot, mode, type: item?.typeId ?? null, damage: wear?.damage ?? null,
    max: wear?.maxDurability ?? null, remaining: wear ? wear.maxDurability - wear.damage : null,
    unbreakable: wear?.unbreakable ?? null, named: !!item?.nameTag, lore: item?.getLore().length ?? 0,
  }));
});
