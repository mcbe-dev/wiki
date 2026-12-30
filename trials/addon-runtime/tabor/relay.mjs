import { readFileSync } from 'node:fs';
import { dummy, caster, echo, child, timer } from './actors.mjs';
import { install, routing, client } from './art.mjs';
import { controlled } from './edge.mjs';

const group = (id) => ({ component_groups: ['tabor:' + id] });
export function relayEntity(guard = false) {
  const spec = controlled({ id: 'relay', delay: true });
  const actor = spec['minecraft:entity'];
  const cast = caster({ id: 'relay', cast: true, blue: false })['minecraft:entity'];
  Object.assign(actor.description.properties, cast.description.properties);
  actor.component_groups['tabor:standby'] = timer(45, 'remove');
  actor.component_groups['tabor:chant'] = {
    'minecraft:behavior.summon_entity': cast.components['minecraft:behavior.summon_entity'],
    ...timer(60, 'remove'),
  };
  const events = actor.events;
  events['minecraft:entity_spawned'] = { add: group('standby') };
  events['tabor:acquired'] = {
    sequence: [{ remove: group('standby') }, events['tabor:acquired']],
  };
  events['tabor:done'] = { sequence: [events['tabor:done'], { add: group('chant') }] };
  events['tabor:escape'].remove.component_groups.push('tabor:chant');
  events['tabor:escape'] = { sequence: [events['tabor:escape'], { add: group('standby') }] };
  for (const key of ['tabor:sun', 'tabor:sky']) events[key] = cast.events[key];
  if (guard) {
    const distance = (operator) => ({ test: 'target_distance', subject: 'self', operator, value: 5 });
    const has = { test: 'has_target', subject: 'self', value: true };
    const steps = events['tabor:acquired'].sequence;
    steps[1].filters = distance('>');
    steps.push({ filters: distance('<='), add: group('chant') });
    events['tabor:try'].filters = has;
    events['tabor:done'].filters = has;
  }
  return spec;
}
export function relay(bp, rp, stage) {
  install(rp);
  bp('entities/dummy.json', dummy(true));
  bp('entities/relay.json', relayEntity(stage === 'guard' || stage === 'lantern'));
  for (const blue of [false, true]) {
    const id = child('relay', blue);
    bp('entities/' + id + '.json', echo(id));
    client(rp, id, 'small');
  }
  const transfer = routing('jump'),
    cast = routing('color');
  client(rp, 'relay', 'dial', {
    animations: { ...transfer.animations, ...cast.animations },
    scripts: { animate: [...transfer.animate, ...cast.animate] },
  });
  if (stage === 'trace' || stage === 'guard')
    bp(
      'scripts/main.js',
      readFileSync(new URL(stage === 'trace' ? 'relay.js' : 'guard.js', import.meta.url)),
    );
}
