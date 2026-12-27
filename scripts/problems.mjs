import problems from '../catalog/problems.json' with {type:'json'};

export function compileProblems(catalog) {
  const seen=new Set();
  return problems.map(p=>{
    const t=catalog.techniques.find(t=>t.id===p.technique);
    if(!t || seen.has(p.id) || !/^[a-z-]+$/.test(p.id)) throw Error('Bad issue '+p.id);
    for (const lang of ['ko','en']) for(const k of ['title','check','fix']) if(!p[k][lang]) throw Error(p.id+' missing '+k);
    seen.add(p.id);
    return {...p,page:t.page,addons:t.addons,rules:t.rules,claims:t.findings.map(f=>f.id)};
  });
}
export function renderProblems(rows,lang) {
  const en=lang==='en';
  const lines=['---',en?'title: Troubleshooting by symptom':'title: 증상으로 원인 찾기',
    en?'description: Reproduce common Bedrock add-on and UI problems and choose the next diagnostic step.':'description: 애드온과 UI 오류를 재현하고 관찰 결과에 따라 수정할 부분을 좁힌다.',
    'sidebar_position: 0.4','sources: [repo-guide, private-research]','---','',
    en?'Record build, input, experiments and pack order. Test one change at a time on a copy of the world. The checks below are diagnostic suggestions. Follow the evidence for the actual test conditions.':
    '빌드, 입력, 실험 기능, 팩 순서를 기록한다. 월드 사본에서 한 번에 한 가지씩 바꾼다. 아래 절차는 진단을 위한 제안이다. 실제 시험 조건은 각 검증 기록에서 확인한다.',''];
  for(const p of rows) lines.push('## '+p.title[lang]+' <RuleAnchor id="'+p.id+'" />','','1. '+p.check[lang],'2. '+p.fix[lang],'',
    '['+(en?'Details':'상세 설명')+'](../'+p.page+'.mdx) · ['+(en?'Evidence':'검증 기록')+'](./techniques.mdx#'+p.technique+')'+
    (p.rules.length?' · '+p.rules.join(', '):''),'');
  return lines.join('\n');
}
