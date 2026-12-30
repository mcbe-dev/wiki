import { themes as prismThemes } from 'prism-react-renderer';
import type { Config } from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';
import path from 'node:path';
import { execSync } from 'node:child_process';
import topicSidebar from './src/plugins/topic-sidebar.mjs';
import remarkDoubleTildeOnly from './src/plugins/remark-double-tilde-only.mjs';
import remarkStaticVideo from './src/plugins/remark-static-video.mjs';
import remarkJsonFragments from './src/plugins/remark-json-fragments.mjs';
import localized404 from './src/plugins/localized-404.mjs';
import remarkEnglishHeadingIds from './src/plugins/remark-english-heading-ids.mjs';
import { REDIRECTS } from './src/redirects.mjs';
import remarkEvidence, { remarkEvidenceHeadings } from './src/plugins/remark-evidence.mjs';
import remarkRuleRefs from './src/plugins/remark-rule-refs.mjs';
import { evidenceRecords } from './scripts/evidence-records.mjs';
import { loadRules } from './scripts/rules.mjs';

// Keep the fast compiler and in-memory dev cache. Disk caches grow with
// each client/server, locale and configuration version.
if (process.env.WIKI_DISK_CACHE !== '1') {
  process.env.DOCUSAURUS_NO_PERSISTENT_CACHE = '1';
}

const isEn = process.env.DOCUSAURUS_CURRENT_LOCALE === 'en';

const repoUrl = 'https://github.com/mcbe-dev/wiki';
const commit = process.env.GITHUB_SHA ?? execSync('git rev-parse HEAD', { cwd: __dirname, encoding: 'utf8' }).trim();
const commitTime = (() => {
  try {
    const iso = execSync(`git show -s --format=%cI ${commit}`, { cwd: __dirname, encoding: 'utf8' }).trim();
    const timeZone = isEn ? 'UTC' : 'Asia/Seoul';
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat('en-CA', {
        timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
      }).formatToParts(new Date(iso)).map((p) => [p.type, p.value]),
    );
    return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute} ${isEn ? 'UTC' : 'KST'}`;
  } catch {
    return null;
  }
})();

const ruleLocales = [
  path.resolve(__dirname, 'docs'),
  path.resolve(__dirname, 'i18n/en/docusaurus-plugin-content-docs/current'),
].map((root) => ({ root, rules: loadRules(root) }));

const evidence = { roots: { ko: ruleLocales[0].root, en: ruleLocales[1].root } };

const config: Config = {
  title: isEn ? 'MCBE Dev Wiki' : 'MCBE 개발 위키',
  tagline: isEn
    ? 'Minecraft Bedrock JSON UI, add-ons, Script API and servers in one place'
    : '마인크래프트 배드락 JSON UI, 애드온, Script API, 서버 종합 정리',
  favicon: 'img/wiki-logo.png',
  url: process.env.SITE_URL ?? 'https://wiki.mcbe.dev',
  baseUrl: process.env.BASE_URL ?? '/',
  future: { v4: { removeLegacyPostBuildHeadAttribute: true }, faster: true, experimental_vcs: false },
  onBrokenLinks: 'throw',
  // npm run check validates anchors of relative links (./, ../ and prefix-less) and same-page #links
  // (scripts/page-checks.mjs anchorErrors); rule-ID anchors are collected by RuleAnchor. So a broken anchor fails here too.
  onBrokenAnchors: 'throw',
  markdown: { hooks: { onBrokenMarkdownLinks: 'throw' } },
  i18n: {
    defaultLocale: 'ko',
    locales: ['ko', 'en'],
    localeConfigs: {
      ko: { label: '한국어' },
      en: {
        label: 'English',
        // Single-locale builds normally drop the prefix, including in cross-language links.
        ...(process.env.WIKI_LOCALIZED_BUILD === '1'
          ? { baseUrl: path.posix.join(process.env.BASE_URL ?? '/', 'en/') }
          : {}),
      },
    },
  },
  presets: [
    [
      'classic',
      {
        docs: {
          path: 'docs',
          routeBasePath: '/',
          sidebarPath: './sidebars.ts',
          sidebarItemsGenerator: topicSidebar,
          beforeDefaultRemarkPlugins: [
            [remarkJsonFragments, { en: isEn }],
            [remarkEnglishHeadingIds, { root: ruleLocales[0].root, enRoot: ruleLocales[1].root }],
            [remarkEvidenceHeadings, evidence],
          ],
          remarkPlugins: [
            remarkDoubleTildeOnly,
            [remarkStaticVideo, { staticRoot: path.resolve(__dirname, 'static') }],
            [remarkEvidence, { ...evidence, records: evidenceRecords(), commit }],
            [remarkRuleRefs, { locales: ruleLocales }],
          ],
        },
        blog: false,
        pages: false,
        theme: { customCss: './src/css/custom.css' },
      } satisfies Preset.Options,
    ],
  ],
  plugins: [
    localized404,
    [
      '@docusaurus/plugin-client-redirects',
      {
        redirects: REDIRECTS,
      },
    ],
  ],
  themes: [
    [
      '@easyops-cn/docusaurus-search-local',
      {
        hashed: true,
        language: ['ko', 'en'],
        docsRouteBasePath: '/',
        indexBlog: false,
      },
    ],
  ],
  themeConfig: {
    navbar: {
      title: 'MCBE 개발 위키',
      logo: {
        src: 'img/wiki-logo.png',
        alt: '',
        width: 32,
        height: 32,
        style: { imageRendering: 'pixelated' },
      },
      items: [
        { to: '/projects/', label: isEn ? 'Finished add-ons' : '완성 애드온', position: 'left' },
        { to: '/reference/finder/', label: isEn ? 'Technique finder' : '기술 검색', position: 'left' },
        { to: '/design/gallery/', label: isEn ? 'Add-on gallery' : '애드온 갤러리', position: 'left' },
        { type: 'localeDropdown', position: 'right', className: 'navbar-locale' },
        {
          type: 'dropdown',
          label: 'GitHub',
          position: 'right',
          className: 'navbar-github',
          'aria-label': 'GitHub',
          items: [
            { href: repoUrl, label: repoUrl.replace('https://', '') },
            { href: `${repoUrl}/commit/${commit}`, label: `commit ${commit.slice(0, 7)}${commitTime ? ` · ${commitTime}` : ''}` },
          ],
        },
      ],
    },
    footer: { style: 'dark', copyright: '출처와 라이선스는 각 페이지 하단 표에 적는다.' },
    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.dracula,
      additionalLanguages: ['json', 'bash', 'diff', 'typescript'],
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
