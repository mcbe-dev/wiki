// Appended to inspect.js only for the legacy BP/RP controls.
system.afterEvents.scriptEventReceive.subscribe(({ id, sourceEntity: p }) => {
  if (id !== 'aw:pair' || p?.typeId !== 'minecraft:player') return;
  const bag = p.getComponent('minecraft:inventory').container;
  for (const [key, slot] of [['plain', 3], ['purple', 4]]) {
    const name = 'press:' + key;
    report('pair', identity(name));
    try { bag.setItem(slot, new ItemStack(name)); }
    catch { report('error', { name }); }
  }
  report('controls', { ids: [3, 4].map(i => bag.getItem(i)?.typeId ?? null) });
});
