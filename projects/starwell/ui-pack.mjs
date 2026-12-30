import assert from "node:assert/strict";

// FILE-06/08/10. Share a subtree without adding a panel or changing any child
// names. A factory can start a new scope, so set the collection on each view.
const host="$sw_items",prefix="shared_";
const isCollection=k=>k==="collection_name" || k==="binding_collection_name";

export function packUI(source) {
  const views={},definitions={},seen=new Map();
  for(const [name,view] of Object.entries(source)) {
    if(!view.controls) { views[name]=view; continue; }
    const items=new Set();
    const body=JSON.stringify(view,(k,v)=>{
      if(!isCollection(k) || !["container_items","virtual_container_items"].includes(v)) return v;
      items.add(v);
      return host;
    });
    assert.ok(items.size<=1,"Mixed collections in "+name);
    const props=items.size?{[host]:[...items][0]}:{};
    if(seen.has(body)) views[name+"@starwell."+seen.get(body)]=props;
    else {
      seen.set(body,name);
      views[name]={...props,...JSON.parse(body)};
    }
  }
  // Count the descendants of a repeated branch just once. Position and
  // collection index belong at the point of use (COL-02, FILE-34).
  const branches=new Map();
  function visit(view) {
    for(const child of view.controls??[]) {
      const [[name,node]]=Object.entries(child);
      if(name.includes("@")) continue;
      const body={...node},props={};
      for(const k of ["collection_index","ignored","offset","layer"]) if(k in body) {
        props[k]=body[k];
        delete body[k];
      }
      const key=JSON.stringify(body);
      if(key.length<100) { visit(node); continue; }
      const use=id=>{
        delete child[name];
        child[name+"@starwell."+id]=props;
      };
      const match=branches.get(key);
      if(!match) {
        branches.set(key,{node,props,use});
        visit(node);
      } else {
        if(!match.id) {
          match.id=prefix+next++;
          const template={...match.node};
          for(const k of Object.keys(match.props)) delete template[k];
          definitions[match.id]=template;
          match.use(match.id);
        }
        use(match.id);
      }
    }
  }
  let next=0;
  for(const view of Object.values(views)) visit(view);
  const packed={...views,...definitions};
  assert.deepEqual(expandUI(packed),source,"UI template round trip");
  return packed;
}

// Resolve just the references emitted above. Existing handwritten references
// (e.g. chips@starwell.burst_gold) are part of the original structure.
export function expandUI(ui) {
  const result={};
  function expand(node,items) {
    if(!node || typeof node!=="object") return node;
    if(Array.isArray(node)) return node.map(n=>expand(n,items));
    const obj={};
    for(const [key,value] of Object.entries(node)) {
      if(key===host) continue;
      if(key.includes("@starwell."+prefix)) {
        const [name,id]=key.split("@starwell.");
        assert.ok(ui[id],"Missing template "+id);
        obj[name]=expand({...ui[id],...value},items);
      } else if(isCollection(key) && value===host) {
        assert.ok(items,"Missing collection");
        obj[key]=items;
      } else obj[key]=expand(value,items);
    }
    return obj;
  }
  for(const [key,view] of Object.entries(ui)) {
    if(key.startsWith(prefix)) continue;
    const [name,base]=key.split("@starwell.");
    if(base) assert.ok(ui[base],"Missing view "+base);
    const resolved=base?{...ui[base],...view}:view;
    result[name]=expand(resolved,resolved[host]);
  }
  return result;
}
