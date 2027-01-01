import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {decode} from '../emberclock/measure.mjs';

// Unscaled crops from a 1930 x 1094 client. The left edge of the control
// reported by the UI tree differs by a few pixels from the first solid texel.
export function inspect(path) {
  const png=readFileSync(path);
  if(png.readUInt32BE(16)!==650||![166,850].includes(png.readUInt32BE(20)))
    throw Error('Expected a Twin top strip or tall crop');
  const read=decode(path);
  const count=(y,color)=>{
    let n=0;
    for(let x=100;x<515;x++)if(read(x,y)===color)n++;
    return n;
  };
  const card=read(32,56)===0x394c5d;
  const pixels=[count(53,0x3ae2c4),count(110,0xffb341)];
  const result={card,pixels};
  if(png.readUInt32BE(20)===850) {
    // Bright glyphs in the test caption area. This test requires a dark
    // background. It does not recognize arbitrary text or the font.
    let bright=0;
    for(let y=777;y<833;y++)for(let x=150;x<500;x++){
      const color=read(x,y);
      if(Math.min(color>>>16,(color>>>8)&255,color&255)>150)bright++;
    }
    result.captionPixels=bright;
  }
  return result;
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)
  for(const file of process.argv.slice(2))console.log(file,JSON.stringify(inspect(file)));
