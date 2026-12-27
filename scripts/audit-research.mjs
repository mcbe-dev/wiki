// P1-1 audits recorded evidence. It never upgrades a passage to a verified finding.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { REPO, loadRuleData, verdict, environments, codeKinds, hasMeasurementAndClientCode } from './gen-rules.mjs';
import { MARKS, proseLines } from './page-checks.mjs';
import { parseCSV } from './field-report.mjs';
import { planAI } from './gen-ai.mjs';

const read = file => fs.readFileSync(path.join(REPO, file), 'utf8').replaceAll('\r', '');
const count = (rows, predicate) => rows.filter(predicate).length;
const unique = values => [...new Set(values)];
export const fields = {
  basics: '팩과 버전', blocks: '블록', items: '아이템과 제작', entities: '엔티티',
  scripting: 'Script API와 명령', 'json-ui': 'JSON UI', 'server-ui': '서버 UI와 인벤토리',
  'ore-ui': 'Ore UI와 DDUI', molang: 'Molang', rendering: '렌더링과 사운드',
  animation: '애니메이션', particles: '파티클', server: '서버와 프로토콜',
  worldgen: '월드 생성과 차원', tools: '도구와 AI', shared: '공통 색인과 복합 연구',
};

export function fieldOf(id) {
  if (/^content\/(reference\/)?(block|biome|features|jigsaw|worldgen|item|loot|trade|recipes|entit|spawn|commands|functions)/.test(id)) {
    const stem = id.replace(/^content\/(reference\/)?/, '');
    if (/^block/.test(stem)) return 'blocks';
    if (/^(biome|features|jigsaw|worldgen)/.test(stem)) return 'worldgen';
    if (/^(item|loot|trade|recipes)/.test(stem)) return 'items';
    if (/^(commands|functions)/.test(stem)) return 'scripting';
    return 'entities';
  }
  const section = id.split('/')[0];
  if (section === 'rendering') {
    if (id.endsWith('/molang')) return 'molang';
    if (id.endsWith('/particles')) return 'particles';
    if (id.includes('/animations-')) return 'animation';
  }
  if (Object.hasOwn(fields, section)) return section;
  for (const [field, pattern] of [
    ['blocks', /custom-block-addon|connected-glass/],
    ['items', /custom-items-3d|item-aux-id/],
    ['entities', /custom-entity/],
    ['animation', /rider-animation|guides\/motion-|clockwork-bird/],
    ['scripting', /script-api|surface-search/],
    ['worldgen', /worldgen-features/],
    ['particles', /particle-contact/],
    ['rendering', /portal-clipping|pack-art|render-layers/],
    ['server', /server-custom-blocks/],
    ['ore-ui', /ore-ui/],
    ['server-ui', /invui\/|server-form|hud-|chest-and-inventory/],
    ['json-ui', /json-ui|reference\/rules|modify-vanilla-screen|pack-ui|ui-framework|hidden-elements|structure-renderer/],
    ['basics', /pack-delivery|pack-runtime|pack-definition/],
    ['tools', /ai-addon/],
  ]) if (pattern.test(id)) return field;
  return 'shared';
}

function kind(id) {
  if (id.startsWith('content/reference/')) return 'reference';
  if (/^reference\/(rules|sources|techniques)/.test(id)) return 'generated';
  if (id === 'design/gallery' || /(^|\/)index$/.test(id) || id.startsWith('reference/')) return 'navigation';
  return 'article';
}

const keywords = /미검증|미실측|실측 (?:필요|대기)|미측정|미확인|미해결|(?:시험|재현|측정|검증|확인|실측)하지 않(?:았|은|음)|재지 않(?:았|은|음)|확인할 수 없|따로 (?:확인|검증)이 필요|실험하지 않|시험은 하지 않|측정하지 못|확인하지 못했|검증하지 못했|측정할 수 없|실측으로 확인해야/;
const official = new Set(['ms-learn','bds-docs','bedrock-samples','minecraft-changelog-26-70','bedrock-protocol-docs','ms-scripting-samples']);
const marksOf = (line, lang) => unique([...line.matchAll(/`(?:\{|&#123;)([^`{}\n]+)(?:\}|&#125;)`/g)]
  .flatMap(m => m[1].split(/,\s*/)).map(t => t.trim()).filter(t => MARKS[lang].includes(t)));

