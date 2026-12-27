import {compileProblems, renderProblems} from './problems.mjs';
import {matrix} from './recheck.mjs';
// Hand-curated statements and existing rule/trial records keep independent verdicts.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { compileCatalog, renderCatalog } from './gen-catalog.mjs';
import Ajv from 'ajv';
import { REPO, DOCS, codeKinds, environments, loadRuleData, verdict } from './gen-rules.mjs';
import { fields, trials, companions } from './audit-research.mjs';
import { addonIds } from './build-addons.mjs';

const read = file => fs.readFileSync(path.join(REPO, file), 'utf8').replaceAll('\r', '');
const json = file => JSON.parse(read(file));
const schema = json('knowledge/schema.json');
const ajv = new Ajv({ strict: true, allErrors: true });
const validate = ajv.compile(schema);
const validateExclusions = ajv.compile({
  definitions: schema.definitions, type: 'array', items: {
    type: 'object', additionalProperties: false, required: ['source', 'reason'],
    properties: { source: { $ref: '#/definitions/source' }, reason: { $ref: '#/definitions/line' } },
  },
});
const statuses = {
  game: ['observed', 'not-reproduced', 'inconclusive'],
  server: ['observed', 'not-reproduced', 'inconclusive'],
  document: ['documented'], native: ['code', 'inconclusive'], simulation: ['simulated', 'inconclusive'],
};

export function resolveSource({ file, find }, cache = new Map()) {
  if (!cache.has(file)) cache.set(file, read(file).split('\n'));
  const matches = cache.get(file).flatMap((s, i) => s.includes(find) ? [i + 1] : []);
  if (matches.length !== 1) throw Error(file + ' has ' + matches.length + ' matches for ' + find);
  return { file, line: matches[0] };
}

export function loadFields() {
  const dir = path.join(REPO, 'knowledge');
  for (const file of fs.readdirSync(dir)) {
    if (file.endsWith('.json') && !['exclusions.json', 'schema.json'].includes(file) &&
      !Object.hasOwn(fields, file.slice(0, -5))) throw Error('Unknown knowledge file ' + file);
  }
  return Object.fromEntries(Object.keys(fields).map(field => [field, json('knowledge/' + field + '.json')]));
}

function legacyRules() {
  return loadRuleData().flatMap(ch => ch.rules.map(r => ({
    id: r.id, page: 'reference/rules/' + ch.slug, file: 'rules/' + ch.file,
    status: r.status ?? 'adopted', verdict: verdict(r), evidence: r.level,
    codeKinds: codeKinds(r), environments: environments(r),
    text: { ko: r.ko.text, en: r.en.text },
  })));
}

function addTrials(experiments) {
  return trials({ includeRuns: true }).map(t => {
    const ids = [];
    for (const [variant, v] of Object.entries(t.variants)) {
      const id = t.id + '-' + variant;
      ids.push(id);
      const states = [...new Set(v.runs.map(r => r.status))];
      experiments.push({
        id, trial: t.id, method: 'game', metric: v.metric, file: t.file,
        status: states.length === 1 ? states[0] : 'mixed', runs: v.runs,
      });
    }
    const { file, line } = t.static;
    return { id: t.id, staticSource: { file, line }, experiments: ids };
  });
}

