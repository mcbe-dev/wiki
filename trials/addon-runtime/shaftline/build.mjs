import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { bundle, png } from './bundle.mjs';

function reel() {
  const colors={ k:0x141c2d,b:0x435774,s:0x9fb2ba,h:0xffefbd,c:0xc76936,
    r:0x773533,g:0xfab842,t:0x1a807d,a:0x68f2cd };
  const image=new Map();
  const dot=(x,y,v)=>image.set(x+32*y,v);
  const rect=(x,y,w,h,v)=>{for(let i=0;i<w;i++)for(let j=0;j<h;j++)dot(x+i,y+j,v);};
  const disk=(x,y,r,v)=>{for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)if(i*i+j*j<=r*r+r/2)dot(x+i,y+j,v);};
  // Diagonal grip and fixed split jaw.
  for(let i=0;i<24;i++) {
    const x=4+i,y=27-i;
    rect(x-2,y-2,5,5,'k');
    if(i>1) {
      const shade=i<=9?['r','c','g','c'][i%4]:i>17?'b':'c';
      rect(x-1,y-1,3,3,shade); dot(x-1,y-1,'s');
    }
  }
  for(let i=0;i<9;i++) {
    const x=21+i,y=3+Math.floor(i/3);
    rect(x-1,y-1,3,3,'k'); rect(31-y-1,31-x-1,3,3,'k');
  }
  for(let i=0;i<9;i++) {
    const x=21+i,y=3+Math.floor(i/3);
    dot(x,y,'h'); dot(31-y,31-x,'s');
  }
  for(const [r,v] of [[8,'k'],[7,'r'],[6,'g'],[5,'c'],[4,'k'],[3,'t'],[2,'a']]) disk(14,17,r,v);
  rect(12,14,3,1,'h');
  for(const [x,y] of [[8,17],[14,11],[20,17],[14,23]]) dot(x,y,'h');
  return png(32,32,(x,y)=>colors[image.get(x+32*y)]);
}

const strings={
  'item.shaft:reel.name':['Shaftline reel','갱도 견인기'],
  'shaft.stand':['Stand on solid ground','땅 위에 바로 서세요'],
  'shaft.timber':['Aim at an oak, spruce or dark oak log','참나무, 가문비나무, 짙은 참나무 원목을 조준하세요'],
  'shaft.range':['Out of reach','견인 범위를 벗어났습니다'],
  'shaft.landing':['Clear the top of the timber','원목 위에 설 공간이 부족합니다'],
  'shaft.obstacle':['Path blocked','경로가 막혔습니다'],
  'shaft.unavailable':['Cannot read the route','경로를 확인할 수 없습니다'],
  'shaft.exit':['Stopped','견인을 멈췄습니다'],
  'shaft.cancel':['Released','줄을 풀었습니다'],
  'shaft.drift':['Off course','경로를 벗어났습니다'],
  'shaft.lost':['Timber lost','고정한 원목이 사라졌습니다'],
  'shaft.move':['Move blocked','이동이 막혔습니다'],
  'shaft.pull':['Reeling in   /   Sneak to release','견인 중   /   웅크리면 중단'],
  'shaft.landed':['On the timber','원목에 도착했습니다']
};

export function generate(out,lab=false) {
  const bp={},rp={};
  if(lab) bp['functions/shaftline/quarry.mcfunction']=readFileSync(new URL('quarry.mcfunction',import.meta.url));
  for(const f of ['main.js','route.js',...(lab?['lab.js']:[])]) {
    bp['scripts/'+f]=readFileSync(new URL(f,import.meta.url));
  }
  bp['items/reel.json']={format_version:'1.26.70','minecraft:item':{
    description:{identifier:'shaft:reel',menu_category:{category:'equipment'}},
    components:{'minecraft:icon':'shaft_reel','minecraft:max_stack_size':1,
      'minecraft:display_name':{value:'item.shaft:reel.name'},
      'minecraft:hand_equipped':true,'minecraft:interact_button':true,'shaft:cast':{}}
  }};
  bp['recipes/reel.json']={format_version:'1.20.10','minecraft:recipe_shaped':{
    description:{identifier:'shaft:reel'},tags:['crafting_table'],pattern:[' II',' CS','C  '],
    unlock:[{item:'minecraft:copper_ingot'}],
    key:{I:{item:'minecraft:iron_ingot'},C:{item:'minecraft:copper_ingot'},S:{item:'minecraft:string'}},
    result:{item:'shaft:reel',count:1}
  }};
  rp['textures/item_texture.json']={resource_pack_name:'shaftline',texture_name:'atlas.items',
    texture_data:{shaft_reel:{textures:'textures/items/shaft_reel'}}};
  rp['textures/items/shaft_reel.png']=reel();
  rp['textures/particle/shaft_link.png']=png(8,8,(x,y)=>{
    const d=Math.abs(x-3.5)+Math.abs(y-3.5);
    return d<=1 ? 0xfff6cd : d<=3 ? 0xffbc4a : d<=4 ? 0xa95028 : undefined;
  });
  rp['particles/link.particle.json']={format_version:'1.10.0',particle_effect:{
    description:{identifier:'shaft:link',basic_render_parameters:{material:'particles_alpha',texture:'textures/particle/shaft_link'}},
    components:{
      'minecraft:emitter_rate_instant':{num_particles:1},
      'minecraft:emitter_lifetime_once':{active_time:0.08},
      'minecraft:emitter_shape_point':{},
      'minecraft:particle_lifetime_expression':{max_lifetime:0.12},
      'minecraft:particle_appearance_billboard':{size:[0.055,0.055],facing_camera_mode:'lookat_xyz',
        uv:{texture_width:8,texture_height:8,uv:[0,0],uv_size:[8,8]}}
    }
  }};
  rp['texts/languages.json']=['en_US','ko_KR'];
  for (const [i,locale] of rp['texts/languages.json'].entries()) {
    rp['texts/'+locale+'.lang']=Buffer.from(Object.entries(strings).map(([k,row])=>k+'='+row[i]).join('\n')+'\n');
  }
  bundle({name:'Shaftline',description:'Cross a mine shaft to exposed timber',bp,rp,out,lab});
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const [out,flag,...extra]=process.argv.slice(2);
  if(!out || (flag && flag!=='--lab') || extra.length)throw Error('Use a fresh folder and optional --lab');
  generate(out,flag==='--lab');
}
