import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCSV} from './field-report.mjs';

test('HUD comparison uses per-run values in both languages',()=>{
  const [head,...rows]=parseCSV(readFileSync('addons/hud-bus/results/packets-1-26-71-1.csv','utf8'));
  for(const root of ['docs','i18n/en/docusaurus-plugin-content-docs/current']){
    const article=readFileSync(root+'/design/hud-routing.mdx','utf8');
    for(const mode of ['full','dirty','split','alerts','collision']){
      const matches=rows.filter(r=>r[1]===mode);
      assert.ok(matches.length);
      for (const r of matches) {
        const values=['packet_titles','packet_subtitles','packet_actionbars','packet_title_bytes'].map(k=>r[head.indexOf(k)]);
        assert.ok(article.includes('| '+mode+' | '+values.join(' | ')+' |'),mode);
      }
    }
  }
});
