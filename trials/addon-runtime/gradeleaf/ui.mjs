import { tokens } from './tokens.js';

const read = {
  binding_type: 'collection',
  binding_collection_name: '$item_collection_name',
  binding_name: '#hover_text',
  binding_condition: 'always'
};
const view = (source_property_name, target_property_name = '#visible') =>
  ({binding_type:'view', source_property_name, target_property_name});
const insert = (array_name, value) => ({
  modifications: [{array_name, operation:'insert_back', value}]
});

// Each lore check must match one marker and exclude both other markers.
function absent(keys) {
  const stripped = keys.reduce((s, key) => "("+s+" - '"+key+"')", '#hover_text');
  return '('+stripped+' = #hover_text)';
}
const marked = tokens.map(key =>
  '((not '+absent([key])+') and '+absent(tokens.filter(other => other !== key))+')');

// This optional RP follows the heading's formatting. It never reads a rarity enum.
const colors = ['e','b','d'].map(c =>
  "((('%.3s' * #hover_text) = '§"+c+"') or (('%.6s' * #hover_text) = '§o§"+c+"'))");

export function ui(mode = 'marked') {
  if (!['marked','colors'].includes(mode)) throw Error('Unknown tooltip mode');
  const tests = mode === 'colors' ? colors : marked;
  const flags = tests.map((s, i) => view(s, '#gradeleaf_'+i));
  const any = '((#gradeleaf_0 or #gradeleaf_1) or #gradeleaf_2)';
  const images = tests.map((s, i) => ({
    ['gradeleaf_bg_'+i]: {
      type:'image', texture:'textures/ui/gradeleaf_'+i,
      layer:-2, size:['100% + 42px','100% + 18px'], offset:[-11,0],
      bindings:[read, view(s)],
      controls:[{gradeleaf_gem:{
        type:'image', texture:'textures/items/gradeleaf_'+i,
        anchor_from:'left_middle', anchor_to:'left_middle',
        layer:1, size:[16,16], offset:[5,0]
      }}]
    }
  }));
  const caption = {
    type:'label', layer:5, localize:false, text:'#hover_text',
    text_alignment:'left', shadow:true,
    // Slot-size parents can leave part of the card off screen. Shift the caption
    // with its background, and put a chest item's card below the pointer.
    '$gradeleaf_offset|default':['32% + 11px',0],
    variables:[{
      requires:"($item_collection_name = 'container_items')",
      '$gradeleaf_offset':['32% + 11px','100% + 22px']
    }],
    offset:'$gradeleaf_offset',
    min_size:[83,20], max_size:[174,500],
    bindings:[read], controls:images
  };
  const card = {
    type:'custom', renderer:'bundle_tooltip_renderer',
    layer:70, size:['100%cm + 42px','100%cm + 18px'],
    bindings:[read, ...flags, view(any)],
    controls:[{tooltip:caption}]
  };
  return {
    namespace:'common',
    'highlight_slot_panel/highlight':insert('controls',[{gradeleaf_card:card}]),
    'highlight_slot_panel/highlight/hover_text':insert('bindings',[
      ...flags, view('(not '+any+')')
    ])
  };
}
