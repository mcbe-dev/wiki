// Block-style models: every cube face points at a 16x16 swatch of one palette sheet.
import {canvas,encode} from "../pocket-2048/art.mjs";

const swatches={
  stone:"8b929c",stoneDark:"6c737e",stoneLight:"a9b0b8",moss:"6f9a52",
  white:"f4f4ee",dimple:"d5d7d3",wood:"9a6a3c",woodDark:"6f4a28",
  woodLight:"c08c55",rope:"d9c79a",rubber:"d2483e",leather:"7a4a2c",
  skin:"f0c29a",hair:"8a8f96",suit:"2c3654",suitDark:"1f2740",
  tie:"d8403a",shirt:"ffffff",shoe:"1a1a1e",eye:"20222a",
  gold:"ffd23e",goldLight:"fff0a0",goldDark:"e09a1c",red:"ef5b4c",
  orange:"f5a23c",yellow:"f6de5a",green:"59d36a",navy:"173247",
  paper:"fff8e6",blush:"ef9a86",cyan:"8fe6ff",black:"0e1216"
};
const names=Object.keys(swatches),columns=8,sheetSize=128;
const hex=c=>c.match(/../g).map(v=>parseInt(v,16));
export function palette() {
  const c=canvas(sheetSize,sheetSize);
  names.forEach((name,i)=>{
    const base=hex(swatches[name]),ox=i%columns*16,oy=Math.floor(i/columns)*16;
    for(let y=0;y<16;y++) for(let x=0;x<16;x++) {
      const n=Math.imul(x*7+i*13+1,374761393)^Math.imul(y*5+3,668265263),shade=(((n>>>9)%5)-2)*(name==="white" || name.startsWith("gold") ? 2 : 4);
      c.set(ox+x,oy+y,base.map(v=>Math.max(0,Math.min(255,v+shade))));
    }
  });
  return encode(c);
}
const face=(name,w,h)=>{
  const i=names.indexOf(name);
  if(i<0) throw Error("Unknown swatch "+name);
  return {uv:[i%columns*16,Math.floor(i/columns)*16],uv_size:[Math.min(16,Math.max(1,w)),Math.min(16,Math.max(1,h))]};
};
const cube=(color,x,y,z,w,h,d,extra={})=>{
  const colors=typeof color==="string" ? {all:color} : color,at=side=>colors[side] ?? colors.all;
  return {origin:[x,y,z],size:[w,h,d],uv:{north:face(at("north"),w,h),south:face(at("south"),w,h),east:face(at("east"),d,h),west:face(at("west"),d,h),
    up:face(at("up"),w,d),down:face(at("down"),w,d)},...extra};
};
const geometry=(id,bones,size=[4,4,0])=>({description:{identifier:"geometry.skipstone."+id,texture_width:sheetSize,texture_height:sheetSize,
  visible_bounds_width:size[0],visible_bounds_height:size[1],visible_bounds_offset:[0,size[2],0]},bones});
// A ball or pebble from stacked slices.
function slices(color,rx,ry,rz,n) {
  const list=[];
  for(let i=0;i<n;i++) {
    const y0=-ry+2*ry*i/n,h=2*ry/n,t=Math.abs((i+.5)/n*2-1),k=Math.sqrt(1-t*t*.86);
    for(const [a,b] of [[1,.62],[.62,1],[.86,.86]]) list.push(cube(typeof color==="function" ? color(i,n) : color,-rx*k*a,y0,-rz*k*b,2*rx*k*a,h,2*rz*k*b));
  }
  return list;
}
const eyes=(y,z,gap=3)=>[-1,1].flatMap(s=>[cube("eye",s*gap-.8,y-1,z-.3,1.6,2.2,.5),cube("shirt",s*gap-.1,y+.3,z-.45,.6,.6,.3),
  cube("blush",s*(gap+2.2)-.7,y-1.6,z-.1,1.4,.8,.4)]);
const spin={name:"spin",parent:"root",pivot:[0,0,0]};
const root={name:"root",pivot:[0,0,0]};
// Model north is the way an entity with yaw 0 looks, which is world +Z here.
const pebble=geometry("pebble",[root,{...spin,cubes:[
  ...slices((i,n)=>i===n-1 ? "stoneLight" : i===0 ? "stoneDark" : "stone",7.4,3.4,8,5),
  cube("moss",-4,3.1,1,5,.7,4),cube("moss",1.5,3.05,-1,2,.6,3),...eyes(.4,-8.1,2.6)]}]);
