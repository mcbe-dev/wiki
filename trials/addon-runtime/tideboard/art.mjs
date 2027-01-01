import { crc32, deflateSync } from 'node:zlib';
import { keys, key } from './surface.js';

const glyphs = {
  A: [14,17,17,31,17,17,17], B: [30,17,17,30,17,17,30], D: [30,17,17,17,17,17,30],
  E: [31,16,16,30,16,16,31], F: [31,16,16,30,16,16,16], I: [31,4,4,4,4,4,31],
  N: [17,25,25,21,19,19,17], O: [14,17,17,17,17,17,14], R: [30,17,17,30,20,18,17],
  S: [15,16,16,14,1,1,30], T: [31,4,4,4,4,4,4], Y: [17,17,10,4,4,4,4],
  0: [14,17,19,21,25,17,14], 3: [30,1,1,14,1,1,30], ' ': [0,0,0,0,0,0,0]
};

function png(width, height, pixels) {
  const word = n => { const b = Buffer.alloc(4); b.writeUInt32BE(n); return b; };
  const chunk = (tag, value) => {
    const data = Buffer.concat([Buffer.from(tag), value]);
    return Buffer.concat([word(value.length), data, word(crc32(data))]);
  };
  const head = Buffer.concat([word(width), word(height), Buffer.from([8,6,0,0,0])]);
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]), chunk('IHDR',head),
    chunk('IDAT',deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))]);
}

export function texture(lit = 0) {
  const w = 256, h = 128;
  const pixels = Buffer.alloc((w*4+1)*h);
  function dot(x,y,c) {
    pixels.writeUInt32BE(c * 256 + 255, y*(4*w+1)+x*4+1);
  }
  function rect(x,y,width,height,c) {
    for(let j=y;j<y+height;j++) for(let i=x;i<x+width;i++) dot(i,j,c);
  }
  function box(x,y,width,height,c,k=2) {
    rect(x+k,y,width-k*2,height,c);
    rect(x,y+k,width,height-k*2,c);
    if(k>=2) rect(x+1,y+1,width-2,height-2,c);
  }
  function disk(x,y,r,c) {
    for(let i=-r;i<=r;i++) for(let j=-r;j<=r;j++) if(i*i+j*j<=r*r+r/2) dot(x+i,y+j,c);
  }
  function text(x,y,word,c,spacing=1) {
    for(const ch of word) {
      glyphs[ch].forEach((r,j) => {
        for(let i=0;i<5;i++) if(r & (16>>i)) dot(x+i,y+j,c);
      });
      x += 5 + spacing;
    }
  }
  const ink=0x091727, sea=0x102a3b, slate=0x255069, blue=0x468597, dusk=0x1a3e53;
  const bone=0xfff5ce, gold=0xfeb557, deep=0x9a542f, mint=0x9ce8d1;
  const tones=[[0x4adde4,0xd4ffff,0x136782],[0xffbd50,0xffef9d,0x9e5c2e],[0xff7772,0xffd5b5,0x963d49]];
  rect(0,0,w,h,ink);
  // Brass-edged enamel case.
  rect(1,1,158,102,deep);
  rect(1,1,158,3,gold);
  rect(2,2,156,1,bone);
  rect(2,4,156,96,gold);
  box(4,4,152,96,ink);
  box(5,5,150,93,slate);
  box(6,6,148,92,sea);
  rect(7,24,146,1,ink);
  rect(7,25,146,1,slate);
  for(const x of [8,151]) for(const y of [9,94]) {
    disk(x,y,2,ink);disk(x,y,1,gold);dot(x,y,deep);
  }
  // Logo, header and readout.
  disk(22,15,6,gold);
  for(let i=0;i<19;i++) {
    const t=[0,1,1,1,0,-1,-1,-1][i%8];
    rect(13+i,16+t,1,6,sea);
    rect(13+i,17+t,1,2,mint);
    dot(13+i,20+t,blue);
  }
  text(37,12,'TIDEBOARD',bone,3);
  for(let x=110;x<121;x+=4) rect(x,11,1,9,slate);
  text(125,12,'30S',gold);
  function bubbles(x,y,a,b,c) {
    for(const [dx,dy,r] of [[-4,3,8],[6,-6,5],[-6,-10,2],[9,6,2]]) {
      disk(x+dx,y+dy,r,a);disk(x+dx,y+dy,r-2,c);
      dot(x+dx-1,y+dy-r+1,b);
      if(r>3) {
        rect(x+dx-r+3,y+dy-3,2,2,b);
        dot(x+dx-r+5,y+dy-4,b);
      }
    }
  }
  function eye(x,y,a,b,c) {
    for(let i=-14;i<=14;i++){
      const z=Math.floor(9*(1-(i/14)**2));
      rect(x+i,y-z,1,z*2+1,a);
    }
    disk(x,y,7,c);disk(x,y,5,b);disk(x,y,3,ink);disk(x+2,y-2,1,bone);
    for(const i of [-1,0,1]) rect(x+i*7,y-13+Math.abs(i),2,3,b);
  }
  function fins(x,y,a,b,c) {
    for(let i=0;i<2;i++) for(let j=-10;j<=10;j++) {
      const u=9-Math.abs(j)+i*11;
      rect(x+u-13,y+j,7,1,i ? a : c);
      dot(x+u-7,y+j,b);
    }
    rect(x-14,y-3,6,2,b);
    rect(x-15,y+2,6,2,a);
  }
  for(const [i,k] of keys.entries()) {
    const [a,b,c]=tones[i], on=lit===i+1;
    const x=k.left, y=key.top, m=x+key.width/2;
    box(x,y+1,42,61,ink);
    box(x,y,42,60,on ? b : slate);
    box(x+1,y+1,40,57,on ? a : dusk);
    box(x+2,y+2,38,54,on ? c : ink);
    box(x+3,y+3,36,36,on ? sea : dusk);
    for(let j=0;j<8;j++) rect(x+4,y+5+j*4,34,1,on ? dusk : slate);
    disk(m,y+21,16,ink);
    [bubbles,eye,fins][i](m,y+21,a,b,c);
    text(m-10,y+44,k.label,on ? bone : b,3);
    for(let j=0;j<3;j++) rect(m-8+6*j,y+53,4,2,on ? b : c);
    rect(m-4,93,8,2,on ? a : slate);
    for(let j=-1;j<=1;j+=2) rect(m+j*10-2,93,4,2,on ? b : dusk);
  }
  // Body, feet and back of the cabinet.
  for(const [i,c] of [ink,slate,deep,gold,sea,blue].entries()) rect(166+12*i,4,10,10,c);
  rect(166,20,80,52,slate);
  rect(168,22,76,48,sea);
  for(let j=0;j<7;j++) rect(183,32+j*4,46,2,ink);
  rect(166,76,12,52,dusk);
  for(let j=0;j<4;j++) rect(166,80+j*12,12,2,blue);
  return png(w,h,pixels);
}