export function signal(line) {
  const marks = marksOf(line, 'ko');
  const tags = [];
  if (marks.includes('실측')) tags.push('measured');
  if (marks.includes('코드(바이너리)') || /\bNB-\d{2,3}\b|native-notes\/[\w/-]+\.md/.test(line)) tags.push('nativeRef');
  if (marks.some(m => m.startsWith('코드'))) tags.push('code');
  if (marks.includes('바닐라')) tags.push('vanilla');
  if (marks.includes('작동팩')) tags.push('workingPack');
  if (marks.includes('추론')) tags.push('inferred');
  if (marks.includes('문서')) tags.push('docs');
  if (marks.some(m => ['단일 보고','커뮤니티 확인'].includes(m)) || /커뮤니티|Discord|디스코드/.test(line)) tags.push('community');
  if (marks.includes('충돌')) tags.push('conflict');
  if (keywords.test(line)) tags.push('review');
  if (/\b(?:1\.)?2[167]\.\d+\b/.test(line)) tags.push('version');
  if (/Windows|Linux|Android|iOS|모바일|안드로이드|BDS/.test(line)) tags.push('platform');
  if (/trials\/|addons\/|\]\([^)]*design\/|<AddonDownload\b/.test(line)) tags.push('reproductionRef');
  return tags;
}

function localizedMarks(text, lang) {
  const marks = proseLines(text).flatMap(x => marksOf(x.line, lang));
  return Object.fromEntries(unique(marks).sort().map(m => [m, count(marks, v => v === m)]));
}

function excerpt(line, match = keywords) {
  const pos = Math.max(0, line.search(match) - 40);
  return (pos ? '…' : '') + line.slice(pos, pos + 115) + (line.length > pos + 115 ? '…' : '');
}

export function scanPage(page, ko, en) {
  const {id} = page;
  const type = kind(id);
  const rows = {};
  const gaps = [];
  const conflicts = [];
  const headings = [];
  let heading = page.ko.title;
  for (const {line, n} of proseLines(ko)) {
    if (/^#+ /.test(line)) {
      heading = line.replace(/^#+ /, '');
      headings.push(heading);
      continue;
    }
    if (type !== 'article' || !line.trim() || /^(\s*[:| -]+$|import |export |:::|<RuleAnchor|-\s+\*\*\[[A-Z]+-\d+\]\*\*)/.test(line)) continue;
    if (id === 'json-ui/checklist' && line.includes('커뮤니티 보고 표기를')) continue;
    const tags = signal(line);
    (rows.all ??= []).push(n);
    for (const tag of tags) (rows[tag] ??= []).push(n);
    const ref = { id, line: n, heading, tags, excerpt: excerpt(line) };
    if (tags.includes('review')) gaps.push(ref);
    if (tags.includes('conflict') || (id === 'json-ui/conflicts' && /^\| C-\d+ \|/.test(line))) {
      conflicts.push({...ref, excerpt: excerpt(line, /\{[^}]*충돌[^}]*\}/)});
    }
  }
  const info = { id, field: fieldOf(id), type, official: page.ko.sources.filter(s => official.has(s)),
    addons: page.ko.addons, marks: { ko: localizedMarks(ko, 'ko'), en: localizedMarks(en, 'en') }, rows };
  return { info, headings, gaps, conflicts };
}

function ruleAudit() {
  return loadRuleData().flatMap(ch => ch.rules.map(r => {
    const measured = r.level.includes('measured');
    const kinds = codeKinds(r);
    const paired = hasMeasurementAndClientCode(r);
    const reason = !measured && !kinds.length ? 'neither' : !measured ? 'noMeasurement' :
      !kinds.length ? 'noCode' : !paired ? 'noClientPair' : null;
    const limits = keywords.test(r.ko.text) ? excerpt(r.ko.text) : null;
    return { id: r.id, limits, file: 'rules/' + ch.file, status: r.status ?? 'adopted', verdict: verdict(r),
      evidence: r.level, codeKinds: kinds, environments: environments(r), paired, reason };
  }));
}

