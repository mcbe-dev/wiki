import {ores,fieldWidth,title} from './codec.js';

const full = ['100%','100%'];
const teal = [0.30,0.90,0.79], cream = [1,0.95,0.79], gold = [1,0.74,0.30];
const at = (x,y) => ({anchor_from:'top_left',anchor_to:'top_left',offset:[x,y]});
const rect = (x,y,w,h,color,layer=1) => ({type:'image',texture:'textures/ui/White',color,layer,...at(x,y),size:[w,h]});
const text = (x,y,w,h,value,color,scale=1) => ({
  type:'label',text:value,layer:6,...at(x,y),size:[w,h],color,shadow:false,font_scale_factor:scale,
});
const read = {binding_type:'collection',binding_collection_name:'container_items',binding_name:'#hover_text',binding_condition:'always'};
const view = (source_property_name,target_property_name) => ({binding_type:'view',source_property_name,target_property_name});
const strip = "(((#hover_text - '§o') - '§f') - '§r')";

export function extract(i) {
  // Each removed prefix starts with Q, which occurs nowhere in the remaining fields.
  const prefix = 3 + i*fieldWidth;
  const field = "('%." + fieldWidth + "s' * (#line - ('%." + prefix + "s' * #line)))";
  return "(" + field + " - '~')";
}

function bound(label,expr,key='#text') {
  return {...label,localize:false,bindings:[{
    ...view('#line','#line'),source_control_name:'quarry_source',binding_condition:'always',
  },view(expr,key)]};
}

export function layout() {
  const elements = [
    {channel:{type:'stack_panel',size:[1,1],collection_name:'container_items',controls:[
      {quarry_source:{type:'panel',size:[1,1],collection_index:0,bindings:[read,view(strip,'#line')]}},
    ]}},
    {shadow:rect(1,2,312,172,[0.015,0.024,0.042])},
    {edge:rect(0,0,312,172,[0.21,0.37,0.39],2)},
    {paper:rect(1,1,310,170,[0.043,0.089,0.126],3)},
    {closeBg:rect(289,5,16,16,teal,5)},
    {'close@common.close_button':{layer:8,size:[16,16],anchor_from:'top_left',anchor_to:'top_left',offset:[289,5]}},
    {bar:rect(9,9,2,10,teal,4)},
    {name:text(16,8,158,14,'quarry.header',cream,1.04)},
    {rule:rect(9,25,294,1,[0.17,0.28,0.33],4)},
    {footer:text(10,157,278,11,'quarry.footer',[0.62,0.77,0.8],0.74)},
  ];
  for(const [key,mode] of [['L','live'],['A','a'],['B','b']]) {
    const tag=text(175,9,106,12,'quarry.'+mode,key==='L'?teal:gold,0.8);
    tag.text_alignment='right';
    elements.push({['mode'+key]:{...bound(tag,"(('%.3s' * #line) = 'Q"+key+":')",'#visible'),localize:true}});
  }
  for (const [i,name] of ores.entries()) {
    const x=9+i%3*99,y=30+Math.floor(i/3)*42;
    elements.push(
      {['cell'+i]:rect(x,y,96,39,[0.086,0.158,0.203],4)},
      {['icon'+i]:{type:'image',texture:'textures/quarry/'+name,layer:5,...at(x+5,y+4),size:[15,15]}},
      {['title'+i]:text(x+25,y+7,69,11,'quarry.'+name,teal,0.8)},
      {['total'+i]:bound(text(x+5,y+23,88,12,'#text',cream,0.64),extract(i))}
    );
  }
  const overlay = {
    type:'panel',size:full,layer:5,'$ledger_title':'$container_title',controls:[{
      host:{type:'panel',size:full,ignored:"(not ($ledger_title = '"+title+"'))", controls:[
        {quarry_switch:{type:'panel',size:[0,0],property_bag:{'#normal':false}}},
        {frame:{type:'panel',size:[312,172],controls:[
          {sync:{type:'grid',size:[18,18],grid_rescaling_type:'horizontal',maximum_grid_items:1,
            collection_name:'container_items',grid_item_template:'chest.quarry_void'}},
          {board:{type:'panel',size:full,controls:elements}},
        ]}},
      ]},
    }],
  };
  const append = (array_name,value)=>({modifications:[{array_name,operation:'insert_back',value:[value]}]});
  return {
    namespace:'chest',
    quarry_void:{type:'panel',size:[18,18]},
    small_chest_panel:append('controls',{quarry_overlay:overlay}),
    'small_chest_panel/root_panel':append('bindings',{
      ...view('#normal','#visible'),source_control_name:'quarry_switch',binding_condition:'always',
    }),
  };
}
