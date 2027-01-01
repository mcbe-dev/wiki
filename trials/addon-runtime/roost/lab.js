import { GameMode, ItemStack, Player, system, world } from '@minecraft/server';
import { inventory, riding, register } from './menu.js';

// Disposable single-player lab. Keep setup commands and deliberate mutations out of guide.
let tower, owner, trial;
const xyz = ({ x, y, z }) => [x, y, z].map((n) => +n.toFixed(4));
function apples(entity) {
  const c = inventory(entity);
  let count = 0;
  for (let i = 0; i < (c?.size ?? 0); i++) {
    const s = c.getItem(i);
    if (s?.typeId === 'minecraft:apple') count += s.amount;
  }
  return count;
}
function log(p, type, extra = {}) {
  if (!p?.isValid || !tower?.isValid) return;
  console.warn(
    'AW roost ' +
      JSON.stringify({
        stage: 'lab',
        tick: system.currentTick,
        trial,
        type,
        mode: p.getGameMode(),
        tower: tower.typeId,
        riding: riding(p)?.id === tower.id,
        base: xyz(tower.location),
        feet: xyz(p.location),
        head: xyz(p.getHeadLocation()),
        apples: [apples(tower), apples(p)],
        ...extra,
      }),
  );
}
register(log);
world.afterEvents.entityContainerOpened.subscribe((e) => {
  if (e.entity.id === tower?.id) log(owner, 'containerOpen', { source: e.openSource?.entity?.typeId });
});
world.afterEvents.entityContainerClosed.subscribe((e) => {
  if (e.entity.id === tower?.id) log(owner, 'containerClose', { source: e.closeSource?.entity?.typeId });
});
const eject = (p) => tower?.isValid && tower.getComponent('minecraft:rideable').ejectRider(p);
function spawn(p, kind, mode, name) {
  if (!['fixed', 'raised'].includes(kind)) return;
  if (tower?.isValid) {
    eject(p);
    tower.remove();
  }
  trial = name;
  p.runCommand('camera @s clear');
  p.setGameMode(mode === 'creative' ? GameMode.Creative : GameMode.Survival);
  p.teleport({ x: 0.5, y: 64, z: 4 }, { rotation: { x: 25, y: 0 } });
  tower = p.dimension.spawnEntity('roost:' + kind, { x: 0.5, y: kind === 'fixed' ? 64 : 67, z: 0.5 });
  tower.setRotation({ x: 0, y: 0 });
  const same = tower;
  system.runTimeout(() => {
    if (!same.isValid || same.id !== tower?.id) return;
    inventory(tower).setItem(0, new ItemStack('minecraft:apple', 7));
    tower.nameTag = 'Roost';
    const ok = tower.getComponent('minecraft:rideable').addRider(p);
    system.runTimeout(() => log(p, 'seat', { ok }), 8);
  }, 5);
}
system.afterEvents.scriptEventReceive.subscribe((e) => {
  if (e.id !== 'roost:lab' || !(e.sourceEntity instanceof Player)) return;
  const p = e.sourceEntity,
    [cmd, a, b, c] = e.message.split(' ');
  if (cmd === 'start') {
    owner = p;
    world.gameRules.doMobSpawning = false;
    for (const command of [
      'fill -12 63 -12 12 63 16 smooth_stone',
      'fill -12 64 -8 12 78 -8 gray_concrete',
      'gamerule doweathercycle false',
      'hud @s hide all',
    ])
      p.runCommand(command);
    p.addEffect('resistance', 50000, { amplifier: 4, showParticles: false });
    p.teleport({ x: 0.5, y: 64, z: 4 }, { rotation: { x: 25, y: 0 } });
    inventory(p).setItem(0, new ItemStack('roost:key'));
    p.selectedSlotIndex = 0;
  } else if (owner?.id === p.id) {
    if (cmd === 'seat') spawn(p, a, b, c);
    if (cmd === 'note') log(p, a);
    if (cmd === 'view') p.runCommand('camera @s set minecraft:free pos 7 68.6 8.5 facing 0.5 66.8 1.6');
    if (cmd === 'reset') p.runCommand('camera @s clear');
    if (cmd === 'later') {
      const same = tower;
      system.runTimeout(() => {
        if (!same?.isValid || same.id !== tower?.id) return;
        if (a === 'stale') inventory(same).setItem(0, new ItemStack('minecraft:apple', 6));
        if (a === 'leave') eject(p);
        if (a === 'fill') {
          const c = inventory(p);
          for (let i = 0; i < c.size; i++) if (!c.getItem(i)) c.setItem(i, new ItemStack('minecraft:stone'));
        }
        log(p, a);
      }, Number(b));
    }
  }
});
