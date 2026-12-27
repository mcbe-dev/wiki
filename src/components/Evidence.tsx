import React, { useEffect, useState } from 'react';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import useBaseUrl from '@docusaurus/useBaseUrl';
import './evidence.css';

type Note = {
  n: number;
  label: string;
  excerpt: string;
  line: number;
  raw?: { file: string; line: number };
  image?: string;
  environment?: string;
  rule?: { id: string; page: string; environments: string[]; conflict: boolean };
  related?: { claim: string; anchor: string; text: string; builds: string[] }[];
};

function useEnglish() {
  return useDocusaurusContext().i18n.currentLocale === 'en';
}

const preference = 'mcbe-wiki.evidence-mode';

function reveal(id: string) {
  const target = document.getElementById(id);
  const panel = target?.closest('details');
  if (panel) panel.open = true;
  return target;
}

export function EvidenceMode() {
  const en = useEnglish();
  const [research, setResearch] = useState(false);

  useEffect(() => {
    const sync = () => {
      try { setResearch(localStorage.getItem(preference) === 'research'); }
      catch { /* Reading modes still work with storage disabled. */ }
    };
    const follow = () => {
      const id = window.location.hash.slice(1);
      if (/^evidence-\d+$/.test(id)) reveal(id)?.scrollIntoView();
    };
    sync();
    follow();
    window.addEventListener('storage', sync);
    window.addEventListener('hashchange', follow);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener('hashchange', follow);
    };
  }, []);

  function choose(value: boolean) {
    setResearch(value);
    try { localStorage.setItem(preference, value ? 'research' : 'reader'); }
    catch { /* The selection remains local to this page. */ }
  }

  const title = en ? 'Evidence display' : '근거 표시';
  return (
    <div className="wiki-mode" data-research={research} role="group" aria-label={title}>
      <span>{title}</span>
      <div>
        <button type="button" aria-pressed={!research} onClick={() => choose(false)}>
          {en ? 'Reader' : '일반'}
        </button>
        <button type="button" aria-pressed={research} onClick={() => choose(true)}>
          {en ? 'Research' : '연구'}
        </button>
      </div>
    </div>
  );
}

export function EvidenceRef({ n, label, warning, column }: { n: string; column?: string; label: string; warning: string }) {
  const en = useEnglish();
  const method = label.split(' · ').filter(t => !warning.split(' · ').includes(t)).join(' · ');
  const id = 'cite-' + n;
  useBrokenLinks().collectAnchor(id);
  return (
    <span className={column ? 'wiki-cite wiki-cite--column' : 'wiki-cite'}>
      {method && <span className="wiki-cite__method">{method}</span>}
      {warning && <span className="wiki-cite__warning">{warning}</span>}
      <sup><a id={id} href={'#evidence-' + n} onClick={() => reveal('evidence-' + n)}
        aria-label={(en ? 'Evidence ' : '근거 ') + n + ' · ' + label} title={label}>[{n}]</a></sup>
    </span>
  );
}

export function EvidenceNotes({ records, fileName, commit, children }: { children?: React.ReactNode; records: string; fileName: string; commit: string }) {
  const en = useEnglish();
  const links = useBrokenLinks();
  const base = useBaseUrl('/');
  const legend = base + '#verification-level-marks';
  const source = (file: string, line: number) =>
    'https://github.com/mcbe-dev/wiki/blob/' + commit + '/' + file + '#L' + line;
  const notes: Note[] = JSON.parse(records);
  const sources = new Map<number, React.ReactNode>();
  React.Children.forEach(children, child => {
    if (React.isValidElement<{ 'data-evidence-source': string }>(child)) {
      sources.set(Number(child.props['data-evidence-source']), child);
    }
  });
  return (
    <details className="wiki-notes">
      <summary>
        {en ? 'Evidence' : '검증 근거'}
        <span>{en ? notes.length : notes.length + '건'}</span>
      </summary>
      <ol>
        {notes.map(({ n, label, excerpt, line, raw, image, environment, rule, related }) => {
          const id = 'evidence-' + n;
          links.collectAnchor(id);
          return (
            <li key={n} id={id} tabIndex={-1}>
              <a className="wiki-notes__back" href={'#cite-' + n}
                aria-label={(en ? 'Back to reference ' : '본문으로 돌아가기 ') + n}>[{n}] ↩︎</a>
              <div className="wiki-notes__entry">
                <strong>{label}</strong>{excerpt && <span className="wiki-notes__quote">{excerpt}</span>}
                {environment && <div>{environment}</div>}
                {rule && (
                  <div>
                    <a href={base + rule.page + '/#' + rule.id.toLowerCase()}>{rule.id}</a>
                    {rule.conflict && <strong className="wiki-cite__warning">{en ? 'Conflict' : '충돌'}</strong>}
                    {rule.environments.length > 0 && <span> · {en ? 'Recorded environments' : '기록된 환경'} · {rule.environments.join(', ')}</span>}
                  </div>
                )}
                {sources.has(n) && <div className="wiki-notes__sources">{sources.get(n)}</div>}
                {related?.map(item => (
                  <div key={item.claim}>
                    <a href={base + 'reference/techniques/#' + item.anchor}>{en ? 'Related finding' : '관련 기록'}</a>
                    {' · '}{item.text}{item.builds.length > 0 && ' (' + item.builds.join(', ') + ')'}
                  </div>
                ))}
                <div className="wiki-notes__links">
                  <a href={source(fileName, line)}>{en ? 'Article source' : '문서 원문'}</a>
                  {raw && <a href={source(raw.file, raw.line)}>{en ? 'Research notes' : '원자료'}</a>}
                  {image && <a href={base + image.slice(1)}>{en ? 'Screenshot' : '스크린샷'}</a>}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      <a href={legend}>{en ? 'Evidence labels' : '근거 종류와 의미'}</a>
    </details>
  );
}
