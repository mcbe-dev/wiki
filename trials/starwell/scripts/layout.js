// Share a virtual slot only between views that are never visible together.
// Slots 0..32 are common, 33..52 are contextual, 53 starts play or sets comet height.
export const common=[0,1,2,3,4,9,42,43,49,50,51,12,13,15,16,17,18,19,23,24,25,39,40,41,47,48,59,82,85,86,87,88,89];
export const pages=[
  [5,6,7,8,20,21,22,26,27,28,29,30,31,32,33,34,35,44,45,46],
  [70,52,53,54,55,60,61,62,64,65,66,67,68,69,81,84],
  [70,56,57,58,71,72,73,74,75,76,77,78,79,80,83],
  [10,11,14,36,37,38]
];
export const virtualIndex=new Map(common.map((id,i)=>[id,i]));
for(const page of pages) page.forEach((id,i)=>virtualIndex.set(id,common.length+i));
export const startSlot=53;
virtualIndex.set(63,startSlot);
export const pageIndex=(menu,tab)=> menu?3:tab;
export const inputs=[0,1,2,3,4,5,6,7,8,9,10,11,14,42,43,49,50,51,52,53,54,55,56,57,58];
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
export function frame(cache,menu,tab) {
  // Numbers denote action markers, strings are display values.
  const result=Array(54).fill(null);
  if(menu===3) {
    result[virtualIndex.get(12)]="3";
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
const selectors=factoryKeys.map(id=>virtualIndex.get(id));
const writeOrder=[...Array.from({length:54},(_,i)=>i).filter(i=>!selectors.includes(i)),...selectors];
export function changes(next,previous=[]) {
  const diff=[];
  for(const i of writeOrder) if(next[i]!==previous[i]) diff.push([i,next[i]]);
  return diff;
}