// A task, related pack or trial is context. Only the claim's own record supplies its evidence.
export function compileKnowledge(input = loadFields()) {
  const tasks = json('research/review.json').tasks.map(({ id, field, priority, title, done }) =>
    ({ id, field, priority, title, done }));
  const rules = legacyRules();
  const experiments = [];
  const trialGroups = addTrials(experiments);
  const links = {
    tasks: new Set(tasks.map(t => t.id)), trials: new Set(trialGroups.map(t => t.id)),
    rules: new Set(rules.map(r => r.id)), addons: new Set(addonIds(path.join(REPO, 'addons'))),
  };
  const techniques = [], claims = [];
  const seen = new Set();
  function unique(id) {
    if (seen.has(id)) throw Error('Duplicate ID ' + id);
    seen.add(id);
    return id;
  }
  const cache = new Map();
  for (const [field, rows] of Object.entries(input)) {
    if (!Object.hasOwn(fields, field)) throw Error('Unknown field ' + field);
    if (!validate(rows)) throw Error(field + ' ' + ajv.errorsText(validate.errors));
    for (const { id, claims: entries, ...t } of rows) {
      const technique = unique('tech-' + id);
      for (const dir of Object.values(DOCS)) {
        if (t.page === 'reference/techniques' || !fs.existsSync(path.join(dir, t.page + '.mdx'))) {
          throw Error(technique + ' invalid page ' + t.page);
        }
      }
      for (const [key, valid] of Object.entries(links)) {
        for (const ref of t[key]) if (!valid.has(ref)) throw Error(technique + ' unknown ' + key + ' reference ' + ref);
      }
      const record = { id: technique, field, ...t, claims: [] };
      techniques.push(record);
      for (const { key, text, status, sources, experiment } of entries) {
        const claim = unique('claim-' + id + '-' + key);
        const refs = sources.map(s => resolveSource(s, cache));
        const evidence = [];
        if (experiment) {
          if (!statuses[experiment.method].includes(status)) throw Error(claim + ' invalid ' + experiment.method + ' verdict ' + status);
          const exp = unique('exp-' + id + '-' + key);
          experiments.push({ id: exp, claim, ...experiment, status, sources: refs });
          evidence.push(exp);
        }
        claims.push({ id: claim, technique, status, text, sources: refs, experiments: evidence });
        record.claims.push(claim);
      }
    }
  }
  const exclusions = json('knowledge/exclusions.json');
  if (!validateExclusions(exclusions)) throw Error(ajv.errorsText(validateExclusions.errors));
  const excluded = exclusions.map(e => ({ ...resolveSource(e.source, cache), reason: e.reason }));
  return { schemaVersion: 1, techniques, claims, experiments, rules, trialGroups, tasks, excluded };
}

