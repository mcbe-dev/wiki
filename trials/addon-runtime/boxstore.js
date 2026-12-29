import { EnchantmentTypes, ItemStack, StructureSaveMode, system, world } from '@minecraft/server';

const disk = 'aw:archive_disk', ram = 'aw:archive_ram', key = 'aw:archive_ref';
const at = x => ({ x, y: 65, z: 4 });
const pause = n => new Promise(resolve => system.runTimeout(() => resolve(), n));
const log = data => console.warn('[boxstore] ' + JSON.stringify(data));
let busy = false;
const inventory = block => block.getComponent('minecraft:inventory').container;
function contents(bag) {
  const out = [];
  for (let slot = 0; slot < bag.size; slot++) {
    const it = bag.getItem(slot);
    if (it) out.push([slot, it.typeId, it.amount, it.nameTag ?? null]);
  }
  return out;
}
function read(it) {
  if (!it) return null;
  const book = it.getComponent('minecraft:book');
  const bag = it.getComponent('minecraft:inventory');
  return { type: it.typeId, count: it.amount, name: it.nameTag ?? null,
    lore: it.getLore(), serial: it.getDynamicProperty('aw:serial') ?? null, keep: it.keepOnDeath,
    destroy: it.getCanDestroy().sort(), place: it.getCanPlaceOn().sort(),
    damage: it.getComponent('minecraft:durability')?.damage ?? null,
    enchants: it.getComponent('minecraft:enchantable')?.getEnchantments().map(e => [e.type.id, e.level]) ?? [],
    book: book ? [book.isSigned, book.author, book.title, book.contents, book.rawContents] : null,
    bag: bag ? contents(bag.container) : null };
}
function tool() {
  const pick = new ItemStack('minecraft:diamond_pickaxe');
  pick.nameTag = 'Survey 17';
  pick.setLore(['Field test', 'Line two']);
  pick.setDynamicProperty('aw:serial', 'pick-17');
  pick.setCanDestroy(['minecraft:stone']);
  pick.setCanPlaceOn(['minecraft:dirt']);
  pick.keepOnDeath = true;
  pick.getComponent('minecraft:durability').damage = 137;
  pick.getComponent('minecraft:enchantable').addEnchantment({ type: EnchantmentTypes.get('unbreaking'), level: 2 });
  return pick;
}
async function filledBox(d) {
  const pos = at(-4);
  d.getBlock(pos).setType('minecraft:undyed_shulker_box');
  await pause(3);
  const bag = inventory(d.getBlock(pos));
  const gem = new ItemStack('minecraft:emerald', 17);
  gem.nameTag = 'Hidden';
  bag.setItem(0, gem);
  bag.setItem(26, new ItemStack('minecraft:stick', 5));
  log({ sourceContents: contents(bag) });
  d.runCommand('setblock -4 65 4 air destroy');
  await pause(6);
  const drops = d.getEntities({ location: pos, type: 'minecraft:item', maxDistance: 3 });
  const selected = drops.filter(e => e.getComponent('minecraft:item').itemStack.typeId.endsWith('shulker_box'));
  if (selected.length !== 1) throw Error('shulker drops: ' + selected.length);
  const stack = selected[0].getComponent('minecraft:item').itemStack;
  selected[0].remove();
  return stack;
}
async function dispense(d, stack, step) {
  const pos = at(8);
  d.runCommand('setblock 8 66 4 air');
  d.runCommand('setblock 8 65 4 dispenser ["facing_direction"=1]');
  await pause(3);
  const bag = inventory(d.getBlock(pos));
  bag.setItem(0, stack);
  d.runCommand('setblock 9 65 4 redstone_block');
  await pause(10);
  const placed = d.getBlock({ ...pos, y: 66 });
  log({ step, placed: placed.typeId, contents: placed.typeId.endsWith('shulker_box') ?
    contents(inventory(placed)) : null });
  if (placed.typeId.endsWith('shulker_box')) inventory(placed).clearAll();
  bag.clearAll();
  for (const cmd of ['9 65 4', '8 66 4', '8 65 4']) d.runCommand('setblock ' + cmd + ' air');
  await pause(2);
}
async function save(d, sm) {
  if (sm.get(disk) || sm.get(ram) || world.getDynamicProperty(key) !== undefined) throw Error('already saved');
  const pos = at(0);
  d.runCommand('fill -5 64 0 10 64 6 smooth_stone');
  d.getBlock(pos).setType('minecraft:barrel');
  const pick = tool();
  let raw;
  world.setDynamicProperty('aw:raw', 'unchanged');
  try { world.setDynamicProperty('aw:raw', pick); }
  catch (err) { raw = [err.name, String(err.message).slice(0, 420)]; }
  log({ direct: raw ?? 'accepted', stored: world.getDynamicProperty('aw:raw'), json: JSON.stringify(pick) });
  const book = new ItemStack('minecraft:writable_book');
  const pages = book.getComponent('minecraft:book');
  pages.setContents(['page one', { rawtext: [{ text: 'map ' }, { text: '17' }] }]);
  pages.signBook('Notebook', 'Lab');
  const bundle = new ItemStack('minecraft:bundle');
  bundle.getComponent('minecraft:inventory').container.addItem(new ItemStack('minecraft:amethyst_shard', 13));
  const items = [pick, book, bundle, await filledBox(d)];
  const vault = inventory(d.getBlock(pos));
  for (const [slot, item] of items.entries()) {
    log({ source: slot, item: read(item), encoded: JSON.stringify(item) });
    log({ clone: slot, item: read(item.clone()) });
    const dto = JSON.stringify({ type: item.typeId, amount: item.amount });
    world.setDynamicProperty('aw:brief' + slot, dto);
    vault.setItem(slot, item);
  }
  for (const [id, mode] of [[ram, StructureSaveMode.Memory], [disk, StructureSaveMode.World]]) {
    sm.createFromWorld(id, d, pos, pos, { includeEntities: false, includeBlocks: true, saveMode: mode });
    if (!sm.get(id)) throw Error('capture ' + id);
  }
  world.setDynamicProperty(key, disk);
  vault.clearAll();
  d.getBlock(pos).setType('minecraft:air');
  log({ saved: world.getDynamicProperty(key), sourceAfter: d.getBlock(pos).typeId });
}
async function restore(d, sm, id, step) {
  const pos = at(4);
  if (!sm.get(id)) { log({ step, found: false }); return; }
  if (!d.getBlock(pos).isAir) throw Error('destination occupied');
  sm.place(id, d, pos, { includeBlocks: true, includeEntities: false });
  await pause(5);
  const c = inventory(d.getBlock(pos));
  for (let slot = 0; slot < 4; slot++) log({ step, slot, item: read(c.getItem(slot)) });
  await dispense(d, c.getItem(3), step + 'Box');
  c.clearAll();
  d.getBlock(pos).setType('minecraft:air');
}
system.afterEvents.scriptEventReceive.subscribe(async e => {
  if (e.id !== 'aw:archive' || !['run', 'read', 'preview'].includes(e.message) || busy) return;
  const server = e.sourceType === 'Server', p = e.sourceEntity;
  if (!server && p?.typeId !== 'minecraft:player') return;
  const d = world.getDimension('overworld'), sm = world.structureManager;
  let area = false;
  busy = true;
  try {
    if (server) {
      area = !!d.runCommand('tickingarea add circle 0 64 0 2 aw_archive true').successCount;
      if (!area) throw Error('area');
    }
    await pause(35);
    if (e.message === 'run') await save(d, sm);
    const id = world.getDynamicProperty(key);
    if (id !== disk) throw Error('missing reference');
    log({ phase: e.message, id, present: [!!sm.get(ram), !!sm.get(disk)],
      listed: sm.getWorldStructureIds().filter(k => [ram, disk].includes(k)).sort() });
    if (e.message === 'preview') {
      const pos = at(4);
      if (!d.getBlock(pos).isAir || !sm.get(id)) throw Error('check target and structure');
      sm.place(id, d, pos, { includeBlocks: true, includeEntities: false });
      await pause(5);
      const c = inventory(d.getBlock(pos));
      for (let slot = 0; slot < 4; slot++) {
        const info = JSON.parse(world.getDynamicProperty('aw:brief' + slot));
        c.setItem(slot + 18, new ItemStack(info.type, info.amount));
      }
      log({ preview: contents(c) });
      return;
    }
    await restore(d, sm, ram, 'ram');
    await restore(d, sm, id, 'disk');
    if (e.message === 'read') {
      for (let slot = 0; slot < 4; slot++) {
        const info = JSON.parse(world.getDynamicProperty('aw:brief' + slot));
        const fresh = new ItemStack(info.type, info.amount);
        log({ step: 'brief', slot, item: read(fresh) });
        if (slot === 3) await dispense(d, fresh, 'briefBox');
      }
      await restore(d, sm, id, 'again');
    }
    if (p) p.onScreenDisplay.setActionBar(e.message + '   world ' + !!sm.get(id) + '   memory ' + !!sm.get(ram));
  } catch (err) { log({ failure: String(err), stack: err.stack }); }
  finally {
    if (area) d.runCommand('tickingarea remove aw_archive');
    busy = false;
    log({ done: true, mode: e.message });
  }
});
