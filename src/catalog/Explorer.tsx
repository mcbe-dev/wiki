import React, { useEffect, useRef, useState } from 'react';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import { useHistory, useLocation } from '@docusaurus/router';
import catalog from '@site/static/ai/catalog.json';
import { galleryFilters, techniqueFilters, search, references, matches } from './search.mjs';
import { label } from './labels';
import css from './explorer.module.css';

type Pack = (typeof catalog.addons)[number];
type Technique = (typeof catalog.techniques)[number];
type Item = Pack | Technique;
const galleryPath = '/design/gallery/';
const finderPath = '/reference/finder/';
const source = 'https://github.com/mcbe-dev/wiki/';
const doc = (id: string) => id === 'index' ? '/' : '/' + id.replace(/\/index$/, '') + '/';
const techniques = new Map(catalog.techniques.map(t => [t.id, t]));
const featured = ['motion-kart', 'inventory-ui-slider', 'clockwork-bird', 'entity-clip-plane', 'actor-portrait', 'block-ghost', 'rider-link-kit', 'hud-quickstart'];
const rank = (id: string) => featured.includes(id) ? featured.indexOf(id) : featured.length;
function isPack(row: Item): row is Pack { return 'file' in row; }

function options(key: string, rows: Item[]) {
  const vals = rows.flatMap(row => {
    const value = row[key as keyof Item];
    return Array.isArray(value) ? value : [value];
  });
  const list = [...new Set(vals.map(String))];
  if (key === 'build') return list.sort((a,b) => b.localeCompare(a, 'en', { numeric: true }));
  if (key === 'multiplayer' && !list.includes('confirmed')) list.push('confirmed');
  return list;
}

function Materials({ pack, base, en }: { pack: Pack; base: string; en: boolean }) {
  const path = (url: string) => base + url.slice(1);
  return <>
    {pack.recording && <video controls preload="none" playsInline src={path(pack.recording)}
      aria-label={pack.id} poster={pack.screenshot ? path(pack.screenshot) : undefined} />}
    {pack.screenshot && <a href={path(pack.screenshot)} target="_blank" rel="noreferrer">
      {pack.recording ? (en ? 'Open full screenshot' : '스크린샷 원본 보기')
        : <img src={path(pack.screenshot)} alt={pack.id} />}
    </a>}
  </>;
}

function PackDetails({ pack, en, base }: { pack: Pack; en: boolean; base: string }) {
  const lang = en ? 'en' : 'ko';
  return <>
    <Materials pack={pack} en={en} base={base} />
    <p>{pack.summary[lang]}</p>
    <div className={css.actions}>
      <a className={css.primary} href={base + pack.download.slice(1)} download={pack.file}>
        ↓ {en ? 'Download' : '다운로드'} · v{pack.version}
      </a>
      <a href={source + 'tree/main/' + pack.source}>GitHub ↗</a>
    </div>
    <dl className={css.specs}>
      <dt>{en ? 'Purpose' : '용도'}</dt><dd>{pack.purposes.map(k => label(k,en)).join(' · ')}</dd>
      <dt>{en ? 'Techniques' : '사용 기술'}</dt><dd>{pack.stack.join(' · ')}</dd>
      <dt>{en ? 'Test records' : '실측 기록'}</dt><dd>{pack.tested.map(r => r.platform + ' ' + r.build + ' · ' + (en ? 'pack ' : '팩 ') + (r.packVersion ?? label('unknown',en))).join(' · ') || label('unknown',en)}</dd>
      <dt>{en ? 'Manifest minimum' : '팩 최소 버전'}</dt><dd>{pack.minEngine || '—'}</dd>
      <dt>Script API</dt><dd>{pack.modules.join(' · ') || (en ? 'No modules' : '모듈 없음')}</dd>
      <dt>{label('toggles',en)}</dt><dd>{label(pack.toggles,en)}</dd>
    </dl>
    <h3>{en ? 'Run in a test world' : '시험 월드에서 실행하기'}</h3>
    <p>{en ? 'Open the .mcaddon in Minecraft. Enable the behavior and resource packs in a new world with commands enabled. Run each line in chat. Use the item after /give.'
      : 'Minecraft로 .mcaddon을 열고 새 월드에서 행동 팩과 리소스 팩, 치트를 켠다. 채팅에서 한 줄씩 실행한다. /give로 받은 아이템은 손에 들고 사용한다.'}</p>
    <pre>{pack.commands.join('\n')}</pre>
    <p className={css.caution}>{pack.caution[lang]}</p>
    <a download={pack.id+'-run.json'} href={'data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify({
      id: pack.id, distributed:pack.version, modules:pack.modules, commands:pack.commands,
      compare:pack.tested, expected:pack.summary[lang], limits:pack.caution[lang], article:pack.article,
      record:{build:null,platform:null,packVersion:null,players:null,profile:null,toggles:null,input:null,packOrder:null,
        observation:null,evidence:null,status:'pending'},
    },null,2))}>{en?'Save run sheet':'재현 기록지 저장'} ↓ JSON</a>
    {pack.chart && <figure className={css.chart}>
      <figcaption>{pack.chart.metric} · {en?'median per group, all CSV rows':'전체 CSV 행의 그룹별 중앙값'} ({pack.chart.unit})</figcaption>
      {pack.chart.values.map(v=><div key={v.key}>
        <span>{v.key}</span>
        <meter min={0} max={Math.max(1,...pack.chart.values.map(x=>x.median))} value={v.median} aria-label={v.key}/>
        <span>{v.median} (n={v.n})</span>
      </div>)}
    </figure>}
    {!!pack.datasets.length && <details><summary>{en?'Raw measurements':'실측 원자료'} · {pack.datasets.length}</summary>
      {pack.datasets.map(f=><div key={f}><a href={source+'blob/main/'+f}>{f.split('/').pop()} ↗</a></div>)}
    </details>}
    <div className={css.actions}>
      <Link to={doc(pack.guide)}>{en ? 'Implementation guide' : '구현 가이드'}</Link>
      <Link to={doc(pack.article) + '#' + pack.anchor}>{en ? 'Study and setup' : '상세 기록과 설정'}</Link>
      {pack.companion && <Link to={galleryPath + '?view=' + pack.companion}>{pack.companion}</Link>}
      {pack.techniques.map(id => <Link key={id} to={finderPath + '?view=' + id}>{techniques.get(id)?.title[lang]}</Link>)}
    </div>
  </>;
}

