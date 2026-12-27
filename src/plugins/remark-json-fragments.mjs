import { stripJsonComments } from '../../scripts/page-checks.mjs';

// Keep the original excerpt intact, including indentation, comments and attribution.
export default function remarkJsonFragments({ en }) {
  function visit(node) {
    if (node.type === 'code' && ['json', 'jsonc'].includes(node.lang) && !node.meta?.includes('title=')) {
      const text = node.lang === 'jsonc' ? stripJsonComments(node.value) : node.value;
      try {
        JSON.parse(text);
      } catch {
        // Invalid examples fail npm run check. Label only valid object members.
        try { JSON.parse('{' + text + '}'); } catch { return; }
        const title = en ? 'Object members · insert inside { }' : '객체 속성 일부 · { } 안에 삽입';
        node.meta = [node.meta, 'title="' + title + '"'].filter(Boolean).join(' ');
      }
    }
    node.children?.forEach(visit);
  }
  return visit;
}
