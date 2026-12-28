import { EquipmentSlot, ItemStack, system, world } from '@minecraft/server';

const cfg = /*CONFIG*/{};
const slots = [EquipmentSlot.Head, EquipmentSlot.Chest, EquipmentSlot.Legs, EquipmentSlot.Feet];
const all = [...slots, EquipmentSlot.Mainhand, EquipmentSlot.Offhand];
const durability = stack => stack?.getComponent('minecraft:durability');
function read(eq) {
  return all.map(slot => {
    const stack = eq.getEquipment(slot);
    const d = durability(stack);
    return !stack ? null : d ? [stack.typeId, d.maxDurability, d.damage, d.maxDurability - d.damage] : [stack.typeId];
  });
}
// Compare access patterns without changing any item in between.
function lifetime(eq) {
  const summary = {};
  for (const key of ['damage', 'maxDurability', 'unbreakable']) {
    const variants = {
      saved(slot) {
        const stack = eq.getEquipment(slot);
        const d = durability(stack);
        return d[key];
      },
      chain: slot => eq.getEquipment(slot)?.getComponent('minecraft:durability')?.[key],
      helper: slot => durability(eq.getEquipment(slot))?.[key],
      detached(slot) {
        const d = eq.getEquipment(slot).getComponent('minecraft:durability');
        return d[key];
      }
    };
    for (const [variant, test] of Object.entries(variants)) {
      const results = {};
      for (let pass = 0; pass < 8; pass++) {
        for (const slot of slots) {
          const stack = eq.getEquipment(slot);
          const expected = durability(stack)[key];
          let outcome;
          try {
            outcome = test(slot) === expected ? 'same' : 'different';
          } catch (err) {
            outcome = err.name;
          }
          results[outcome] = (results[outcome] || 0) + 1;
        }
      }
      summary[key + '.' + variant] = results;
    }
  }
  return summary;
}

function worn(id, damage) {
  const item = new ItemStack(id);
  if (damage !== undefined) durability(item).damage = damage;
  return item;
}
function sample(p, step) {
  const eq = p.getComponent('minecraft:equippable');
  const put = (slot, item) => {
    if (!eq.setEquipment(slot, item)) throw new Error('setEquipment: ' + slot);
  };
  const a = { mode: cfg.mode, step, tick: system.currentTick, copies: [] };
  if (step === 'start') {
    if (world.getDynamicProperty('aw:meter')) return;
    world.gameRules.sendCommandFeedback = false;
    p.runCommand('fill -3 63 -3 3 63 3 black_concrete');
    p.runCommand('fill -4 64 -4 4 72 -4 black_concrete');
    p.runCommand('time set noon');
    p.runCommand('gamerule dodaylightcycle false');
    p.teleport({ x: 0.5, y: 64, z: 0.5 }, { rotation: { x: 0, y: 0 } });
    p.selectedSlotIndex = 0;
    world.setDynamicProperty('aw:meter', true);
  }
  if (!world.getDynamicProperty('aw:meter')) return;
  const gauges = ['aw:gauge_head', 'aw:gauge_chest', 'aw:gauge_legs', 'aw:gauge_feet'];
  if (step === 'start' || step === 'reset') {
    slots.forEach((slot, i) => put(slot, worn(gauges[i], [7, 21, 55, 110][i])));
    put(EquipmentSlot.Mainhand);
    put(EquipmentSlot.Offhand);
  } else if (step === 'tools') {
    put(EquipmentSlot.Mainhand, worn('minecraft:iron_pickaxe', 73));
    put(EquipmentSlot.Offhand, worn('minecraft:shield', 99));
  } else if (step === 'copy' || step === 'write') {
    slots.forEach((slot, i) => {
      const copy = eq.getEquipment(slot);
      durability(copy).damage = [36, 100, 76, 238][i];
      a.copies.push(durability(copy).damage);
      if (step === 'write') put(slot, copy);
    });
  } else if (step === 'fresh' || step === 'limit') {
    slots.forEach((slot, i) => {
      const item = worn(gauges[i]);
      if (step === 'limit') durability(item).damage = durability(item).maxDurability;
      put(slot, item);
    });
  } else if (step === 'swap') {
    const head = eq.getEquipment(EquipmentSlot.Head);
    put(EquipmentSlot.Head);
    put(EquipmentSlot.Mainhand, head);
  } else if (step === 'iron') {
    ['helmet', 'chestplate', 'leggings', 'boots'].forEach((piece, i) =>
      put(slots[i], worn('minecraft:iron_' + piece, [9, 47, 68, 81][i])));
    put(EquipmentSlot.Mainhand, worn('minecraft:stick'));
    put(EquipmentSlot.Offhand);
  } else if (step === 'lock' || step === 'unlock') {
    for (const slot of slots) {
      const stack = eq.getEquipment(slot);
      durability(stack).unbreakable = step === 'lock';
      put(slot, stack);
    }
  } else if (step === 'empty') {
    for (const slot of all) put(slot);
    put(EquipmentSlot.Head, worn('minecraft:carved_pumpkin'));
  } else if (step === 'life') {
    a.lifetime = lifetime(eq);
  } else if (step !== 'check') return;
  p.runCommand('camera @s set minecraft:free pos 0.5 66.95 3.5 rot 0 180');
  p.runCommand('hud @s hide all');
  const now = read(eq);
  system.runTimeout(() => {
    const rows = read(eq);
    const locked = slots.map(slot => {
      const stack = eq.getEquipment(slot);
      return durability(stack)?.unbreakable ?? null;
    });
    console.warn('[armorgauge] ' + JSON.stringify({ ...a, rows, locked, unchanged: JSON.stringify(now) === JSON.stringify(rows) }));
  }, 8);
  // Both negative controls can report errors for every rendered frame.
  if (cfg.mode !== 'armorslots') system.runTimeout(() => {
    if (p.isValid) for (const slot of slots) put(slot);
  }, 50);
}

system.afterEvents.scriptEventReceive.subscribe(e => {
  if (e.id !== 'aw:armor' || e.sourceEntity?.typeId !== 'minecraft:player') return;
  try {
    sample(e.sourceEntity, e.message);
  } catch (err) {
    console.warn('[armorgauge] ' + JSON.stringify({ step: e.message, failure: String(err) }));
  }
});