function staticRecords() {
  const notes = {};
  for (const folder of ['r101-160','r161-190']) {
    const root = 'native-notes/' + folder;
    for (const name of fs.readdirSync(path.join(REPO, root)).sort().filter(f => f.endsWith('.md'))) {
      const file = root + '/' + name;
      let id;
      read(file).split('\n').forEach((line, i) => {
        if (/^##/.test(line)) id = line.match(/^##+ (R\d{3})\b/)?.[1];
        if (id && !notes[id] && line.startsWith('- 판정: ')) notes[id] = {file, line: i + 1, text: line.slice(6)};
      });
    }
  }
  return notes;
}

export function trials({ includeRuns = false } = {}) {
  const notes = staticRecords();
  const results = {};
  for (const name of ['r101-160-runs.csv', 'r161-190-field.csv']) {
    const file = 'native-notes/runtime-trials-1-26-71/' + name;
    const [header, ...rows] = parseCSV(read(file));
    for (const [i, row] of rows.entries()) {
      const r = Object.fromEntries(header.map((key,j) => [key,row[j]]));
      const variant = r.variant || r.command?.match(/ ([A-Z])$/)?.[1];
      if (!variant || !notes[r.id] || !['observed','hold','unsupported'].includes(r.status)) throw Error(file + ' row ' + (i+2));
      const test = results[r.id] ??= { id:r.id, file, static:notes[r.id], variants:{} };
      const v = test.variants[variant] ??= {metric:r.metric, observed:[], hold:[], unsupported:[], reasons:[]};
      v[r.status].push(i + 2);
      if (includeRuns) {
        const { build, device, os, input, players, gui, settings, condition, command, pack, scene, value, unit, notes } = r;
        (v.runs ??= []).push({ row: i+2, status: r.status, build: build || null, platform: os || device || null,
          device, input, players, gui, settings, condition, command, pack, scene, value, unit, notes });
      }
      if (r.status !== 'observed') v.reasons = unique([...v.reasons, r.notes || r.unit]);
    }
  }
  return Object.values(results).map(t => {
    const variants = Object.values(t.variants);
    const totals = Object.fromEntries(['observed','hold','unsupported'].map(k=>[k, variants.reduce((n,v)=>n+v[k].length,0)]));
    return {...t, ...totals, needsField: !!totals.hold && t.static.text.includes('근거 없음(실측만)')};
  });
}

export function companions() {
  const inventory = [];
  for (const root of ['native-notes','addons','trials']) {
    const index = root + '/README.md';
    read(index).split('\n').forEach((line,i) => {
      const href = line.match(/^\| \[[^\]]+\]\(\.\/([^)]+)\)/)?.[1];
      if (!href) return;
      const file = root + '/' + href;
      const documents = unique([...line.matchAll(/docs\/([\w/-]+)\.mdx/g)].map(m=>m[1]));
      const exists = fs.existsSync(path.join(REPO,file));
      const broken = documents.filter(id=>!fs.existsSync(path.join(REPO,'docs',id+'.mdx')));
      inventory.push({index, line:i+1, file, exists, documents, broken});
    });
  }
  return inventory;
}

function priorities() {
  const {tasks, topics} = JSON.parse(read('research/review.json'));
  const backlog = tasks.map(t => ({
    ...t, sources:t.sources.map(({file,find}) => {
      const matches = read(file).split('\n').flatMap((s,i) => s.includes(find) ? [i+1] : []);
      if (matches.length !== 1) throw Error(t.id + ' ambiguous or stale source ' + file);
      return {file,line:matches[0]};
    }),
  }));
  return {backlog, topics};
}

const link = ({file,line}, prefix = '../../') => '[' + file.split('/').pop() + ' L' + line + '](' + prefix + file + '#L' + line + ')';
const table = (head, rows) => ['| ' + head.join(' | ') + ' |', '|' + head.map(()=>'---').join('|') + '|',
  ...rows.map(row=>'| ' + row.map(cell=>String(cell).replaceAll('|','\\|')).join(' | ') + ' |')].join('\n');
const json = rows => '[\n' + rows.map(r => JSON.stringify(r)).join(',\n') + '\n]\n';
const lines = (pages,tag) => pages.reduce((n,p)=>n+(p.rows[tag]?.length ?? 0),0);
const common = (pages,a,b) => pages.reduce((n,p)=>n+count(p.rows[a] ?? [],v=>p.rows[b]?.includes(v)),0);

