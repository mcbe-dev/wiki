// Slot numbers shared by the script and the JSON UI.
import {skins,upgrades} from "./rules.js";
export const screenTitle="§b§s§k§i§p",lead="`";
export const actions=["tap","retry","shop","rest","back",...Object.keys(upgrades).map(id=>"buy_"+id),...skins.map(({id})=>"skin_"+id)];
export const fields=["view","pulse","distance","speed","coins","best","combo","pop","total","record","unlock",
  "value_distance","value_skips","value_rings","value_combo","earned","wallet",
  ...Object.keys(upgrades).flatMap(id=>["level_"+id,"cost_"+id,"can_"+id,"bar_"+id]),
  ...skins.flatMap(({id})=>["skin_"+id,"skinText_"+id])];
export const buttonSlot=id=>{
  const at=actions.indexOf(id);
  if(at<0) throw Error("Unknown button "+id);
  return at;
};
export const fieldSlot=id=>{
  const at=fields.indexOf(id);
  if(at<0) throw Error("Unknown field "+id);
  return actions.length+at;
};
export const slotCount=actions.length+fields.length;
export const pops=["perfect","great","early","ring","launch_perfect","launch_great","launch_good","launch_weak"];
