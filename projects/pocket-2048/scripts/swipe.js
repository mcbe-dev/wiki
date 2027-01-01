export const columns=6;
const settleTicks=3,holdTicks=10;

const at=cell=>[cell%columns,Math.floor(cell/columns)];
const reach=(from,to)=>{
  const [ax,ay]=at(from),[bx,by]=at(to);
  return [bx-ax,by-ay];
};
const far=(from,to)=>Math.max(...reach(from,to).map(Math.abs));

export const touch=(cell,tick)=>({start:cell,last:cell,tick});
export function cross(trail,cells,tick) {
  trail.last=cells.reduce((a,b)=>far(trail.start,b)>far(trail.start,a) ? b : a);
  trail.tick=tick;
}
export function heading(trail,tick) {
  const [dx,dy]=reach(trail.start,trail.last),needed=tick-trail.tick>=settleTicks ? 1 : 2;
  if(Math.abs(dx)===Math.abs(dy) || far(trail.start,trail.last)<needed) return null;
  return Math.abs(dx)>Math.abs(dy) ? dx>0 ? "R" : "L" : dy>0 ? "D" : "U";
}
export const stale=(trail,tick)=>tick-trail.tick>holdTicks;
