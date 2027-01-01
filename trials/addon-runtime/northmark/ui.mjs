import {radius,marker,distant} from './point.js';

const amber=[1,0.70,0.25], mint=[0.39,0.98,0.80], dark=[0.039,0.098,0.138], line=[0.13,0.26,0.30];
const at=(x,y)=>({anchor_from:'top_left',anchor_to:'top_left',offset:[x,y]});
const rect=(x,y,w,h,color,layer=2)=>({type:'image',texture:'textures/ui/White',color,size:[w,h],layer,...at(x,y)});
const label=(x,y,w,text,color,scale=0.75)=>({type:'label',text,color,size:[w,10],font_scale_factor:scale,shadow:false,layer:5,...at(x,y)});
const view=(source_property_name,target_property_name)=>({binding_type:'view',binding_condition:'always',source_property_name,target_property_name});
export function channels() {
  return [
    {binding_type:'collection',binding_collection_name:'hotbar_items',binding_name:'#item_custom_color',
      binding_name_override:'#tint',binding_condition:'always'},
    view('((#tint - ((#tint / 16777216) * 16777216)) + 16777216)','#shifted'),
    view('(#shifted - ((#shifted / 16777216) * 16777216))','#packed'),
    view('(#packed / 65536)','#east'),
    view('((#packed / 256) - ((#packed / 65536) * 256))','#south'),
    view('(#packed - ((#packed / 256) * 256))','#tag'),
  ];
}

function markerGrid() {
  return {type:'stack_panel',orientation:'vertical',size:[71,71],...at(5,18),layer:7,controls:[
    {north_gap:{type:'panel',size:[71,1],bindings:[...channels(),view('#south','#size_binding_y_absolute')]}},
    {track:{type:'stack_panel',orientation:'horizontal',size:[71,7],controls:[
      {west_gap:{type:'panel',size:[1,7],bindings:[...channels(),view('#east','#size_binding_x_absolute')]}},
      {needle:{type:'panel',size:[7,7],controls:[
        {borderH:rect(0,2,7,3,dark)},{borderV:rect(2,0,3,7,dark)},
        {pinH:rect(1,3,5,1,amber,3)},{pinV:rect(3,1,1,5,amber,3)},
        {center:rect(2,2,3,3,amber,3)},{pixel:rect(3,3,1,1,[1,0.98,0.82],4)},
      ]}},
    ]}},
  ]};
}

export function hud(){
  const half=radius, outer=radius*2;
  const board={type:'panel',size:[81,91],bindings:[...channels(),
    view('((#east < '+(outer+1)+') and (#south < '+(outer+1)+'))','#range'),
    view('((#tag = '+marker+') or (#tag = '+distant+'))','#marked'),
    view('(#marked and #range)','#visible')],controls:[
    {base:rect(0,0,81,91,dark,0)},{bar:rect(0,0,3,13,mint,2)},
    {title:label(6,3,49,'nm.home',mint)},{north:label(70,3,10,'N',amber)},
    {far_flag:{...label(51,3,18,'nm.far',amber,0.68),bindings:[...channels(),view('(#tag = '+distant+')','#visible')]}},
    {rim:rect(7,20,67,67,[0.22,0.43,0.40],1)},{map:rect(8,21,65,65,[0.058,0.156,0.182],2)},
    ...[16,32,48].flatMap(v=>[
      {['east'+v]:rect(8+v,21,1,65,line,3)},
      {['south'+v]:rect(8,21+v,65,1,line,3)},
    ]),
    {northTick:rect(39,17,3,3,mint,4)},
    {me:rect(8+half-2,21+half-2,5,5,mint,4)},{hole:rect(39,52,3,3,dark,5)},
    {cartesian:markerGrid()},
  ]};
  const strip={type:'stack_panel',orientation:'vertical',collection_name:'hotbar_items',layer:42,
    size:[81,91],anchor_from:'top_right',anchor_to:'top_right',offset:[-8,28],
    controls:[{nm_slot:{type:'panel',collection_index:0,size:[81,91],controls:[{northmark:board}]}}]};
  return {namespace:'hud',root_panel:{modifications:[{array_name:'controls',operation:'insert_front',value:[{nm_strip:strip}]}]}};
}
