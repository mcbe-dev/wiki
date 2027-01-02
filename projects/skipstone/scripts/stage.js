// Where everything stands. Flights always run toward +Z, so the same strip of chunks is used again and again.
import {BlockPermutation,BlockVolume,system,world} from "@minecraft/server";

const originKey="skipstone:origin",builtKey="skipstone:built";
// y is the first air block above the water.
export const origin=()=>world.getDynamicProperty(originKey);
export const setOrigin=at=>{
  world.setDynamicProperty(originKey,at);
  world.setDynamicProperty(builtKey,"");
};
export const at=(x,y,z)=>{
  const o=origin();
  return {x:o.x+.5+x,y:o.y+y,z:o.z+z};
};
export const spots={
  player:()=>at(-2.6,1,-.6),sling:()=>at(0,1,0),stone:()=>at(0,3.9,-.4),
  aimCamera:()=>at(1.1,5.6,-7.5),aimFocus:()=>at(-.4,1.6,14)
};

const cell=32,hash=(n,salt)=>{
  let h=Math.imul(n*2+1,374761393)^Math.imul(salt+7,668265263);
  h=Math.imul(h^h>>>13,1274126177);
  return ((h^h>>>16)>>>0)/4294967296;
};
const zones=[
  {until:8,top:"minecraft:sand",body:"minecraft:sandstone",kinds:["palm","palm","rock"]},
  {until:16,top:"minecraft:grass_block",body:"minecraft:stone",kinds:["cherry","cherry","rock"]},
  {until:26,top:"minecraft:snow",body:"minecraft:packed_ice",kinds:["spike","spike","rock"]},
  {until:1e9,top:"minecraft:end_stone",body:"minecraft:obsidian",kinds:["crystal","crystal","rock"]}
];
const fill=(dimension,a,b,type)=>dimension.fillBlocks(new BlockVolume(a,b),type);
function* disc(dimension,x,y,z,r,type) {
  for(let dz=-Math.floor(r);dz<=r;dz++) {
    const half=Math.floor(Math.sqrt(r*r-dz*dz));
    fill(dimension,{x:x-half,y,z:z+dz},{x:x+half,y,z:z+dz},type);
    yield;
  }
}
const leaves=id=>BlockPermutation.resolve(id,{persistent_bit:true});
function* island(dimension,n,side) {
  const o=origin(),pick=salt=>hash(n,salt+(side>0 ? 50 : 0)),zone=zones.find(({until})=>n<until);
  if(pick(1)<.22) return;
  const r=3+Math.floor(pick(2)*5),x=o.x+side*(21+r+Math.floor(pick(3)*16)),z=o.z+n*cell+6+Math.floor(pick(4)*20),y=o.y;
  for(let d=3;d>0;d--) yield* disc(dimension,x,y-d,z,r+2-d*.6,d===1 ? zone.top : zone.body);
  yield* disc(dimension,x,y,z,r*.62,zone.top);
  const kind=zone.kinds[Math.floor(pick(5)*zone.kinds.length)],tall=5+Math.floor(pick(6)*4);
  if(kind==="palm") {
    const bend=pick(7)<.5 ? 1 : -1,tip=x+bend*2;
    for(let i=1;i<=tall;i++) fill(dimension,{x:x+(i>tall*.45 ? bend : 0)+(i>tall*.8 ? bend : 0),y:y+i,z},{x:x+(i>tall*.45 ? bend : 0)+(i>tall*.8 ? bend : 0),y:y+i,z},"minecraft:jungle_log");
    yield;
    const leaf=leaves("minecraft:jungle_leaves");
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]) for(let i=0;i<=3;i++) {
      const p={x:tip+dx*i,y:y+tall+(i===3 ? 0 : 1),z:z+dz*i};
      fill(dimension,p,p,leaf);
    }
  } else if(kind==="cherry") {
    fill(dimension,{x,y:y+1,z},{x,y:y+tall-1,z},"minecraft:cherry_log");
    for(let i=0;i<3;i++) yield* disc(dimension,x,y+tall-1+i,z,3.2-i*.9,leaves("minecraft:cherry_leaves"));
  } else if(kind==="spike") {
    for(let i=1;i<=tall+3;i++) yield* disc(dimension,x,y+i,z,Math.max(.5,r*.5*(1-i/(tall+4))),"minecraft:packed_ice");
  } else if(kind==="crystal") {
    for(let i=1;i<=tall+2;i++) yield* disc(dimension,x+Math.floor(i/3)*side,y+i,z,Math.max(.5,1.9-i*.2),"minecraft:amethyst_block");
    fill(dimension,{x:x-2,y:y+1,z:z-1},{x:x-2,y:y+1,z:z-1},"minecraft:sea_lantern");
  } else {
    for(let i=1;i<=3;i++) yield* disc(dimension,x+(i>1 ? 1 : 0),y+i,z,Math.max(1,r*.55-i*.6),i===2 ? "minecraft:mossy_cobblestone" : "minecraft:stone");
    fill(dimension,{x:x+1,y:y+4,z},{x:x+1,y:y+4,z},"minecraft:lantern");
  }
}
function* dock(dimension) {
  const o=origin(),b=(x1,y1,z1,x2,y2,z2,type)=>fill(dimension,{x:o.x+x1,y:o.y+y1,z:o.z+z1},{x:o.x+x2,y:o.y+y2,z:o.z+z2},type);
  b(-4,0,-9,4,0,1,"minecraft:spruce_planks");
  b(-4,0,-9,-4,0,1,"minecraft:stripped_spruce_log");
  b(4,0,-9,4,0,1,"minecraft:stripped_spruce_log");
  yield;
  for(const x of [-4,4]) for(const z of [-9,-4,1]) {
    b(x,-8,z,x,1,z,"minecraft:spruce_log");
    b(x,2,z,x,2,z,"minecraft:lantern");
  }
  for(const x of [-4,4]) for(const [z1,z2] of [[-8,-5],[-3,0]]) b(x,1,z1,x,1,z2,"minecraft:spruce_fence");
  b(-3,1,-9,3,1,-9,"minecraft:spruce_fence");
}

const jobs=new Map();
// Builds the scenery of the cells whose chunks are loaded. Each cell is built once per world.
export function decorate(dimension,z) {
  const built=world.getDynamicProperty(builtKey) ?? "",n=Math.floor(z/cell);
  if(n<0 || built[n+1]==="1" || jobs.has(n)) return;
  const o=origin(),corner={y:o.y,z:o.z+n*cell};
  const loaded=[-44,44].every(x=>[0,cell+6].every(dz=>dimension.getBlock({x:o.x+x,y:corner.y,z:corner.z+dz})));
  if(!loaded) return;
  jobs.set(n,system.runJob(function*() {
    try {
      if(n===0) yield* dock(dimension);
      for(const side of [-1,1]) yield* island(dimension,n,side);
      const done=(world.getDynamicProperty(builtKey) ?? "").padEnd(n+2,"0");
      world.setDynamicProperty(builtKey,done.slice(0,n+1)+"1"+done.slice(n+2));
    } catch(error) {
      console.warn("Skipstone scenery",n,String(error));
    } finally {
      jobs.delete(n);
    }
  }()));
}
