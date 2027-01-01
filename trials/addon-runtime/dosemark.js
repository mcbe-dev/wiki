import { Player, system, world } from '@minecraft/server';

const owners = new Map();
const targets = new Map();
const label = value => value.toFixed(2);
const targetId = 'aw:dosemark_target';

function clear(row) {
  if (!row) return;
  owners.delete(row.owner.id);
  targets.delete(row.entity.id);
  if (row.entity.isValid) row.entity.remove();
}
function display(p, s) {
  if (p.isValid) p.onScreenDisplay.setActionBar(s);
}

// Group notifications by target and tick. The totals cannot distinguish simultaneous hits.
function record(entity) {
  const row = entity && targets.get(entity.id);
  if (!row) return;
  const now = system.currentTick;
  if (row.sample?.tick === now) return row.sample;
  const sample = { tick: now, from: row.hp, to: row.hp, hurt: 0, amount: 0, contacts: 0 };
  row.sample = sample;
  system.runTimeout(() => {
    if (!targets.has(entity.id)) return;
    const amount = sample.hurt ? label(sample.amount) : '-';
    const text = 'Contact ' + sample.contacts + '    Hurt ' + amount + '    HP ' +
      label(sample.from) + ' > ' + label(sample.to);
    display(row.owner, text);
    if (entity.isValid) entity.nameTag = 'Dosemark    ' + label(sample.to) + ' HP';
  }, 1);
  return sample;
}
world.afterEvents.projectileHitEntity.subscribe(e => {
  const s = record(e.getEntityHit().entity);
  if (s) s.contacts++;
});
world.afterEvents.entityHurt.subscribe(e => {
  const s = record(e.hurtEntity);
  if (s) { s.hurt++; s.amount += e.damage; }
});
world.afterEvents.entityHealthChanged.subscribe(e => {
  const row = targets.get(e.entity.id);
  if (!row) return;
  const s = record(e.entity);
  row.hp = s.to = e.newValue;
});

function site(p) {
  const d = p.dimension, at = p.location, v = p.getViewDirection();
  const len = Math.hypot(v.x, v.z);
  if (len < 0.1) return;
  const dir = { x: v.x / len, y: 0, z: v.z / len };
  const x = Math.floor(at.x + 5 * dir.x) + 0.5, z = Math.floor(at.z + 5 * dir.z) + 0.5;
  const y = Math.floor(at.y);
  if (y - 1 < d.heightRange.min || y + 1 >= d.heightRange.max) return;
  for (const dy of [0, 1]) {
    if (!d.getBlock({ x, y: y + dy, z })?.isAir ||
        d.getBlockFromRay({ x: at.x, y: y + dy + 0.5, z: at.z }, dir, { maxDistance: 5 })) return;
  }
  const floor = d.getBlock({ x, y: y - 1, z });
  if (!floor || floor.isAir || floor.isLiquid) return;
  if (d.getEntities({ location: { x, y, z }, maxDistance: 1.25 }).length) return;
  return { x, y, z };
}

system.afterEvents.scriptEventReceive.subscribe(e => {
  const p = e.sourceEntity;
  if (e.id !== 'aw:dosemark' || !(p instanceof Player)) return;
  if (e.message === 'clear') { clear(owners.get(p.id)); display(p, 'Dosemark cleared'); return; }
  if (e.message !== 'place') return;
  if (owners.get(p.id)?.entity.isValid) { display(p, 'Clear the previous target first'); return; }
  clear(owners.get(p.id));
  const where = site(p);
  if (!where) { display(p, 'Find five clear blocks on level ground'); return; }
  const entity = p.dimension.spawnEntity(targetId, where);
  entity.setRotation({ x: 0, y: p.getRotation().y + 180 });
  const hp = entity.getComponent('minecraft:health').currentValue;
  entity.nameTag = 'Dosemark    ' + label(hp) + ' HP';
  const row = { owner: p, entity, hp, sample: undefined };
  targets.set(entity.id, row);
  owners.set(p.id, row);
  system.runTimeout(() => { if (targets.has(entity.id)) clear(row); }, 600);
  display(p, 'Dosemark   •   30 s');
});
