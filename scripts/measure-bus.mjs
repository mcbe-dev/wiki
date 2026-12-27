// Run explicitly inside an already open, disposable HUD Bus world.
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import {setTimeout as wait} from 'node:timers/promises';
import {verifyBus} from './regression.mjs';

const [port,mode]=process.argv.slice(2);
if(!/^180(?:8[2-9]|9[01])$/.test(port)||!['full','dirty'].includes(mode)) {
  throw Error('Usage: node scripts/measure-bus.mjs LOCAL_MCP_PORT full|dirty');
}
const client=new Client({name:'wiki-bus',version:'1.0.0'});
const transport=new StreamableHTTPClientTransport(new URL('http://127.0.0.1:'+port+'/mcp'));
async function call(name,args={}) {
  const r=await client.callTool({name,arguments:args});
  if(r.isError || !r.content[0]?.text)throw Error(name+' failed');
  return r.content[0].text;
}
try {
  await client.connect(transport);
  if(!(await call('ui_screen')).startsWith('screen: hud_screen'))throw Error('Open the test world first');
  const after=Number((await call('chat_log',{last:1})).match(/next: after=(\d+)/)?.[1]);
  if(!Number.isSafeInteger(after))throw Error('No chat cursor');
  await call('send_chat',{text:'/scriptevent bwiki:bus '+mode});
  const end=Date.now()+60000;
  let result;
  while(!result && Date.now()<end) {
    await wait(3000);
    const log=await call('chat_log',{after});
    if(!log.includes('HUD Bus v1.1.0 '+mode))continue;
    for(const line of log.split('\n')) {
      if(!line.includes('[Bus]'))continue;
      const match=line.replaceAll('\\"','"').match(/\[Bus\] (\{[^{}]*\})/);
      if(match && JSON.parse(match[1]).mode===mode) {result=match[0];break;}
    }
  }
  if(!result)throw Error('No matching completion within one minute');
  console.log(result);
  if(verifyBus(result)[0].differences.length)process.exitCode=1;
}finally{
  if(transport.sessionId)await transport.terminateSession().catch(()=>{});
  await client.close();
}
