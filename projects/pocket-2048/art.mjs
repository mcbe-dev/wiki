import fs from "node:fs";
import {crc32,deflateSync} from "node:zlib";
import {cellOf,sizes,themes} from "./scripts/layout.js";
import {maxExp} from "./scripts/rules.js";

const out=new URL("./build/rp/textures/pocket2048/",import.meta.url);
const hex=c=>c.match(/../g).map(v=>parseInt(v,16));
const mix=(a,b,k)=>a.map((v,i)=>Math.round(v+(b[i]-v)*k));
const white=[255,255,255],black=[0,0,0];
const lighter=(c,k)=>mix(c,white,k),darker=(c,k)=>mix(c,black,k);

export function encode({w,h,data}) {
  const chunk=(type,body)=>{
    const head=Buffer.alloc(4),tail=Buffer.alloc(4),named=Buffer.concat([Buffer.from(type),body]);
    head.writeUInt32BE(body.length);
    tail.writeUInt32BE(crc32(named));
    return Buffer.concat([head,named,tail]);
  };
  const ihdr=Buffer.alloc(13),raw=Buffer.alloc((w*4+1)*h);
  ihdr.writeUInt32BE(w,0);
  ihdr.writeUInt32BE(h,4);
  ihdr.set([8,6],8);
  for(let y=0;y<h;y++) data.copy(raw,y*(w*4+1)+1,y*w*4,(y+1)*w*4);
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk("IHDR",ihdr),chunk("IDAT",deflateSync(raw,{level:9})),chunk("IEND",Buffer.alloc(0))]);
}
export function canvas(w,h) {
  const data=Buffer.alloc(w*h*4);
  const set=(x,y,c,a=255)=>{ if(x>=0 && y>=0 && x<w && y<h) data.set([...c,a],(y*w+x)*4); };
  const rect=(x,y,rw,rh,c,a)=>{ for(let j=y;j<y+rh;j++) for(let i=x;i<x+rw;i++) set(i,j,c,a); };
  const get=(x,y)=>[...data.subarray((y*w+x)*4,(y*w+x)*4+3)];
  return {w,h,data,set,rect,get};
}
export function scaled(image,k) {
  const big=canvas(image.w*k,image.h*k);
  for(let y=0;y<big.h;y++) for(let x=0;x<big.w;x++) {
    const at=(Math.floor(y/k)*image.w+Math.floor(x/k))*4;
    big.data.set(image.data.subarray(at,at+4),(y*big.w+x)*4);
  }
  return big;
}

const glyphs=(w,text)=>Object.fromEntries(text.trim().split(/\n\s*/).map((line,d)=>[d,line.split(" ").map(row=>{
  if(row.length!==w) throw Error("Glyph "+d+" "+row);
  return row;
})]));
const bold=glyphs(6,`
  .####. ###### ##..## ##..## ##..## ##..## ##..## ###### .####.
  ..##.. .###.. ####.. ..##.. ..##.. ..##.. ..##.. ###### ######
  #####. ###### ....## ...### ..###. .###.. ###... ###### ######
  #####. ###### ....## ..#### ..#### ....## ....## ###### #####.
  ##..## ##..## ##..## ###### ###### ....## ....## ....## ....##
  ###### ###### ##.... #####. ###### ....## ....## ###### #####.
  .##### ###### ##.... #####. ###### ##..## ##..## ###### .####.
  ###### ###### ....## ...##. ...##. ..##.. ..##.. .##... .##...
  .####. ###### ##..## .####. ###### ##..## ##..## ###### .####.
  .####. ###### ##..## ##..## ###### .##### ....## ###### #####.`);
const thin=glyphs(5,`
  .###. #...# #...# #...# #...# #...# .###.
  ..#.. .##.. ..#.. ..#.. ..#.. ..#.. .###.
  .###. #...# ....# ..##. .#... #.... #####
  .###. #...# ....# ..##. ....# #...# .###.
  ...#. ..##. .#.#. #..#. ##### ...#. ...#.
  ##### #.... ####. ....# ....# #...# .###.
  ..##. .#... #.... ####. #...# #...# .###.
  ##### #...# ....# ...#. ..#.. ..#.. ..#..
  .###. #...# #...# .###. #...# #...# .###.
  .###. #...# #...# .#### ....# ...#. .##..`);
