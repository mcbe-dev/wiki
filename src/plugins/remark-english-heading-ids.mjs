import fs from 'node:fs';
import path from 'node:path';
import GithubSlugger from 'github-slugger';
import { headingsOf } from '../../scripts/page-checks.mjs';

const textOf = (node) => node.value ?? node.alt ?? (node.children ?? []).map(textOf).join('');

// Gives each Korean heading the ID of the matching heading in the English twin, so one #link works in both languages.
// The previous Korean ID stays as an empty anchor before the heading. Runs before Docusaurus assigns its own IDs.
export default function remarkEnglishHeadingIds({ root, enRoot }) {
  return (tree, file) => {
    const rel = file.path && path.relative(root, path.resolve(file.path));
    if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) return;
    const twin = path.join(enRoot, rel);
    if (!fs.existsSync(twin)) return;
    const english = headingsOf(fs.readFileSync(twin, 'utf8'));
    const headings = [];
    const collect = (node) => {
      for (const child of node.children ?? []) {
        if (child.type === 'heading') headings.push({ node: child, parent: node });
        else collect(child);
      }
    };
    collect(tree);
    if (headings.length !== english.length || headings.some((h, i) => h.node.depth !== english[i].depth)) {
      throw new Error(`${rel}: headings do not match the English page. Run npm run check for the line.`);
    }
    const slugger = new GithubSlugger();
    const used = new Set(english.map((h) => h.id));
    headings.forEach(({ node, parent }, i) => {
      const previous = slugger.slug(textOf(node));
      node.data = { ...node.data, hProperties: { ...node.data?.hProperties, id: english[i].id } };
      // Docusaurus renders h1 without an ID.
      if (node.depth === 1 || used.has(previous)) return;
      parent.children.splice(parent.children.indexOf(node), 0, {
        type: 'mdxJsxFlowElement',
        name: 'span',
        attributes: [
          { type: 'mdxJsxAttribute', name: 'id', value: previous },
          { type: 'mdxJsxAttribute', name: 'className', value: 'rule-anchor' },
        ],
        children: [],
      });
    });
  };
}
