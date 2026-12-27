import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';

const measured = f => ['game','server'].includes(f.method);
export function recheck(data, from, to, changes = []) {
  if (![from,to].every(v => /^\d+(\.\d+){2,3}$/.test(v)) || from === to) throw Error('Supply two distinct builds');
  const keys = new Set(changes);
  const rows = [];
  for (const t of data.techniques) {
    const packs = data.addons.filter(a=>t.addons.includes(a.id));
    const dependencies = [t.id,t.field,t.page,...t.rules,...t.addons,...t.stack,...t.findings.map(f=>f.id),
      ...packs.flatMap(p=>p.modules.map(m=>m.split(/ @?[\d]/)[0]))];
    const hits = changes.filter(key=>dependencies.includes(key));
    for (const hit of hits) keys.delete(hit);
    if (changes.length && !hits.length) continue;
    const at = build => t.findings.filter(f=>measured(f) && f.build===build);
    const before=at(from), after=at(to);
    const priority = t.verification.includes('rule-conflict') || before.length && !after.length ? 1
      : !after.length || t.warnings.length || t.findings.some(f=>f.status==='open') ? 2 : 3;
    rows.push({priority,technique:t.id,field:t.field,page:t.page,hits,from,to,before,after,
      claims:t.findings,rules:t.rules,warnings:t.warnings,tests:packs.map(p=>({
        id:p.id,download:p.download,commands:p.commands,version:p.version,modules:p.modules,toggles:p.toggles,caution:p.caution,
      }))});
  }
  if (keys.size) throw Error('Unknown change keys ' + [...keys].join(', '));
  return rows.sort((a,b)=>a.priority-b.priority || a.technique.localeCompare(b.technique,'en'));
}

export function matrix(data,lang) {
  const en=lang==='en', from='1.26.70.3', to='1.26.71.1';
  const rows=recheck(data,from,to);
  const cell = runs => runs.map(r=>r.platform+' · '+r.status).join(', ') || '—';
  const lines=[
    '---', en?'title: Build comparison and retest queue':'title: 빌드별 실측과 재시험 순서',
    en?'description: Compare recorded observations by build and prepare a regression kit for an update.':'description: 빌드 전후 관찰 기록과 업데이트 영향 후보를 찾고 재현 키트를 준비한다.',
    'sidebar_position: 0.6','sources: [repo-guide, private-research]','---','',
    en?'Only game and server runs with the exact build appear here. A dash means no matching run. Two observations may concern different claims or environments. Compare the linked claims before calling a regression.':
      '정확한 빌드가 있는 게임·서버 기록만 표시한다. —는 해당 기록이 없다는 뜻이다. 두 열에 기록이 있어도 시험한 주제나 환경이 다를 수 있으므로 연결한 주장과 조건을 대조한다.','',
    en?'Priority 1 flags conflicting rules or a missing follow-up. Priority 2 flags gaps, rule warnings and open questions. Priority 3 covers the rest.':'1순위는 연결 규칙 상충 또는 이전 실측만 있는 경우다. 2순위는 대상 실측 누락, 주의 규칙, 열린 질문이며 3순위는 그 밖의 항목이다.','',
    en?'Run in the repository. Omit the keys to include everything. Change keys match any exact technique, claim, field, page, stack, rule or pack. Results suggest impact, without asserting breakage.':'저장소에서 실행한다. 키를 빼면 전체를 출력한다. 기술·주장 ID, 분야, 페이지, 기술 스택, 규칙, 팩 중 하나라도 일치하는 영향 후보를 찾는다. 영향 후보만으로 고장을 판정할 수 없다.','',
    '```sh','node scripts/recheck.mjs '+from+' '+to+' COL-34 hud-bus --kit > retest.json','```','',
    en?'Pin the world, channel, player count, pack order, resource profile and input. Run one pack at a time. Keep a separate copy per observation with the claim ID, platform, settings and log path. Repeat the baseline on the same device. Preserve the earlier observation when adding a new claim.':
      '월드, 채널, 인원, 팩 순서, UI 프로필과 입력을 고정하고 팩을 하나씩 시험한다. 주장 ID와 플랫폼, 설정, 로그 경로를 관찰마다 별도로 기록한다. 같은 기기에서 기준 시험을 반복하고 새 주장을 추가할 때 이전 관찰도 유지한다.','',
    '| '+(en?'Priority | Evidence':'순위 | 검증 기록')+' | '+from+' | '+to+' | '+(en?'Test packs':'시험 팩')+' |','| --- | --- | --- | --- | --- |'];
  const titles = new Map(data.techniques.map(t=>[t.id,t.title[lang]]));
  for (const r of rows) {
    const name=titles.get(r.technique).replace(/[|[\]<>]/g,' ');
    const packs=r.tests.map(t=>'['+t.id+'](../design/gallery.mdx?view='+t.id+')').join(', ');
    lines.push('| '+r.priority+' | ['+name+'](./techniques.mdx#'+r.technique+') | '+cell(r.before)+' | '+cell(r.after)+' | '+(packs||'—')+' |');
  }
  return lines.join('\n')+'\n';
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const {positionals:[from,to,...keys],values}=parseArgs({allowPositionals:true,options:{kit:{type:'boolean'}}});
  const data=JSON.parse(fs.readFileSync(new URL('../static/ai/catalog.json',import.meta.url),'utf8'));
  const rows=recheck(data,from,to,keys);
  const template={claim:null,build:to,platform:null,channel:null,world:null,players:null,input:null,profile:null,
    toggles:null,packOrder:null,packVersion:null,observed:null,log:null,status:'pending'};
  console.log(JSON.stringify(values.kit ? {from,to,template,rows} : rows,null,2));
}
