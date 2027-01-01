import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { bundle, png } from '../shaftline/bundle.mjs';

function stride() {
  const palette={k:0x141c34,b:0x245668,c:0x169591,s:0x67efd3,h:0xffefba,y:0xffbe4f,o:0xa75339,d:0x514058};
  const ink=new Map();
  const dot=(x,y,n)=>ink.set(x+y*32,n);
  const rect=(x,y,w,h,n)=>{for(let i=x;i<x+w;i++)for(let j=y;j<y+h;j++)dot(i,j,n);};
  // Heel spring, angled ankle and saw-tooth brass sole.
  rect(2,14,5,6,'k');
  rect(4,8,12,17,'k');rect(3,20,23,7,'k');rect(25,21,4,5,'k');
  rect(5,19,17,6,'b');rect(6,10,8,12,'b');rect(5,9,9,2,'s');
  rect(5,11,2,8,'c');rect(8,13,6,2,'c');rect(9,16,5,2,'s');
  for(let i=0;i<6;i++) {
    rect(13+i*2,14+i,3,2,'k');
    if(i>0)rect(12+i*2,16+i,3,2,'c');
  }
  rect(16,20,10,2,'s');rect(4,24,24,2,'o');rect(5,23,21,2,'y');rect(23,23,4,1,'h');
  rect(6,18,7,5,'d');rect(7,17,5,6,'o');rect(7,18,5,4,'y');rect(8,18,2,2,'h');
  for(let x of [5,11,17,23]){rect(x,26,4,3,'k');rect(x+1,26,2,2,'s');}
  for(let y of [3,9])for(let i=-5;i<=5;i++) {
    rect(23+i,y+Math.abs(i),3,4,'k');
    if(i>-5) dot(23+i,y+Math.abs(i-1)+1,y===3?'h':'s');
  }
  return png(32,32,(x,y)=>palette[ink.get(x+y*32)]);
}

const strings={
  'stepcast.name':['Stepcast cleat','갱도 발걸쇠'],
  'stepcast.stand':['Stand still on the path','길 위에 바로 서세요'],
  'stepcast.align':['Stand at the center and face a cardinal direction','블록 중앙에서 동서남북 중 한 방향을 보세요'],
  'stepcast.blocked':['Not enough clearance','통과할 공간이 부족합니다'],
  'stepcast.side':['Approach stairs head-on','계단과 나란한 방향을 보세요'],
  'stepcast.gap':['No footing','발판이 끊겼습니다'],
  'stepcast.shape':['Unsupported block or corner','지원하지 않는 블록 또는 모퉁이입니다'],
  'stepcast.unloaded':['Cannot read path','경로를 확인할 수 없습니다'],
  'stepcast.changed':['Path changed','경로가 바뀌었습니다'],
  'stepcast.cancel':['Stopped','이동을 멈췄습니다'],
  'stepcast.travel':['Moving six blocks   /   Sneak to stop','여섯 칸 이동 중   /   웅크리면 중단'],
  'stepcast.arrived':['Six blocks clear','여섯 칸 이동했습니다']
};

export function generate(out,lab=false) {
  const bp={},rp={};
  for(const f of ['main.js','path.js',...(lab?['calibrate.js','lab.js']:[])]) {
    bp['scripts/'+f]=readFileSync(new URL(f,import.meta.url));
  }
  bp['items/stride.json']={format_version:'1.26.70','minecraft:item':{
    description:{identifier:'stair:stride',menu_category:{category:'equipment'}},
    components:{'minecraft:display_name':{value:'stepcast.name'},'minecraft:icon':'stepcast_cleat',
      'minecraft:max_stack_size':1,'minecraft:interact_button':true,'stair:cast':{}}
  }};
  rp['textures/item_texture.json']={resource_pack_name:'stepcast',texture_name:'atlas.items',
    texture_data:{stepcast_cleat:{textures:'textures/items/stepcast_cleat'}}};
  rp['textures/items/stepcast_cleat.png']=stride();
  rp['texts/languages.json']=['en_US','ko_KR'];
  for(const [i,key] of rp['texts/languages.json'].entries()) {
    rp['texts/'+key+'.lang']=Buffer.from(Object.entries(strings).map(([k,s])=>k+'='+s[i]).join('\n')+'\n');
  }
  bundle({name:'Stepcast',description:'Follow the steps in a mine',bp,rp,out,lab});
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const [out,flag,...extra]=process.argv.slice(2);
  if(!out || (flag && flag!=='--lab') || extra.length)throw Error('Use a fresh folder and optional --lab');
  generate(out,flag==='--lab');
}
