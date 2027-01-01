import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname,join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { png } from '../../r161-190/art.mjs';
import { files,cube,bytes } from './build.mjs';

const version=[1,0,0];
const uuid=n=>'ebc6375e-887d-42e2-87a9-d0534b729d'+n;
const tones=['8aa7b2','2476e1','ff7a21','cb2747','7cac45','922fd9','4ad5da','ffd56a',
  'd84e9d','237d98','7864d9','b63731','c4dceb','86563c','ae9c76','176458'];
const read=file=>readFileSync(new URL(file,import.meta.url));
const slot=i=>'vial'+i;
function liquid(hex) {
  return png(64,32,(x,y)=>{
    const col=x>>2, u=x%4,v=y%8;
    const metal=['15192b','37445c','69859b','fff0bb','703935','cd7138','ffb84b','1eb7bc'];
    const fill=col>=8&&col<=11;
    const source=fill?hex:metal[col]??'ffe29e';
    const k=[1,.75,1.16,.54][y>>3]*(u===0?1.14:u===3?.74:1)*(v===0?1.06:v>5?.76:1);
    const light=col===9?.35:col===11?.6:(fill&&u===1&&v===1)?.65:0;
    return [0,2,4].map(n=>Math.min(255,Math.round(k*((1-light)*parseInt(source.slice(n,n+2),16)+light*255))));
  });
}
function header(name,description,type,n) {
  return {format_version:2,header:{name,description,version,min_engine_version:[1,26,70],uuid:uuid(n)},
    modules:[{type,version,uuid:uuid(n+1)}]};
}
function emblem() {
  return png(96,96,(u,v)=>{
    const x=Math.abs(7.5-Math.floor(u/6)), y=Math.floor(v/6);
    if (x<=1.5&&y>=1&&y<=3)return [191,99,42];
    if (x<=2.5&&y===4)return [255,228,167];
    if ((y===5||y===6)&&x<=1.5)return [107,206,229];
    const r=Math.hypot(x,10-y);
    if(r<=4.9) return r>4?[255,202,92]:y===9&&u<42?[255,249,236]:y<8?[112,157,192]:[231,55,96];
    return [23,29,48];
  });
}
export function reader(lab=false) {
  const base=files(), n=lab?20:10;
  const bp={'manifest.json':header('Glasswork Reader BP','Reads the potion in the selected slot.','data',n),
    'pack_icon.png':emblem(),'scripts/main.js':read('main.js')};
  const rp={'manifest.json':header('Glasswork Reader RP','Held drinkable potion model.','resources',n+3),
    'pack_icon.png':emblem()};
  if(lab)bp['scripts/lab.js']=read('lab.js');
  bp['manifest.json'].modules.push({type:'script',language:'javascript',entry:lab?'scripts/lab.js':'scripts/main.js',
    uuid:uuid(n+2),version});
  bp['manifest.json'].dependencies=[{uuid:uuid(n+3),version},{module_name:'@minecraft/server',version:'2.12.0'}];
  const geo='models/entity/aw_glasswork_potion.geo.json', a='attachables/aw_glasswork_potion.json';
  rp[geo]=base[geo];
  const badge=(name,cubes)=>({name,parent:'grip',pivot:[0,19,0],cubes});
  rp[geo]['minecraft:geometry'][0].bones.push(
    badge('long',[cube(0,17,0,7.1,.53,7.1,6),cube(0,18.4,0,7.1,.53,7.1,6)]),
    badge('strong',[-1,1].flatMap(x=>[cube(3.9*x,20.3,0,1.2,3.3,1.4,6,26*x),cube(4.65*x,21.7,0,1.2,1.2,1.2,3,45)])),
    badge('moon',[cube(0,17.8,0,2.1,2.1,7,1,45),cube(0,17.8,0,1.4,1.4,7.2,3,45),cube(0,17.8,0,.65,.65,7.5,7,45)]));
  rp[a]=base[a];
  const def=rp[a]['minecraft:attachable'].description;
  def.materials.default='entity_alphatest';
  def.textures={};
  const textures=tones.map((c,i)=>{
    const path='textures/entity/aw_glasswork_'+slot(i);
    rp[path+'.png']=liquid(c);
    def.textures[slot(i)]=path;
    return 'Texture.'+slot(i);
  });
  def.scripts.parent_setup='t.aw_glass_temp = v.aw_glass_code ?? 0.0;';
  def.scripts.pre_animation=[
    'v.aw_glass_local = t.aw_glass_temp ?? 1.0;',
    'v.aw_glass_sip = c.owning_entity -> q.is_using_item;'
  ];
  rp['render_controllers/aw_glasswork.json']={format_version:'1.8.0',render_controllers:{
    'controller.render.aw_glasswork_liquid':{
      arrays:{textures:{'Array.aw_tones':textures}},
      geometry:'Geometry.default',materials:[{'*':'Material.default'}],
      textures:['Array.aw_tones[math.mod(v.aw_glass_local,16)]'],
      part_visibility:[{long:'math.mod(math.floor(v.aw_glass_local / 16),2)'},
        {strong:'math.mod(math.floor(v.aw_glass_local / 32),2)'},{moon:'v.aw_glass_local >= 64'}]
    }
  }};
  const anim='animations/aw_glasswork.animation.json';
  rp[anim]=base[anim];
  const actions=rp[anim].animations;
  actions['animation.aw_glasswork.signal']={animation_length:0.15};
  const grip=actions['animation.aw_glasswork.hold'].bones.grip;
  grip.rotation[0]='c.is_first_person ? (v.aw_glass_sip ? 125 : 152) : 44';
  grip.rotation[2]='c.is_first_person && v.aw_glass_sip ? -18 : 0';
  return {bp,rp};
}
export function blade() {
  const rp=files();
  for (const key of Object.keys(rp)) if(key.includes('potion')||key.endsWith('aw_glasswork.png'))delete rp[key];
  delete rp['render_controllers/aw_glasswork.json'].render_controllers['controller.render.aw_glasswork_liquid'];
  rp['manifest.json']=header('Glasswork Axe','A held model for the vanilla iron axe.','resources',30);
  const oldAnim='animations/aw_glasswork.animation.json', oldController='render_controllers/aw_glasswork.json';
  const action=rp[oldAnim].animations['animation.aw_glasswork.hold'];
  rp['animations/aw_glasswork_axe.animation.json']={
    format_version:'1.8.0',animations:{'animation.aw_glasswork.hold_axe':action}
  };
  rp['attachables/aw_glasswork_iron_axe.json']['minecraft:attachable'].description.animations.hold='animation.aw_glasswork.hold_axe';
  rp['render_controllers/aw_glasswork_axe.json']=rp[oldController];
  delete rp[oldAnim];
  delete rp[oldController];
  rp['pack_icon.png']=png(96,96,(u,v)=>{
    const x=Math.floor(u/6),y=Math.floor(v/6),dx=x-9,dy=y-5;
    if(Math.abs(dx)+Math.abs(dy)<2)return [16,219,194];
    if(y>=2&&y<=7&&x>=7&&x<=14)return x===14?[255,225,167]:y===2?[219,140,62]:[78,104,133];
    if(y>=3&&y<=6&&x>=5&&x<7)return [175,198,208];
    if(Math.abs(x+y-14)<2&&y>=6&&y<=13)return y===13?[255,192,72]:[146,73,55];
    return [23,29,48];
  });
  return rp;
}
export function build(out,mode='reader') {
  if(!['reader','axe','lab'].includes(mode))throw Error('Expected reader, axe or lab.');
  const {bp,rp}=mode==='axe'?{bp:null,rp:blade()}:reader(mode==='lab');
  const write=(name,value)=>{
    const path=join(out,name);
    mkdirSync(dirname(path),{recursive:true});
    writeFileSync(path,value);
  };
  function pack(side,kit) {
    const stem=side+'_packs';
    mkdirSync(join(out,stem),{recursive:true});
    write('world_'+stem+'.json',bytes(kit?[{pack_id:kit['manifest.json'].header.uuid,version}]:[]));
    if (!kit)return;
    const items={};
    for(const [key,v] of Object.entries(kit)){
      items[key]=bytes(v);
      write(stem+'/glasswork/'+key,items[key]);
    }
    return zipSync(items);
  }
  const resource=pack('resource',rp),behavior=pack('behavior',bp);
  if(mode==='axe')write('GlassworkAxe.mcpack',resource);
  if(mode==='reader')write('GlassworkReader.mcaddon',zipSync({'ReaderRP.mcpack':resource,'ReaderBP.mcpack':behavior}));
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url) {
  if(!process.argv[2])throw Error('Supply an output folder.');
  build(process.argv[2],process.argv[3]);
}
