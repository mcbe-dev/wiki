import fs from "node:fs";
import {fileURLToPath} from "node:url";
process.chdir(fileURLToPath(new URL(".",import.meta.url)));
import {createCanvas} from "@napi-rs/canvas";
import {aura,cells,clouds,globe,lights,palettes,ring,sheets} from "./planet.mjs";
import {out as build} from "./profile.mjs";
const out=build+"rp/textures/starwell/";
if(fs.existsSync(build)) fs.rmSync(build,{recursive:true});
fs.mkdirSync(out,{recursive:true});
let seed=314159;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);
const ink="#0b102b", white="#fff9dd", white2="#ffffff", mint="#62f5d1", sun="#ffbe54";
const bayer=(x,y)=>[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5][(y&3)*4+(x&3)]/16;
function paint(name,w,h,fn) {
  const a=createCanvas(w,h),c=a.getContext("2d");
  c.imageSmoothingEnabled=false;
  function box(col,x,y,W=1,H=1) { c.fillStyle=col; c.fillRect(Math.floor(x),Math.floor(y),W,H); }
  function glow(x,y,r,col) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+"00");
    box(g,x-r,y-r,r*2,r*2);
  }
  fn(c,box,glow);
  fs.writeFileSync(out+name+".png",a.toBuffer("image/png"));
  return a;
}
const feather=(c,w,h,n)=>{ for(let y=0;y<h;y++) for(let x=0;x<w;x++) if(Math.min(x,w-1-x,y,h-1-y)/n<bayer(x,y)+1/32) c.clearRect(x,y,1,1); };
const behindText=(x,y)=>(x>224 && x<380 && y>112 && y<192) || (x>172 && x<306 && y>178 && y<200);
const stars=(b,w,h,n,calm=()=>false)=>{
  for(let i=0;i<n;i++) {
    const x=rand()*w,y=rand()*h;
    const quiet=calm(x,y),pick=Math.floor(rand()**2*5),color=quiet ? "#26325c" : ["#374678","#406596","#6f92be","#91ddfa",white][pick];
    b(color,x,y);
    if(i%26===0 && !quiet) { b(color,x-1,y,3,1);b(color,x,y-2,1,5);b(white,x,y); }
  }
};
paint("sky",480,270,(c,b,g)=>{
  b("#090f25",0,0,480,270);
  g(82,120,182,"#1b425f");g(430,175,207,"#211a49");
  for(let i=0;i<2550;i++){
    const x=rand()*480,y=198-.32*x+17*Math.sin(x*.038)+(rand()+rand()+rand()-1.5)*42;
    b(i%2?"#507dd40b":"#8052be09",x,y,2+Math.floor(rand()*18),1+Math.floor(rand()*4));
  }
  stars(b,480,270,870,behindText);
  feather(c,480,270,30);
});
const save=(name,canvas)=>{ fs.writeFileSync(out+name+".png",canvas.toBuffer("image/png")); return canvas; };
const globes=palettes.map((_,i)=>save("globe"+i,globe(i)));
const layers={cloud:save("cloud",clouds()),ring:save("ring0",ring(false))};
save("ring1",ring(true));
save("lights",lights());
save("aura",aura());
// The distributed 16 px sprites are copied without resampling.
for(const file of fs.readdirSync("assets")) if(file.endsWith(".png")) fs.copyFileSync("assets/"+file,out+file);
paint("shock",36,36,(c,b)=>{
  for(let y=0;y<36;y++) for(let x=0;x<36;x++) {
    const r=Math.hypot(x-17.5,y-17.5);
    if(r>=15.4 && r<17) b(white,x,y);
  }
});
for(const [tint,colors] of Object.entries({
  gold:["#af4919","#ff922c","#ffe359"],blue:["#205abe","#29cafa","#abffff"],lava:["#a61b44","#ff4125","#ffaf46"],
  viol:["#7328d9","#cf78ff","#ffe9ff"]
})) paint("chip_"+tint,5,6,(c,b)=>{
  ["  23 "," 3221","32221","22210","1210 "," 10  "].forEach((row,y)=>{
    for(let x=0;x<5;x++) if(row[x]!==" ") b(row[x]==="3"?white:colors[+row[x]],x,y);
  });
});
paint("plate",9,9,(c,b)=>{
  b(white2,2,0,5,9);b(white2,0,2,9,5);b(white2,1,1,7,7);
});
paint("wave",160,160,(c,b)=>{
  for(let y=0;y<160;y++) for(let x=0;x<160;x++) {
    const r=Math.hypot(x-79.5,y-79.5);
    if(r>=76 && r<79) b(white,x,y);
    else if(r>=66 && r<76 && (x+y)%2===0) b("#fff9dd"+Math.floor((r-65)*12).toString(16).padStart(2,"0"),x,y);
  }
});
paint("bolt",9,11,(c,b)=>{
  const rows=["   3321","  3321 "," 33221 ","332222 ","   321 ","  321  "," 321   "," 21    "," 1     "];
  const each=fn=>rows.forEach((row,y)=>[...row].forEach((v,x)=>{ if(v!==" ") fn(v,x,y); }));
  each((v,x,y)=>b(ink,x,y,3,3));
  each((v,x,y)=>b(["#b3541c","#ffbe54","#fff9dd"][v-1],x+1,y+1));
});
paint("rocket",16,16,(c,b)=>{
  const colors=["","#0b102b","#f3f7ff","#a4bfdb","#62f5d1","#ff5a4a","#ff922c","#ffe359"];
  [
    "           11111",
    "         1122221",
    "        12222231",
    "       122244231",
    "    11122244231 ",
    "   155222244231 ",
    "  1555222222331 ",
    "  155122222331  ",
    "  1111222223551 ",
    "   16122233551  ",
    "  1661133315551 ",
    " 16776111 1551  ",
    " 1677661  151   ",
    "16766611  11    ",
    "1666111         ",
    "1111            "
  ].forEach((row,y)=>[...row].forEach((v,x)=>{ if(v!==" ") b(colors[v],x,y); }));
});
paint("prism",16,16,(c,b)=>{
  for(let y=0;y<16;y++) for(let x=0;x<16;x++) {
    const dx=x-7.5,dy=y-7.5,r=Math.abs(dx)*1.2+Math.abs(dy);
    if(r>8.2) continue;
    const facet=r<3.4 ? "#ffe9ff" : ["#f3b0ff","#cf78ff","#a94dff","#7328d9"][(dy>0?2:0)+(dx>0?1:0)];
    b(r>6.9 ? "#2a0d57" : dx<0 && dy<0 && r>4.6 && r<5.8 ? white2 : facet,x,y);
  }
});
paint("mist",340,191,(c,b)=>{
  for(let y=0;y<191;y++) for(let x=0;x<340;x++) {
    const v=Math.sin(x*.021+y*.034)+.7*Math.sin(x*.047-y*.061+2)+.45*Math.sin(x*.09+y*.12+4)+.25*Math.sin(x*.19-y*.17);
    const level=Math.floor(v*2.1+bayer(x,y)-1.1);
    if(level>0) b("#ffffff"+["1c","2e","42"][Math.min(2,level-1)],x,y);
  }
  feather(c,340,191,20);
});
paint("neb",320,180,(c,b)=>{
  for(let y=0;y<180;y++) for(let x=0;x<320;x++) {
    const u=x+14*Math.sin(y*.05+1),v=y+11*Math.sin(x*.037+3);
    const cloud=Math.sin(u*.019+v*.041+1)+.6*Math.sin(u*.053-v*.037+4)+.4*Math.sin(u*.083+v*.107)+.25*Math.sin(u*.17-v*.21+2);
    const level=Math.floor(cloud*1.9+bayer(x,y)-.9);
    if(level>0) b("#ffffff"+["30","58","88"][Math.min(2,level-1)],x,y);
  }
  feather(c,320,180,20);
});
for(const size of [20,14,8]) paint("moon"+size,size,size,(c,b)=>{
  const mid=(size-1)/2,craters=[[-.35,-.2,.22],[.2,.3,.26],[.25,-.45,.16],[-.2,.5,.14]];
  for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
    const u=(x-mid)/(size/2),v=(y-mid)/(size/2);
    if(Math.hypot(u,v)>1) continue;
    const lit=-.6*u-.7*v+bayer(x,y)*.3,dent=craters.some(([a,e,r])=>Math.hypot(u-a,v-e)<r) ? 1 : 0;
    b(["#39405f","#5d6787","#8f9ab8","#c3cce0","#eef2ff"][Math.max(0,Math.min(4,Math.floor(2.1+lit*2.4)-dent))],x,y);
  }
});
paint("redsun",24,24,(c,b)=>{
  for(let y=0;y<24;y++) for(let x=0;x<24;x++) {
    const r=Math.hypot(x-11.5,y-11.5);
    if(r<7.5) b(r<3.5?"#fff289":r<5.8?"#ffb54e":"#f1783c",x,y);
    else if(r<11.8 && bayer(x,y)>(r-7.5)/4.6) b("#ff5a4a99",x,y);
  }
});
paint("aurora",90,48,(c,b)=>{
  for(const [base,swing,phase,strength] of [[25,5,2.4,.55],[37,6,0,1]]) for(let x=0;x<90;x++) {
    const hem=base+swing*Math.sin(x*.075+phase)+2*Math.sin(x*.19+phase);
    const ray=.55+.3*Math.sin(x*.42+2*Math.sin(x*.11)+phase)+.15*Math.sin(x*1.3+phase);
    const height=15+15*ray,side=Math.min(1,(x+1)/20,(90-x)/20);
    for(let y=0;y<48;y++) {
      const t=(hem-y)/height;
      if(t<-.06 || t>1) continue;
      const n=Math.floor((t<0?.45:(1-t)**1.3)*side*strength*(.45+.55*ray)*6+bayer(x,y)*.9);
      if(n>0) b((t<.12?"#b9ffe6":t<.5?"#62f5d1":"#a98bff")+["1e","3c","5e","84","b0"][Math.min(4,n-1)],x,y);
    }
  }
});
paint("far",96,96,(c,b)=>{
  for(let y=0;y<96;y++) for(let x=0;x<96;x++) {
    const u=(x-47.5)/48,v=(y-47.5)/48;
    if(Math.hypot(u,v)>1) continue;
    const lit=-.75*u-.6*v+(bayer(x,y)-.5)*.22+.1*Math.sin(16*v+3*u);
    b(lit<-.25?"#3a3a3a":lit<.15?"#5c5c5c":lit<.55?"#8a8a8a":"#c4c4c4",x,y);
  }
});
paint("sunglow",36,36,(c,b)=>{
  for(let y=0;y<36;y++) for(let x=0;x<36;x++) {
    const n=Math.floor((1-Math.hypot(x-17.5,y-17.5)/18)*5+bayer(x,y)*.9-.45);
    if(n>0) b("#ffffff"+["26","48","70","98"][Math.min(3,n-1)],x,y);
  }
});
paint("sun",24,24,(c,b)=>{
  for(let y=0;y<24;y++) for(let x=0;x<24;x++) {
    const u=Math.abs(x-11.5),v=Math.abs(y-11.5),r=Math.hypot(u,v),long=Math.max(u,v),short=Math.min(u,v);
    if(r<5.4) b(r<3?white2:"#dfe4ee",x,y);
    else if((short<1 && long>6.5) || (u===v && r>7.5 && r<11)) b("#c4ccdc",x,y);
  }
});
paint("frame",9,9,(c,b)=>{
  ["  11111  "," 11   11 ","11     11","1       1","1       1","1       1","11     11"," 11   11 ","  11111  "]
    .forEach((row,y)=>[...row].forEach((v,x)=>{ if(v==="1") b(white2,x,y); }));
});
paint("nova",96,96,(c,b)=>{
  for(let y=0;y<96;y++) for(let x=0;x<96;x++) {
    const u=Math.abs(x-47.5)/2,v=Math.abs(y-47.5)/2,long=Math.max(u,v),short=Math.min(u,v),near=Math.abs(u-v)/1.4,far=(u+v)/1.4;
    const ray=Math.max(1-long/24-short*.3,.72-far/22-near*.26,1-Math.hypot(u,v)/10);
    if(ray>.02) b(ray>.5?white:ray>.24?"#ffe359":"#ff922c",x,y);
  }
});
paint("socket",22,22,(c,b)=>{
  for(let y=0;y<22;y++) for(let x=0;x<22;x++) {
    const u=x-10.5,v=y-10.5,r=Math.hypot(u,v);
    if(r<9) b(r>=8 && u+v>4 ? "#4a5f8a" : "#0a102699",x,y);
    else if(r<10.5 && (x+y)%2===0) b("#0a102666",x,y);
  }
});
paint("pip3",24,6,(c,b)=>{
  for(let i=0;i<3;i++) for(let y=0;y<5;y++) for(let x=0;x<5;x++)
    if(Math.abs(x-2)+Math.abs(y-2)<3) b(white2,i*8+1+x,y);
});
paint("star7",56,8,(c,b)=>{
  for(let i=0;i<7;i++) for(let y=0;y<7;y++) for(let x=0;x<7;x++) {
    const u=Math.abs(x-3),v=Math.abs(y-3);
    if(u<3 && (u*v===0 || u+v<3)) b(white2,i*8+x,y);
  }
});
paint("halo",46,46,(c,b,g)=>{g(23,23,23,"#ffc930dd");for(let i=0;i<80;i++){
  b(i%5===0?white:sun,23+16*Math.cos(i*.07854),23+16*Math.sin(i*.07854));
}});
paint("aim",34,34,(c,b)=>{
  for(const x of [1,32])for(const y of [1,32]){
    b(white,x===1?x:x-7,y,8,2);b(white,x,y===1?y:y-6,2,8);
  }
});
paint("pointer",21,21,(c,b)=>{
  for(let i=0;i<64;i++) {const x=Math.round(10+8*Math.cos(i*.098)),y=Math.round(10+8*Math.sin(i*.098));
    if(Math.abs(x-10)>2&&Math.abs(y-10)>2) b("#c0fff4",x,y);}
  for(const i of [0,17]) { b(mint,10,i,1,4);b(mint,i,10,4,1); }
});
const word=["01111 11111 01110 11110 10001 11111 10000 10000",
"11000 00100 11011 11001 10001 11000 11000 11000",
"11100 00100 11011 11001 10001 11000 11000 11000",
"01110 00100 11111 11110 10101 11110 11000 11000",
"00011 00100 11011 11100 10101 11000 11000 11000",
"00011 00100 11011 11010 11111 11000 11000 11000",
"11110 00100 11011 11001 01010 11111 11111 11111"];
paint("word",47,8,(c,b)=>word.forEach((r,y)=>[...r].forEach((v,x)=>{
  if(v==="1"){b("#32648b",x,y+1);b(y<4?white:mint,x,y);}
})));
paint("icon",128,128,(c,b,g)=>{
  b(ink,0,0,128,128);stars(b,128,128,80);g(64,64,64,"#22bbc79a");
  const layer=(image,name)=>{
    const [w,h]=sheets[name].size;
    c.drawImage(image,...cells(sheets[name])[0],w,h,64-w/2,64-h/2,w,h);
  };
  layer(layers.ring,"back");layer(globes[0],"globe");layer(layers.cloud,"cloud");layer(layers.ring,"front");
});

