import { BlockPermutation, Player, system } from '@minecraft/server';

// Only loaded in the test packs. Reserve one air block at the fixed test site.
const cases = ['oriel','plain','parent','child','grand','sibling','empty','chain','decouple','split','steps',
  'star','childstar','emptystar','global','upper','none','literal','casefold'];
const pos = { x: 0, y: -59, z: 3 };
let placed = '';

system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: p }) => {
  if (id !== 'aw:oriel' || !(p instanceof Player) || p.dimension.id !== 'minecraft:overworld') return;
  if (Math.abs(p.location.x - 0.5) > 1 || Math.abs(p.location.z - 0.5) > 1 || Math.abs(p.location.y + 60) > 1) return;
  const [op, arg = '0'] = message.trim().split(/\s+/);
  if (!/^(?:[a-z]{1,12}|\d{1,2})$/.test(arg)) return;
  const block = p.dimension.getBlock(pos);
  if (!block || (placed ? block.typeId !== placed : !block.isAir)) return;
  const before = block.typeId;
  try {
    if (op === 'show' && cases.includes(arg)) {
      const type = arg === 'oriel' ? 'aw:oriel' : 'aw:oriel_' + arg;
      const perm = BlockPermutation.resolve(type);
      block.setPermutation(perm);
      placed = type;
    } else if (op === 'step' && placed === 'aw:oriel_steps' && /^([0-9]|1[0-5])$/.test(arg)) {
      const now = /** @type {BlockPermutation & {
        * withState(key: 'aw:mask', value: number): BlockPermutation
        * }} */ (block.permutation);
      block.setPermutation(now.withState('aw:mask', Number(arg)));
    } else if (op === 'remove' && placed) {
      block.setType('minecraft:air');
      placed = '';
    } else if (op !== 'read') {
      return;
    }
    const row = { tick:system.currentTick, op, arg, before, after:block.typeId, state:block.permutation.getAllStates() };
    console.warn('AW-ORIEL ' + JSON.stringify(row));
  } catch (error) {
    console.warn('AW-ORIEL ' + JSON.stringify({ tick:system.currentTick, op, arg, before, error:String(error) }));
  }
});
