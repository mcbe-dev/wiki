import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { png } from '../r161-190/art.mjs';

const version = [1,0,0];
const uuid = n => 'c69b388c-ce31-4835-8f7c-a271ac28f' + String(700+n);
const key = 'controller.render.aw_carrack_hidden';
const icon = png(96,96,(x,y) => {
  x=Math.floor(x/4);
  y=Math.floor(y/4);
  if (Math.min((x-7)**2,(x-16)**2)+(y-18)**2<=4) return [221,174,93];
  if (y>11 && y<17 && Math.abs(11.5-x)<9-(y-12)*0.6) return [72,194,196];
  if (x>=6 && x<18 && y>=5 && y<12)
    return y===8 || x===11 || x===12 ? [247,207,102] : [165,90,46];
  return [18,43,62];
});
const encode = value => Buffer.isBuffer(value) ? value : Buffer.from(
  typeof value === 'string' ? value : JSON.stringify(value,null,2)+'\n'
);
const hide = {
  format_version:'1.10.0',
  render_controllers:{[key]:{
    geometry:'Geometry.default',materials:[{'*':'Material.default'}],textures:['Texture.default'],
    part_visibility:[{'*':false}],
  }},
};
const client = description => ({format_version:'1.10.0','minecraft:client_entity':{description}});

export function appearance(mode) {
  if (['stock','blank','fruit','crate'].includes(mode)) return {};
  const files = {};
  const entity = {
    identifier:'minecraft:chest_minecart',min_engine_version:'1.26.70',
    materials:{default:'minecart'},textures:{default:'textures/entity/minecart'},
    geometry:{default:'geometry.minecart.v1.8'},
    scripts:{pre_animation:['variable.hurt = query.hurt_time - query.frame_alpha;'],animate:['move']},
    animations:{move:'animation.minecart.move'},render_controllers:['controller.render.minecart'],
  };
  if (mode==='bones') {
    files['render_controllers/aw_carrack.render_controllers.json']=hide;
    entity.render_controllers=[key];
  } else if (mode==='scale') entity.scripts.scale='0.0';
  else if (mode==='gates') entity.render_controllers=[{'controller.render.minecart':'0.0'}];
  else if (mode==='named') entity.scripts.scale="query.is_name_any('Carrack') ? 0.0 : 1.0";
  else if (mode==='lower' || mode==='upper') entity.scripts.scale="query.is_name_any('carrack') ? 0.0 : 1.0";
  else throw Error('Unknown diagnostic');
  files['entity/chest_minecart.entity.json']=client(entity);
  return files;
}

// A new 1×2×1 structure, with one fresh entity and no block payload.
// Bedrock structure NBT is little-endian. This writer only emits the fields below.
function number(n,bytes,writer) {
  const b=Buffer.alloc(bytes);
  b[writer](n);
  return b;
}
const i32 = n => number(n,4,'writeInt32LE');
const i16 = n => number(n,2,'writeUInt16LE');
const f32 = n => number(n,4,'writeFloatLE');
const byte = n => Buffer.from([n]);
const text = s => Buffer.concat([i16(Buffer.byteLength(s)),Buffer.from(s)]);
const tag = (id,name,value) => Buffer.concat([byte(id),text(name),value]);
const compound = (...entries) => Buffer.concat([...entries,byte(0)]);
const list = (name,id,values) => tag(9,name,Buffer.concat([byte(id),i32(values.length),...values]));

export function template(block,custom=true,named=false) {
  if (!['air','gold_block'].includes(block)) throw Error('Unknown display');
  const display=compound(
    tag(8,'name',text('minecraft:'+block)),
    tag(10,'states',compound()),
    tag(3,'version',i32(18168865))
  );
  const cart=compound(
    tag(8,'identifier',text('minecraft:chest_minecart')),
    list('definitions',8,[text('+minecraft:chest_minecart')]),
    list('Pos',5,[0.5,0.5,0.5].map(f32)),
    list('Rotation',5,[0,0].map(f32)),
    ...(named ? [tag(8,'CustomName',text('carrack'))] : []),
    tag(1,'CustomDisplayTile',byte(Number(custom))),
    tag(10,'DisplayBlock',display),
    tag(3,'DisplayOffset',i32(6))
  );
  return tag(10,'',compound(
    tag(3,'compression',i32(0)),tag(3,'format_version',i32(2)),
    list('size',3,[1,2,1].map(i32)),
    tag(10,'structure',compound(
      list('block_indices',11,[i32(0)]),
      list('entities',10,[cart]),
      tag(10,'palette',compound())
    )),
    list('structure_world_origin',3,[0,0,0].map(i32))
  ));
}

