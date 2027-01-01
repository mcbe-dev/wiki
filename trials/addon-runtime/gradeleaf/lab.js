import { ItemStack, Player, system } from '@minecraft/server';
import { create } from './main.js';
import { tokens } from './tokens.js';

function setup(p) {
  const bag=p.getComponent('minecraft:inventory').container;
  const regular=new ItemStack('minecraft:paper');
  regular.nameTag='Moonstone';
  const named=create(1);
  named.nameTag='Lighthouse';
  const plain=new ItemStack('leaf:stone_2');
  const double=create(2);
  double.setLore([tokens[0],tokens[2]]);
  for(const [i,item] of [create(0),create(1),create(2),regular,named,plain,undefined,double,new ItemStack('minecraft:emerald')].entries()){
    bag.setItem(i,item);
    bag.setItem(9+i,item);
  }
  for(const j of [0,1,2])bag.setItem(27+j,create(j));
  const fake=new ItemStack('minecraft:paper');
  fake.nameTag='[MOSS I]';
  bag.setItem(18,fake);
  const offColor=new ItemStack('minecraft:paper');
  offColor.setLore([tokens[2]]);
  bag.setItem(19,offColor);
  const long=create(1);
  long.setLore([tokens[1],'Over the reef and through the fog','Follow the lighthouse home']);
  bag.setItem(20,long);
  const repeated=create(0);
  repeated.setLore([tokens[0],tokens[0]]);
  bag.setItem(21,repeated);
}

system.afterEvents.scriptEventReceive.subscribe(e=>{
  const p=e.sourceEntity;
  if(e.id!=='leaf:test'||!(p instanceof Player))return;
  if(e.message==='deal')setup(p);
  if(e.message==='read'){
    const bag=p.getComponent('minecraft:inventory').container;
    const rows=[];
    for(let i=0;i<bag.size;i++){
      const x=bag.getItem(i);
      if(x)rows.push([i,x.typeId,x.nameTag,x.getLore()]);
    }
    for(let k=0;k<rows.length;k+=9)p.sendMessage('Leaf '+JSON.stringify(rows.slice(k,k+9)));
  }
});
