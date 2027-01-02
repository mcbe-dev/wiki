import { png } from '../../r161-190/art.mjs';

const tones = [
  '151524', '302333', '542d28', '784437', 'a05836', 'cd7641', '602e25', 'de9960',
  '122636', '153d44', '176065', '198580', '41b299', '7de3bb', 'defff1', '20182a',
  '633929', '92532d', 'bd7838', 'ecac4c', 'ffda76', 'fff1af', '894246', 'ce5a4e',
  '403544', '554255', '83453e', 'b52b52', 'ef499a', '00f0fa', '90f8bd', '122635'
].map(s => [0,2,4].map(i => parseInt(s.slice(i,i+2),16)));

export function texture(lab=false) {
  return png(128,64,(x,y)=>{
    const n=(x>>4)+8*(y>>4);
    const u=x%16, v=y%16;
    const grain=(u*23+v*17+(u^v)*39)%13;
    const stain=n>=2&&n<=7 ? Math.sin(v*2+0.48*Math.sin(u*.46)+n)*.058 : 0;
    const k=n>=28?1:1+stain+(grain-6)*.006;
    // Retain the earlier diagnostic atlas for direct comparison with its captures.
    return tones[n].map(c=>lab?Math.round(c*k):Math.min(255,Math.round(c*k)));
  });
}

export function icon() {
  return png(96,96,(x,y)=>{
    const u=x>>2,v=y>>2;
    const top=v>=5&&v<=9, bottom=v>=11&&v<=18;
    let t=8;
    if(u>=2&&u<22&&v>=4&&v<=19)t=0;
    if((top||bottom)&&u>=3&&u<21){
      t=top?(v===5?12:10):(v===18?2:v%3===2?3:4);
      if([4,5,18,19].includes(u))t=top?20:19;
    }
    if(Math.abs(u-11.5)+Math.abs(v-10.5)<=4)t=16;
    if(Math.abs(u-11.5)+Math.abs(v-10.5)<=3)t=20;
    if(Math.abs(u-11.5)+Math.abs(v-10.5)<=2)t=11;
    if(Math.abs(u-11.5)+Math.abs(v-10.5)<=1)t=14;
    return tones[t];
  });
}

// Cubes use center coordinates. All trim above the seam moves with the lid.
function box(list,x,y,z,w,h,d,t){
  const uv={};
  for(const face of ['north','south','east','west','up','down']){
    const size=face==='up'||face==='down'?[w,d]:face==='east'||face==='west'?[d,h]:[w,h];
    uv[face]={uv:[(t%8)*16,Math.floor(t/8)*16],uv_size:size.map(n=>Math.min(16,Math.max(1,Math.round(n*2))))};
  }
  const tidy=a=>a.map(n=>+n.toFixed(4));
  list.push({origin:tidy([x-w/2,y-h/2,z-d/2]),size:[w,h,d],uv});
}