function TechniqueDetails({ item, en }: { item: Technique; en: boolean }) {
  const lang = en ? 'en' : 'ko';
  const alternative = item.alternative && techniques.get(item.alternative);
  return <>
    <p>{[item.feasibility, item.difficulty, ...item.targets].map(v => label(v,en)).join(' · ')}</p>
    <div className={css.actions}>
      <Link className={css.primary} to={doc(item.page)}>{en ? 'Read the guide' : '구현 방법 보기'} →</Link>
      <Link to={'/reference/techniques/#' + item.id}>{en ? 'Evidence and rules' : '검증표와 규칙'}</Link>
    </div>
    <dl className={css.specs}>
      <dt>{label('stack',en)}</dt><dd>{item.stack.join(' · ')}</dd>
      <dt>{label('toggles',en)}</dt><dd>{label(item.toggles,en)}</dd>
      <dt>{label('multiplayer',en)}</dt><dd>{label(item.multiplayer,en)}</dd>
      <dt>{label('native',en)}</dt><dd>{item.binaryRules.length ? item.binaryRules.join(', ') : label(String(item.native),en)}</dd>
    </dl>
    <p>{item.verification.map(key => label(key,en)).join(' · ')} {item.warnings.join(', ')}</p>
    {(['prerequisites','incompatible'] as const).map(key => {
      const ids: string[] = item[key] ?? [];
      return ids.length ? <p key={key}>{key === 'prerequisites' ? (en ? 'Learn first' : '선행 기술') : (en ? 'Test separately' : '분리 시험 권장')}
        {ids.map(id => <Link key={id} to={finderPath + '?view=' + id}> · {techniques.get(id)?.title[lang]}</Link>)}</p> : null;
    })}
    {item.findings.map(f => <div key={f.id} className={css.finding}>
      <strong>{[label(f.status,en),f.platform,f.build].filter(Boolean).join(' · ')}</strong>
      <p>{f.text[lang]}</p>
      {f.sources.map(r => <a key={r.file + r.line} href={source + 'blob/main/' + r.file + '#L' + r.line}>
        {r.file.split('/').pop()} L{r.line} ↗</a>)}
    </div>)}
    {alternative && <p>{en ? 'Related approach' : '함께 볼 방법'} · <Link to={finderPath + '?view=' + alternative.id}>
      {alternative.title[lang]}</Link></p>}
    {item.addons.length > 0 && <div className={css.actions}>
      <strong>{en ? 'Related packs' : '관련 팩'}</strong>
      {item.addons.map(id => <Link key={id} to={galleryPath + '?view=' + id}>{id}</Link>)}
    </div>}
  </>;
}

