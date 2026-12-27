import test from 'node:test';
import assert from 'node:assert/strict';
import {recheck} from './recheck.mjs';
import data from '../static/ai/catalog.json' with {type:'json'};

test('change keys retain negative evidence, pack commands and exact versions',()=>{
  const rows=recheck(data,'1.26.65.1','1.26.70.3',['COL-34','hud-bus']);
  const forms=rows.find(r=>r.technique==='tech-forms');
  assert.equal(forms.priority,1);
  assert.ok(forms.before.length && !forms.after.length);
  assert.ok(rows.some(r=>r.tests.some(t=>t.id==='hud-bus' && t.commands.length)));
  assert.throws(()=>recheck(data,'1.26.65.1','1.26.70.3',['typo']),/Unknown/);
  assert.throws(()=>recheck(data,'1.26.65','1.26.65'));
});
