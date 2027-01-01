import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const read = path => readFileSync(new URL('../trials/addon-runtime/' + path, import.meta.url), 'utf8');
test('region relay matches the measured sequence and preserves changed stage cells', () => {
  const blocks = new Map();
  const key = ({x,y,z}) => [x,y,z].join();
  let writes = 0;
  const dimension = {
    id: 'minecraft:overworld',
    getBlock(pos) {
      if (pos.x >= 30000) return undefined;
      return {
        typeId: blocks.get(key(pos)) ?? 'minecraft:air',
        setType(id) { writes++; blocks.set(key(pos), id); }
      };
    }
  };
  let receive, reply;
  class Player {
    dimension = dimension;
    sendMessage(text) { reply = text; }
  }
  const system = {afterEvents:{scriptEventReceive:{subscribe(fn) { receive = fn; }}}};
  runInNewContext(read('region/relay.js').replace(/^import .*$/m, ''), {Player, system});
  function send(message) {
    reply = undefined;
    writes = 0;
    receive({id:'region:show', sourceEntity:new Player(), message});
    return reply;
  }
  function fill(x,y,z,w,h,id) {
    for(let a=x;a<x+w;a++) for(let b=y;b<y+h;b++) for(let c=z;c<z+w;c++)
      blocks.set([a,b,c].join(), 'minecraft:' + id);
  }
  fill(3,-60,3,3,1,'gold_block');
  fill(4,-59,4,1,3,'redstone_block');
  fill(8,-60,3,3,3,'diamond_block');
  fill(-13,-60,7,5,1,'emerald_block');
  fill(-11,-59,9,1,4,'lapis_block');
  const rows = JSON.parse(read('results/region.json')).request_nonAir_writes;
  for (const [i,row] of rows.entries()) {
    if (i === 3) fill(-11,-56,9,1,1,'gold_block');
    assert.equal(send(row[0]), row.length === 3 ? 'Region ' + JSON.stringify(row) : row[1]);
    assert.equal(writes, row[2] ?? 0);
    if (i === 3) assert.equal(blocks.get('2,284,2'), 'minecraft:gold_block');
  }
  fill(0,280,0,1,1,'stone');
  assert.equal(send('clear'), 'Stage unavailable or changed');
  assert.equal(writes, 0);
});
