// Read original Bedrock MCP RGBA captures. Sample the center of every
// source texel so UI scale rounding at the outer edges cannot add a row.
import {readFileSync} from 'node:fs';
import {inflateSync} from 'node:zlib';
import {pixel} from './flame.mjs';

// Same PNG prediction rules as the Facets crop reader, for rectangular regions.
export function decode(path) {
  const png=readFileSync(path);
  if(png.toString('hex',0,8)!=='89504e470d0a1a0a'||png.toString('hex',24,29)!=='0806000000')
    throw Error('Expected a non-interlaced 8-bit RGBA PNG');
  const w=png.readUInt32BE(16),h=png.readUInt32BE(20),stride=w*4;
  if(w>2000 || h>1200) throw Error('Unexpected capture dimensions');
  const chunks=[];
  for(let i=8;i<png.length;){
    const end=i+8+png.readUInt32BE(i);
    if(png.toString('ascii',i+4,i+8)==='IDAT')chunks.push(png.subarray(i+8,end));
    i=end+4;
  }
  const data=inflateSync(Buffer.concat(chunks),{maxOutputLength:(stride+1)*h});
  if(data.length!==(stride+1)*h)throw Error('Truncated PNG');
  const raw=Buffer.alloc(h*stride);
  for(let i=0,src=0;i<raw.length;){
    const filter=data[src++];
    if(filter>4)throw Error('Invalid filter');
    for(let j=0;j<stride;j++,i++){
      const a=j<4?0:raw[i-4],b=i<stride?0:raw[i-stride],c=j<4||i<stride?0:raw[i-stride-4];
      const da=Math.abs(b-c),db=Math.abs(a-c),dc=Math.abs(a+b-2*c);
      const paeth=da<=db && da<=dc?a:db<=dc?b:c;
      const value=[0,a,b,(a+b)>>1,paeth][filter];
      raw[i]=data[src++]+value;
    }
  }
  return (x,y)=>{
    if(x<0||x>=w||y<0||y>=h)throw Error('Sample outside crop');
    return raw.readUIntBE(4*(y*w+x),3);
  };
}

const poses=Array.from({length:8},(_,frame)=>
  Array.from({length:256},(_,i)=>pixel(frame,i%16,i>>4)));
const colors=new Set(poses.flat().filter(c=>c!==undefined));
function match(read,x,y,w,h){
  const observed=Array.from({length:256},(_,i)=>{
    const c=read(Math.floor(x+((i%16)+.5)*w/16),Math.floor(y+((i>>4)+.5)*h/16));
    return colors.has(c)?c:undefined;
  });
  return poses.findIndex(p=>p.every((c,i)=>c===observed[i]));
}
function paint(read,x,y,w,h){
  let count=0;
  for(let i=0;i<w;i++)for(let j=0;j<h;j++)if(colors.has(read(x+i,y+j)))count++;
  return count;
}

// Independent count for the compressed controls. Count long, bright orange
// bands. Ignore sparks and the short, detached strip at the base of each flame.
function bands(read,x){
  let count=0,run=0;
  for(let j=76;j<208;j++){
    let lit=0;
    for(let i=x;i<x+129;i++){
      const color=read(i,j),r=color>>16,g=(color>>8)&255;
      if(r>170 && r-g>70)lit++;
    }
    run=lit>=3?run+1:0;
    if(run===8) count++;
  }
  return count;
}

export function diagnostic(path){
  const read=decode(path);
  const row=x=>match(read,x-290,76,129,132);
  return {
    stripBands:bands(read,20),
    defaultPixels:paint(read,188,76,129,132),
    steps:[row(647),row(816),row(985)],
    count4Bands:bands(read,864),
    noSizePixels:paint(read,1033,76,129,132),
    horizontal:row(1492)
  };
}

export function inspect(path,rect){
  const read=decode(path);
  return {frame:match(read,...rect),paint:paint(read,...rect)};
}
