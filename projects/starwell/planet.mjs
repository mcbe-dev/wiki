import {createCanvas} from "@napi-rs/canvas";
import {lite} from "./profile.mjs";

export const palettes=[
  "141640 183677 16579a 1b83ac 22bbc7 51e6da 93fff1 225e75 249577 4fc980 9aea8c f7ffba",
  "2e1745 5a2350 913c4b c34b37 f1783c ffb54e fff289 452552 703256 a15561 f58659 ffd89e",
  "171443 392370 5d3ea7 8d67cd c293ff f6c6ff ffe7ff 283974 2b659b 51a9dc 93e6ff f0fffd",
  "1d2148 293871 545eb1 8b9fdb ccdcff f7ffff ffffff 44537f 867ca9 d998bc ffd3d3 ffffef"
].map(p=>p.split(" "));
// Sample every other phase in Lite. Keep the UV cell size and loop period fixed.
const stride=lite?2:1,ringRows=4/stride;
export const sheets={
  globe:{size:[112,112],cols:16,rows:8/stride,seconds:16},
  cloud:{size:[112,112],cols:16,rows:6/stride,seconds:9},
  back:{size:[186,96],cols:6,rows:ringRows,seconds:2.4},
  front:{size:[186,96],cols:6,rows:ringRows,seconds:2.4,top:96*ringRows}
};
export const cells=({size:[w,h],cols,rows,top=0})=>
  Array.from({length:cols*rows},(_,i)=>[i%cols*w,top+Math.floor(i/cols)*h]);

