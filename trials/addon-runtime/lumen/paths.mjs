import { crystal, png } from './art.mjs';
import { effect, inks, layer, variants } from './probes.mjs';

// The same color bytes go to seven paths. The final two deliberately break discovery.
export const paths = [
  ['particle/lumen_base'],
  ['particle/lumen/nested'],
  ['particles/lumen_plural'],
  ['entity/lumen_actor'],
  ['particle/lumen_legacy', 'legacy'],
  ['particle/lumen_mismatch', 'misnamed'],
  ['particle/lumen_unlinked', 'orphan'],
];

export function routes(rp) {
  const refs = paths.map(([path, test]) => {
    const base = 'textures/' + path;
    rp(base + '.png', crystal());
    if (test === 'orphan') {
      rp(base + '_mer.png', png(32, () => inks.hot, 3));
    } else {
      const set = layer(path.split('/').at(-1), inks.hot);
      if (test === 'legacy') set.format_version = '1.16.100';
      rp(base + (test === 'misnamed' ? '_other' : '') + '.texture_set.json', set);
    }
    return base;
  });
  return variants.map(({ material, light }, row) => refs.map((path, col) => {
    const name = 'route_' + row + '_' + col;
    const data = effect(name, material, 'bare', light, 0.52);
    data.particle_effect.description.basic_render_parameters.texture = path;
    rp('particles/' + name + '.json', data);
    return name;
  }));
}
