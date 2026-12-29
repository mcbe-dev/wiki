// These files are pure data. The trial reads the finished terrain separately.
export const outcropModes = ['rockbase', 'rockmap', 'rockgrid', 'rockraw', 'rockland', 'rockstack', 'rocksteps', 'rockoffset'];

export function outcropFiles(mode = 'rockoffset') {
  if (!outcropModes.includes(mode)) throw Error('Unknown layout');
  const split = ['rockstack', 'rocksteps', 'rockoffset'].includes(mode);
  const files = {};
  const rocks = ['minecraft:cobblestone', 'minecraft:mossy_cobblestone'];
  const ground = ['minecraft:grass_block', 'minecraft:dirt', 'minecraft:stone', 'minecraft:gravel',
    'minecraft:sand', 'minecraft:coarse_dirt', 'minecraft:podzol', 'minecraft:deepslate'];
  const grid = { distribution: 'fixed_grid', extent: [0, 15] };
  const noise = (x, z) => 'q.noise((' + x + ') / 10.0, (' + z + ') / 10.0)';
  const height = (x = 'v.worldx', z = 'v.worldz') =>
    'math.clamp(math.floor((' + noise(x, z) + ' - 0.35) * 6.0), 0, 3)';
  const wrap = a => a + ' - math.floor(' + a + ' / 16.0) * 16.0';
  function feature(id, kind, config) {
    files['features/' + id + '.json'] = {
      format_version: '1.21.40',
      ['minecraft:' + kind + '_feature']: { description: { identifier: 'aw:' + id }, ...config }
    };
  }
  function layer(id, y, iterations, places_block, checked = false, extent = [0, 2]) {
    feature(id + '_stone', 'single_block', {
      places_block, enforce_survivability_rules: false, enforce_placement_rules: false,
      may_replace: ['minecraft:air'],
      ...(checked ? { may_attach_to: { bottom: [...ground, ...rocks], auto_rotate: false } } : {})
    });
    if (split) {
      feature('cap', 'single_block', {
        places_block, enforce_survivability_rules: false, enforce_placement_rules: false,
        may_replace: ['minecraft:air']
      });
      if (mode === 'rocksteps') {
        for (const k of [1, 2]) {
          feature('step' + k, 'scatter', {
            places_feature: 'aw:cap',
            distribution: { iterations: '(' + iterations + ' > ' + k + ') ? 1 : 0', x: 0, z: 0, y: k }
          });
        }
        feature('upper', 'aggregate', { features: ['aw:step1', 'aw:step2'] });
      } else {
        const axis = mode === 'rockoffset' ? { extent: [0, 2], grid_offset: 1 } : { extent: [1, 2] };
        feature('upper', 'scatter', {
          places_feature: 'aw:cap',
          distribution: {
            iterations: 'math.max(0, ' + iterations + ' - 1)', x: 0, z: 0,
            y: { distribution: 'fixed_grid', ...axis }
          }
        });
      }
      feature('supported', 'aggregate', {
        features: ['aw:' + id + '_stone', 'aw:upper'], early_out: 'first_failure'
      });
      feature(id + '_column', 'scatter', {
        places_feature: 'aw:supported',
        distribution: { iterations: 'math.min(1, ' + iterations + ')', x: 0, z: 0, y: 0 }
      });
    } else {
      feature(id + '_column', 'scatter', {
        places_feature: 'aw:' + id + '_stone',
        distribution: { iterations, x: 0, z: 0, y: { distribution: 'fixed_grid', extent } }
      });
    }
    files['feature_rules/' + id + '_rule.json'] = {
      format_version: '1.13.0',
      'minecraft:feature_rules': {
        description: { identifier: 'aw:' + id + '_rule', places_feature: 'aw:' + id + '_column' },
        conditions: { placement_pass: 'final_pass', 'minecraft:biome_filter': [{ all_of: [
          { test: 'has_biome_tag', operator: '!=', value: 'nether' },
          { test: 'has_biome_tag', operator: '!=', value: 'the_end' }
        ] }] },
        distribution: { iterations: 256, coordinate_eval_order: 'xzy', x: grid, z: grid, y }
      }
    };
  }
  if (mode === 'rockmap') {
    layer('world_grid', 280, height(), 'minecraft:gold_block');
    layer('local_grid', 286, height(wrap('v.worldx'), wrap('v.worldz')), 'minecraft:emerald_block');
    layer('offset_grid', 292, height('v.worldx + 16', 'v.worldz'), 'minecraft:diamond_block');
    layer('all_grid', 298, 1, 'minecraft:iron_block');
  } else if (mode === 'rockgrid') {
    layer('zero_two', 280, 3, 'minecraft:gold_block');
    layer('one_two', 286, 2, 'minecraft:emerald_block', false, [1, 2]);
    layer('one_three', 292, 2, 'minecraft:diamond_block', false, [1, 3]);
    layer('zero_one', 298, 2, 'minecraft:iron_block', false, [0, 1]);
  } else if (mode !== 'rockbase') {
    layer('outcrop', 'q.heightmap(v.worldx, v.worldz)', height(),
      rocks.map((block, i) => ({ block, weight: i ? 1 : 3 })), mode === 'rockland' || split);
  }
  return files;
}