function Detail({ row, en, base, close }: {row: Item; en: boolean; base: string; close: () => void}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog className={css.dialog} ref={ref} aria-labelledby="catalog-detail" onCancel={e => { e.preventDefault(); close(); }}
    onClick={e => { if (e.target === ref.current) close(); }}>
    <div>
      <header>
        <h2 id="catalog-detail">{isPack(row) ? row.id : row.title[en ? 'en' : 'ko']}</h2>
        <button type="button" aria-label={en ? 'Close' : '닫기'} onClick={close}>×</button>
      </header>
      <div className={css.body}>
        {isPack(row) ? <PackDetails pack={row} en={en} base={base}/> : <TechniqueDetails item={row} en={en}/>}
      </div>
    </div>
  </dialog>;
}

function Cover({ pack, base, en }: { pack: Pack; base: string; en: boolean }) {
  return <div className={css.cover} data-field={pack.field}>
    {pack.screenshot ? <img loading="lazy" src={base + pack.screenshot.slice(1)} alt="" />
      : <span className={css.symbol} aria-hidden="true">{pack.stack[0]}</span>}
    <span className={css.badge}>{label(pack.purposes[0],en)}</span>
    {pack.video && <span className={css.video}>▶ {label('video',en)}</span>}
  </div>;
}

type Reference = {id:string; title:Record<string,string>; page?:string; anchor?:string; index?:string; line?:number; verdict?:string};
function Related({ q, en }: {q:string; en:boolean}) {
  const [data, setData] = useState<Reference[]>([]);
  useEffect(() => {
    Promise.all([import('@site/static/ai/index.json'),import('@site/static/ai/references.json')])
      .then(([index, rows]) => setData(references(index.default, rows.default)));
  }, []);
  const params = new URLSearchParams({q});
  const rows = data.filter(row => matches(row,params,[]));
  const [limit, setLimit] = useState(12);
  return rows.length ? <details>
    <summary>{en ? 'Pages, rules and research files (text search only)' : '문서·규칙·연구 자료 (검색어만 적용)'} · {rows.length}</summary>
    <ul>{rows.slice(0,limit).map((r,i) => <li key={i}>{r.page
      ? <Link to={doc(r.page)+(r.anchor?"#"+r.anchor:"")}>{r.verdict && r.id + ' · ' + label(r.verdict,en) + ' · '}{r.title[en?'en':'ko']}</Link>
      : <a href={source + 'blob/main/' + r.index + '#L' + r.line}>{r.id}</a>}</li>)}</ul>
    {rows.length > limit && <button type="button" onClick={()=>setLimit(limit+24)}>{en?'More':'더 보기'}</button>}
  </details> : null;
}

