import fs from 'node:fs';
import path from 'node:path';
import {parseCSV} from './field-report.mjs';
import {REPO} from './gen-rules.mjs';

const charts = {
  'hud-bus': ['packets-1-26-71-1.csv','mode','packet_title_bytes','bytes'],
  'virtual-list': ['open-1-26-71-1.csv','mode','longest_gap_ms','ms'],
  'ui-cost-lab': ['frame-cost-1-26-71-1.csv','variant','render_ms','ms'],
};

export function measurements(id) {
  const dir='addons/'+id+'/results/';
  const root=path.join(REPO,dir);
  const datasets=fs.existsSync(root)?fs.readdirSync(root).filter(f=>f.endsWith('.csv')).sort().map(f=>dir+f):[];
  if (!charts[id]) return {datasets,chart:null};
  const [file,group,metric,unit]=charts[id];
  const [header,...rows]=parseCSV(fs.readFileSync(path.join(root,file),'utf8'));
  const groups=new Map();
  for (const row of rows) {
    const key=row[header.indexOf(group)], raw=row[header.indexOf(metric)];
    if (!key || !raw?.trim() || !Number.isFinite(+raw) || +raw<0) throw Error('Invalid sample in '+file);
    if (!groups.has(key)) groups.set(key,[]);
    groups.get(key).push(+raw);
  }
  const values=Array.from(groups,([key,v])=>{
    v.sort((a,b)=>a-b);
    const n=v.length;
    const median=(v[Math.floor(n/2)] + v[Math.floor((n-1)/2)])/2;
    return {key,n,median:Number(median.toFixed(3))};
  });
  return {datasets,chart:{file:dir+file,metric,unit,values}};
}
