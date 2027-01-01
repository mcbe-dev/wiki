import {png} from '../shaftline/bundle.mjs';

// Each column of a row is one pose. The two digits are the left and right
// edges of a scan line in hex, including the outline. Dots leave a gap.
const crown = [
  '.. .. 99 aa .. .. .. ..',
  '88 89 89 9a 99 .. .. 88',
  '89 79 79 89 89 88 78 78',
  '79 79 68 79 79 78 78 69',
  '79 6a 69 69 69 68 69 69',
  '6a 6a 5a 5a 6a 59 5a 5a',
  '6a 5b 5b 5a 5b 5a 5a 5a',
  '5b 5b 4b 4b 5b 4b 4a 5b',
].map(row => row.split(' '));
const sparks = [[12,5],[13,4],[13,3],[12,2],[3,6],[2,4],[3,3],[4,2]];
const palette = [0x3b1528,0xb33136,0xf45623,0xff9626,0xffdc44,0xfffccc];
const base = [
  '.....23...23....',
  '...1222333221...',
  '...1223333321...',
  '...1223444321...',
  '...1234454431...',
  '....13455531....',
  '.....123331.....',
  '................',
];

export function pixel(frame,x,y) {
  const [sx,sy]=sparks[frame];
  if(x===sx && y===sy) return palette[4];
  if(x===sx && y===sy+1 && frame%4<=1) return palette[2];
  if(y<8) {
    const row=crown[y][frame];
    if(row==='..') return;
    const [a,b]=[...row].map(ch=>parseInt(ch,16));
    if(x<a || x>b) return;
    const d=Math.min(x-a,b-x);
    return palette[d===0?0:d===1?2:d===2?3:4];
  }
  let value=base[y-8][x];
  if(y===8) {
    if(x>=4 && x<=11) value='12233321'[x-4];
    if((frame<4 && x===3)||(frame>=4 && x===12))value='2';
  }
  if(y===9 && x===(frame<4?12:3)) return palette[1];
  if(y===10 && [1,2,6].includes(frame) && x===7) value='4';
  if(y===11 && [0,1,6,7].includes(frame) && x===8) value='5';
  if(value!=='.')return palette[Number(value)];
  if(y>8 && base[y-9][x]!=='.')return palette[0];
  if(x>0 && base[y-8][x-1]!=='.')return palette[0];
  if(x<15 && base[y-8][x+1]!=='.')return palette[0];
}

export function strip(horizontal=false) {
  return png(horizontal?128:16,horizontal?16:128,
    (x,y)=>pixel((horizontal?x:y)>>4,x%16,y%16));
}