export function generate() {
  const {backlog,topics} = priorities();
  const {files,errors} = planAI();
  if (errors.length) throw Error(errors.join('\n'));
  const {pages} = JSON.parse(files.get('static/ai/index.json'));
  const scans = pages.map(page=>scanPage(page, read(page.ko.file), read(page.en.file)));
  const materials = companions();
  const topicsById = new Set(backlog.map(t=>t.id));
  if (topicsById.size !== backlog.length || [...topics,...backlog].some(t=>!fields[t.field])) throw Error('Invalid field or duplicate research task');
  const coverage = scans.map(s=>({...s.info, materials:materials.filter(m=>m.documents.includes(s.info.id)).map(m=>m.file)}));
  const gaps = scans.flatMap(s=>s.gaps);
  const conflicts = scans.flatMap(s=>s.conflicts);
  const rules = ruleAudit();
  const runtime = trials();
  const ruleGaps = rules.filter(r=>r.reason);
  const flagged = rules.filter(r=>r.verdict === 'conflict');
  const docs = pages.map((p,i) => ({
    id:p.id, title:p.ko.title, headings:scans[i].headings, text:proseLines(read(p.ko.file)).map(x=>x.line).join('\n'),
  })).filter(p=>kind(p.id)!=='generated');
  const missing = topics.map(t=>{
    if (!docs.some(p=>p.id===t.start)) throw Error('unknown starting page ' + t.start);
    const pattern = new RegExp(t.pattern,'i');
    const titles = docs.filter(p=>pattern.test(p.title)).map(p=>p.id);
    const sections = docs.filter(p=>p.headings.some(h=>pattern.test(h))).map(p=>p.id);
    const mentions = docs.filter(p=>pattern.test(p.text)).map(p=>p.id);
    return {...t, titles, sections, mentions};
  });
  const results = new Map();
  const put = (file,text) => results.set('research/' + file, text.trimEnd() + '\n');
  put('materials.json',json(materials));
  put('coverage.json',json(coverage));
  put('verification-gaps.json',json(gaps));
  put('rules.json',json(rules));
  put('trials.json',json(runtime));
  put('conflicts.json',JSON.stringify({rules:flagged.map(r=>r.id), passages:conflicts},null,2));
  put('missing-topics.json',json(missing));
  put('research-backlog.json',JSON.stringify(backlog,null,2));
  const matrix = [];
  for (const [field,name] of Object.entries(fields)) {
    const group = coverage.filter(p=>p.field===field);
    const articles = group.filter(p=>p.type==='article');
    const matches = x=>fieldOf(x.id)===field;
    const open = gaps.filter(matches);
    const disputes = conflicts.filter(matches);
    const actions = backlog.filter(t=>t.field===field);
    const candidates = missing.filter(t=>t.field===field);
    const filename = 'reports/' + field + '.md';
    matrix.push(['[' + name + '](' + filename + ')',group.length,articles.length,lines(articles,'all'),
      lines(articles,'measured'),lines(articles,'nativeRef'),common(articles,'measured','nativeRef'),open.length,disputes.length]);
    const out = ['# ' + name, '', '[전체 현황](../summary.md) · [집계 기준](../README.md)', '',
      '한국어 ' + group.length + '쪽 중 본문 ' + articles.length + '쪽을 행 단위로 조사했다. 열 사이에 중복이 있다. 0은 해당 신호를 찾지 못했다는 뜻이다.', '',
      '## 검토한 질문', ''];
    for (const t of actions) out.push('### ' + t.priority + ' · ' + t.title, '', t.reason, '', '**완료 기준**  ' + t.done, '', t.sources.map(a=>link(a)).join(' · '), '');
    if (candidates.length) out.push('## 주제 보강 후보', '',
      ...candidates.map(t=>'- ['+t.topic+'](../../docs/'+t.start+'.mdx) — '+t.scope+' 제목 일치 '+t.titles.length+'쪽, 소제목 포함 '+t.sections.length+'쪽.'), '');
    out.push('## 본문 근거 신호', '',
      table(['항목','해당 행'],[
        ['실측 표기',lines(articles,'measured')],['네이티브 참조',lines(articles,'nativeRef')],['두 신호가 같은 행',common(articles,'measured','nativeRef')],
        ['코드 표기',lines(articles,'code')],['바닐라 표기',lines(articles,'vanilla')],['작동팩 표기',lines(articles,'workingPack')],
        ['문서 표기',lines(articles,'docs')],['커뮤니티 언급',lines(articles,'community')],['추론 표기',lines(articles,'inferred')],
        ['실측과 버전 언급',common(articles,'measured','version')],['실측과 환경 언급',common(articles,'measured','platform')],
        ['재현 자료 경로',lines(articles,'reproductionRef')],['추가 확인 후보',open.length],['충돌 표시 후보',disputes.length],
      ]),'','## 본문별 대조','',
      table(['원문','공식 출처 ID 수','실측 행','네이티브 참조 행','검토 행','다운로드 ID 수','연계 자료 수'],
        articles.map(p=>['['+p.id+'](../../docs/'+p.id+'.mdx)',p.official.length,lines([p],'measured'),lines([p],'nativeRef'),lines([p],'review'),p.addons.length,p.materials.length])),
      '');
    if (open.length || disputes.length) {
      out.push('## 원문에서 다시 읽을 위치','','괄호 안은 해당 본문 행 번호다. 이미 해소된 과거 보고나 범위 제한도 포함한다.','');
      for (const p of articles) {
        const picks = unique([...open,...disputes].filter(x=>x.id===p.id).map(x=>x.line)).sort((a,b)=>a-b);
        if (picks.length) out.push('- '+p.id+' ('+picks.map(n=>'['+n+'](../../docs/'+p.id+'.mdx#L'+n+')').join(', ')+')');
      }
    }
    put(filename,out.join('\n'));
  }
  const total = key=>runtime.reduce((n,t)=>n+t[key],0);
  const ids = list=>list.map(x=>x.id).join(', ');
  const held = runtime.filter(t=>t.hold);
  const reasons = new Map();
  for (const test of held) for (const [variant, v] of Object.entries(test.variants)) {
    if (!v.hold.length) continue;
    const label = v.reasons.join(' / ') || 'unspecified';
    if (!reasons.has(label)) reasons.set(label, []);
    reasons.get(label).push({id:test.id, variant, n:v.hold.length});
  }
  const variantCount = status=>runtime.reduce((n,t)=>n+count(Object.values(t.variants),v=>v[status].length),0);
  put('reports/runtime.md',[
    '# R101–R190 대조', '', '[전체 현황](../summary.md) · [시험 조건과 원자료](../../native-notes/runtime-trials-1-26-71/README.md)','',
    '두 CSV의 ID, 변형, 반복을 구분했다. 관찰에는 실패와 변화 없음도 들어간다. 관찰한 변형에 아직 재지 않은 지표가 있을 수 있다. 미지원 변형은 보류에서 제외한다.', '',
    table(['구분','CSV 행','ID와 변형 쌍','ID'],['observed','hold','unsupported'].map(k=>[k,total(k),variantCount(k),count(runtime,t=>t[k])])),'',
    '전부 보류된 ID는 '+count(held,t=>!t.observed)+'개다. 일부 보류는 '+ids(held.filter(t=>t.observed))+'이다. 초기 정적 판정이 근거 없음이고 보류가 있는 대상은 '+ids(held.filter(t=>t.needsField))+'이다.', '',
    '## 보류 사유별 준비', '',
    table(['CSV 사유','행','변형','시험 ID'],[...reasons].sort((a,b)=>b[1].length-a[1].length).map(([k,list])=>[
      k,list.reduce((n,v)=>n+v.n,0),list.length,unique(list.map(v=>v.id)).join(', '),
    ])), '',
    '## 시험별 상태','',
    '보류 사유의 원문과 각 상태의 CSV 행 번호는 [trials.json](../trials.json)에 있다. 장비 조건이 같아도 시험별로 성공 기준을 따로 적용한다.', '',
    table(['시험','초기 정적 판정','관찰','보류','미지원','보류 변형','원본'],
      runtime.map(t=>['['+t.id+'](../../'+t.static.file+'#L'+t.static.line+')',t.static.text,t.observed,t.hold,t.unsupported,
        Object.entries(t.variants).filter(([,v])=>v.hold.length).map(([k])=>k).join(', ')||'—',
        '[CSV](../../'+t.file+'#L'+Math.min(...Object.values(t.variants).flatMap(v=>[...v.observed,...v.hold,...v.unsupported]))+')'])),
  ].join('\n'));
  put('reports/rules.md',[
    '# JSON UI 규칙 대조','','[전체 현황](../summary.md) · [공식 규칙표](../../docs/reference/rules.mdx) · [충돌 판정표](../../docs/json-ui/conflicts.mdx)','',
    '편집 상태, 근거 종류와 판정을 분리했다. 기존 생성기의 출처 판별을 그대로 사용한다. 실측 표기와 코드 표기가 모두 있어도 위키 자체 측정과 클라이언트 분석이 함께 있는지는 따로 판별한다.', '',
    table(['추가 대조 사유','규칙 수','ID'],Object.entries({neither:'두 표기 없음',noCode:'실측만 있고 코드 없음',noMeasurement:'코드만 있고 실측 없음',noClientPair:'둘 다 있으나 자체 실측·클라이언트 분석 짝 미확인'}).map(([key,label])=>{
      const list=ruleGaps.filter(r=>r.reason===key);
      return [label,list.length,ids(list)];
    })),'',
    '## 근거가 있어도 남는 세부 질문', '',
    '한계 표현이 있는 규칙 '+count(rules,r=>r.limits)+'개 중 '+count(rules,r=>r.limits&&r.paired)+'개가 자동 판정에서 두 근거를 갖춘다.', '',
    '규칙 본문의 한계 표현을 따로 찾았다. 실측 대상이 복합 문장 전체인지 확인한다. 예전 보고나 이미 판정한 항목도 걸릴 수 있다.', '',
    table(['규칙', '자동 짝 판정', '표현 주변'],rules.filter(r=>r.limits).map(r=>[r.id,r.paired?'해당':'미해당',r.limits.replaceAll('`','').replaceAll('<','&lt;').replaceAll('[','［')])), '',
    '## 원문과 후속 작업','',
    table(['규칙','판정','코드 종류','다음 확인'],rules.filter(r=>r.reason||r.verdict==='conflict').map(r=>{
      const line=read(r.file).split('\n').findIndex(l=>l.includes('"id": "'+r.id+'"'))+1;
      const next = r.verdict==='conflict'?'충돌별 대조군은 연구 목록 참조':
        r.id==='HOST-54'?'M-N05~07과 속성별로 연결':
        r.id==='MOD-20'?'배포 지침 원문과 적용 대상 확인':
        r.id.startsWith('DBG-')?'도구 버전과 재현 로그 대조':
        r.reason==='noCode'?'문자열 처리 경로 대조':
        r.evidence.length===1 && r.evidence.includes('vanilla')?'표본 버전 고정 후 재집계':
        r.id==='ALT-02'?'같은 팩을 순서별로 비교':'해당 화면·기기에서 대조군과 실측';
      return ['['+r.id+'](../../'+r.file+'#L'+line+')',r.verdict,r.codeKinds.join(', ')||'—',next];
    })), '',
    '규칙 충돌은 '+ids(flagged)+'이다. C-33에 연결된 두 규칙과 별도로 COL-34를 추적한다. [추가 실측 질문](../../docs/json-ui/conflicts.mdx#a3-실측-필요-목록)도 별도로 확인한다.',
  ].join('\n'));
  put('summary.md',[
    '# Bedrock 위키 검증 현황','','[조사 방법과 한계](README.md) · [규칙별 대조](reports/rules.md) · [런타임 시험](reports/runtime.md) · [연구 순서](research-backlog.json)','',
    '한국어 원문 '+pages.length+'쪽과 영어 대응본 '+pages.length+'쪽을 읽어 색인화했다. 한국어의 본문 '+count(coverage,p=>p.type==='article')+'쪽, 발췌 레퍼런스 '+count(coverage,p=>p.type==='reference')+'쪽, 생성 문서 '+count(coverage,p=>p.type==='generated')+'쪽, 안내·색인 '+count(coverage,p=>p.type==='navigation')+'쪽을 구분했다. 배포 팩은 '+unique(coverage.flatMap(p=>p.addons)).length+'개다.', '',
    '## 다음 작업', '',
    '[이전 조사와 달라진 점과 교차 확인 사례](assessment.md)를 먼저 읽는다. 분야별 링크에서 완료 기준과 원자료 위치를 볼 수 있다.', '',
    'A는 여러 시험을 막는 선행 조건, 재사용 가능한 근거, 구현을 바꿀 수 있는 충돌이다. B는 적용 범위 확장, C는 도구·성능 비교의 정밀화다. 표의 순서는 권고이며 같은 장비를 쓰는 작업은 함께 진행할 수 있다.', '',
    table(['순서','분야','질문','첫 근거'],backlog.map((t,i)=>[t.priority+' · '+(i+1),'['+fields[t.field]+'](reports/'+t.field+'.md)',t.title,link(t.sources[0],'../')])),'',
    '## 분야별 문서와 근거', '',
    '앞 두 숫자는 쪽 수이고 나머지는 한국어 본문 행 수다. 한 행에 여러 주장이 있을 수 있다. 검토와 충돌은 후보이며, 두 신호가 함께 있어도 동일한 주장이나 같은 빌드를 입증하지는 않는다.', '',
    table(['분야','전체','본문','검사 행','실측','네이티브 참조','같은 행','검토','충돌'],matrix),'',
    '## 별도 집계','',
    '- [원자료 연결](materials.json)에서 네이티브 기록·애드온·실험 키트 안내표 '+materials.length+'행을 대조했다. 첫 링크가 없거나 명시한 문서 경로가 사라진 행은 '+count(materials,m=>!m.exists||m.broken.length)+'개다.',
    '- 양 언어의 실측·충돌·바이너리 코드·미검증 표기 유무가 다른 문서는 '+count(coverage,p=>[['실측','measured'],['충돌','conflict'],['코드(바이너리)','code (binary)'],['미검증','unverified']].some(([k,e])=>!!p.marks.ko[k]!==!!p.marks.en[e]))+'쪽이다. 번역 내용이나 문장별 일치 판정은 별도다.',
    '- 규칙 '+rules.length+'개 중 실측 표시 '+count(rules,r=>r.evidence.includes('measured'))+'개, 코드와 실측 표시가 모두 있는 규칙 '+count(rules,r=>r.evidence.includes('measured')&&r.evidence.includes('code'))+'개, 자체 측정과 클라이언트 분석 짝 '+count(rules,r=>r.paired)+'개다. 짝이 없는 '+ruleGaps.length+'개와 충돌 '+flagged.length+'개는 서로 다른 기준이다.',
    '- 시험 '+runtime.length+'개 중 보류 변형이 있는 ID는 '+held.length+'개다. 보류 '+total('hold')+'행은 '+variantCount('hold')+'개 변형의 반복을 포함한다. 정적 판독 근거와 현장 관찰이 모두 부족한 ID는 '+count(held,t=>t.needsField)+'개다.',
    '- 본문 '+unique(gaps.map(g=>g.id)).length+'쪽에서 한계 표현 '+gaps.length+'행을 찾았다. 이 중 '+count(gaps,g=>g.tags.includes('measured'))+'행에는 실측 표시도 있다. 전체 본문에서 충돌 표시 '+conflicts.length+'행을 찾았다. 두 목록은 겹칠 수 있다. [표시 원문](conflicts.json)과 [검토 후보](verification-gaps.json)는 규칙과 실험 건수에 더하지 않는다.', '',
    '## 독립 안내가 필요한 주제','',
    '검색어를 미리 선정해 제목, 헤딩, 본문에서 찾은 문서 수를 셌다. 제목에 없어도 관련 구현이 존재할 수 있다. [검색어와 일치 문서](missing-topics.json)를 확인한다.', '',
    table(['주제','제목','헤딩','본문','보강할 내용'],missing.map(t=>['['+t.topic+'](../docs/'+t.start+'.mdx)',t.titles.length,t.sections.length,t.mentions.length,t.scope])),
  ].join('\n'));
  return results;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const check = process.argv.includes('--check');
  const outputs = generate();
  for (const [file,text] of outputs) {
    const target = path.join(REPO,file);
    if (check) {
      if (!fs.existsSync(target) || read(file)!==text) {
        console.error('Out of date: ' + file);
        process.exitCode = 1;
      }
    } else {
      fs.mkdirSync(path.dirname(target),{recursive:true});
      fs.writeFileSync(target,text);
    }
  }
  console.log(outputs.size, check ? 'reports checked' : 'reports written');
}
