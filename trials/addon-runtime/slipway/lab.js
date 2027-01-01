import { ItemStack, Player, system } from '@minecraft/server';

function entry(id, name, n = 1) {
  const item = new ItemStack('minecraft:' + id, n);
  if (name) item.nameTag = name;
  return item;
}

function fill(bag) {
  bag.setItem(0,entry('apple','',7));
  bag.setItem(4,entry('paper','River Market'));
  bag.setItem(7,entry('name_tag','jamal'));
  bag.setItem(13,entry('book','Hill Depot'));
  bag.setItem(15,entry('feather','Lift',12));
  bag.setItem(16,entry('feather','Lift',44));
  bag.setItem(26,entry('bread','',3));
}

system.afterEvents.scriptEventReceive.subscribe(({id,message,sourceEntity:p}) => {
  if (id !== 'slip:lab' || !(p instanceof Player)) return;
  if (message === 'bench') {
    const v = p.getViewDirection(), h = p.getHeadLocation();
    const e = p.dimension.spawnEntity('slip:station',{x:h.x+v.x*2.4,y:h.y-0.49+v.y*2.4,z:h.z+v.z*2.4});
    e.nameTag = 'Slipway';
    fill(e.getComponent('minecraft:inventory').container);
  }
  if (message === 'kit') {
    const bag = p.getComponent('minecraft:inventory').container;
    bag.addItem(entry('chest','Slipway'));
    bag.addItem(entry('chest','Ordinary'));
    bag.addItem(entry('paper','River Market'));
    bag.addItem(entry('name_tag','jamal'));
    bag.addItem(entry('feather','Lift',30));
  }
  if (message === 'fill') {
    const block = p.getBlockFromViewDirection({maxDistance:5})?.block;
    if (block?.typeId !== 'minecraft:chest') return;
    const bag = block.getComponent('minecraft:inventory')?.container;
    if (bag?.size !== 27 || bag.emptySlotsCount !== 27) return;
    fill(bag);
  }
});
