import { png } from '../../r161-190/art.mjs';

const palette=['15152a','242c46','4a5870','8393a8','6c2535','d34031','ff7336','ffb248',
  '073c49','007476','27d8bd','f7f2cc','e8324c','12f0b2','ffcf20','56bdff'];
const rgb=i=>[0,2,4].map(k=>parseInt(palette[i].slice(k,k+2),16));
export function atlas(){
  return png(128,32,(x,y)=>{
    const tile=x>>3,u=x%8,v=y%8;
    if(tile>=12)return rgb(tile);
    let shade=[1,.85,1.06,.68][y>>3]*(v===0?1.12:v===7?.87:1)*(u===7?.88:1);
    if(tile===1&&(u+2*v)%6===0)shade*=.87;
    if(tile===2&&u===0)shade*=1.18;
    if(tile===9&&v%4===0)shade*=.85;
    return rgb(tile).map(n=>Math.min(255,Math.round(n*shade)));
  });
}
export function icon(pack=false){
  const shape=[
    '       ####     ','     ##oYYo#    ','    #oYYooYY#   ','    #Yoo##oY#   ',
    '    #Y#    ##   ','    #o#         ','    #Yo#   #    ','   #t#YY###Y#   ',
    '  #tB##oYYY#    ',' #tBB# ####     ','#tBB#           ','#tB#      o#    ',
    '#t#     ooY#    ',' #    ooYY#     ','     #YYY#      ','      ###       '
  ];
  const n=pack?96:16;
  return png(n,n,(x,y)=>{
    const c=shape[Math.floor(y*16/n)][Math.floor(x*16/n)];
    if(c===' ')return pack?rgb(1):[0,0,0,0];
    return rgb(({'#':0,'o':6,Y:14,t:10,B:8})[c]);
  });
}
function box(x,y,z,w,h,d,color,rotation,pivot=[x,y,z]){
  const uv={};
  for(const [side,t] of Object.entries({north:0,south:0,east:1,west:1,up:2,down:3})){
    uv[side]={uv:[8*color,t*8],uv_size:[8,8]};
  }
  const cube={origin:[x-w/2,y-h/2,z-d/2],size:[w,h,d],uv};
  if(rotation)Object.assign(cube,{rotation,pivot});
  return cube;
}
const part=(name,cubes,pivot=[0,0,0])=>({name,parent:'root',pivot,cubes});
const digitCodes=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'];
const segments=[
  ['a',0,2,1.7,.45],['b',-1,1,.45,1.65],['c',-1,-1,.45,1.65],['d',0,-2,1.7,.45],
  ['e',1,-1,.45,1.65],['f',1,1,.45,1.65],['g',0,0,1.7,.45]
];
function digit(x,y,z,size,n,color){
  return segments.filter(([key])=>digitCodes[n].includes(key)).map(([,px,py,w,h])=>
    box(x+px*size,y+py*size,z,w*size,h*size,.35,color));
}
function packModel(name,bones){
  return {format_version:'1.16.0','minecraft:geometry':[{
    description:{identifier:'geometry.aw_'+name,texture_width:128,texture_height:32,
      visible_bounds_width:8,visible_bounds_height:6,visible_bounds_offset:[0,1,0]},
    bones:[{name:'root',pivot:[0,0,0]},...bones]
  }]};
}
export function cart(){
  const bones=[];
  const chassis=[
    box(0,4.5,0,19,3,32,0), box(0,7,0,21,3,29,5),box(0,7.75,-9,17,3,13,6),
    box(0,7.5,-15,18,3,3,4),box(0,5.4,-17,20,2,3,2),box(0,5,-18,16,1,1,3),
    box(0,9.6,-10.8,9,1,8,7),box(0,10.3,-10.5,5,.55,5,0),
    box(0,10.15,-6.25,4,1,2,8),box(0,10.25,-6.4,4.2,.45,1.3,10),
    box(0,9,0,12,2,11,1),box(0,13,5,13,9,3,0),box(0,17.8,5.3,11,1,3.5,2),
    box(0,15,5,10,6,3.5,8),box(0,15.5,5,6,5,3.75,9),
    box(0,9,11.5,17,4,8,4),box(0,10.7,12,15,1.9,6,6),
    box(0,11,15,23,3.5,3,0),box(0,8.5,16,19,1,1,3),box(0,4,16.5,20,1.4,2,2),
    box(0,12.5,16,8,9,2,8),box(0,12.5,17,7.4,8.4,.65,0),
    box(0,17.4,16,8.7,.9,2.5,10),box(0,7.6,16,8.7,.85,2.5,10)
  ];
  for(const side of [-1,1]){
    const b=(x,y,z,w,h,d,c)=>chassis.push(box(side*x,y,z,w,h,d,c));
    b(7,8.4,-16.6,4.5,1.6,.7,11);b(7,9.6,-16,4.2,.7,1.2,7);
    b(3,7.1,-16.5,4,1,.5,2);b(3,7.1,-16.85,3,.55,.45,0);
    b(9.8,8.5,-3,3,4.5,16,6);b(10.3,10.85,-3,3,.5,16,7);
    b(10.8,7.5,0,1.4,2.4,10,4);b(11.6,7.7,0,.7,1.5,8,11);
    b(8,15.5,6,1.1,14,1.2,2);b(8,20.5,6,1.2,2,1.35,7);
    b(7.1,14.5,12,1.3,7,1.5,1);b(8,17.7,12,8.5,1.4,4,5);
    b(12,18,12,.9,3,6,4);b(8,18.5,12,7,.4,2,7);
    b(7.5,11.1,16.7,5.7,1.7,.75,12);b(8.3,11.1,17.2,3,.65,.5,7);
    b(7.8,6.2,16,3,2.5,3.5,2);b(7.8,6.2,18,2,1.6,.6,0);
    b(7.8,6.2,18.5,1,.7,.6,10);
    for(const z of [-10,10]){
      const px=side*12.5,py=5.25;
      const wheel=[];
      for(const t of [0,30,60])wheel.push(box(px,py,z,5.25,5.8,10,1,[t,0,0]));
      for(const t of [0,60,120])wheel.push(box(side*15,py,z,.75,3.7,6.4,0,[t,0,0]));
      for(const t of [0,60,120])wheel.push(box(side*15.55,py,z,.55,1,5.6,7,[t,0,0]));
      wheel.push(box(side*15.9,py,z,.7,1.75,1.75,8));
      wheel.push(box(side*15.8,py+2.4,z,.7,.8,.8,10));
      bones.push(part('wheel'+bones.length,wheel,[px,py,z]));
      b(12.5,11.2,z,6.4,1.2,10,5);b(12.5,11.95,z,6.2,.38,9.3,6);
    }
  }
  chassis.push(box(0,22.45,6,17,1.3,1.3,2),box(0,22.55,6,11.5,1.55,1.55,7));
  bones.push(part('frame',chassis));
  const visible=[];
  for(const gear of [1,2,3]){
    const name='gear'+gear;
    bones.push(part(name,digit(0,12.5,17.65,1.5,gear,[0,13,14,15][gear])));
    visible.push({[name]:"q.property('aw:gear') == "+gear});
  }
  return {geo:packModel('crossgear',bones),visible};
}