export default function Explorer({ gallery = false }: {gallery?: boolean}) {
  const en = useDocusaurusContext().i18n.currentLocale === 'en';
  const lang = en ? 'en' : 'ko';
  const fields: Record<string, string> = en ? catalog.englishFields : catalog.fields;
  const fieldLabel = (id: string) => fields[id] ?? id;
  const base = useBaseUrl('/');
  const location = useLocation(), history = useHistory();
  const params = new URLSearchParams(location.search);
  const mode = gallery ? 'addons' : 'techniques';
  const filters = gallery ? galleryFilters : techniqueFilters;
  const rows: Item[] = catalog[mode];
  const visible = filters.slice(0, 3);
  const extra = filters.slice(3);
  const [more, setMore] = useState(() => extra.some(key => params.has(key)));
  const active = filters.filter(k => params.get(k));
  const selected = rows.find(r => r.id === params.get('view'));
  const results: Item[] = search(catalog, mode, params);
  if (gallery) results.sort((a,b) => rank(a.id) - rank(b.id));
  const q = params.get('q') ?? '';
  const query = q ? '?q=' + encodeURIComponent(q) : '';
  function set(key: string, value: string) {
    const next = new URLSearchParams(location.search);
    if (value) next.set(key,value); else next.delete(key);
    const target = { pathname: location.pathname, search: next.toString() };
    if (key === 'view' && value) history.push(target);
    else history.replace(target);
  }
  function select(key: string) {
    return <label key={key}>{label(key,en)}
      <select value={params.get(key) || ''} onChange={e => set(key,e.target.value)}>
        <option value="">{en ? 'All' : '전체'}</option>
        {options(key,rows).map(v => <option key={v} value={v}>{key === 'field' ? fieldLabel(v) : label(v,en)}</option>)}
      </select>
    </label>;
  }
  return <div className={css.root}>
    <nav className={css.tabs} aria-label={en ? 'Explore' : '탐색'}>
      <Link aria-current={!gallery ? 'page' : undefined} to={finderPath + query}>{en ? 'Techniques' : '기술 검색'} <b>{catalog.techniques.length}</b></Link>
      <Link aria-current={gallery ? 'page' : undefined} to={galleryPath + query}>{en ? 'Add-on gallery' : '애드온 갤러리'} <b>{catalog.addons.length}</b></Link>
    </nav>
    <section role="search" className={css.controls}>
      <label className={css.search}>
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>
        </svg>
        <input type="search" value={q} aria-label={en ? 'Search' : '검색'}
          placeholder={gallery ? (en ? 'Pack name, feature or API' : '팩 이름, 기능, API 검색') : (en ? 'Try rider, HUD or COL-34' : '탑승자, 체력바, COL-34 등으로 검색')}
          onChange={e => set('q',e.target.value)}/>
      </label>
      <div className={css.filters}>{visible.map(select)}
        <button type="button" aria-controls="catalog-filters" aria-expanded={more} onClick={() => setMore(!more)}>
          {en ? 'More filters' : '상세 필터'} {more ? '−' : '+'}</button>
      </div>
      <div id="catalog-filters" hidden={!more}>
        <div className={css.filters}>{extra.map(select)}</div>
        {!gallery && <small>{en ? 'Native records include linked rules. Tests can include failures. Difficulty is an editorial estimate. Media belongs to related packs.'
          : '네이티브 기록에는 연결된 규칙을 포함한다. 실측에는 실패도 포함된다. 난이도는 편집 기준이며 영상과 스크린샷은 관련 팩 기준이다.'}</small>}
      </div>
      {!!active.length && <div className={css.chips}>{active.map(k => {
        const value = params.get(k)!;
        return <button type="button" key={k} onClick={() => set(k,'')}>{label(k,en)} · {k === 'field' ? fieldLabel(value) : label(value,en)} ×</button>;
      })}</div>}
    </section>
    <div className={css.count}>
      <strong role="status">{en ? results.length + (results.length === 1 ? ' result' : ' results') : '검색 결과 ' + results.length + '개'}</strong>
      <button type="button" onClick={() => history.replace(location.pathname)} disabled={!location.search}>{en ? 'Reset' : '초기화'}</button>
    </div>
    {!gallery && q.trim() && <Related q={q} en={en} />}
    {!results.length && <p className={css.empty}>{en ? 'No matching records. Try fewer filters or a shorter search.' : '조건에 맞는 기록이 없습니다. 필터를 줄이거나 검색어를 짧게 입력해 보세요.'}</p>}
    <div className={gallery ? css.gallery : css.list}>
      {results.map(row => isPack(row)
        ? <article className={css.pack} key={row.id}>
            <button type="button" onClick={() => set('view',row.id)}>
              <Cover pack={row} base={base} en={en}/>
              <strong>{row.id}</strong><span>{row.summary[lang]}</span>
            </button>
            <div className={css.foot}><button type="button" onClick={() => set('view',row.id)}>{en ? 'Setup & details' : '실행 방법'} →</button>
              <a href={base + row.download.slice(1)} download={row.file} aria-label={(en ? 'Download ' : '다운로드 ') + row.id}>↓ v{row.version}</a></div>
          </article>
        : <button type="button" className={css.tech} key={row.id} onClick={() => set('view',row.id)}>
            <span className={css.verdict} data-state={row.feasibility}>{label(row.feasibility,en)}</span>
            <strong>{row.title[lang]}</strong>
            <span className={css.description}>{row.findings[0].text[lang]}</span>
            <span className={css.meta}>{[fieldLabel(row.field), ...row.stack, label(row.difficulty,en)].join(' · ')}</span>
            <span className={css.next} aria-hidden="true">→</span>
          </button>)}
    </div>
    {selected && <Detail key={selected.id} row={selected} en={en} base={base} close={() => set('view','')}/>}
  </div>;
}
