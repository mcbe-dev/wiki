import { png } from '../../r161-190/art.mjs';

const palette=['081426','142b47','24485f','468296','5af9e3','ffbf48','f3faf5','ca5578','608cff','c088ff','ffc878','ff7361'];
const rgb=i=>[0,2,4].map(k=>parseInt(palette[i].slice(k,k+2),16));
export const atlas=()=>png(128,32,(x,y)=>{
  const tile=x>>3;
  if(tile>=4)return rgb(tile%palette.length);
  const factor=[1,.88,1.18,.64][y>>3]*(x%8===0?1.1:1)*(y%8===7?.78:1);
  return rgb(tile).map(c=>Math.round(c*factor));
});
const glyph={
  M:[17,27,21,17,17],S:[15,16,14,1,30],'/':[1,2,4,8,16],
  X:[17,10,4,10,17],V:[17,17,17,10,4],D:[30,17,17,17,30],
  T:[31,4,4,4,4],R:[30,17,30,18,17],P:[30,17,30,16,16]
};
export function badge(){
  return png(96,96,(x,y)=>{
    const u=x>>2,v=y>>2;
    const r=Math.hypot(u-11.5,v-11.5);
    if(r>11.5)return rgb(0);
    if(r>10)return rgb(2);
    if(v>15&&Math.abs(u-11.5)<7&&v<18)return rgb(5);
    if(r>6.5&&r<9&&v<14)return rgb(u<16?4:11);
    if(r<2||Math.abs(u+v-23)<1.5&&r<7&&v<12)return rgb(6);
    return rgb(1);
  });
}
function block(cx,cy,z,w,h,d,color){
  const uv={};
  for(const [side,row] of Object.entries({north:0,south:0,east:1,west:1,up:2,down:3})){
    uv[side]={uv:[8*color,8*row],uv_size:[8,8]};
  }
  return {origin:[cx-w/2,cy-h/2,z-d/2],size:[w,h,d],uv};
}
function label(cubes,text,cx,y,s,color){
  for(const [i,c] of [...text].entries()){
    const x=cx+(text.length-1-2*i)*3*s;
    for(const [j,row] of glyph[c].entries())for(let k=0;k<5;k++)if(row&(16>>k)){
      cubes.push(block(x+(2-k)*s,y+(2-j)*s,.83,s,s,.2,color));
    }
  }
}
const codes=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'];
const segments=[[0,2,1.73,.46],[-1,1,.46,1.65],[-1,-1,.46,1.65],
  [0,-2,1.73,.46],[1,-1,.46,1.65],[1,1,.46,1.65],[0,0,1.73,.46]];
export const rows=[
  {key:'speed',color:4,label:'M/S',centers:[4.4,-2.7,-11.4],size:1.64},
  {key:'trip',color:5,label:'M',centers:[5.8,.4,-5,-11.8],size:1.25},
  {key:'window',color:8,label:'V',centers:[4.4,-2.7,-11.4],size:1.64},
  {key:'raw',color:9,label:'D',centers:[5.8,.4,-5,-11.8],size:1.25}
];
export function design(lab){
  const layout=rows.slice(0,lab?4:2);
  const frame=[],bones=[{name:'rg_yaw',pivot:[0,0,0]},
    {name:'rg_screen',parent:'rg_yaw',pivot:[0,0,0],cubes:frame}];
  const expressions=[],visible=[];
  const h=10*layout.length+1;
  frame.push(block(0,0,-.3,35,h,1.5,1),block(0,0,.41,34,h-.7,.32,2));
  for(const sign of [-1,1]){
    frame.push(block(sign*17.55,0,-.15,1.1,h-2.5,1.5,3));
    frame.push(block(sign*16.7,h/2-.35,.5,1.45,.7,.65,4));
    frame.push(block(sign*16.7,-h/2+.35,.5,1.45,.7,.65,5));
    frame.push(block(sign*12,0,-1.1,1.35,h-1,1.2,2));
  }
  for(const [i,{key,color,label:text,centers,size}] of layout.entries()){
    const y=(layout.length-1)*5-10*i;
    frame.push(block(0,y,.61,33,9.3,.23,0));
    frame.push(block(15.7,y,.84,.43,7.4,.22,color));
    frame.push(block((centers.at(-1)+centers.at(-2))/2,y-1.66*size,.84,.9,.9,.22,color));
    label(frame,text,11.75,y,text.length===1?.83:.37,color);
    for(const [j,x] of centers.entries()){
      const name='rg_'+key+j;
      const divisor=10**(centers.length-j-1);
      expressions.push('v.'+name+' = math.mod(math.floor(v.rg_'+key+' / '+divisor+'), 10);');
      for(const [k,[u,v,w,b]] of segments.entries()){
        const letter='abcdefg'[k],part=name+letter;
        const condition=codes.map((code,n)=>code.includes(letter)?'':'v.'+name+' != '+n).filter(Boolean);
        visible.push({[part]:condition.join(' && ')});
        bones.push({name:part,parent:'rg_screen',pivot:[0,0,0],cubes:[
          block(x+u*size,y+v*size,.85,w*size,b*size,.2,color)
        ]});
      }
    }
  }
  return {expressions,visible,geo:{format_version:'1.16.0','minecraft:geometry':[{description:{
    identifier:'geometry.rg_board',texture_width:128,texture_height:32,
    visible_bounds_width:12,visible_bounds_height:9,visible_bounds_offset:[0,1,0]
  },bones}]}};
}
