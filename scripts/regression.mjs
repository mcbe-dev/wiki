import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
import {step,modes} from '../addons/hud-bus/bp/scripts/bus.js';

const environment=['platform','device','input','players','gui','settings','condition','command','pack','scene','unit'];
function groups(snapshot,across) {
  const map=new Map();
  for(const e of snapshot.experiments.filter(e=>e.runs)) {
    for(const r of e.runs) {
      const key=JSON.stringify([e.id,e.metric,across?null:r.build,...environment.map(k=>r[k]??null)]);
      if(!map.has(key))map.set(key,[]);
      map.get(key).push(r);
    }
  }
  if(!map.size)throw Error('No trial rows');
  return map;
}
export function compare(base,candidate,across=false) {
  const a=groups(base,across),b=groups(candidate,across);
  return Array.from(new Set([...a.keys(),...b.keys()]),key=>{
    const left=a.get(key)??[], right=b.get(key)??[];
    const builds=r=>[...new Set(r.map(v=>v.build))];
    const usable=r=>r.length && builds(r).length===1 && r.every(v=>v.status==='observed' && v.build &&
      v.platform && v.value?.trim() && !/^see |^참조/i.test(v.value));
    const values=r=>r.map(v=>v.value).sort();
    const status=!left.length?'new':!right.length?'missing':!usable(left)||!usable(right)?'review':
      left.length!==right.length?'repeat-count':JSON.stringify(values(left))===JSON.stringify(values(right))?'same':'changed';
    return {id:JSON.parse(key)[0],status,from:builds(left),to:builds(right),baseline:left,candidate:right};
  });
}

// Compare script counters only. Packet counts and elapsed times have different semantics.
export function verifyBus(log) {
  const runs=[];
  for(const line of log.split(/\r?\n/)) {
    const raw=line.match(/\[Bus\]\s+(\{[^{}]*\})/)?.[1];
    if(!raw)continue;
    const actual=JSON.parse(raw);
    const {mode,ticks}=actual;
    if(!modes.includes(mode)||mode==='off'||ticks!==400)throw Error('Incomplete or unknown run');
    const state={mode,seq:0,generation:0,dropped:0};
    const expected={titles:0,chars:0,secondary:0};
    for(let i=0;i<ticks;i++) {
      const frame=step(state,i);
      if(frame.title){expected.titles++;expected.chars+=frame.title.length;}
      else if(frame.subtitle||frame.action)expected.secondary++;
    }
    expected.skipped=state.dropped;
    const differences=Object.keys(expected).filter(k=>expected[k]!==actual[k]);
    runs.push({actual,expected,differences});
  }
  if(!runs.length)throw Error('No [Bus] measurements');
  return runs;
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const {values,positionals}=parseArgs({allowPositionals:true,options:{bus:{type:'string'},across:{type:'boolean'}}});
  const read=p=>fs.readFileSync(p,'utf8');
  if(values.bus) {
    const runs=verifyBus(read(values.bus));
    console.log(JSON.stringify(runs,null,2));
    if(runs.some(r=>r.differences.length))process.exitCode=1;
  }else{
    if(positionals.length!==2)throw Error('Supply baseline and candidate knowledge JSON');
    const rows=compare(...positionals.map(p=>JSON.parse(read(p))),values.across);
    const counts=Object.fromEntries(Object.entries(Object.groupBy(rows,r=>r.status)).map(([k,v])=>[k,v.length]));
    console.log(JSON.stringify({counts,review:rows.filter(r=>r.status!=='same')},null,2));
    if(rows.some(r=>r.status!=='same'))process.exitCode=2;
  }
}
