import React from 'react';
import useBrokenLinks from '@docusaurus/useBrokenLinks';
import Translate from '@docusaurus/Translate';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import releases from '@site/projects/releases.json';

type Label = { ko: string; en: string };
type Release = {
  version: string;
  minEngine: string;
  editions?: Record<string, { title: Label; detail: Label }>;
  files: { name: string; size: number; label: Label; edition?: string }[];
};
const registry = releases as Record<string, Release>;
const repo = 'https://github.com/mcbe-dev/wiki';

export default function ProjectDownload({ id }: { id: string }): React.ReactElement {
  const release = registry[id];
  if (!release) throw new Error(`ProjectDownload: unknown project ${id}`);
  const lang = useDocusaurusContext().i18n.currentLocale === 'en' ? 'en' : 'ko';
  const tag = `${id}-v${release.version}`;
  const anchor = 'release-' + id;
  useBrokenLinks().collectAnchor(anchor);
  const links = (edition?: string) => release.files.filter(file => file.edition === edition).map((file, i) => {
    const label = file.label[lang];
    const size = Math.round(file.size / 1000) + ' KB';
    const title = edition && release.editions?.[edition].title[lang];
    return (
      <a key={file.name} className={'button ' + (i ? 'button--secondary' : 'button--primary')}
        aria-label={title ? `${title} · ${label} · ${size}` : undefined}
        href={`${repo}/releases/download/${tag}/${file.name}`}>
        <span>{label}</span> <span className="project-download__size">{size}</span>
      </a>
    );
  });
  return (
    <div className="addon-download" id={anchor}>
      {release.editions ? (
        <div className="project-editions">
          {Object.entries(release.editions).map(([key, edition]) => (
            <section key={key} aria-label={edition.title[lang]} className="project-edition">
              <strong>{edition.title[lang]}</strong>
              <div className="project-edition__detail">{edition.detail[lang]}</div>
              {links(key)}
            </section>
          ))}
        </div>
      ) : <div className="project-download">{links()}</div>}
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
