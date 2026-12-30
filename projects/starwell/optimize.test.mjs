import assert from "node:assert/strict";
import {test} from "node:test";
import {packUI,expandUI} from "./ui-pack.mjs";

const view=items=>({type:"panel",controls:[{slot:{type:"stack_panel",collection_name:items,
  controls:[0,1,2].map(i=>({["item"+i]:{
    type:"label",collection_index:i,layer:i,offset:[i,0],ignored:i===2?"$touch":false,
    text:"#text",bindings:[{binding_type:"collection",binding_collection_name:items,binding_name:"#hover_text"}]
  }}))
}}]});
test("shared controls keep the host, child names, slot, touch gate and placement",()=>{
  const ui={namespace:"starwell",a:view("container_items"),b:view("virtual_container_items")};
  const before=structuredClone(ui),packed=packUI(ui);
  assert.deepEqual(ui,before);
  assert.ok(JSON.stringify(packed).length<JSON.stringify(ui).length);
  assert.deepEqual(expandUI(JSON.parse(JSON.stringify(packed))),ui);
  const slot=packed.a.controls[0].slot;
  assert.equal(slot.controls[2]["item2@starwell.shared_0"].collection_index,2);
  delete packed.shared_0;
  assert.throws(()=>expandUI(packed),/Missing template/);
});

test("an existing reference and a different button mapping survive packing",()=>{
  const button=target=>({type:"button",button_mappings:[{from_button_id:"button.menu_select",
    to_button_id:target,mapping_type:"pressed"}],controls:[{"chips@starwell.burst_gold":{}}]});
  const ui={namespace:"starwell",a:button("button.menu_quit"),b:button("button.menu_continue")};
  assert.deepEqual(expandUI(packUI(ui)),ui);
});
