// Sole player, disposable flat world. Run only by explicit scriptevent.
import { EntityDamageCause, GameMode, ItemStack, Player, system, world } from '@minecraft/server';

const start = { x: 0.5, y: -55, z: 0.5 };
const nearby = { location: start, maxDistance: 7, excludeTypes: ['minecraft:player'] };
const output = row => world.sendMessage('VT ' + JSON.stringify(row));
const name = e => e.typeId.replace(/^minecraft:/, '');
const round = n => Math.round(n * 100) / 100;
const fixtures = ['painting', 'armor_stand', 'boat', 'minecart', 'cow'];
const panels = { barrier: 'minecraft:barrier', glass: 'minecraft:glass', case: 'vitrine:case' };
let run;
const event = (...args) => {
  if (run) run.events.push([system.currentTick - run.start, ...args]);
};
const matches = e => run && e?.typeId === 'minecraft:' + run.kind;
world.beforeEvents.explosion.subscribe(e => {
  if (!run || !['cancelblast', 'filterblast'].includes(run.mode) ||
      e.dimension.id !== 'minecraft:overworld') return;
  const affected = e.getImpactedBlocks();
  if (!affected.some(b => Math.abs(b.x) <= 5 && Math.abs(b.z) <= 6 && b.y >= -57 && b.y <= -51)) return;
  if (run.mode === 'cancelblast') e.cancel = true;
  else e.setImpactedBlocks([]);
  event('blast', affected.length, e.cancel, e.getImpactedBlocks().length);
});
world.beforeEvents.entityHurt.subscribe(e => {
  if (!matches(e.hurtEntity)) return;
  const original = e.damage;
  if (run.mode === 'cancel') e.cancel = true;
  if (run.mode === 'zero') e.damage = 0;
  event('before', e.damageSource.cause, original, e.damage, e.cancel);
});
world.afterEvents.entityHurt.subscribe(e => {
  if (matches(e.hurtEntity)) event('after', e.damageSource.cause, e.damage);
});
world.afterEvents.entityHitEntity.subscribe(e => {
  if (e.damagingEntity instanceof Player) event('hit', name(e.hitEntity));
});
world.afterEvents.entityDie.subscribe(e => {
  if (matches(e.deadEntity)) event('died');
});
world.beforeEvents.entityRemove.subscribe(({ removedEntity: e }) => {
  if (matches(e)) event('remove');
});
world.afterEvents.playerSwingStart.subscribe(({ swingSource }) => event('swing', swingSource));
world.afterEvents.entityHitBlock.subscribe(e => {
  if (e.damagingEntity instanceof Player) event('block', name(e.hitBlock));
});
function getPanel(d, y) { return d.getBlock({ x: 0, y, z: 2 }); }
function panel(d, mode) {
  for (let y = -55; y <= -53; y++) getPanel(d, y).setType(panels[mode] ?? 'minecraft:air');
}
function prepare(p, kind, mode) {
  if (!fixtures.includes(kind)) return;
  run = undefined;
  const d = p.dimension;
  p.setGameMode(GameMode.Survival);
  for (const e of d.getEntities(nearby)) e.remove();
  panel(d, 'open');
  const bag = p.getComponent('minecraft:inventory').container;
  bag.clearAll();
  p.selectedSlotIndex = 0;
  for (let x = -5; x <= 5; x++) for (let z = -4; z <= 6; z++) {
    d.getBlock({ x, y: -56, z }).setType(mode === 'deny' ? 'minecraft:deny' : 'minecraft:smooth_stone');
  }
  d.getBlock({ x: 0, y: -54, z: 0 }).setType(kind === 'painting' ? 'minecraft:smooth_stone' : 'minecraft:air');
  const pitch = { painting: 3, armor_stand: 12, boat: 24, minecart: 22, cow: 17 }[kind];
  p.teleport({ x: 0.5, y: -55, z: 3.45 }, { rotation: { x: pitch, y: -180 } });
  if (kind === 'painting') bag.setItem(0, new ItemStack('minecraft:painting'));
  else {
    const e = d.spawnEntity('minecraft:' + kind, start);
    if (kind === 'cow') e.addEffect('slowness', 600, { amplifier: 10, showParticles: false });
  }
  run = { kind, mode, start: system.currentTick, events: [] };
}
function inspect(p, key) {
  const d = p.dimension;
  const ray = p.getEntitiesFromViewDirection({ maxDistance: 4 })[0];
  const face = p.getBlockFromViewDirection({ maxDistance: 4 });
  const list = d.getEntities(nearby);
  const alive = list.filter(matches).map(e => {
    const { x, y, z } = e.location;
    return [round(x), round(y), round(z), e.getComponent('minecraft:health')?.currentValue ?? null];
  });
  const drops = list.filter(e => name(e) === 'item').map(e => {
    const it = e.getComponent('minecraft:item').itemStack;
    return [name(it), it.amount];
  });
  output({ key, kind: run.kind, mode: run.mode, game: p.getGameMode(),
    aim: ray ? name(ray.entity) : null, block: face ? name(face.block) : null,
    alive, drops, events: run.events.splice(0) });
}
system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: p }) => {
  if (id !== 'vitrine:test' || !(p instanceof Player) || world.getAllPlayers().length !== 1 ||
      p.dimension.id !== 'minecraft:overworld') return;
  const [op, kind, mode] = message.trim().split(/ +/);
  try {
    if (op === 'set') prepare(p, kind, mode);
    if (!run) return;
    if (op === 'arm') {
      if (run.mode === 'adventure') p.setGameMode(GameMode.Adventure);
      if (run.mode in panels) panel(p.dimension, run.mode);
      if (['cancelblast', 'filterblast'].includes(run.mode)) panel(p.dimension, 'case');
      run.start = system.currentTick;
      run.events.length = 0;
    }
    if (op === 'damage') {
      const e = p.dimension.getEntities(nearby).find(matches);
      event('applied', e?.applyDamage(4, { cause: EntityDamageCause.entityAttack, damagingEntity: p }) ?? null);
    }
    if (op === 'read') inspect(p, kind);
  } catch (e) { output({ error: String(e), op }); }
});