const narrow=glyphs(4,`
  .##. #..# #..# #..# #..# #..# .##.
  .#.. ##.. .#.. .#.. .#.. .#.. ###.
  .##. #..# ...# ..#. .#.. #... ####
  .##. #..# ...# .##. ...# #..# .##.
  ..#. .##. #.#. #.#. #### ..#. ..#.
  #### #... ###. ...# ...# #..# .##.
  .##. #... #... ###. #..# #..# .##.
  #### ...# ...# ..#. ..#. .#.. .#..
  .##. #..# #..# .##. #..# #..# .##.
  .##. #..# #..# .### ...# ...# .##.`);
const tiny=glyphs(3,`
  ### #.# #.# #.# ###
  .#. ##. .#. .#. ###
  ### ..# ### #.. ###
  ### ..# ### ..# ###
  #.# #.# ### ..# ..#
  ### #.. ### ..# ###
  ### #.. ### #.# ###
  ### ..# .#. .#. .#.
  ### #.# ### #.# ###
  ### #.# ### ..# ###`);
const fonts=[[bold,4],[bold,3],[thin,3],[bold,2],[thin,2],[narrow,2],[tiny,2]];
const widthOf=(font,k,text)=>text.length*font[0][0].length*k+(text.length-1)*k;

function number(image,value,color,rim) {
  const text=String(value),room=image.w-6;
  const [font,k]=fonts.find(([f,s])=>widthOf(f,s,text)<=room);
  const x0=Math.floor((image.w-widthOf(font,k,text))/2),y0=Math.floor((image.h-3-font[0].length*k)/2);
  const draw=(dx,dy,c)=>[...text].forEach((digit,n)=>font[digit].forEach((row,y)=>[...row].forEach((bit,x)=>{
    if(bit==="#") image.rect(x0+dx+(n*(font[0][0].length+1)+x)*k,y0+dy+y*k,k,k,c);
  })));
  if(rim.outline) for(let dy=-2;dy<=3;dy++) for(let dx=-2;dx<=2;dx++) draw(dx,dy,rim.outline);
  if(rim.drop) draw(0,2,rim.drop);
  draw(0,0,color);
}

const ore=["d0d1d5","8c8d90","bd6429","ffb98a","ce2727","ff8a8a","e1b922","387e24","9ddf77","2e6be5","d9af4e","4d26bd","c42b9b","2ccea6","89afff","1e1e20","ffffff"];
function raised(image,fill) {
  const {w,h,rect}=image;
  rect(0,0,w,h,hex("1e1e1f"));
  rect(1,1,w-2,h-2,fill);
  rect(1,h-3,w-2,2,darker(fill,.42));
  rect(1,1,w-3,1,lighter(fill,.3));
  rect(1,1,1,h-5,lighter(fill,.3));
  rect(w-2,1,1,h-4,lighter(fill,.16));
  rect(1,h-4,w-3,1,lighter(fill,.16));
}

const warm=["eee4da","ede0c8","f2b179","f59563","f67c5f","f65e3b","edcf72","ebc64f","e8b92e","dfa51a","cf8a00","5ea1e4","3d83d6","2f62b8","7d5bd0","5b3aa8","3c3a32"];
function flat(image,fill) {
  const {w,h,rect}=image;
  rect(1,0,w-2,h,fill);
  rect(0,1,w,h-2,fill);
  rect(2,0,w-4,1,lighter(fill,.28));
  rect(2,h-2,w-4,2,darker(fill,.14));
  rect(0,h-2,2,1,darker(fill,.14));
  rect(w-2,h-2,2,1,darker(fill,.14));
}

