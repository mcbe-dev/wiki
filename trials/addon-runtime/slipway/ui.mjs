const ink=[0.056,0.136,0.174], edge=[0.20,0.42,0.44], paper=[0.91,0.89,0.78];
const honey=[1,0.76,0.36], mint=[0.42,0.92,0.81], pale=[0.97,0.96,0.87];
const pos=(x,y)=>({anchor_from:'top_left',anchor_to:'top_left',offset:[x,y]});
const rect=(x,y,w,h,color,layer=0)=>({type:'image',texture:'textures/ui/White',size:[w,h],...pos(x,y),layer,color});
const label=(x,y,w,h,text,color=pale,scale=1)=>({type:'label',text,size:[w,h],...pos(x,y),layer:4,shadow:false,color,font_scale_factor:scale});
const view=(source_property_name,target_property_name,source_control_name)=>({
  binding_type:'view',source_property_name,target_property_name,binding_condition:'always',
  ...(source_control_name?{source_control_name}:{}),
});
const strip="(((#hover_text - '§o') - '§f') - '§r')";

function channel(i) {
  return {type:'panel',size:[0,0],collection_index:i,bindings:[
    {binding_type:'collection',binding_collection_name:'container_items',binding_name:'#hover_text',binding_condition:'always'},
    view("("+strip+" - '§e')",'#caption'),
    ...(i===8?[{binding_type:'collection',binding_collection_name:'container_items',
      binding_name:'#inventory_stack_count',binding_condition:'always'}]:[]),
  ]};
}
const heading=(x,y,w,color)=>({
  ...label(x,y,w,12,'#text',color,0.84),localize:false,
  bindings:[view('#caption','#text','slip_route')],
});
const pinned = "((#note = 'Auto') or (#note = 'jamal'))";
const flag=()=>[view('#caption','#note','slip_flag'),view(pinned,'#visible')];

function face(open,hover) {
  return {...rect(0,0,78,14,hover?honey:open?edge:ink,1),clips_children:true,controls:[
    {text:hover ? heading(4,3,61,ink) : label(5,3,60,10,'slip.extra',pale,0.82)},
    {mark:label(65,3,10,10,'=',hover?ink:mint,0.84)},
    ...(hover?[{fallback:{...label(5,3,61,10,'slip.extra',ink,0.8),bindings:[
      view('#caption','#raw','slip_route'),view("(#raw = '')",'#visible'),
    ]}}]:[]),
  ]};
}
function toggle() {
  return {type:'toggle',size:[78,14],...pos(91,1),layer:18,toggle_name:'slipway_fold',toggle_default_state:true,
    toggle_on_button:'toggle.toggle_on',toggle_off_button:'toggle.toggle_off',focus_enabled:true,
    button_mappings:[
      {from_button_id:'button.menu_select',to_button_id:'button.menu_select',mapping_type:'pressed'},
      {from_button_id:'button.menu_ok',to_button_id:'button.menu_ok',mapping_type:'focused'},
    ],
    checked_control:'folded',checked_hover_control:'folded_hover',
    unchecked_control:'unfolded',unchecked_hover_control:'unfolded_hover',
    checked_locked_control:'folded',checked_locked_hover_control:'folded_hover',
    unchecked_locked_control:'unfolded',unchecked_locked_hover_control:'unfolded_hover',
    controls:[{folded:face(false,false)},{folded_hover:face(false,true)},
      {unfolded:face(true,false)},{unfolded_hover:face(true,true)}],
  };
}
function lift() {
  return {type:'image',texture:'textures/ui/White',color:[0.16,0.39,0.37],size:[176,1],
    bindings:[
      view('#caption','#note','slip_flag'),
      view('#inventory_stack_count','#qty','slip_flag'),
      view('#toggle_state','#folded','slip_switch'),
      view("((#note = 'Lift') and #folded)",'#visible'),
      view("((#qty - '§r') - '§f')",'#plain'),
      view('(#plain * .5)','#size_binding_y_absolute'),
    ],controls:[
      {measure:{...rect(0,0,1,'100%',mint,1),bindings:[
        view('#inventory_stack_count','#qty','slip_flag'),view("((#qty - '§r') - '§f')",'#plain'),
        view('((#plain - 0) * 2)','#size_binding_x_absolute'),
      ]}},
    ]};
}
function slipway(){
  const expanded=[
    view('#toggle_state','#folded','slip_switch'), view('#caption','#note','slip_flag'),
    view(pinned,'#reverse'),view("(#reverse = #folded)",'#visible'),
  ];
  return {size:[176,208],controls:[
    {slip_gate:{type:'panel',size:[0,0],property_bag:{'#regular':false}}},
    {slip_source:{type:'stack_panel',size:[1,1],collection_name:'container_items',controls:[
      {slip_route:channel(4)},{slip_flag:channel(8)},
    ]}},
    {slip_stack:{type:'stack_panel',size:[176,208],orientation:'vertical',controls:[
      {slip_top:{type:'panel',size:[176,80],controls:[
        {sheet:rect(0,0,176,80,ink)},
        {bar:rect(7,6,2,10,mint,1)},
        {header:label(13,6,78,12,'slip.header',pale,0.95)},
        {pin:{type:'panel',size:[49,15],...pos(101,3),layer:3,bindings:flag(),controls:[
          {bar:rect(0,0,47,15,edge,1)},{tag:label(7,3,38,10,'slip.pin',honey,0.8)},
        ]}},
        {liftInfo:{...label(99,6,50,11,'#text',mint,0.79),localize:false,bindings:[
          view('#caption','#note','slip_flag'),view("(#note = 'Lift')",'#visible'),
          view('#inventory_stack_count','#count','slip_flag'),view("('Lift ' + #count)",'#text'),
        ]}},
        {cap:rect(155,3,15,15,mint,2)},
        {'exit@common.close_button':{layer:12,size:[15,15],...pos(155,3)}},
        {'slip_grid@chest.small_chest_grid':{...pos(7,21),layer:5}},
      ]}},
      {slip_detail:{type:'panel',size:[176,32],bindings:expanded,controls:[
        {back:rect(0,0,176,32,edge)},
        {bar:rect(8,5,2,21,honey,1)},
        {sub:label(15,4,117,10,'slip.route',mint,0.77)},
        {route:heading(15,16,153,pale)},
        {empty:{...label(15,16,153,11,'slip.tip',pale,0.72),bindings:[
          view('#caption','#raw','slip_route'),view("(#raw = '')",'#visible'),
        ]}},
      ]}},
      {lift_cell:lift()},
      {slip_player:{type:'panel',size:[176,96],controls:[
        {back:rect(0,0,176,96,paper)},
        {'slip_inventory@common.inventory_panel_bottom_half_with_label':{layer:4}},
        {'slip_hotbar@common.hotbar_grid_template':{layer:4}},
        {slip_switch:toggle()},
      ]}},
    ]}},
    {'selected@common.inventory_selected_icon_button':{}},
    {'flight@common.flying_item_renderer':{layer:15}},
  ]};
}

export function layout() {
  const append=(array_name,value)=>({modifications:[{array_name,operation:'insert_back',value:[value]}]});
  return {
    namespace:'chest',
    small_chest_panel:{'$slip_title':'$container_title', ...append('controls',{
      'slip_host@common.root_panel':{...slipway(),layer:10,ignored:"(not (($container_size = 27) and ($slip_title = 'Slipway')))"},
    })},
    'small_chest_panel/root_panel':append('bindings',view('#regular','#visible','slip_gate')),
  };
}