export function packs(mode,index) {
  const head = n => ({
    name:'Carrack '+mode,description:'Single player chest cart test',
    version,uuid:uuid(index+n),min_engine_version:[1,26,70],
  });
  const bp = {
    'manifest.json':{
      format_version:2,header:head(0),
      modules:[
        {type:'data',uuid:uuid(index+1),version},
        {type:'script',language:'javascript',entry:'scripts/main.js',version,uuid:uuid(index+2)},
      ],
      dependencies:[{module_name:'@minecraft/server',version:'2.12.0'},{uuid:uuid(index+3),version}],
    },
    'scripts/main.js':readFileSync(new URL('./carrack.js',import.meta.url),'utf8')
      .replaceAll('\r\n','\n').replace('LAB_MODE',mode),
    'pack_icon.png':icon,
  };
  if (['blank','fruit','crate'].includes(mode)) {
    bp['structures/aw/carrack.mcstructure']=template(mode==='fruit'?'gold_block':'air',mode!=='crate');
  }
  const rp = {
    'manifest.json':{
      format_version:2,header:head(3),capabilities:['pbr'],
      modules:[{type:'resources',version,uuid:uuid(index+4)}],
    },
    'pack_icon.png':icon,
    ...appearance(mode),
  };
  return {behavior_packs:bp,resource_packs:rp};
}
export function demos() {
  const pack = (n,name,description,type,files) => ({
    'manifest.json':{
      format_version:2,header:{name,description,version,uuid:uuid(n),min_engine_version:[1,26,70]},
      modules:[{type,version,uuid:uuid(n+1)}],
    },
    'pack_icon.png':icon,
    ...files,
  });
  return {
    'Carrack.mcpack':pack(95,'Carrack','One structure with an empty-looking chest cart. Test in a new world.',
      'data',{'structures/aw_carrack/bare.mcstructure':template('air')}),
    'CarrackShop.mcpack':pack(97,'Carrack Shop','Hide chest carts named carrack. Test in a new world.',
      'resources',appearance('lower')),
    'CarrackAll.mcpack':pack(99,'Carrack All','Hide every chest minecart in a test world.',
      'resources',appearance('scale')),
    'CarrackMarker.mcpack':pack(101,'Carrack Marker','One new cart named carrack, for use with Carrack Shop.',
      'data',{'structures/aw_carrack/shop.mcstructure':template('air',false,true)}),
  };
}

export function build(out) {
  mkdirSync(out);
  const shop={};
  for (const [name,files] of Object.entries(demos())) {
    const entries=Object.fromEntries(Object.entries(files).map(([k,value])=>[k,encode(value)]));
    const archive=zipSync(entries);
    if (['CarrackMarker.mcpack','CarrackShop.mcpack'].includes(name)) shop[name]=archive;
    else writeFileSync(join(out,name),archive,{flag:'wx'});
  }
  writeFileSync(join(out,'CarrackShop.mcaddon'),zipSync(shop),{flag:'wx'});
  for (const [i,name] of ['stock','bones','scale','gates','named','blank','fruit','crate','lower','upper'].entries()) {
    for(const [type,files] of Object.entries(packs(name,10*i))) {
      for(const [path,value] of Object.entries(files)) {
        const dest=join(out,name,type,name,path);
        mkdirSync(dirname(dest),{recursive:true});
        writeFileSync(dest,encode(value),{flag:'wx'});
      }
      const list=[{pack_id:files['manifest.json'].header.uuid,version}];
      writeFileSync(join(out,name,'world_'+type+'.json'),encode(list),{flag:'wx'});
    }
  }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length!==3) throw Error('Usage: node carrack.mjs <new-folder>');
  build(process.argv[2]);
}
