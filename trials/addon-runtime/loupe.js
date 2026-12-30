import { ItemStack, Player, system } from '@minecraft/server';

// Lab only. One new chest and two pairs of custom markers in an otherwise empty test world.
const pos = { x:0,y:-60,z:3 };
const stamp = 'aw:loupe_slot';
const types = ['aw:loupe_pink','aw:loupe_blue'];
let placed = false;

function sample(type, slot) {
  const item = new ItemStack(type,1);
  item.setDynamicProperty(stamp,slot);
  return item;
}
function state(bag, slot, which) {
  const x = bag.getItem(slot);
  if (!x) return 0;
  return x.typeId === types[which] && x.amount === 1 && x.getDynamicProperty(stamp) === slot ? 1 : -1;
}

system.afterEvents.scriptEventReceive.subscribe(({id,sourceEntity:player,message}) => {
  if (id !== 'aw:loupe' || !(player instanceof Player)) return;
  const dim = player.dimension;
  if (dim.id !== 'minecraft:overworld' || Math.hypot(
    player.location.x-pos.x,player.location.y-pos.y,player.location.z-pos.z
  ) > 6) return;
  const block = dim.getBlock(pos);
  const hot = player.getComponent('minecraft:inventory')?.container;
  if (!block || !hot || hot.size !== 36) return;
  const [cmd,label = 'base'] = message.trim().split(/\s+/);
  if (!['place','pair','read','remove'].includes(cmd) || !/^[a-z0-9-]{1,18}$/.test(label)) return;
  if (cmd === 'place') {
    if (placed || hot.emptySlotsCount !== hot.size || !block.isAir || !block.above()?.isAir || block.below()?.isAir !== false) return;
    for (const adjacent of [block.north(),block.south(),block.east(),block.west()]) {
      if (!adjacent?.isAir) return;
    }
    block.setType('minecraft:chest');
    placed = true;
  }
  if (!placed || block.typeId !== 'minecraft:chest') return;
  const box = block.getComponent('minecraft:inventory')?.container;
  if (!box || box.size !== 27) return;
  if (cmd === 'place' && box.emptySlotsCount === 27) {
    hot.setItem(4,sample(types[0],4));
    box.setItem(13,sample(types[0],13));
  }
  if (cmd === 'pair' && !hot.getItem(5) && !box.getItem(14) && state(hot,4,0) === 1 && state(box,13,0) === 1) {
    hot.setItem(5,sample(types[1],5));
    box.setItem(14,sample(types[1],14));
  }
  const read = () => [state(hot,4,0),state(hot,5,1),state(box,13,0),state(box,14,1)];
  let markers = read();
  if (cmd === 'remove' && !markers.includes(-1) && markers[0] === 1 && markers[2] === 1
    && markers[1] === markers[3] && box.emptySlotsCount === 26 - markers[3]) {
    for (let i=0; i<2; ++i) {
      if (!markers[i]) continue;
      hot.setItem(4+i);
      box.setItem(13+i);
    }
    markers = read();
    if (box.emptySlotsCount === 27) {
      block.setType('minecraft:air');
      placed = false;
    }
  }
  console.warn('AW-LOUPE ' + JSON.stringify({
    tick:system.currentTick,cmd,label,markers,placed,empty:hot.emptySlotsCount,
  }));
});
