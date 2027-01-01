import { BlockPermutation, GameMode, Player, system } from '@minecraft/server';

export const stair = 'minecraft:oak_stairs';
export const slab = 'minecraft:oak_slab';
export const half = 'minecraft:vertical_half';
export const directions = [{x:1,z:0},{x:-1,z:0},{x:0,z:1},{x:0,z:-1}];
export const round = x => +x.toFixed(3);

function calibrate(p) {
  p.runCommand('fill -6 63 -6 6 63 6 stone');
  p.runCommand('fill -6 64 -6 6 73 6 air');
  p.setGameMode(GameMode.Survival);
  const d=p.dimension;
  const target=d.getBlock({x:0,y:64,z:0});
  const queue=[];
  for(let n=0;n<4;n++) {
    const v=directions[n];
    for(const along of [0.10,0.19,0.21,0.90]) {
      queue.push({n,b:false,along,x:0.5+v.x*(along-0.5),z:0.5+v.z*(along-0.5)});
    }
  }
  for(const along of [0.10,0.90])queue.push({n:2,b:true,along,x:0.5,z:along});
  for(const side of ['bottom','top']) queue.push({n:-1,side,x:0.5,z:0.5});
  function next(){
    const c=queue.shift();
    if(!p.isValid || !c) return;
    const {x,z,n}=c;
    const permutation=n<0?BlockPermutation.resolve(slab,{[half]:c.side}):
      BlockPermutation.resolve(stair,{weirdo_direction:n,upside_down_bit:c.b});
    target.setPermutation(permutation);
    const hit=d.getBlockFromRay({x,y:67,z},{x:0,y:-1,z:0},{maxDistance:5});
    p.teleport({x,y:65.6,z},{rotation:{x:55,y:0}});
    p.clearVelocity();
    const row={...c,states:target.permutation.getAllStates(),ray:hit&&[hit.block.typeId,hit.face,round(hit.faceLocation.y)]};
    system.runTimeout(()=>{
      if(!p.isValid)return;
      const loc=p.location;
      p.sendMessage('Tread '+JSON.stringify({...row,at:[round(loc.x),round(loc.y),round(loc.z),+p.isOnGround]}));
      next();
    },15);
  }
  next();
}


function probeFaces(p) {
  const d=p.dimension;
  for(const cell of [{x:0,y:64,z:0},{x:-4,y:-20,z:-4}]) {
    const block=d.getBlock(cell);
    const old=block.permutation;
    try {
      for(const perm of [BlockPermutation.resolve('minecraft:stone'),BlockPermutation.resolve(slab,{[half]:'bottom'}),
        BlockPermutation.resolve(slab,{[half]:'top'}),BlockPermutation.resolve(stair,{weirdo_direction:2,upside_down_bit:false})]) {
        block.setPermutation(perm);
        for(const z of [0.21,0.90]) {
          const src={x:cell.x+0.5,y:cell.y+3,z:cell.z+z};
          const hit=d.getBlockFromRay(src,{x:0,y:-1,z:0},{maxDistance:5});
          p.sendMessage('Faces '+JSON.stringify({src,id:block.typeId,states:block.permutation.getAllStates(),
            at:hit?.block.location,face:hit?.face,offset:hit?.faceLocation}));
        }
      }
    } finally {block.setPermutation(old);}
  }
}

system.afterEvents.scriptEventReceive.subscribe(e=>{
  if(e.id==='stair:faces' && e.sourceEntity instanceof Player) probeFaces(e.sourceEntity);
  if(e.id==='stair:measure' && e.sourceEntity instanceof Player) {
    try {calibrate(e.sourceEntity);} catch(err){e.sourceEntity.sendMessage('Tread '+JSON.stringify({error:String(err)}));}
  }
});