function dice(seed) {
  let s=seed*7919+17;
  return ()=>{
    s=Math.imul(s^(s>>>15),2246822519)+0x9e3779b9|0;
    return ((s^(s>>>13))>>>0)/4294967296;
  };
}
const pickFrom=(list,r)=>list[Math.min(list.length-1,Math.floor(r*list.length))];
const shades=(c,...steps)=>steps.map(k=>k<0 ? darker(hex(c),-k) : lighter(hex(c),k));
function grain(image,colors,r) {
  for(let y=0;y<image.h;y++) for(let x=0;x<image.w;x+=2) image.rect(x,y,2,1,pickFrom(colors,r()));
}
function cells(image,colors,gap,count,r) {
  const points=Array.from({length:count},()=>[r()*image.w,r()*image.h,pickFrom(colors,r())]);
  for(let y=0;y<image.h;y++) for(let x=0;x<image.w;x++) {
    const near=points.map(([a,b,c])=>[Math.hypot(a-x,b-y),c,a+b]).sort((a,b)=>a[0]-b[0]);
    const edge=near[1][0]-near[0][0]<1.3;
    image.set(x,y,edge ? gap : x+y<near[0][2]-3 ? lighter(near[0][1],.12) : near[0][1]);
  }
}
function planks(image,r) {
  const tones=shades("b8945f",0,-.07,.06),row=Math.ceil(image.h/4);
  for(let y=0;y<image.h;y++) for(let x=0;x<image.w;x++) image.set(x,y,tones[0]);
  for(let n=0;n<image.w*3;n++) image.rect(Math.floor(r()*image.w),Math.floor(r()*image.h),3+Math.floor(r()*5),1,pickFrom(tones,r()));
  for(let k=0;k<4;k++) {
    image.rect(0,(k+1)*row-1,image.w,1,hex("7d6039"));
    image.rect(Math.floor(image.w*(k%2 ? .25 : .7)),k*row,1,row,hex("7d6039"));
  }
}
function oreIn(color) {
  return (image,r)=>{
    grain(image,shades("7f7f7f",0,-.06,.06),r);
    for(let n=0;n<image.w/3.2;n++) {
      const x=2+Math.floor(r()*(image.w-7)),y=2+Math.floor(r()*(image.h-7)),c=hex(color);
      image.rect(x,y+1,4,2,darker(c,.25));
      image.rect(x+1,y,2,3,c);
      image.rect(x+1,y,1,1,lighter(c,.5));
    }
  };
}
function block(color,polish=.5) {
  return (image,r)=>{
    const c=hex(color),{w,h}=image;
    image.rect(0,0,w,h,c);
    for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
      const band=(x+y)%Math.round(w*.62);
      if(band<w*.12) image.set(x,y,lighter(c,polish*.5));
      else if(band<w*.18) image.set(x,y,lighter(c,polish*.25));
      else if(r()<.06) image.set(x,y,darker(c,.08));
    }
    for(const [inset,k] of [[1,0],[3,.16]]) {
      const size=w-inset*2,top=k ? darker(c,k) : lighter(c,polish),low=k ? lighter(c,polish*.4) : darker(c,.3);
      image.rect(inset,inset,size,1,top);
      image.rect(inset,inset,1,size,top);
      image.rect(inset,h-inset-1,size,1,low);
      image.rect(w-inset-1,inset,1,size,low);
    }
  };
}
const glassy=(image,r)=>{
  const {w,h}=image,core=Math.round(w*.2);
  grain(image,shades("7fd4d8",0,.06,.12),r);
  image.rect(core,core,w-core*2,h-core*2,hex("37a7c4"));
  image.rect(core+2,core+2,w-core*2-4,h-core*2-4,hex("a8f6f2"));
  image.rect(2,2,Math.round(w*.3),1,white);
  image.rect(2,2,1,Math.round(w*.3),white);
};
const portal=(image,r)=>{
  grain(image,shades("0b1a22",0,.05,-.2),r);
  for(let n=0;n<image.w*3;n++) image.set(Math.floor(r()*image.w),Math.floor(r()*image.h),pickFrom(["3ad1b0","2d7f93","7fe9d2","5c5fd6","1d4f57"].map(hex),r()));
};
const blocks=[
  (i,r)=>grain(i,shades("866043",0,-.12,.1,-.2),r),
  planks,
  (i,r)=>cells(i,shades("8b8b8b",0,-.1,.12),hex("565656"),Math.round(i.w/2.6),r),
  oreIn("2b2b2b"),oreIn("e0b596"),block("c8704f"),block("dcdcdc",.7),block("2a52b4",.35),block("b41f10",.4),block("f5cf3f",.6),
  block("62dfd6",.7),block("2bc35c",.55),
  (i,r)=>cells(i,shades("8a63c9",0,-.15,.2),hex("5b3c94"),Math.round(i.w/2.2),r),
  block("463f44",.25),
  (i,r)=>cells(i,shades("63a497",0,-.18,.18),hex("2f5d5b"),Math.round(i.w/2),r),
  glassy,portal
];
function cube(image,exp) {
  blocks[exp-1](image,dice(exp));
  const {w,h,set,get}=image;
  for(let i=0;i<w;i++) {
    set(i,h-1,darker(get(i,h-1),.45));
    set(i,h-2,darker(get(i,h-2),.28));
  }
  for(let i=0;i<w;i++) for(const [x,y] of [[i,0],[i,h-1],[0,i],[w-1,i]]) set(x,y,hex("1a1a1c"));
}

