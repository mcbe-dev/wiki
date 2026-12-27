import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js';
import {StdioServerTransport} from '@modelcontextprotocol/sdk/server/stdio.js';
import {z} from 'zod';
import {references,search,techniqueFilters} from '../src/catalog/search.mjs';
import catalog from '../static/ai/catalog.json' with {type:'json'};
import knowledge from '../static/ai/knowledge.json' with {type:'json'};
import index from '../static/ai/index.json' with {type:'json'};
import records from '../static/ai/references.json' with {type:'json'};
import issues from '../static/ai/problems.json' with {type:'json'};

const data={...catalog,references:references(index,records),issues};
const server=new McpServer({name:'mcbe-dev-wiki',version:'1.0.0'});
const id=z.string().trim().min(1).max(120);
const query={q:z.string().max(300).default(''),limit:z.number().int().min(1).max(25).default(8),offset:z.number().int().min(0).default(0)};
function tool(name,description,inputSchema,read) {
  server.registerTool(name,{description,inputSchema,annotations:{readOnlyHint:true,openWorldHint:false}},args=>{
    const result=read(args);
    return {content:[{type:'text',text:JSON.stringify(result??{error:'Unknown identifier'})}],isError:result==null};
  });
}
function page(rows,{offset,limit}) {
  return {total:rows.length,offset,results:rows.slice(offset,offset+limit)};
}
const tech=key=>catalog.techniques.find(t=>t.id===key);
const pack=key=>catalog.addons.find(t=>t.id===key);
const find=(mode,{offset,limit,...params})=>search(data,mode,new URLSearchParams(params));
tool('search_techniques','Find implementation choices. Filter values are exact strings, including true and false.',{
  ...query,...Object.fromEntries(techniqueFilters.map(k=>[k,id.optional()])),
},a=>page(find('techniques',a),a));
tool('search_references','Find article paths, rules, symptoms or research records.',{
  ...query,kind:z.enum(['page','rule','record','issue']).optional(),
},a=>page(find('references',a),a));
tool('get_claim','Read one claim with sources and its own experiments, or a rule by ID.',{id},({id})=>{
  const c=knowledge.claims.find(c=>c.id===id);
  if(!c)return knowledge.rules.find(r=>r.id===id);
  return {...c,evidence:knowledge.experiments.filter(e=>c.experiments.includes(e.id))};
});
tool('find_compatible_versions','Return recorded observations for a technique or add-on. No compatibility inference.',{id},({id})=>{
  const t=tech(id),p=pack(id);
  if(t)return {id,observations:t.findings.filter(f=>['game','server'].includes(f.method)),warnings:t.warnings};
  if(p)return {id,records:p.tested,manifestMinimum:p.minEngine,distributedVersion:p.version};
});
tool('find_known_issues','Match a symptom, error term or rule in Korean or English.',query,a=>page(find('issues',a),a));
tool('find_conflicts','Show conflicting rule texts and separate-test recommendations.',{id},({id})=>{
  const t=tech(id);
  if(t)return {id,incompatible:t.incompatible??[],alternative:t.alternative,
    rules:knowledge.rules.filter(r=>t.rules.includes(r.id)&&r.verdict==='conflict')};
});
tool('get_reproduction_steps','Read pack commands and cautions by pack, technique, issue or trial variant ID.',{id},({id})=>{
  const issue=issues.find(p=>p.id===id);
  const t=tech(issue?.technique??id);
  if(t)return {issue,technique:t.id,page:t.page,packs:t.addons.map(pack),claims:t.findings};
  return pack(id)??knowledge.experiments.find(e=>e.id===id);
});
await server.connect(new StdioServerTransport());
