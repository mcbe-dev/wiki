import { system } from '@minecraft/server';
import { installRoles } from './job-command.js';

let tag = '';
const labels = new Map();
const label = p => p?.isValid ? labels.get(p.id) ?? 'other' : null;
const tags = p => p.getTags().filter(t => t.startsWith('job.') || t.startsWith('test.')).sort();
export const log = data => console.warn('[rolecmd] ' + JSON.stringify({ case: tag, ...data }));
export const mark = value => { tag = value; };
export function seed(p, id) {
  labels.set(p.id, id);
  for (const t of ['job.guard', 'job.ranger', 'job.keep', 'test.' + id]) p.addTag(t);
  log({ seed: id, tags: tags(p) });
}

installRoles((event, source, role, arg, action) => {
  if (event === 'applied') {
    const valid = source.isValid;
    const now = valid ? tags(source) : [];
    log({ event, role, target: label(source), ok: arg, tags: now });
    if (valid && label(source) === 'local') {
      source.onScreenDisplay.setActionBar((arg ? 'OK   ' : 'FAILED   ') + now.join('   '));
    }
  } else {
    log({ event, role, action, origin: source.sourceType, source: label(source.sourceEntity),
      array: Array.isArray(arg), targets: arg?.map(label), before: arg?.map(tags) });
  }
});
system.afterEvents.scriptEventReceive.subscribe(e => {
  if (e.id !== 'aw:rolecheck' || e.sourceEntity?.typeId !== 'minecraft:player') return;
  mark(e.message);
  if (e.message === 'start') seed(e.sourceEntity, 'local');
  else log({ check: tags(e.sourceEntity), done: e.message === 'end' });
});
