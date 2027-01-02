import {ItemStack} from "@minecraft/server";
import {actions,fieldSlot,lead} from "./layout.js";

export const key="skipstone:key",label="skipstone:label";
const stock=32;

export function deck(entity) {
  const container=entity.getComponent("minecraft:inventory").container,shown=new Map(),full=new ItemStack(key,stock);
  const refill=slot=>container.setItem(slot,full);
  actions.forEach((_,slot)=>refill(slot));
  return {
    // Only changed names are sent: each write costs two packets.
    paint(texts) {
      for(const [id,value] of Object.entries(texts)) {
        if(shown.get(id)===value) continue;
        shown.set(id,value);
        const item=new ItemStack(label);
        item.nameTag=lead+value;
        container.setItem(fieldSlot(id),item);
      }
    },
    // A press moves one key out of its slot into the player's inventory.
    presses() {
      const pressed=[];
      actions.forEach((id,slot)=>{
        const item=container.getItem(slot);
        if(item?.typeId===key && item.amount===stock) return;
        pressed.push(id);
        refill(slot);
      });
      return pressed;
    }
  };
}
// The moved keys stay until the screen closes: the client may still name their stack in its next press.
export function sweep(player) {
  const container=player.getComponent("minecraft:inventory")?.container,cursor=player.getComponent("minecraft:cursor_inventory");
  const ours=item=>item?.typeId===key || item?.typeId===label;
  for(let i=0;i<(container?.size ?? 0);i++) if(ours(container.getItem(i))) container.setItem(i);
  if(ours(cursor?.item)) cursor.clear();
}
