import {measurements} from './pack-evidence.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { DOCS, REPO } from './gen-rules.mjs';
import { addonIds, addonMetadata, readAddon } from './build-addons.mjs';
import { downloadIds } from './gen-ai.mjs';

const read = file => fs.readFileSync(file, 'utf8');
const authored = name => JSON.parse(read(path.join(REPO, 'catalog', name + '.json')));
const distinct = list => [...new Set(list)];
const byId = rows => new Map(rows.map(r => [r.id, r]));
const nominal = (row, keys, allowed) => { // Validate scalar and multi-valued filters.
  const values = Array.isArray(row[keys]) ? row[keys] : [row[keys]];
  if (!values.length || values.length !== distinct(values).length || values.some(v => !allowed.includes(v))) {
    throw Error(row.id + ' invalid ' + keys + ' ' + values.join());
  }
};

function coverage(rows, expected) {
  const ids = new Set(rows.map(r => r.id));
  if (ids.size !== rows.length) throw Error('Duplicate catalog ID');
  for (const id of expected) if (!ids.has(id)) throw Error('Missing catalog record ' + id);
  for (const id of ids) if (!expected.includes(id)) throw Error('Unknown catalog ID ' + id);
}

function media(item, key, article) {
  const asset = item[key];
  if (asset === undefined) return false;
  const pattern = key === 'image' ? /^\/img\/[\w/-]+\.(png|jpe?g|webp)$/i : /^\/video\/[\w/-]+\.(mp4|webm)$/i;
  if (!pattern.test(asset) || !article.includes(asset) || !fs.existsSync(path.join(REPO, 'static', asset))) {
    throw Error(item.id + ' invalid ' + key + ' ' + asset);
  }
  return true;
}

const decorate = (row, tested) => ({...row, tested, build: distinct(tested.map(t => t.build).filter(Boolean))});

