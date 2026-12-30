import React from 'react';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import Translate from '@docusaurus/Translate';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import releases from '@site/projects/releases.json';

type Release = { version: string; minEngine: string; files: { name: string; size: number; label: { ko: string; en: string } }[] };
const registry = releases as Record<string, Release>;
const repo = 'https://github.com/mcbe-dev/wiki';

export default function ProjectDownload({ id }: { id: string }): React.ReactElement {
  const release = registry[id];
  if (!release) throw new Error(`ProjectDownload: unknown project ${id}`);
  const lang = useDocusaurusContext().i18n.currentLocale === 'en' ? 'en' : 'ko';
  const tag = `${id}-v${release.version}`;
  const anchor = 'release-' + id;
  useBrokenLinks().collectAnchor(anchor);
  return (
    <div className="addon-download" id={anchor}>
      <div className="project-download">
        {release.files.map((file, i) => (
          <a key={file.name} className={'button ' + (i ? 'button--secondary' : 'button--primary')} href={`${repo}/releases/download/${tag}/${file.name}`}>
            {file.label[lang]} · {(file.size / 1024).toFixed(0)} KB
          </a>
        ))}
      </div>
      <div className="addon-download__meta">
        v{release.version}
        {' · '}
        <Translate id="addon.minEngine">최소 게임 버전</Translate> {release.minEngine}
        {' · '}
        <a href={`${repo}/releases/tag/${tag}`}><Translate id="project.release">릴리스 노트</Translate></a>
        {' · '}
        <a href={`${repo}/tree/main/projects/${id}`}><Translate id="addon.source">소스</Translate></a>
      </div>
    </div>
  );
}