export function model(lab=false){
  const casework=[],cover=[],clasp=[];
  const body=(...args)=>box(casework,...args), lid=(...args)=>box(cover,...args);
  const trim=(...args)=>box(clasp,...args);
  // Hollow box, felt lining and a stepped brass foot.
  body(0,1.1,0,21,1.6,14,1);
  body(0,2,0,19.4,.4,12.4,9);
  for(const s of [-1,1]){
    body(0,6.2,6.7*s,21,8.8,1.3,2);
    body(10*s,6.2,0,1.4,8.8,12.5,2);
    body(0,6.2,6*s,18.65,8.8,.16,9);
    body(9.25*s,6.2,0,.16,8.8,11.95,10);
    for(let i=0;i<3;i++){
      body(0,3.35+i*2.48,7.37*s,20.8,2.31,.4,i===1?3:4);
      body(10.64*s,3.35+i*2.48,0,.34,2.31,13.5,i===1?3:4);
    }
    for(const [y,h,t] of [[1.64,.95,16],[2.13,.21,19],[9.65,.54,8],[10.35,.82,18],[10.78,.17,20]]){
      body(0,y,6.95*s,21.45,h,1.55,t);
      body(10.02*s,y,0,1.7,h,12.35,t);
    }
    body(11.02*s,6.13,0,.46,3.7,6.6,16);
    body(11.31*s,6.13,0,.25,3.12,5.86,9);
    body(11.65*s,5.79,0,.38,.69,4.54,19);
    for(const f of [-1,1]){
      body(11.65*s,6.5,f*2.12,.6,1.8,.76,20);
      body(11.98*s,6.99,f*2.12,.18,.48,.48,21);
      body(9.63*s,1.04,f*6.35,2.48,2.08,2.54,17);
      body(9.63*s,.42,f*6.35,2.58,.6,2.64,16);
      body(10.17*s,6.06,f*6.84,1.54,7.55,1.75,17);
      body(7.68*s,5.95,f*7.61,1.69,7.67,.38,16);
      body(7.68*s,5.95,f*7.86,1.12,7.67,.26,19);
      for(const y of [2.97,8.89])body(7.68*s,y,f*8.06,.58,.57,.19,21);
    }
    body(6.2*s,10.76,7.77,3.73,1.2,1.04,17);
    body(6.2*s,10.99,7.77,2.41,1.02,1.18,20);
  }
  // Bronze lid edge, lacquered rolled top and interior inlay.
  lid(0,11.33,0,21.8,.88,15.55,16);
  lid(0,11.43,0,21.91,.3,15.67,20);
  lid(0,10.86,0,18.35,.1,11.9,10);
  lid(0,10.8,0,15.68,.04,9.56,9);
  lid(0,10.73,0,1.16,.13,6.25,19);
  lid(0,10.73,0,6.25,.13,1.16,19);
  lid(0,10.65,0,3.1,.19,3.1,20);
  lid(0,10.55,0,1.76,.2,1.76,12);
  const steps=[[11.97,1.05,15.23,9],[12.91,1.05,14.03,10],[13.84,.99,12.3,11],[14.71,.87,9.85,11],[15.39,.53,6.72,12]];
  for(const [y,h,d,t] of steps){
    lid(0,y,0,21.37,h,d,t);
    for(const s of [-1,1]){
      lid(s*7.68,y+.09,0,1.48,h+.1,d+.42,18);
      lid(s*7.68,y+.19,0,.92,h+.09,d+.57,20);
      lid(s*10.52,y+.04,0,.72,h+.04,d+.12,17);
    }
  }
  for(const s of [-1,1]){
    lid(s*10.97,12.56,0,.6,2.18,4.29,16);
    lid(s*11.28,12.56,0,.15,1.26,3.47,19);
    lid(s*11.31,12.56,-4.89,.28,1.33,1.33,13);
    body(s*11.05,10.94,7.08,.57,1.43,1.43,20);
  }
  lid(0,15.8,0,6.7,.25,1.02,19);
  lid(0,15.8,0,1.02,.25,5.9,19);
  lid(0,15.9,0,3.49,.3,3.49,20);
  lid(0,16.06,0,2.04,.28,2.04,9);
  lid(0,16.26,0,1.19,.25,1.19,14);
  body(0,7.77,-7.84,4.89,3.55,.69,16);
  body(0,7.72,-8.22,3.98,2.9,.27,18);
  body(0,7.83,-8.43,.76,1.32,.26,1);
  trim(0,10.96,-8.33,3.32,4.2,.58,17);
  trim(0,10.57,-8.73,4.37,2.36,.48,19);
  trim(0,10.57,-9.01,2.66,3.55,.4,20);
  trim(0,10.57,-9.29,2.19,2.19,.28,9);
  trim(0,10.57,-9.5,1.39,1.39,.25,12);
  trim(-.29,10.9,-9.67,.53,.54,.19,14);
  const bones=[
    {name:'case',pivot:[0,0,0],cubes:casework},
    {name:'lid',parent:'case',pivot:[0,10.94,7.77],cubes:cover},
    {name:'clasp',parent:'lid',pivot:[0,12.96,-8.28],cubes:clasp}
  ];
  if(lab){
    for(const [name,t,y] of [['mark',28,4],['event',29,7.8]]){
      const cubes=[];
      for(const s of [-1,1]){
        box(cubes,s*11.27,y,4,.95,1.43,1.43,t);
        box(cubes,s*4.72,y,-7.68,1.43,1.43,.78,t);
      }
      bones.push({name,parent:'case',pivot:[0,0,0],cubes});
    }
  }
  if(!lab){
    // Give each generated tile a gutter. The diagnostic version retains its recorded UVs.
    for(const bone of bones)for(const cube of bone.cubes)for(const face of Object.values(cube.uv)){
      face.uv=face.uv.map(n=>n+3);
      face.uv_size=face.uv_size.map(n=>Math.min(n,10));
    }
  }
  return {format_version:'1.16.0','minecraft:geometry':[{
    description:{identifier:'geometry.aw_giltwing',texture_width:128,texture_height:64,
      visible_bounds_width:4,visible_bounds_height:4,visible_bounds_offset:[0,1,0]},bones
  }]};
}
