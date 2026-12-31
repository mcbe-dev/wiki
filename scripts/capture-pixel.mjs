import assert from 'node:assert/strict';
import { inflateSync } from 'node:zlib';

// Only decode the fixed RGBA8, non-interlaced captures committed alongside this experiment.
export function capturePixel(b,w,h) {
  assert.equal(b.toString('hex',0,8),'89504e470d0a1a0a');
  assert.equal(b.toString('hex',24,29),'0806000000');
  assert.deepEqual([b.readUInt32BE(16),b.readUInt32BE(20)],[w,h]);
  const chunks=[];
  for(let p=8;p<b.length;) {
    const n=b.readUInt32BE(p);
    if(b.toString('ascii',p+4,p+8)==='IDAT')chunks.push(b.subarray(p+8,p+8+n));
    p+=12+n;
  }
  const stride=4*w+1;
  const d=inflateSync(Buffer.concat(chunks),{maxOutputLength:stride*h});
  assert.equal(d.length,stride*h);
  for(let row=0;row<h;row++) {
    const start=row*stride,filter=d[start];
    assert.ok(filter<=4);
    for(let j=1;j<stride;j++) {
      const pos=start+j;
      const a=j>4?d[pos-4]:0, b=row?d[pos-stride]:0, c=row&&j>4?d[pos-stride-4]:0;
      const da=Math.abs(b-c),db=Math.abs(a-c),dc=Math.abs(a+b-c-c);
      const p=da<=db&&da<=dc?a:db<=dc?b:c;
      d[pos]+=filter===0?0:filter===1?a:filter===2?b:filter===3?(a+b)>>1:p;
    }
  }
  return (x,y)=>Array.from(d.subarray(y*stride+1+x*4,y*stride+4+x*4));
}