const R=53, light=[-.49,-.68,.54], tilt=Math.atan(.32), incline=.24, face=Math.sqrt(1-incline**2);
const [ct,st]=[Math.cos(tilt),Math.sin(tilt)];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
const dither=(x,y)=>(bayer[(y&3)*4+(x&3)]+.5)/16-.5;
function hash(x,y,z) {
  let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(z,2147483647-1274126177);
  h=Math.imul(h^h>>>13,1274126177);
  return ((h^h>>>16)>>>0)/2**32;
}
function noise(x,y,z) {
  const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z);
  const ease=t=>t*t*(3-2*t),mix=(a,b,t)=>a+(b-a)*t;
  const u=ease(x-X),v=ease(y-Y),w=ease(z-Z);
  const edge=(j,k)=>mix(hash(X,Y+j,Z+k),hash(X+1,Y+j,Z+k),u);
  return mix(mix(edge(0,0),edge(1,0),v),mix(edge(0,1),edge(1,1),v),w)*2-1;
}
function fbm(x,y,z,octaves) {
  let sum=0,gain=.55;
  for(let i=0;i<octaves;i++,gain*=.5,x=x*2+17,y=y*2+31,z=z*2+7) sum+=gain*noise(x,y,z);
  return sum;
}
const toPole=(x,y,z)=>{
  const a=x*ct-y*st,b=x*st+y*ct;
  return [a,b*face-z*incline,b*incline+z*face];
};
const sun=toPole(...light);
function shadedByRing([x,y,z],[inner,outer]) {
  const t=-y/sun[1];
  if(t<=0) return false;
  const d=Math.hypot(x+sun[0]*t,z+sun[2]*t)*R;
  return d>inner && d<outer;
}
// Doubling the longitude gives the surface a half-turn period, so one loop covers 180 degrees
// and a feature never appears twice on the visible hemisphere.
function onSphere(spin,visit) {
  for(let y=-56;y<56;y++) for(let x=-56;x<56;x++) {
    const a=(x+.5)/R,b=(y+.5)/R,d=Math.hypot(a,b);
    if(d>1.035) continue;
    const z=Math.sqrt(Math.max(0,1-d*d)),p=toPole(a,b,z);
    const lon=2*(Math.atan2(p[0],p[2])-spin),r=Math.sqrt(Math.max(0,1-p[1]*p[1]));
    visit(x+56,y+56,{d,p,lat:p[1],q:[r*Math.cos(lon),p[1],r*Math.sin(lon)],glow:light[0]*a+light[1]*b+light[2]*z,edge:dither(x&3,y&3)});
  }
}
const ocean=(glow,edge)=>clamp(Math.floor(2.35+glow*3.2+edge*.55),0,5);
const terrain=[
  ({q:[x,y,z],lat,glow,edge})=>{
    const h=fbm(x*1.75+3,y*2.6+9,z*1.75+5,4)-.02;
    const cap=Math.abs(lat)+h*.16;
    if(cap>.95) return glow>.32?6:glow>0?5:3;
    if(h>.03) return 7+clamp(Math.floor((glow+.22)*2.9+h*2.4+edge*.5),0,h>.36?4:3);
    if(h>-.025 && glow>-.1) return glow>.35?6:5;
    if(glow>.88+edge*.1) return 6;
    return ocean(glow+h*.25,edge);
  },
  ({q:[x,y,z],glow,edge})=>{
    const h=fbm(x*1.9+21,y*2.7+4,z*1.9+13,4);
    const crack=Math.abs(fbm(x*2.3+40,y*3.1+2,z*2.3+8,3));
    if(crack<.028) return glow>.1?6:5;
    if(crack<.062) return glow>.1?5:4;
    if(crack<.1 && glow<.15) return 3;
    if(h>.1) return 7+clamp(Math.floor((glow+.2)*2.7+h*2+edge*.5),0,4);
    return clamp(Math.floor(1.45+glow*2.7+h*1.6+edge*.55),0,4);
  },
  ({q:[x,y,z],lat,glow,edge})=>{
    const warp=fbm(x*1.6+5,y*2.4+3,z*1.6+8,3);
    const storm=Math.hypot((x-.86)*1.25,(lat-.2)*2.8,z*1.25);
    if(storm<.5) {
      const swirl=Math.sin(storm*25+Math.atan2(lat-.2,z)*2);
      return swirl>.15?clamp(Math.floor(8.4+glow*2.9),7,11):clamp(Math.floor(3+glow*2.6),0,6);
    }
    const band=Math.sin(lat*13+warp*3.1)+.45*Math.sin(lat*29+warp*5);
    if(band>.62) return clamp(Math.floor(7.7+glow*2.9+edge*.6),7,11);
    return clamp(Math.floor(2.1+glow*3+band*.55+edge*.6),0,6);
  },
  ({q:[x,y,z],lat,glow,edge})=>{
    const h=fbm(x*1.8+31,y*2.5+17,z*1.8+2,4);
    const crack=Math.abs(fbm(x*2.6+3,y*3.3+27,z*2.6+19,3));
    if(crack<.035 && glow>-.2) return glow>.35?3:2;
    if(h>.12 && Math.abs(lat)<.8) return 7+clamp(Math.floor((glow+.2)*3+h*1.6+edge*.5),0,4);
    return clamp(Math.floor(1.9+glow*3.4+h*1.2+edge*.6),0,6);
  }
];
const rings=[[75,84],[75,84],[75,84],[66,90]];
function sheet(spec,height,draw) {
  const [w,h]=spec.size,canvas=createCanvas(w*spec.cols,height),c=canvas.getContext("2d");
  const pixels=c.createImageData(canvas.width,height),view=new DataView(pixels.data.buffer);
  const all=cells(spec);
  all.forEach(([left,top],i)=>draw((color,x,y,W=1,H=1)=>{
    if(x<0 || y<0 || x+W>w || y+H>h) return;
    const rgba=parseInt(color.padEnd(8,"f"),16);
    for(let v=0;v<H;v++) for(let u=0;u<W;u++) view.setUint32(4*((top+y+v)*canvas.width+left+x+u),rgba);
  },i/all.length));
  c.putImageData(pixels,0,0);
  return canvas;
}
export function globe(k) {
  const spec=sheets.globe,p=palettes[k];
  return sheet(spec,spec.size[1]*spec.rows,(dot,phase)=>onSphere(phase*Math.PI,(x,y,s)=>{
    if(s.d>1) return dot(p[s.glow>0?5:2],x,y);
    if(s.d>.955 && s.glow>.05) return dot(p[6],x,y);
    const dim=shadedByRing(s.p,rings[k])?.42:0;
    dot(p[terrain[k]({...s,glow:s.glow-dim})],x,y);
  }));
}
export function lights() {
  const spec=sheets.globe;
  const sites=Array.from({length:30},(_,i)=>{
    const lat=hash(i,1,7)*1.6-.8,lon=hash(i,2,7)*2*Math.PI,r=Math.sqrt(1-lat*lat);
    return [r*Math.cos(lon),lat,r*Math.sin(lon)];
  });
  return sheet(spec,spec.size[1]*spec.rows,(dot,phase)=>onSphere(phase*Math.PI,(x,y,s)=>{
    if(s.glow>.15 || s.d>.93) return;
    const d=Math.min(...sites.map(site=>Math.hypot(...site.map((v,i)=>v-s.q[i]))));
    if(d<.035) dot("ffffff",x,y);
    else if(d<.075) dot("c0c0c0",x,y);
    else if(d<.12 && (x+y)%2===0) dot("c0c0c088",x,y);
  }));
}
export function clouds() {
  const spec=sheets.cloud;
  return sheet(spec,spec.size[1]*spec.rows,(dot,phase)=>{
    const cover=({q:[x,y,z],lat})=>fbm(x*1.7+60,y*5.2+x*.6+11,z*1.7+44,4)-.15-.16*Math.abs(lat);
    const covered=new Map();
    onSphere(phase*Math.PI,(x,y,s)=>{ if(s.d<.95) covered.set(y*112+x,[cover(s),s.glow]); });
    for(const [at,[h,glow]] of covered) {
      const x=at%112,y=Math.floor(at/112);
      if(h>0) {
        if(glow>-.12) dot(glow>.42 || h>.13&&glow>.2?"ffffffee":glow>.12?"d5dcecdd":"8d97bcaa",x,y);
      } else if(glow>0 && covered.get((y-3)*112+x-2)?.[0]>0) dot("0b0b2666",x,y);
    }
  });
}
// The debris pattern repeats every 1/12 turn. The inner lane advances two repeats
// while the outer lane advances one, and both close on the last cell.
export function ring(dense) {
  const canvas=createCanvas(sheets.back.size[0]*sheets.back.cols,sheets.front.top*2),c=canvas.getContext("2d");
  for(const front of [false,true]) {
    const spec=front?sheets.front:sheets.back;
    c.drawImage(sheet(spec,canvas.height,(dot,phase)=>{
      const place=(radius,angle,color,w=1,h=1)=>{
        if((Math.sin(angle)>0)!==front) return;
        const x=radius*Math.cos(angle),y=incline*radius*Math.sin(angle)-.32*x;
        dot(color,Math.floor(93+x),Math.floor(48+y),w,h);
      };
      const lanes=dense?[[67,.5],[70,.7],[73,.9],[76,.5],[80,.95],[83,.7],[86,.55],[89,.3]]:[[76,.3],[79,.5],[82,.3]];
      lanes.forEach(([radius,strength],lane)=>{
        const speed=lane<lanes.length/2?2:1,shift=phase*speed*Math.PI/6;
        for(let i=0;i<720;i++) {
          const cell=i%60,angle=i*Math.PI/360+shift,grain=hash(cell>>1,lane,91);
          if(grain>strength+.18) continue;
          const alpha=clamp(Math.floor(strength*(.55+grain*.5)*5),1,4)*(dense?52:40);
          place(radius,angle,(grain<.1?"ffffff":"d3dbf0")+Math.round(alpha).toString(16).padStart(2,"0"));
        }
        for(let i=0;i<(dense?1:2);i++) for(let n=0;n<12;n++) {
          const seed=hash(i,lane,5),angle=(n+seed)*Math.PI/6+shift,big=seed>.5;
          place(radius,angle,"6d7694ff",big?3:2,big?3:2);
          place(radius,angle,"ffffffff",big?2:1,1);
        }
      });
    }),0,0);
  }
  return canvas;
}
export function aura() {
  const canvas=createCanvas(150,144),c=canvas.getContext("2d");
  for(let y=0;y<144;y++) for(let x=0;x<150;x++) {
    const a=x-74.5,b=y-71.5,d=Math.hypot(a,b);
    const lit=.72-.28*(a*light[0]+b*light[1])/-Math.max(1,d);
    const level=Math.floor((1-(d-50)/22)*lit*5+dither(x,y)*.9);
    if(d>50 && level>0) {
      c.fillStyle="#ffffff"+[24,46,76,112,150][Math.min(4,level-1)].toString(16);
      c.fillRect(x,y,1,1);
    }
  }
  return canvas;
}