const luminance=([r,g,b])=>(r*3+g*6+b)/10;
export function tile(theme,size,exp) {
  const face=canvas(size,size),value=2**exp;
  let image;
  if(theme==="ore") {
    const fill=hex(ore[exp-1]),dark=luminance(fill)>140;
    raised(face,fill);
    image=scaled(face,2);
    number(image,value,dark ? hex("1e1e20") : white,dark ? {drop:lighter(fill,.45)} : {drop:darker(fill,.5)});
  } else if(theme==="retro") {
    const fill=hex(warm[exp-1]),dark=exp<3;
    flat(face,fill);
    image=scaled(face,2);
    number(image,value,dark ? hex("776e65") : hex("f9f6f2"),{drop:dark ? white : darker(fill,.3)});
  } else {
    cube(face,exp);
    image=scaled(face,2);
    number(image,value,white,{outline:hex("17171a")});
  }
  return image;
}

function well(size) {
  const board=canvas(152,152),cell=cellOf[size],pad=Math.floor((152-cell*size)/2);
  board.rect(0,0,152,152,hex("1e1e1f"));
  board.rect(1,1,150,150,hex("3a3b3d"));
  board.rect(1,1,150,1,hex("2a2b2c"));
  for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
    const a=pad+x*cell+1,b=pad+y*cell+1,w=cell-2;
    board.rect(a,b,w,w,hex("242426"));
    board.rect(a,b,w,2,hex("19191a"));
    board.rect(a,b+w-1,w,1,hex("47484a"));
  }
  return board;
}
const tones={
  general:["d0d1d5","b1b2b6","59595b"],green:["387e24","2c671c","1d4d13"],red:["c93636","b32c2c","7e1717"],dark:["58585a","6d6d6f","2c2c2d"]
};
export const buttonKinds=Object.keys(tones);
function face(kind,state) {
  const image=canvas(16,16),[fill,hover,shadow]=tones[kind].map(hex),{rect}=image;
  const down=state==="press",c=down || state==="hover" ? hover : fill,top=down ? 2 : 0;
  rect(0,top,16,16-top,hex("1e1e1f"));
  rect(1,top+1,14,14-top,c);
  if(!down) rect(1,13,14,2,shadow);
  rect(1,top+1,13,1,lighter(c,.25));
  rect(1,top+1,1,down ? 12 : 11,lighter(c,.25));
  rect(14,top+1,1,down ? 13 : 12,lighter(c,.12));
  rect(1,down ? 14 : 12,13,1,lighter(c,.12));
  return image;
}
function sheet(rim,fill,top,low) {
  const image=canvas(8,8);
  image.rect(0,0,8,8,hex(rim));
  image.rect(1,1,6,6,hex(fill));
  image.rect(1,1,6,1,hex(top));
  image.rect(1,6,6,1,hex(low));
  return image;
}
const sheets={window:["1e1e1f","313233","4a4b4d","28292a"],card:["1e1e1f","48494a","5f6062","3a3b3c"],well:["1e1e1f","242426","19191a","3c3d3f"],bar:["1e1e1f","3c3d3f","5a5b5c","2c2d2e"]};
function outline(c) {
  const image=canvas(8,8);
  image.rect(0,0,8,8,hex(c));
  for(let y=1;y<7;y++) for(let x=1;x<7;x++) image.set(x,y,black,0);
  return image;
}
function icon(rows) {
  const image=canvas(rows[0].length,rows.length);
  rows.forEach((row,y)=>[...row].forEach((c,x)=>{ if(c==="#") image.set(x,y,white); }));
  return image;
}
const icons={
  up:["....##....","...####...","..######..",".###..###.","###....###","##......##"],
  left:["....##","...###","..###.",".###..","###...","###...",".###..","..###.","...###","....##"],
  undo:["...#.......","..##.......",".########..","##########.",".########.#","..##.....##","...#.....##",".........##","........###","...######..","...#####..."],
  new:["....##.....","....####...","..#######..",".##.####...","##..##...#.","##.......##","##.......##","##.......##",".##.....##.","..#######..","....###...."],
  menu:["###########","###########","...........","...........","###########","###########","...........","...........","###########","###########"],
  close:["##.....##","###...###",".###.###.","..#####..","...###...","..#####..",".###.###.","###...###","##.....##"]
};
const flip=(rows,x,y)=>(y ? [...rows].reverse() : rows).map(row=>x ? [...row].reverse().join("") : row);
icons.down=flip(icons.up,false,true);
icons.right=flip(icons.left,true,false);