// The mobile Open action shares a HUD channel with the movement controls.
// Keep native hit testing, paint only the actions the game can use.
for(const folder of ["gui/controls","ui"]) {
  const dest=build+"rp/textures/"+folder+"/";
  fs.mkdirSync(dest,{recursive:true});
  const save=(name,canvas)=>fs.writeFileSync(dest+name+".png",canvas.toBuffer("image/png"));
  const blank=(name,size=22)=>save(name,createCanvas(size,size));
  const buttons=["jump","sneak","flyingascend","flyingdescend","waterascend","waterdescend"];
  if(folder==="ui") {
    blank("joystick_frame",64); blank("joystick_knob",32); blank("sprint_disable");
    buttons.push("sprint","attack");
  } else {
    buttons.push("jump_dpad","sneak_dpad","up","left","right","down","up_left","up_right","down_left","down_right");
    for(const pressed of [false,true]) {
      const canvas=createCanvas(70,22),ctx=canvas.getContext("2d");
      const rect=(color,x,y,w,h)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
      const y=pressed?3:1;
      rect(ink,0,0,70,22);rect("#206579",1,2,68,19);
      rect(pressed?sun:mint,1,y,68,18);rect(white,2,y,66,1);
      for(let j=-3;j<=3;j++) {
        const x=9-Math.abs(j);
        rect(ink,x,y+9+j,2,1);rect(ink,68-x,y+9+j,2,1);
      }
      save("large_button"+(pressed?"_pressed":""),canvas);
    }
  }
  for(const name of buttons) { blank(name); blank(name+"_pressed"); }
}
