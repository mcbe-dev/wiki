import fs from "node:fs";
import {fileURLToPath} from "node:url";
process.chdir(fileURLToPath(new URL(".",import.meta.url)));
import {createCanvas} from "@napi-rs/canvas";
const out="build/rp/textures/starwell/";
if(fs.existsSync("build")) fs.rmSync("build",{recursive:true});
fs.mkdirSync(out,{recursive:true});
let seed=314159;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);
const ink="#0b102b", white="#fff9dd", mint="#62f5d1", sun="#ffbe54";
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
const palettes=[
  "141640 183677 16579a 1b83ac 22bbc7 51e6da 93fff1 225e75 249577 4fc980 9aea8c f7ffba",
  "2e1745 5a2350 913c4b c34b37 f1783c ffb54e fff289 452552 703256 a15561 f58659 ffd89e",
  "171443 392370 5d3ea7 8d67cd c293ff f6c6ff ffe7ff 283974 2b659b 51a9dc 93e6ff f0fffd",
  "1d2148 293871 545eb1 8b9fdb ccdcff f7ffff ffffff 44537f 867ca9 d998bc ffd3d3 ffffef"
];
const stars=(b,w,h,n)=>{
  for(let i=0;i<n;i++) {
    const x=rand()*w,y=rand()*h;
    const color=["#374678","#406596","#6f92be","#91ddfa",white][Math.floor(rand()**2*5)];
    b(color,x,y);
    if(i%26===0) { b(color,x-1,y,3,1);b(color,x,y-2,1,5);b(white,x,y); }
  }
};
paint("sky",480,270,(c,b,g)=>{
  b("#090f25",0,0,480,270);
  g(82,120,182,"#1b425f");g(430,175,207,"#211a49");
  for(let i=0;i<2550;i++){
    const x=rand()*480,y=198-.32*x+17*Math.sin(x*.038)+(rand()+rand()+rand()-1.5)*42;
    b(i%2?"#507dd40b":"#8052be09",x,y,2+Math.floor(rand()*18),1+Math.floor(rand()*4));
  }
  stars(b,480,270,870);
});
function planet(k,name) {
  const p=palettes[k].split(" ").map(x=>"#"+x);
  return paint(name,186,144,(c,b,g)=>{
    const r=53;
    g(91,70,72,p[4]+"9a");
    function orbit(front) {
      for(let j=0;j<2200;j++) {
        const a=j*.00286;
        if((Math.sin(a)>0)!==front) continue;
        const R=81+rand()*7,x=R*Math.cos(a),y=.24*R*Math.sin(a)-.32*x;
        if(!front || k===3 || Math.abs(x)>42) b(p[5]+(k===3?"95":"36"),93+x,72+y,2);
      }
    }
    orbit(false);
    for(let y=-r-2;y<=r+2;y++) for(let x=-r-2;x<=r+2;x++) {
      const d=Math.sqrt(x*x+y*y)/r,z=Math.sqrt(Math.max(0,1-d*d));
      if(d>1.035) continue;
      const a=x/r,t=y/r;
      const light=(-.49*a-.68*t+.54*z);
      const u=Math.atan2(a,z)*27+k*200,v=Math.asin(Math.max(-1,Math.min(1,t)))*32;
      const f=(x,y)=>Math.sin(x*.18+y*.22)+.84*Math.cos(x*.31-y*.19)+.68*Math.sin(y*.42+x*.13)+.35*Math.cos(x*.7+y*.9)+.22*Math.sin(x*2-y);
      const island=f(u,v+.18*u)+.19*rand();
      const bands=f(u*.55,v*2.6+.2*u);
      let id=Math.max(0,Math.min(5,Math.floor(2.55+light*3.1+bands*.24)));
      if(island>.42 && light>-.25) id=7+Math.min(4,Math.floor((light+.25)*2.8+island*.47));
      if(bands>1.55 && light>.12 && k!==1) id=light>.52?11:6;
      if(k===1 && Math.abs(island)<.15) id=5;
      if(light<-.08 && island>1.5 && rand()>.84) id=5;
      if(d>.955 && light>.05) id=6;
      if(d>1) id=light>0?5:2;
      b(p[id],x+93,y+72);
    }
    orbit(true);
    for(let i=0;i<23;i++){
      const a=rand()*6.28,x=Math.cos(a)*78,y=Math.sin(a)*17-.32*x;
      if(Math.abs(x)>55) {b(p[2],x+92,y+72,4,3);b(p[5],x+92,y+71,3); }
    }
  });
}
const planets=palettes.map((_,i)=>planet(i,"world"+i));
// The distributed 16 px sprites are copied without resampling.
for(const file of fs.readdirSync("assets")) if(file.endsWith(".png")) fs.copyFileSync("assets/"+file,out+file);
paint("shock",36,36,(c,b)=>{
  for(let y=0;y<36;y++) for(let x=0;x<36;x++) {
    const r=Math.hypot(x-17.5,y-17.5);
    if(r>=15.4 && r<17) b(white,x,y);
  }
});
for(const [tint,colors] of Object.entries({
  gold:["#af4919","#ff922c","#ffe359"],blue:["#205abe","#29cafa","#abffff"],lava:["#a61b44","#ff4125","#ffaf46"]
})) paint("chip_"+tint,5,6,(c,b)=>{
  ["  23 "," 3221","32221","22210","1210 "," 10  "].forEach((row,y)=>{
    for(let x=0;x<5;x++) if(row[x]!==" ") b(row[x]==="3"?white:colors[+row[x]],x,y);
  });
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
paint("icon",128,128,(c,b)=>{b(ink,0,0,128,128);stars(b,128,128,80);c.drawImage(planets[0],-25,-6,180,140);});

// The mobile Open action shares a HUD channel with the movement controls.
// Keep native hit testing, paint only the actions the game can use.
for(const folder of ["gui/controls","ui"]) {
  const dest="build/rp/textures/"+folder+"/";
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
