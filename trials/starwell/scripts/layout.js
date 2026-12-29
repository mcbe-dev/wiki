// Both hosts use the same 54 cells. Share a cell only between views that are never visible together.
// The common ids are always sent, the last cell starts play or sets comet height.
export const common=[0,1,2,3,4,9,42,43,49,50,51,95,91,93,12,13,15,16,17,18,19,23,24,25,40,41,47,48,59,82,85,92,94,98];
export const pages=[
  [5,6,7,8,96,20,21,22,27,28,29,30,31,32,33,44,45,46,97],
  [70,52,53,54,55,60,61,62,64,65,66,67,68,69,81,84,86,87],
  [70,56,57,58,71,72,73,74,75,76,77,78,79,80,83,120,121,122,123],
  [100,101,102,103,104,105,106,107,108,109,110,111,112,113],
  [10,11,14,36,37,38,114,125,126,127,116,117,118,119,124,128,129,130]
];
export const virtualIndex=new Map(common.map((id,i)=>[id,i]));
for(const page of pages) page.forEach((id,i)=>virtualIndex.set(id,common.length+i));
export const startSlot=53;
virtualIndex.set(63,startSlot);
export const pageIndex=(menu,tab)=> menu?4:tab;
export const inputs=[0,1,2,3,4,5,6,7,8,9,10,11,14,42,43,49,50,51,52,53,54,55,56,57,58,91,93,95,96,100,101,102,103,104,105,114,120,121,122,123,125,126,127,129];
export const MARK="starwell:input/v1",TAG="§b§w§3§a§9";
export const eventIn="starwell:vc_request",eventOut="starwell:vc_reply";
export function decodeEvent(message) {
  try {
    const data=JSON.parse(message);
    if(Array.isArray(data) && data.length===4 && typeof data[0]==="string" &&
      Number.isSafeInteger(data[1]) && typeof data[2]==="string") return data;
  } catch {}
  return [];
}
export const startID=90;
export function frame(cache,menu,tab,zone=0) {
  // Numbers denote action markers, strings are display values.
  const result=Array(54).fill(null);
  if(menu===3) {
    result[virtualIndex.get(12)]="3";
    result[virtualIndex.get(13)]=String(zone);
    result[virtualIndex.get(9)]=9;
    result[startSlot]=startID;
    return result;
  }
  for(const id of [...common,...pages[pageIndex(menu,tab)]])
    result[virtualIndex.get(id)]=inputs.includes(id)?id:cache[id]??null;
  result[startSlot]=cache[63]??null;
  return result;
}
// BND-07: controls made by a factory read their slots only at the next container
// change. Each nested factory needs one more change, so keep one slot changing.
export const refreshTicks=8;
export const refreshMark=left=> left%2 ? "§r" : "";
// Send data before switching the factory that consumes it.
export const factoryKeys=[13,40,47,48,59,12];
// Only these factories create controls that read a slot.
export const slotReaders=[12,13,47,59];
const selectors=factoryKeys.map(id=>virtualIndex.get(id));
const writeOrder=[...Array.from({length:54},(_,i)=>i).filter(i=>!selectors.includes(i)),...selectors];
export function changes(next,previous=[]) {
  const diff=[];
  for(const i of writeOrder) if(next[i]!==previous[i]) diff.push([i,next[i]]);
  return diff;
}
