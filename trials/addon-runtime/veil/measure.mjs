import {decode} from '../emberclock/measure.mjs';

// Use only the top of the already masked, isolated-world HUD captures.
// The stock character has a teal shirt. Do not extrapolate to other skins.
export function shirtPixels(file,box) {
  const read=decode(file),[x,y,width,height]=box;
  let total=0;
  for(let i=x;i<x+width;i++)for(let j=y;j<y+height;j++){
    const color=read(i,j),red=color>>16,green=color>>8&255,blue=color&255;
    if(red<75 && green>100 && green-red>45 && blue-red>35 && Math.abs(green-blue)<50)total++;
  }
  return total;
}