const console16=[
  "................",
  "..oooooooooooo..",
  ".owwwwwwwwwwwwo.",
  ".owkkkkkkkkkkwo.",
  ".owkaaakbbbkkwo.",
  ".owkaaakbbbkkwo.",
  ".owkaaakbbbkkwo.",
  ".owkkkkkkkkkkwo.",
  ".owkcccAAAAkkwo.",
  ".owkcccAAAAkkwo.",
  ".owkkkkkkkkkkwo.",
  ".owwwwwwwwwwwwo.",
  ".owgwwwwwwrwwwo.",
  ".ogggwwwwrrrwso.",
  ".osgsssssssssso.",
  "..oooooooooooo.."
];
const ink={o:"1e1e1f",w:"d0d1d5",s:"8c8d90",k:"242426",a:"e1b922",b:"bd6429",c:"ce2727",A:"387e24",g:"48494a",r:"c93636"};
export function launcher() {
  const image=canvas(16,16);
  console16.forEach((row,y)=>[...row].forEach((c,x)=>{ if(ink[c]) image.set(x,y,hex(ink[c])); }));
  return image;
}
export function packIcon() {
  const image=canvas(128,128);
  image.rect(0,0,128,128,hex("1e1e1f"));
  image.rect(2,2,124,124,hex("3a3b3d"));
  [1,3,7,11].forEach((exp,i)=>{
    const face=tile("ore",27,exp);
    for(let y=0;y<54;y++) for(let x=0;x<54;x++) image.set(8+i%2*58+x,8+Math.floor(i/2)*58+y,face.get(x,y));
  });
  return scaled(image,2);
}

export function drawAll() {
  fs.mkdirSync(out,{recursive:true});
  const write=(name,image)=>fs.writeFileSync(new URL(name+".png",out),encode(image));
  for(const size of sizes) {
    write("board"+size,well(size));
    for(const theme of themes) for(let exp=1;exp<=maxExp;exp++) write(theme+size+"_"+exp,tile(theme,cellOf[size]-2,exp));
  }
  for(const [name,rows] of Object.entries(icons)) write(name,icon(rows));
  for(const kind of buttonKinds) for(const state of ["rest","hover","press"]) write(kind+"_"+state,face(kind,state));
  for(const [name,colors] of Object.entries(sheets)) write(name,sheet(...colors));
  write("ring",outline("ffffff"));
  write("console",launcher());
  for(const kind of ["bp","rp"]) fs.writeFileSync(new URL("./build/"+kind+"/pack_icon.png",import.meta.url),encode(packIcon()));
}