const dimples=[];
for(let a=0;a<8;a++) for(const y of [-2.8,0,2.8]) {
  const r=y ? 5.7 : 6.45,angle=a*Math.PI/4+(y ? Math.PI/8 : 0);
  dimples.push(cube("dimple",Math.sin(angle)*r-.55,y-.55,Math.cos(angle)*r-.55,1.1,1.1,1.1));
}
const golf=geometry("golf",[root,{...spin,cubes:[...slices("white",6.2,6.2,6.2,7),...dimples]}]);
// Flies head first, arms out.
const boss=geometry("boss",[root,{...spin,cubes:[
  cube({all:"suit",down:"suit"},-4,-2,-3,8,4,11),cube("shirt",-1.5,-2.2,-3.1,3,.5,6),cube("tie",-.6,-2.5,-3,1.2,.5,7),cube("tie",-1,-2.6,3.4,2,.5,2),
  cube("suitDark",-3.8,-1.7,8,3.4,3.4,9),cube("suitDark",.4,-1.7,8,3.4,3.4,9),cube("shoe",-3.9,-2.8,17,3.5,4.6,2.2),cube("shoe",.4,-2.8,17,3.5,4.6,2.2),
  cube("suit",-6.9,-1.5,-12,2.9,3,11),cube("suit",4,-1.5,-12,2.9,3,11),cube("shirt",-6.8,-1.4,-13,2.7,2.8,1),cube("shirt",4.1,-1.4,-13,2.7,2.8,1),
  cube("skin",-6.7,-1.3,-15,2.5,2.6,2),cube("skin",4.2,-1.3,-15,2.5,2.6,2),
  cube("skin",-3.7,-3,-10,7.4,7,7),cube("hair",-4,1.6,-7,8,2.8,4.4),cube("hair",-4,-.5,-6,.7,3,3),cube("hair",3.3,-.5,-6,.7,3,3),
  cube("eye",-2.4,.4,-10.3,1.3,1.5,.5),cube("eye",1.1,.4,-10.3,1.3,1.5,.5),cube("black",-3,.1,-10.5,2.5,.3,.4),cube("black",.5,.1,-10.5,2.5,.3,.4),
  cube("hair",-2,-1.5,-10.6,4,.9,.7),cube("red",-1,-2.5,-10.3,2,.6,.4)]}]);
const withMark=geo=>({...geo,bones:[...geo.bones,{name:"mark",parent:"root",pivot:[0,0,0],cubes:Array.from({length:16},(_,i)=>{
  const a=i/16*360,rad=a*Math.PI/180;
  return cube("goldLight",Math.sin(rad)*13-2.2,0,Math.cos(rad)*13-.6,4.4,.2,1.2,{pivot:[Math.sin(rad)*13,0,Math.cos(rad)*13],rotation:[0,-a,0]});
})}]});

const ring=geometry("ring",[root,{name:"turn",parent:"root",pivot:[0,0,0],cubes:Array.from({length:16},(_,i)=>{
  const a=i/16*360,rad=a*Math.PI/180,x=Math.sin(rad)*19,y=Math.cos(rad)*19;
  return cube({all:"gold",up:"goldLight",north:i%2 ? "goldLight" : "gold",south:i%2 ? "goldLight" : "gold",down:"goldDark"},x-4,y-1.5,-1.5,8,3,3,{pivot:[x,y,0],rotation:[0,0,a]});
})}],[4,4,0]);
const flag=geometry("flag",[root,...[-1,1].map(s=>({name:s<0 ? "left" : "right",parent:"root",pivot:[s*220,0,0],cubes:[
  cube("woodLight",s*220-2,-60,-2,4,160,4),cube("gold",s*220-3,100,-3,6,6,6)]})),
  ...Array.from({length:22},(_,i)=>({name:"cloth"+i,parent:"root",pivot:[0,96,0],cubes:[cube(i%2 ? "gold" : "paper",-220+i*20,84,-.5,20,12,1)]}))],[30,14,4]);

export const dotCount=14,dotStep=5;
const sling=geometry("sling",[root,
  {name:"stand",parent:"root",pivot:[0,0,0],cubes:[cube("woodDark",-9,0,-9,18,3,18),cube("wood",-7,3,-7,14,2,14)]},
  {name:"turn",parent:"root",pivot:[0,0,0],cubes:[cube("wood",-3,5,-3,6,22,6),cube("rope",-3.4,18,-3.4,6.8,4,6.8),cube("wood",-15,26,-3,30,5,6),
    cube("wood",-15,31,-2.5,5,20,5),cube("wood",10,31,-2.5,5,20,5),cube("woodLight",-15.5,51,-3,6,3,6),cube("woodLight",9.5,51,-3,6,3,6),
    cube("rope",-15.4,44,-2.9,5.8,4,5.8),cube("rope",9.6,44,-2.9,5.8,4,5.8)]},
  {name:"band_l",parent:"turn",pivot:[-12.5,46,0],cubes:[cube("rubber",-13.3,45,0,1.6,2,16)]},
  {name:"band_r",parent:"turn",pivot:[12.5,46,0],cubes:[cube("rubber",11.7,45,0,1.6,2,16)]},
  {name:"pouch",parent:"turn",pivot:[0,46,0],cubes:[cube("leather",-5,42.5,7.5,10,7,1.4),cube("leather",-5.6,43.5,4,1,5,4),cube("leather",4.6,43.5,4,1,5,4)]},
  {name:"gauge",parent:"root",pivot:[40,4,0],cubes:[cube("navy",33,2,0,14,68,1.6),cube("paper",35,4,-.3,10,64,1)]},
  ...[["red",0,.4],["orange",.4,.3],["yellow",.7,.2],["green",.9,.1]].map(([color,from,part])=>
    ({name:"zone_"+color,parent:"gauge",pivot:[40,4,0],cubes:[cube(color,35.6,4.5+from*63,-.9,8.8,part*63,3.2)]})),
  {name:"needle",parent:"gauge",pivot:[40,4.5,0],cubes:[cube("paper",29,3,-2.2,22,3,6),cube("black",28,3.6,-2.6,24,1.8,6.8)]},
  {name:"dots",parent:"root",pivot:[0,0,0]},
  ...Array.from({length:dotCount},(_,i)=>({name:"dot"+i,parent:"dots",pivot:[0,0,0],cubes:[cube(i%2 ? "paper" : "cyan",-4,0,-9,8,1,18)]}))
],[16,8,3]);
sling.description.visible_bounds_width=170;

export const geometries={pebble:withMark(pebble),golf:withMark(golf),boss:withMark(boss),ring,flag,sling};
