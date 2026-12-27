import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

// GitHub Pages serves only the root 404.html, which is Korean, for every missing URL.
// The root page hands missing English URLs to the English 404 page, which then restores the requested URL.
export function notFoundScript(locale, enBase) {
  const base = JSON.stringify(enBase);
  return locale === 'en'
    ? `(function(){var u=new URLSearchParams(location.search).get('from');if(u&&u.indexOf(${base})===0)history.replaceState(null,'',u)})()`
    : `(function(){var l=location;if(l.pathname.indexOf(${base})===0)l.replace(${base}+'404.html?from='+encodeURIComponent(l.pathname+l.search+l.hash))})()`;
}

export default function localized404() {
  return {
    name: 'localized-404',
    async postBuild({ outDir, i18n }) {
      const file = join(outDir, '404.html');
      const html = await readFile(file, 'utf8');
      const script = `<script>${notFoundScript(i18n.currentLocale, i18n.localeConfigs.en.baseUrl)}</script>`;
      const result = html.replace(/<head[^>]*>/, (head) => head + script);
      if (result === html) throw new Error('No <head> in ' + file);
      await writeFile(file, result);
    },
  };
}
