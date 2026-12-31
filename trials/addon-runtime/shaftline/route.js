// The path uses feet coordinates. It assumes a standing player and ordinary cube terrain.
export const logs = new Set(['oak','spruce','dark_oak'].flatMap(k =>
  ['minecraft:'+k+'_log','minecraft:stripped_'+k+'_log']));
export const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
export const mix = (a,b,f) => ({x:a.x+(b.x-a.x)*f, y:a.y+(b.y-a.y)*f, z:a.z+(b.z-a.z)*f});
const radius = 0.33, head = 1.84, eps = 0.001;
const halves = new Set(['minecraft:oak_slab','minecraft:spruce_slab','minecraft:smooth_stone_slab']);

export function shape(block) {
  if (!block) throw Error('Unloaded');
  const id = block.typeId;
  if (id === 'minecraft:air') return;
  if (halves.has(id)) {
    const side = block.permutation.getState('minecraft:vertical_half');
    if (side === 'bottom') return [0,0.5];
    if (side === 'top') return [0.5,1];
  }
  if (id.endsWith('_fence') || id.endsWith('_wall') || id.endsWith('_fence_gate')) return [0,1.5];
  // Unknown shapes, stairs and liquids block the whole cell.
  return [0,1];
}

// Segment versus a box extended by the player's radius and head height.
// Intersect the three valid parameter ranges. A diagonal may miss a broad-phase corner.
function overlaps(a,b,x,y,z,lo,hi) {
  let t0=0, t1=1;
  for (const [start,end,min,max] of [
    [a.x,b.x,x-radius+eps,x+1+radius-eps],
    [a.z,b.z,z-radius+eps,z+1+radius-eps],
    [a.y,b.y,y+lo-head+eps,y+hi-eps]
  ]) {
    const diff=end-start;
    if (!diff) {
      if (start < min || start > max) return false;
      continue;
    }
    const t=(min-start)/diff, u=(max-start)/diff;
    t0=Math.max(t0,Math.min(t,u));
    t1=Math.min(t1,Math.max(t,u));
    if (t0>t1) return false;
  }
  return true;
}

export function firstObstacle(read,a,b) {
  for (let x=Math.floor(Math.min(a.x,b.x)-radius); x<=Math.floor(Math.max(a.x,b.x)+radius); x++) {
    for (let z=Math.floor(Math.min(a.z,b.z)-radius); z<=Math.floor(Math.max(a.z,b.z)+radius); z++) {
      for (let y=Math.floor(Math.min(a.y,b.y)-0.5); y<=Math.floor(Math.max(a.y,b.y)+head); y++) {
        const pos={x,y,z}, block=read(pos), size=shape(block);
        if (size && overlaps(a,b,x,y,z,size[0],size[1])) return {...pos,id:block.typeId};
      }
    }
  }
}

export function plan(read,start,anchor) {
  const end={x:anchor.x+0.5,y:anchor.y+1,z:anchor.z+0.5};
  const span=Math.hypot(end.x-start.x,end.z-start.z);
  if (span < 2 || distance(start,end)>14 || Math.abs(end.y-start.y)>8) return {reason:'range'};
  // Clear the lip before crossing it. On descent keep clear of the starting ledge.
  const peak=Math.max(start.y,end.y)+0.12;
  const shoulder=Math.min(0.62,1-1.25/span);
  const rise=end.y>=start.y;
  const elbow={...mix(start,end,rise ? shoulder : 1-shoulder),y:peak};
  const waypoints=rise ? [elbow,{...end,y:peak},end] : [{...start,y:peak},elbow,end];
  const obstacle=firstObstacle(read,end,end);
  if (obstacle) return {reason:'landing',obstacle};
  let from=start;
  const points=[];
  for (const to of waypoints) {
    const count=Math.ceil(distance(from,to)/0.42);
    for (let i=1;i<=count;i++) {
      const p=mix(from,to,i/count);
      const hit=firstObstacle(read,points.at(-1)??start,p);
      if (hit) return {reason:'obstacle',obstacle:hit};
      points.push(p);
    }
    from=to;
  }
  return {end,points};
}
