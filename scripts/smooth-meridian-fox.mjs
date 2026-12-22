import fs from 'node:fs';
import {pathToFileURL} from 'node:url';

// Replace only the four coupled rotation channels in a copy of the 2.4 s clip.
export function smoothFox(doc) {
  const {bones,animation_length} = doc.animations['animation.modelling.metronome_fox.tick'];
  if (animation_length !== 2.4) throw Error('Unexpected clip duration');
  const round = n => Number(n.toFixed(3)) || 0;
  const smooth = x => {
    const t = Math.max(0,Math.min(1,x));
    return t*t*(3-2*t);
  };
  for (const name of ['head','tail','ear1','ear3']) bones[name].rotation = {};
  for (let i=0; i<=48; i++) {
    const time = (i/20).toFixed(2);
    const u = i/48;
    const weight = smooth(u/.1)*smooth((1-u)/.14);
    const phase = 4*Math.PI*u;
    const swing = weight*Math.sin(phase);
    bones.tail.rotation[time] = [0,0,round(30*swing)];
    bones.head.rotation[time] = [round(-4*weight),round(-14*weight*Math.sin(phase-.5)),round(-5*swing)];
    bones.ear1.rotation[time] = [round(12*Math.max(0,swing)),0,0];
    bones.ear3.rotation[time] = [round(12*Math.max(0,-swing)),0,0];
  }
  return doc;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const doc = JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
  fs.writeFileSync(process.argv[3],JSON.stringify(smoothFox(doc),null,2)+'\n',{flag:'wx'});
}
