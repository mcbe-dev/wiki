import React from 'react';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import useBaseUrl from '@docusaurus/useBaseUrl';
import './evidence.css';

type Note = { n: number; label: string; excerpt: string };

function useEnglish() {
  return useDocusaurusContext().i18n.currentLocale === 'en';
}

export function EvidenceRef({ n, label, warning }: { n: string; label: string; warning: string }) {
  const en = useEnglish();
  const id = 'cite-' + n;
  useBrokenLinks().collectAnchor(id);
  return (
    <span className="wiki-cite">
      {warning && <span className="wiki-cite__warning">{warning}</span>}
      <sup><a id={id} href={'#evidence-' + n} aria-label={(en ? 'Evidence ' : '근거 ') + n + ' · ' + label} title={label}>[{n}]</a></sup>
    </span>
  );
}

export function EvidenceNotes({ records }: { records: string }) {
  const en = useEnglish();
  const links = useBrokenLinks();
  const legend = useBaseUrl('/#verification-level-marks');
  const notes: Note[] = JSON.parse(records);
  return (
    <aside className="wiki-notes" aria-label={en ? 'Evidence' : '검증 근거'}>
      <strong>{en ? 'Evidence' : '검증 근거'}</strong>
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
    </aside>
  );
}
