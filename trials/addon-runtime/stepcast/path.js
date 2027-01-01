// One centered, cardinal lane. The grid is in half-blocks except for world positions.
export const directions = [{x:1,z:0},{x:-1,z:0},{x:0,z:1},{x:0,z:-1}];
const full = new Set(['stone','cobblestone','stone_bricks','stonebrick','deepslate_tiles',
  'polished_deepslate','deepslate_bricks','polished_andesite','oak_planks','spruce_planks',
  'dark_oak_planks','cyan_concrete','white_concrete','orange_concrete','cut_copper',
  'grass_block','dirt','grass','sea_lantern','smooth_stone'].map(id=>'minecraft:'+id));
const stairs = new Set(['oak_stairs','spruce_stairs','stone_brick_stairs'].map(id=>'minecraft:'+id));
const slabs = new Set(['oak_slab','spruce_slab','smooth_stone_slab'].map(id=>'minecraft:'+id));
const radius=0.32;
const refuse = reason => { throw Error(reason); };

export function heading(view) {
  const size=Math.hypot(view.x,view.z);
  if (size<0.4) return -1;
  return directions.findIndex(v=>(v.x*view.x+v.z*view.z)/size>0.96);
}

// Position is at the center of the sample's half-cell along the chosen axis.
export function occupied(block,axis,upper,far) {
  if(!block) return refuse('unloaded');
  const id=block.typeId;
  if(id==='minecraft:air') return false;
  if(full.has(id)) return true;
  if(slabs.has(id)) {
    const side=block.permutation.getState('minecraft:vertical_half');
    if(side!=='bottom' && side!=='top') return refuse('shape');
    return (side==='top')===upper;
  }
  if(!stairs.has(id)) return refuse('shape');
  const s=block.permutation.getAllStates();
  if(s.upside_down_bit!==false || s['minecraft:corner']!=='none') return refuse('shape');
  const dir=directions[s.weirdo_direction];
  if(!dir?.[axis]) return refuse('side');
  return !upper || far===(dir[axis]>0);
}

function grid(read,anchor,axis) {
  const origin={x:Math.floor(anchor.x),z:Math.floor(anchor.z)};
  const seen=new Map();
  function solid(i,h) {
    const along=Math.floor(i/2),y=Math.floor(h/2),key=along+','+y;
    if(!seen.has(key)) seen.set(key,read({...origin,[axis]:along,y}));
    return occupied(seen.get(key),axis,h>2*y,i>2*along);
  }
  function span(a,b,test) {
    const low=Math.floor((Math.min(a,b)-radius)*2);
    const high=Math.floor((Math.max(a,b)+radius)*2);
    for(let i=low;i<=high;i++) if(test(i)) return true;
    return false;
  }
  function clear(a,b,level) {
    for(let h=level;h<level+4;h++) {
      if(span(a,b,i=>solid(i,h))) return refuse('blocked');
    }
  }
  function floorAt(u,prev) {
    const center=Math.floor(2*u);
    for(let level=prev+1;level>=prev-1;level--) {
      if(!span(u,u,i=>solid(i,level-1))) continue;
      if(!solid(center,level-1) && !solid(center,level-2)) return refuse('gap');
      clear(u,u,level);
      return level;
    }
    return refuse('gap');
  }
  return (p,u)=>{
    const level=Math.round(2*p.y);
    if(floorAt(p[axis],level)!==level) return refuse('changed');
    const next=floorAt(u,level);
    clear(p[axis],u,Math.max(level,next));
    return {...p,[axis]:u,y:next/2};
  };
}

export function plan(read,start,n) {
  if(!directions[n]) return refuse('align');
  const axis=n<2?'x':'z', v=directions[n][axis];
  const origin={x:Math.floor(start.x)+0.5,z:Math.floor(start.z)+0.5,y:Math.round(start.y*2)/2};
  if(Math.abs(origin.x-start.x)>0.12 || Math.abs(origin.z-start.z)>0.12 ||
     Math.abs(origin.y-start.y)>0.01) return refuse('align');
  const step=grid(read,origin,axis),points=[];
  let prev=origin;
  for(let i=1;i<=24;i++) {
    prev=step(prev,origin[axis]+v*i/4);
    points.push(prev);
  }
  return {origin,axis,points};
}

export function live(read,prev,dest,axis) {
  return grid(read,prev,axis)(prev,dest[axis]).y===dest.y;
}

export function legs(a,b) {
  if (a.y===b.y) return [b];
  const high=a.y<b.y?{...a,y:b.y}:{...b,y:a.y};
  return [high,b];
}