const english = {
  basics: 'Packs and versions', blocks: 'Blocks', items: 'Items and crafting', entities: 'Entities',
  scripting: 'Script API and commands', 'json-ui': 'JSON UI', 'server-ui': 'Server UI and inventory',
  'ore-ui': 'Ore UI and DDUI', molang: 'Molang', rendering: 'Rendering and sound', animation: 'Animation',
  particles: 'Particles', server: 'Servers and protocols', worldgen: 'World generation and dimensions',
  tools: 'Tools and AI', shared: 'Cross-topic studies',
};
const labels = {
  observed: ['실측', 'Observed'], 'not-reproduced': ['미재현', 'Not reproduced'],
  documented: ['문서', 'Documentation'], code: ['코드 확인', 'Code review'],
  simulated: ['시뮬레이션', 'Simulation'], inconclusive: ['판단 보류', 'Inconclusive'],
};
// Author text is plain text even when it names MDX tags, bindings or array literals.
const escape = s => s.replace(/[&<>{}\[\]`*_|\\~$]/g, c => '&#' + c.charCodeAt(0) + ';');

export function renderTechniques(data, lang) {
  const en = lang === 'en';
  const title = en ? 'Evidence by technique' : '기법별 검증표';
  const description = en ? 'Compare documented behavior, observations and open questions by build and platform.'
    : '기법별로 빌드와 플랫폼에 따른 관찰 결과, 문서와 코드 근거, 아직 확인할 문제를 비교한다.';
  const lines = ['---', 'title: ' + title, 'description: ' + description,
    'sidebar_position: 0.5', 'sources: [repo-guide, private-research]', '---', '',
    en ? '[Open the technique finder](./finder.mdx) · [Browse the add-on gallery](../design/gallery.mdx)'
      : '[기술 검색기](./finder.mdx) · [예제 애드온 갤러리](../design/gallery.mdx)', '',
    en ? 'Start with the technique and follow its link for setup and limitations. Each result applies to its recorded conditions. Missing versions are unknown. Simulations describe the tester. Related packs can help reproduce a case.'
      : '각 기법의 ‘설정과 근거’에서 구현 방법과 주의점을 읽을 수 있다. 각 결과는 기록된 조건에만 적용한다. 버전이 빠진 경우는 미상이다. 시뮬레이션은 테스터에서 얻은 결과다. 관련 팩은 재현을 위한 참고 자료다.', '',
    en ? 'For example, the retained button count on Windows 1.26.52 did not recur on 1.26.65.1. Check both results under server UI before sizing a grid.'
      : '예를 들어 서버 폼의 이전 버튼 수가 남은 현상은 Windows 1.26.52에서 관찰했고 1.26.65.1에서는 재현되지 않았다. 격자 크기를 정하기 전에 서버 UI 항목에서 두 결과를 비교한다.', ''];
  const index = rows => new Map(rows.map(r => [r.id, r]));
  const claims = index(data.claims), experiments = index(data.experiments), rules = index(data.rules);
  for (const [field, name] of Object.entries(en ? english : fields)) {
    const group = data.techniques.filter(t => t.field === field);
    if (!group.length) continue;
    lines.push('## ' + name, '');
    for (const t of group) {
      lines.push('### ' + escape(t.title[lang]) + ' <RuleAnchor id="' + t.id + '" />', '');
      const links = ['[' + (en ? 'Read the guide' : '설정과 근거') + '](../' + t.page + '.mdx)'];
      for (const rule of t.rules) links.push('[' + rule + '](../' + rules.get(rule).page + '.mdx#' + rule.toLowerCase() + ')');
      for (const addon of t.addons) links.push('[' + addon + '](https://github.com/mcbe-dev/wiki/tree/main/addons/' + addon + ')');
      lines.push(links.join(' · '), '');
      for (const key of t.claims) {
        const c = claims.get(key);
        const exp = experiments.get(c.experiments[0]);
        const label = exp ? [labels[c.status][Number(en)], exp.platform, exp.build].filter(Boolean).join(' · ')
          : en ? 'Open question' : '남은 질문';
        lines.push('- **' + escape(label) + '** ' + escape(c.text[lang]));
      }
      lines.push('');
    }
  }
  return lines.join('\n');
}

export function planKnowledge() {
  const data = compileKnowledge();
  // One object per line keeps reviews readable even when only an evidence line moves.
  const { schemaVersion, ...sections } = data;
  const body = Object.entries(sections).map(([name, rows]) =>
    JSON.stringify(name) + ':[\n' + rows.map(r => JSON.stringify(r)).join(',\n') + '\n]').join(',\n');
  const files = new Map([['static/ai/knowledge.json', '{"schemaVersion":' + schemaVersion + ',\n' + body + '\n}\n']]);
  const catalog = compileCatalog(data, fields);
  const problems = compileProblems(catalog);
  files.set('static/ai/problems.json',JSON.stringify(problems,null,2)+'\n');
  const references = [
    ...problems.map(p=>({...p, kind:'issue', page:'reference/troubleshooting', anchor:p.id})),
    ...data.rules.map(r => ({ id:r.id, kind:'rule', title:r.text, page:r.page, verdict:r.verdict })),
    ...companions().filter(c => c.exists).map(c => ({
      id:c.file, kind:'record', title:{ko:c.file, en:c.file}, keywords:c.documents.join(' '),
      index:c.index, line:c.line,
    })),
  ];
  files.set('static/ai/references.json', '[\n' + references.map(r=>JSON.stringify(r)).join(',\n') + '\n]\n');
  files.set('static/ai/catalog.json', renderCatalog(catalog, english));
  for (const [lang, dir] of Object.entries(DOCS)) {
    const file = path.relative(REPO, path.join(dir, 'reference/techniques.mdx')).replaceAll('\\', '/');
    files.set(file.replace('techniques.mdx','troubleshooting.mdx'), renderProblems(problems,lang));
    files.set(file, renderTechniques(data, lang));
    files.set(file.replace('techniques.mdx','compatibility.mdx'), matrix(catalog,lang));
  }
  return files;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  for (const [file, text] of planKnowledge()) {
    const target = path.join(REPO, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, text);
    console.log(file);
  }
}
