import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import test from 'node:test';
import assert from 'node:assert/strict';

test('offline wiki MCP handles a complete stdio session',async t=>{
  const client=new Client({name:'wiki-test',version:'1'});
  const transport=new StdioClientTransport({command:process.execPath,args:['scripts/wiki-mcp.mjs']});
  t.after(()=>client.close());
  await client.connect(transport);
  const call=async(name,args)=>JSON.parse((await client.callTool({name,arguments:args})).content[0].text);
  const {tools}=await client.listTools();
  assert.equal(tools.length,7);
  assert.ok(tools.every(t=>t.annotations.readOnlyHint));
  const {results}=await call('search_techniques',{q:'clip_ratio',verification:'paired'});
  const row=results.find(r=>r.id==='tech-image-clip');
  assert.ok(row);
  assert.ok(results.some(r=>r.id==='tech-sun-kiln'));
  assert.equal((await call('get_claim',{id:row.findings[0].id})).evidence[0].method,'game');
  assert.equal((await call('search_references',{q:'FILE-01',kind:'rule'})).results[0].id,'FILE-01');
  assert.equal((await call('find_known_issues',{q:'보라'})).results[0].id,'missing-texture');
  assert.ok((await call('find_conflicts',{id:'tech-forms'})).rules.length);
  assert.ok((await call('get_reproduction_steps',{id:'hud-bus'})).commands.length);
  assert.ok((await call('find_compatible_versions',{id:'touch-probes'})).records.length);
  assert.ok((await call('get_claim',{id:'unknown'})).error);
});