export function compileCatalog(data, fields, profiles = authored('techniques'), items = authored('addons')) {
  const records = byId(data.techniques), claims = byId(data.claims), experiments = byId(data.experiments);
  const rules = byId(data.rules);
  coverage(profiles, [...records.keys()]);
  coverage(items, addonIds(path.join(REPO, 'addons')));
  const addons = items.map(item => {
    const { id, article, guide, image, video, tested, ...rest } = item;
    if (item.companion && !items.some(a => a.id === item.companion && a.id !== id)) throw Error(id + ' invalid companion');
    nominal(item, 'field', Object.keys(fields));
    nominal(item, 'purposes', ['showcase', 'template', 'tutorial', 'benchmark', 'research', 'regression']);
    nominal(item, 'toggles', ['required', 'off', 'unknown']);
    for (const [lang, dir] of Object.entries(DOCS)) {
      for (const doc of [guide, article]) {
        if (!/^[\w/-]+$/.test(doc) || !fs.existsSync(path.join(dir, doc + '.mdx'))) throw Error(id + ' invalid page ' + doc);
      }
      if (!item.summary[lang]?.trim() || !item.caution[lang]?.trim()) throw Error(id + ' missing ' + lang);
      if (!downloadIds(read(path.join(dir, article + '.mdx'))).includes(id)) throw Error(id + ' wrong article ' + article);
    }
    const text = read(path.join(DOCS.ko, article + '.mdx'));
    for (const run of tested) {
      if (run.packVersion && (!/^\d+\.\d+\.\d+$/.test(run.packVersion) || !text.includes(run.packVersion))) throw Error(id + ' invalid tested pack version');
      if (!run.platform || !/^\d+(\.\d+){2,3}$/.test(run.build) || !text.includes(run.build)) {
        throw Error(id + ' missing measurement reference ' + run.build);
      }
    }
    const manifest = addonMetadata(readAddon(path.join(REPO, 'addons', id)));
    const commands = item.commands ?? manifest.items.map(name => '/give @s ' + name);
    if (!commands.length || commands.some(c => !/^\/\w+ [^\n]+$/.test(c))) throw Error(id + ' missing launch command');
    const techniques = data.techniques.filter(t => t.addons.includes(id)).map(t => t.id);
    if (!techniques.length) throw Error(id + " has no linked technique");
    return decorate({
      id, ...rest, ...manifest, ...measurements(id), commands, article, guide, techniques, anchor: 'pack-' + id,
      download: '/downloads/' + encodeURIComponent(manifest.file),
      stack: distinct([...item.stack, 'BP', 'RP', ...(manifest.modules.length ? ['Script API'] : [])]),
      image: media(item, 'image', text), video: media(item, 'video', text),
      screenshot: image, recording: video,
    }, tested);
  });
  const packs = byId(addons);
  const techniques = profiles.map(profile => {
    const { id, alternative } = profile;
    nominal(profile, 'feasibility', ['possible', 'conditional', 'workaround', 'blocked', 'unknown']);
    nominal(profile, 'difficulty', ['basic', 'intermediate', 'advanced']);
    nominal(profile, 'multiplayer', ['confirmed', 'local', 'unknown']);
    nominal(profile, 'toggles', ['required', 'off', 'unknown']);
    nominal(profile, 'targets', ['addon', 'server']);
    nominal(profile, 'stack', ['BP', 'RP', 'Script API', 'Molang', 'JSON UI', 'Protocol']);
    if (alternative && (!records.has(alternative) || alternative === id)) throw Error(id + ' invalid alternative');
    const t = records.get(id);
    const examples = t.addons.map(key => packs.get(key));
    const findings = t.claims.map(key => {
      const { status, text, sources, experiments: ids } = claims.get(key);
      const exp = experiments.get(ids[0]);
      return { id: key, status, text, sources, method: exp?.method, platform: exp?.platform, build: exp?.build };
    });
    for (const relation of ['prerequisites', 'incompatible']) {
      for (const key of profile[relation] ?? []) {
        if (key === id || !records.has(key)) throw Error(id + ' invalid ' + relation);
        if (relation === 'incompatible' && !profiles.find(p => p.id === key).incompatible?.includes(id)) {
          throw Error(id + ' one-way conflict ' + key);
        }
      }
    }
    const verification = distinct(findings.map(f => f.status));
    if (profile.paired) {
      const [game, native] = profile.paired.map(k => findings.find(f => f.id === id.replace(/^tech-/, 'claim-') + '-' + k));
      if (profile.paired.length !== 2 || game?.method !== 'game' || game.status !== 'observed' ||
          native?.method !== 'native' || native.status !== 'code' || !game.build || !game.platform ||
          game.build !== native.build || game.platform !== native.platform) throw Error(id + ' invalid paired evidence');
      verification.push('paired');
    }
    const warnings = t.rules.filter(key => ['conflict', 'partial','unverified'].includes(rules.get(key).verdict));
    for (const key of warnings) verification.push('rule-' + rules.get(key).verdict);
    const measured = findings.filter(f => ['game', 'server'].includes(f.method));
    const tested = measured.map(({ platform, build }) => ({ platform, build }));
    const binaryRules = t.rules.filter(r => rules.get(r).codeKinds.includes('binary'));
    return decorate({ ...profile, title: t.title, page: t.page, field: t.field, rules: t.rules,
      addons: t.addons, findings, binaryRules, verification: distinct(verification), warnings,
      native: binaryRules.length > 0 || findings.some(f => f.method === 'native'),
      measured: measured.length > 0, example: examples.length > 0,
      image: examples.some(a => a.image), video: examples.some(a => a.video),
    }, tested);
  });
  return { schemaVersion: 1, fields, techniques, addons };
}

export function renderCatalog({ schemaVersion, fields, techniques, addons }, englishFields) {
  const rows = list => list.map(v => JSON.stringify(v)).join(',\n');
  return '{"schemaVersion":' + schemaVersion + ',"fields":' + JSON.stringify(fields) + ',"englishFields":' + JSON.stringify(englishFields) +
    ',\n"techniques":[\n' + rows(techniques) + '\n],\n"addons":[\n' + rows(addons) + '\n]}\n';
}