// Telemetry for the lab. The three rows show total, signed vertical and projected speed in tenths.
export const horizontal='math.sqrt(math.max(0, v.cg_g * v.cg_g - v.cg_y * v.cg_y))';
export function plate(){
  const variables=['v.cg_g = q.ground_speed;','v.cg_y = q.vertical_speed;','v.cg_h = '+horizontal+';'];
  const base=[box(0,0,0,48,52,2,0),box(0,0,.9,50,54,1,8)];
  const visible=[],bones=[];
  for(const [i,letter] of ['g','y','h'].entries()){
    const color=[14,12,13][i],y=16-16*i;
    base.push(box(0,y,-1.1,45,14,1,1),box(21.2,y,-1.75,1,11,.5,color));
    base.push(box(-5,y-4,-1.85,1.2,1.2,.45,color));
    for(const [place,x] of [11,0,-11].entries()){
      const v='v.cg_'+letter+place;
      variables.push(v+' = math.mod(math.floor(math.round(math.abs(v.cg_'+letter+') * 10) / '+[100,10,1][place]+'),10);');
      for(let n=0;n<=9;n++){
        const name=letter+place+'d'+n;
        visible.push({[name]:v+' == '+n});
        bones.push(part(name,digit(x,y,-1.9,2.4,n,color)));
      }
    }
  }
  visible.push({negative:'v.cg_y < -0.05'});
  bones.push(part('negative',[box(17.5,0,-1.9,4,.9,.45,12)]));
  bones.push(part('plate',base));
  for(const bone of bones)for(const cube of bone.cubes)cube.origin[2]=-cube.origin[2]-cube.size[2];
  return {geo:packModel('tachplate',bones),visible,variables};
}
