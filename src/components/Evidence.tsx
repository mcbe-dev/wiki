import React, { useEffect, useState } from 'react';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import useBaseUrl from '@docusaurus/useBaseUrl';
import './evidence.css';

type Note = { n: number; label: string; excerpt: string };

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

export function EvidenceRef({ n, label, warning }: { n: string; label: string; warning: string }) {
  const en = useEnglish();
  const method = label.split(' · ').filter(t => !warning.split(' · ').includes(t)).join(' · ');
  const id = 'cite-' + n;
  useBrokenLinks().collectAnchor(id);
  return (
    <span className="wiki-cite">
      {method && <span className="wiki-cite__method">{method}</span>}
      {warning && <span className="wiki-cite__warning">{warning}</span>}
      <sup><a id={id} href={'#evidence-' + n} onClick={() => reveal('evidence-' + n)}
        aria-label={(en ? 'Evidence ' : '근거 ') + n + ' · ' + label} title={label}>[{n}]</a></sup>
    </span>
  );
}

export function EvidenceNotes({ records }: { records: string }) {
  const en = useEnglish();
  const links = useBrokenLinks();
  const legend = useBaseUrl('/#verification-level-marks');
  const notes: Note[] = JSON.parse(records);
  return (
    <details className="wiki-notes">
      <summary>
        {en ? 'Evidence' : '검증 근거'}
        <span>{en ? notes.length : notes.length + '건'}</span>
      </summary>
      <ol>
        {notes.map(({ n, label, excerpt }) => {
          const id = 'evidence-' + n;
          links.collectAnchor(id);
          return (
            <li key={n} id={id} tabIndex={-1}>
              <a className="wiki-notes__back" href={'#cite-' + n}
                aria-label={(en ? 'Back to reference ' : '본문으로 돌아가기 ') + n}>[{n}] ↩</a>
              <div><strong>{label}</strong>{excerpt && <span className="wiki-notes__quote">{excerpt}</span>}</div>
            </li>
          );
        })}
      </ol>
      <a href={legend}>{en ? 'Evidence labels' : '근거 종류와 의미'}</a>
    </details>
  );
}
