import { CommandPermissionLevel, CustomCommandStatus, ItemLockMode, ItemStack, Player, system, world } from '@minecraft/server';
import { encode, increase, limits, ores, title } from './codec.js';

const type = 'quarry:reader';
const statsKey = 'quarry:mined';
const active = new Map();
const mineral = new Map();
for (const [i,name] of ores.entries()) {
  if (name === 'ancient_debris') mineral.set('minecraft:ancient_debris', i);
  else for (const prefix of ['', 'deepslate_']) mineral.set('minecraft:' + prefix + name + '_ore', i);
}

function stats(player) {
  const raw = player.getDynamicProperty(statsKey);
  return typeof raw === 'string' ? JSON.parse(raw) : ores.map(() => '0');
}

function inventory(reader) {
  const bag = reader.getComponent('minecraft:inventory')?.container;
  if (!bag) throw Error('No reader inventory');
  return bag;
}

// A mismatched RP might expose the real slot. Leave an unexpected stack in
// place on a refresh, and return it to the ground when the reader goes away.
function foreign(reader, bag) {
  const item = bag.getItem(0);
  if (item && (item.typeId !== 'minecraft:paper' || item.amount !== 1 ||
      item.lockMode !== ItemLockMode.slot || item.nameTag !== reader.getDynamicProperty('quarry:label'))) return item;
}

function dismiss(reader) {
  if (!reader?.isValid) return;
  const bag = inventory(reader);
  const item = foreign(reader, bag);
  if (item) {
    reader.dimension.spawnItem(item, reader.location);
    bag.setItem(0, undefined);
  }
  reader.remove();
}

function display(reader, values, mode) {
  const bag = inventory(reader);
  if (foreign(reader, bag)) return;
  const paper = new ItemStack('minecraft:paper');
  paper.nameTag = encode(values, mode);
  paper.lockMode = ItemLockMode.slot;
  reader.setDynamicProperty('quarry:label', paper.nameTag);
  bag.setItem(0, paper);
}

function close(id) {
  const reader = active.get(id)?.reader;
  active.delete(id);
  dismiss(reader);
}

function open(player, demo) {
  if (!player.isValid) return;
  const v = player.getViewDirection();
  const p = player.getHeadLocation();
  if (player.getBlockFromViewDirection({maxDistance:2.3})) {
    player.sendMessage({translate:'quarry.space'});
    return;
  }
  close(player.id);
  const reader = player.dimension.spawnEntity(type, {x:p.x+v.x*2,y:p.y+v.y*2-0.5,z:p.z+v.z*2});
  reader.nameTag = title;
  active.set(player.id, {reader,player,demo,since:system.currentTick,page:0});
  display(reader, demo ? limits[0] : stats(player), demo ? 'A' : 'L');
  player.sendMessage({translate:'quarry.read'});
}

system.beforeEvents.startup.subscribe(({customCommandRegistry}) => {
  for (const [action,description] of [['open','View personal ore counts'],['sample','Preview alternating example counts'],['close','Dismiss the open book']]) {
    customCommandRegistry.registerCommand({
      name: 'quarry:' + action, description, permissionLevel: CommandPermissionLevel.Any, cheatsRequired:false,
    }, origin => {
      const p = origin.sourceEntity;
      if (!(p instanceof Player)) return {status:CustomCommandStatus.Failure};
      const id = p.id;
      system.run(() => action === 'close' ? close(id) : open(p,action === 'sample'));
      return {status:CustomCommandStatus.Success};
    });
  }
});

world.afterEvents.playerBreakBlock.subscribe(({player,brokenBlockPermutation}) => {
  const index = mineral.get(brokenBlockPermutation.type.id);
  if (index === undefined) return;
  const values = stats(player);
  values[index] = increase(values[index]);
  player.setDynamicProperty(statsKey,JSON.stringify(values));
  const session = active.get(player.id);
  if (session && !session.demo && session.reader.isValid) display(session.reader,values,'L');
});
world.afterEvents.playerLeave.subscribe(({playerId}) => close(playerId));
world.beforeEvents.playerInteractWithEntity.subscribe(e => {
  if (e.target.typeId === type && active.get(e.player.id)?.reader.id !== e.target.id) e.cancel = true;
});
world.afterEvents.entityLoad.subscribe(({entity}) => {
  if (entity.typeId === type && ![...active.values()].some(s => s.reader.id === entity.id)) dismiss(entity);
});

system.runInterval(() => {
  for (const [id,s] of active) {
    const age = system.currentTick - s.since;
    if (!s.player.isValid || !s.reader.isValid || age >= 1200 || s.player.dimension.id !== s.reader.dimension.id) {
      close(id);
      continue;
    }
    const a = s.player.location, b = s.reader.location;
    if (Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z) > 8) {
      close(id);
      continue;
    }
    const page = Math.floor(age / 100) % 2;
    if (s.demo && s.page !== page) {
      s.page = page;
      display(s.reader, limits[page], page === 0 ? 'A' : 'B');
    }
  }
},5);
