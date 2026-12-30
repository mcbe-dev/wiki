// Optional capture check. Compare the sky and grass at the left edge during entry.
import {spawnSync} from "node:child_process";
const [ffmpeg,video,start="0",duration="4"]=process.argv.slice(2);
if (!video) throw Error("node occlusion.mjs ffmpeg video [start_seconds] [duration_seconds]");
const {status,stdout,stderr}=spawnSync(ffmpeg,["-v","error","-ss",start,"-i",video,"-t",duration,
  "-vf","scale=96:54:flags=area,format=rgb24","-fps_mode","passthrough","-f","rawvideo","-"],
  {maxBuffer:64*1024*1024,windowsHide:true});
if(status!==0) throw Error(String(stderr));
const len=96*54*3;
let brightest=0,sky=0,grass=0;
for(let f=0;f<stdout.length;f+=len) {
  function mean(y,c) {
    let sum=0;
    for(let j=y;j<y+8;j++) for(let i=1;i<8;i++) sum+=stdout[f+(j*96+i)*3+c];
    return Math.round(sum/56);
  }
  const g=mean(2,1), ground=mean(39,1);
  brightest=Math.max(brightest,g);
  if(g>54) sky++;
  if(ground>55 && ground>mean(39,0)+25) grass++;
}
console.log({video,start,duration,frames:stdout.length/len,sky,grass,brightest});
